const comparison = document.querySelector(".lab-production__comparison");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (comparison && !reducedMotion.matches && "IntersectionObserver" in window) {
  const visibleThreshold = 0.3;
  comparison.classList.add("is-waiting");

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < visibleThreshold) return;
    observer.disconnect();
    comparison.classList.replace("is-waiting", "is-playing");
  }, { threshold: visibleThreshold });

  observer.observe(comparison);
}
