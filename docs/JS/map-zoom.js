const mapContent = document.getElementById("mapContent");
const zoomLevel = document.querySelector(".zoom-level");
const zoomButtons = document.querySelectorAll(".zoom-button");
const floorSelect = document.getElementById("floorSelect");

const minZoom = 0.5;
const maxZoom = 2;
const zoomStep = 0.1;
let currentZoom = 1;

function updateZoom() {
  mapContent.style.transform = `scale(${currentZoom})`;
  zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;

  zoomButtons.forEach((button) => {
    const change = Number(button.dataset.zoom);
    button.disabled = (change < 0 && currentZoom <= minZoom)
      || (change > 0 && currentZoom >= maxZoom);
  });
}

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
