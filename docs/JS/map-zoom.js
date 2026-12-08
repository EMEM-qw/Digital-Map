const mapContent = document.getElementById("mapContent");
const mapViewport = document.querySelector(".map-viewport");
const zoomLevel = document.querySelector(".zoom-level");
const zoomButtons = document.querySelectorAll(".zoom-button");
const floorSelect = document.getElementById("floorSelect");

const minZoom = 0.3;
const maxZoom = 2;
const zoomStep = 0.1;
let currentZoom = 0.3;
let panX = 0;
let panY = 0;
let activePointerId = null;
let pointerStartX = 0;
let pointerStartY = 0;
let panStartX = 0;
let panStartY = 0;
let lastPointerPosition = null;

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
    `translate3d(${panX}px, ${panY}px, 0) scale(${currentZoom})`;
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
  const viewportBounds = mapViewport.getBoundingClientRect();
  const clampedZoom = Math.round(
    Math.min(maxZoom, Math.max(minZoom, nextZoom)) * 10
  ) / 10;

  if (currentZoom > 0) {
    const focusOffsetX = focusX - (viewportBounds.left + viewportBounds.width / 2);
    const focusOffsetY = focusY - (viewportBounds.top + viewportBounds.height / 2);
    const zoomRatio = clampedZoom / currentZoom;

    panX = focusOffsetX + (panX - focusOffsetX) * zoomRatio;
    panY = focusOffsetY + (panY - focusOffsetY) * zoomRatio;
  } else {
    panX = 0;
    panY = 0;
  }

  currentZoom = clampedZoom;
  updateZoom();
}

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
  if (!event.isPrimary || event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest(".map-marker")) return;

  activePointerId = event.pointerId;
  pointerStartX = event.clientX;
  pointerStartY = event.clientY;
  panStartX = panX;
  panStartY = panY;
  mapViewport.setPointerCapture(activePointerId);
  mapViewport.classList.add("is-panning");
});

mapViewport.addEventListener("pointermove", (event) => {
  if (event.pointerId !== activePointerId) return;

  panX = panStartX + event.clientX - pointerStartX;
  panY = panStartY + event.clientY - pointerStartY;
  updateMapTransform();
});

function stopPanning(event) {
  if (event.pointerId !== activePointerId) return;

  activePointerId = null;
  mapViewport.classList.remove("is-panning");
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

function updateFloor() {
  const floor = floorSelect.value;
  floorSelect.closest(".floor-controls").classList.add("is-active");
  mapContent.dataset.floor = floor;
  mapContent.setAttribute("aria-label", `Map content for floor ${floor}`);

  mapContent.querySelectorAll("[data-floor]").forEach((layer) => {
    layer.hidden = layer.dataset.floor !== floor;
  });
}

floorSelect.addEventListener("change", updateFloor);

updateZoom();
updateFloor();
