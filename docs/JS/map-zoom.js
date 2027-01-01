const mapContent = document.getElementById("mapContent");
const mapViewport = document.querySelector(".map-viewport");
const zoomLevel = document.querySelector(".zoom-level");
const zoomButtons = document.querySelectorAll(".zoom-button");
const floorSelect = document.getElementById("floorSelect");
const undoButton = document.getElementById("backButton");
const mobileZoomQuery = window.matchMedia("(max-width: 767px)");

const minZoom = 0.1;
const maxZoom = 2;
const zoomStep = 0.1;
const mobileZoomFactor = 0.8;
let mobileZoomActive = mobileZoomQuery.matches;
let currentZoom = mobileZoomActive ? mobileZoomFactor : 1;
let currentFloor = floorSelect.value;
let panX = 0;
let panY = 0;
let activePointerId = null;
let pointerStartX = 0;
let pointerStartY = 0;
let panStartX = 0;
let panStartY = 0;
let lastPointerPosition = null;
const activeTouchPointers = new Map();
let pinchStartDistance = 0;
let pinchStartZoom = currentZoom;
let pinchStartPanX = 0;
let pinchStartPanY = 0;
let pinchStartMidpoint = { x: 0, y: 0 };
let pointerStartMapState = null;
let touchGestureStartState = null;
const undoStates = [];

function captureMapState() {
  return {
    zoom: currentZoom,
    panX,
    panY,
    floor: currentFloor
  };
}

function hasMapStateChanged(previousState) {
  return previousState.floor !== currentFloor
    || Math.abs(previousState.zoom - currentZoom) > 0.001
    || Math.abs(previousState.panX - panX) > 0.001
    || Math.abs(previousState.panY - panY) > 0.001;
}

function updateUndoButton() {
  undoButton.disabled = undoStates.length === 0;
}

function recordUndoState(previousState) {
  if (previousState && hasMapStateChanged(previousState)) {
    undoStates.push(previousState);
    updateUndoButton();
  }
}

function showFloor(floor) {
  floorSelect.value = floor;
  floorSelect.closest(".floor-controls").classList.add("is-active");
  mapContent.dataset.floor = floor;
  mapContent.setAttribute("aria-label", `Map content for floor ${floor}`);

  mapContent.querySelectorAll("[data-floor]").forEach((layer) => {
    layer.hidden = layer.dataset.floor !== floor;
  });
}

function undoLastMapAction() {
  const previousState = undoStates.pop();
  if (!previousState) return;

  currentZoom = previousState.zoom;
  panX = previousState.panX;
  panY = previousState.panY;
  currentFloor = previousState.floor;
  showFloor(currentFloor);
  updateZoom();
  updateUndoButton();
}

window.undoLastMapAction = undoLastMapAction;
window.updateMapUndoButton = updateUndoButton;

function getEffectiveZoom(zoom = currentZoom) {
  return mobileZoomActive ? zoom / mobileZoomFactor : zoom;
}

function getTouchMidpoint(points) {
  return {
    x: (points[0].x + points[1].x) / 2,
    y: (points[0].y + points[1].y) / 2
  };
}

function getTouchDistance(points) {
  return Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
}

function getMapBounds() {
  const imageBounds = Array.from(mapContent.querySelectorAll("img"))
    .filter((image) => !image.hidden)
    .map((image) => image.getBoundingClientRect())
    .filter((bounds) => bounds.width > 0 && bounds.height > 0);

  if (imageBounds.length === 0) {
    return mapContent.getBoundingClientRect();
  }

  return imageBounds.reduce((combined, bounds) => ({
    left: Math.min(combined.left, bounds.left),
    top: Math.min(combined.top, bounds.top),
    right: Math.max(combined.right, bounds.right),
    bottom: Math.max(combined.bottom, bounds.bottom)
  }));
}

function clampPanAxis(pan, mapStart, mapEnd, viewportStart, viewportEnd) {
  const unpannedStart = mapStart - pan;
  const unpannedEnd = mapEnd - pan;
  const minPan = viewportEnd - unpannedEnd;
  const maxPan = viewportStart - unpannedStart;

  if (minPan > maxPan) return 0;

  return Math.min(maxPan, Math.max(minPan, pan));
}

function clampPan() {
  const mapBounds = getMapBounds();
  const viewportBounds = mapViewport.getBoundingClientRect();

  panX = clampPanAxis(
    panX,
    mapBounds.left,
    mapBounds.right,
    viewportBounds.left,
    viewportBounds.right
  );
  panY = clampPanAxis(
    panY,
    mapBounds.top,
    mapBounds.bottom,
    viewportBounds.top,
    viewportBounds.bottom
  );
}

function updateMapTransform() {
  clampPan();
  mapContent.style.transform =
    `translate3d(${panX}px, ${panY}px, 0) scale(${getEffectiveZoom()})`;
}

function updateZoom() {
  updateMapTransform();
  zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;

  zoomButtons.forEach((button) => {
    const change = Number(button.dataset.zoom);
    button.disabled = (change < 0 && currentZoom <= minZoom)
      || (change > 0 && currentZoom >= maxZoom);
  });
}

function zoomAt(nextZoom, focusX, focusY) {
  const previousState = captureMapState();
  const viewportBounds = mapViewport.getBoundingClientRect();
  const clampedZoom = Math.round(
    Math.min(maxZoom, Math.max(minZoom, nextZoom)) * 10
  ) / 10;

  if (currentZoom > 0) {
    const focusOffsetX = focusX - (viewportBounds.left + viewportBounds.width / 2);
    const focusOffsetY = focusY - (viewportBounds.top + viewportBounds.height / 2);
    const zoomRatio = getEffectiveZoom(clampedZoom) / getEffectiveZoom(currentZoom);

    panX = focusOffsetX + (panX - focusOffsetX) * zoomRatio;
    panY = focusOffsetY + (panY - focusOffsetY) * zoomRatio;
  } else {
    panX = 0;
    panY = 0;
  }

  currentZoom = clampedZoom;
  updateZoom();
  recordUndoState(previousState);
}

window.addEventListener("resize", () => {
  if (mobileZoomActive === mobileZoomQuery.matches) return;

  const effectiveZoom = getEffectiveZoom();
  mobileZoomActive = mobileZoomQuery.matches;
  currentZoom = Math.min(
    maxZoom,
    Math.max(
      minZoom,
      mobileZoomActive ? effectiveZoom * mobileZoomFactor : effectiveZoom
    )
  );
  panX = 0;
  panY = 0;
  updateZoom();
});

document.addEventListener("pointermove", (event) => {
  const bounds = mapViewport.getBoundingClientRect();
  if (
    event.clientX >= bounds.left &&
    event.clientX <= bounds.right &&
    event.clientY >= bounds.top &&
    event.clientY <= bounds.bottom
  ) {
    lastPointerPosition = { x: event.clientX, y: event.clientY };
  }
});

mapViewport.addEventListener("wheel", (event) => {
  if (event.deltaY === 0) return;

  event.preventDefault();
  zoomAt(
    currentZoom + (event.deltaY < 0 ? zoomStep : -zoomStep),
    event.clientX,
    event.clientY
  );
}, { passive: false });

mapViewport.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") {
    if (event.target instanceof Element && event.target.closest(".map-marker")) return;
    if (activeTouchPointers.size >= 2) return;
    if (activeTouchPointers.size === 0) {
      touchGestureStartState = captureMapState();
    }

    activeTouchPointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });
    mapViewport.setPointerCapture(event.pointerId);

    if (activeTouchPointers.size === 1) {
      activePointerId = event.pointerId;
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      panStartX = panX;
      panStartY = panY;
      mapViewport.classList.add("is-panning");
    } else {
      activePointerId = null;
      mapViewport.classList.remove("is-panning");
      const points = Array.from(activeTouchPointers.values());
      pinchStartDistance = Math.max(1, getTouchDistance(points));
      pinchStartMidpoint = getTouchMidpoint(points);
      pinchStartZoom = currentZoom;
      pinchStartPanX = panX;
      pinchStartPanY = panY;
    }

    return;
  }

  if (!event.isPrimary || event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest(".map-marker")) return;

  activePointerId = event.pointerId;
  pointerStartX = event.clientX;
  pointerStartY = event.clientY;
  panStartX = panX;
  panStartY = panY;
  pointerStartMapState = captureMapState();
  mapViewport.setPointerCapture(activePointerId);
  mapViewport.classList.add("is-panning");
});

mapViewport.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" && activeTouchPointers.has(event.pointerId)) {
    activeTouchPointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (activeTouchPointers.size === 2) {
      const points = Array.from(activeTouchPointers.values());
      const midpoint = getTouchMidpoint(points);
      const distance = getTouchDistance(points);
      const nextZoom = Math.min(
        maxZoom,
        Math.max(minZoom, pinchStartZoom * distance / pinchStartDistance)
      );
      const roundedZoom = Math.round(nextZoom * 100) / 100;
      const zoomRatio = getEffectiveZoom(roundedZoom) / getEffectiveZoom(pinchStartZoom);
      const viewportBounds = mapViewport.getBoundingClientRect();
      const startOffsetX = pinchStartMidpoint.x - (viewportBounds.left + viewportBounds.width / 2);
      const startOffsetY = pinchStartMidpoint.y - (viewportBounds.top + viewportBounds.height / 2);
      const currentOffsetX = midpoint.x - (viewportBounds.left + viewportBounds.width / 2);
      const currentOffsetY = midpoint.y - (viewportBounds.top + viewportBounds.height / 2);

      currentZoom = roundedZoom;
      panX = currentOffsetX - zoomRatio * (startOffsetX - pinchStartPanX);
      panY = currentOffsetY - zoomRatio * (startOffsetY - pinchStartPanY);
      updateZoom();
    } else if (event.pointerId === activePointerId) {
      panX = panStartX + event.clientX - pointerStartX;
      panY = panStartY + event.clientY - pointerStartY;
      updateMapTransform();
    }

    return;
  }

  if (event.pointerId !== activePointerId) return;

  panX = panStartX + event.clientX - pointerStartX;
  panY = panStartY + event.clientY - pointerStartY;
  updateMapTransform();
});

function stopPanning(event) {
  if (event.pointerType === "touch" && activeTouchPointers.has(event.pointerId)) {
    activeTouchPointers.delete(event.pointerId);

    if (activeTouchPointers.size === 1) {
      const [pointerId, point] = activeTouchPointers.entries().next().value;
      activePointerId = pointerId;
      pointerStartX = point.x;
      pointerStartY = point.y;
      panStartX = panX;
      panStartY = panY;
      mapViewport.classList.add("is-panning");
    } else if (activeTouchPointers.size === 0) {
      activePointerId = null;
      mapViewport.classList.remove("is-panning");
      recordUndoState(touchGestureStartState);
      touchGestureStartState = null;
    }

    return;
  }

  if (event.pointerId !== activePointerId) return;

  activePointerId = null;
  mapViewport.classList.remove("is-panning");
  recordUndoState(pointerStartMapState);
  pointerStartMapState = null;
}

mapViewport.addEventListener("pointerup", stopPanning);
mapViewport.addEventListener("pointercancel", stopPanning);

zoomButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const bounds = mapViewport.getBoundingClientRect();
    const focus = lastPointerPosition || {
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2
    };

    zoomAt(
      currentZoom + Number(button.dataset.zoom) * zoomStep,
      focus.x,
      focus.y
    );
  });
});

function updateFloor(recordUndo = false) {
  const previousState = captureMapState();
  previousState.floor = currentFloor;
  const floor = floorSelect.value;
  currentFloor = floor;
  showFloor(floor);
  panX = 0;
  panY = 0;
  updateMapTransform();
  if (recordUndo) recordUndoState(previousState);
}

floorSelect.addEventListener("change", () => updateFloor(true));

updateZoom();
updateFloor();
updateUndoButton();
