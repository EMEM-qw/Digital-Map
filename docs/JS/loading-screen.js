const loader = document.getElementById("loading-screen");
const loadingAnimation = loader.querySelector("dotlottie-player");

loadingAnimation.addEventListener("ready", function () {
  const animationSvg = loadingAnimation.shadowRoot.querySelector("svg");
  animationSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
}, { once: true });

loadingAnimation.addEventListener("complete", function () {
  loader.classList.add("hidden");
  document.documentElement.classList.remove("is-loading");
}, { once: true });
