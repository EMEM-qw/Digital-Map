const navLinks = document.getElementById("navLinks");
const openMenuButton = document.querySelector(".menu-open");
const menuIcon = openMenuButton.querySelector("i");

openMenuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("is-open");
  openMenuButton.setAttribute("aria-expanded", String(isOpen));
  openMenuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  menuIcon.classList.toggle("fa-bars", !isOpen);
  menuIcon.classList.toggle("fa-xmark", isOpen);
});
