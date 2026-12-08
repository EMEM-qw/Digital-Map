const mapContent = document.getElementById("mapContent");
const mapViewport = document.querySelector(".map-viewport");
const zoomLevel = document.querySelector(".zoom-level");
const zoomButtons = document.querySelectorAll(".zoom-button");
const floorSelect = document.getElementById("floorSelect");

const minZoom = 0.5;
const maxZoom = 2;
const zoomStep = 0.1;
let currentZoom = 1;
let panX = 0;
let panY = 0;
let activePointerId = null;
let pointerStartX = 0;
let pointerStartY = 0;
let panStartX = 0;
let panStartY = 0;

function clampPan() {
  const maxPanX = Math.max(
    0,
    (mapContent.offsetWidth * currentZoom - mapViewport.clientWidth) / 2
  );
  const maxPanY = Math.max(
    0,
    (mapContent.offsetHeight * currentZoom - mapViewport.clientHeight) / 2
  );

  panX = Math.min(maxPanX, Math.max(-maxPanX, panX));
  panY = Math.min(maxPanY, Math.max(-maxPanY, panY));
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
    currentZoom = Math.min(
      maxZoom,
      Math.max(minZoom, currentZoom + Number(button.dataset.zoom) * zoomStep)
    );
    currentZoom = Math.round(currentZoom * 10) / 10;
    updateZoom();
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
