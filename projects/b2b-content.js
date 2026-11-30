function setupMonitor(monitor) {
  if (!monitor) return;

  const controls = monitor.querySelector(".b2b-monitor-controls");
  const buttons = Array.from(controls.querySelectorAll("[data-monitor-select]"));
  const frames = Array.from(monitor.querySelectorAll("[data-monitor-frame]"));
  const caption = monitor.querySelector("[data-monitor-caption]");
  const link = monitor.querySelector("[data-monitor-link]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(min-width: 801px)");

  controls.hidden = false;
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-monitor-select]");
    if (!button || button.getAttribute("aria-pressed") === "true") return;

    const frame = frames.find((image) => image.dataset.monitorFrame === button.dataset.monitorSelect);
    if (!frame) return;

    for (const image of frames) image.hidden = image !== frame;
    for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
    caption.textContent = button.dataset.caption;
    link.href = button.dataset.target;

    if (desktop.matches && !reducedMotion.matches) {
      // Magic UI Blur Fade, adapted to the static page as a short shot change.
      frame.getAnimations().forEach((animation) => animation.cancel());
      frame.animate(
        [
          { opacity: 0.75, transform: "translateY(4px)", filter: "blur(2px)" },
          { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
        ],
        { duration: 240, easing: "cubic-bezier(.2, .75, .25, 1)" },
      );
    }
  });
}

document.querySelectorAll("video").forEach((video) => {
  video.volume = 0.5;
});

setupMonitor(document.querySelector("[data-monitor]"));

const founderVideo = document.querySelector("[data-founder-video]");
const founderSource = founderVideo.querySelector("source");
const founderCaption = document.querySelector("#founder-playing");
const founderCovers = Array.from(document.querySelectorAll(".founder-cover[data-video-src]"));

for (const cover of founderCovers) {
  cover.addEventListener("click", () => {
    const nextSource = cover.dataset.videoSrc;
    if (founderSource.getAttribute("src") === nextSource) return;

    const wasPlaying = !founderVideo.paused;
    founderVideo.pause();
    founderSource.setAttribute("src", nextSource);
    founderVideo.poster = cover.dataset.videoPoster;
    founderCaption.textContent = cover.querySelector("[data-founder-title]").textContent;
    for (const item of founderCovers) item.setAttribute("aria-pressed", String(item === cover));

    founderVideo.load();
    if (wasPlaying) founderVideo.play().catch(() => {});
  });
}
