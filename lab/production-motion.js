const production = document.getElementById("production");
const comparison = production.querySelector(".lab-production__comparison");
const replay = production.querySelector(".lab-production__replay");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const visibleThreshold = 0.3;
let observer;

function playComparison() {
  observer?.disconnect();
  comparison.classList.remove("is-waiting");
  if (comparison.classList.contains("is-playing")) {
    comparison.classList.remove("is-playing");
    // Resolve the static state so an explicit replay restarts the CSS timeline.
    void comparison.offsetWidth;
  }
  comparison.classList.add("is-playing");
}

replay.addEventListener("click", playComparison);

if (!reducedMotion.matches && "IntersectionObserver" in window) {
  comparison.classList.add("is-waiting");
  observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= visibleThreshold) playComparison();
  }, { threshold: visibleThreshold });
  observer.observe(comparison);
}

replay.hidden = false;
