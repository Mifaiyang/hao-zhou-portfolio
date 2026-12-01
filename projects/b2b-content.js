document.addEventListener("DOMContentLoaded", () => {
  const videos = [...document.querySelectorAll("video")];
  videos.forEach((video) => {
    video.volume = 0.55;
    video.addEventListener("play", () => {
      videos.forEach((other) => {
        if (other !== video && !other.paused) other.pause();
      });
    });
  });

  const wall = document.querySelector("[data-founder-poster-wall]");
  if (wall) {
    const archiveCovers = [
      "founder-intro", "e7-studio-light", "pu-workshop", "p7-home-office",
      "ciff-shanghai", "client-pricing", "e1-collage", "chair-testing-center",
      "p7-ciff", "bedroom-desk", "ciff-show-floor", "client-sample-review",
      "e1-pro-light", "ciff-host-report", "chair-industry-story", "p7-speed",
      "longtime-client", "automated-warehouse", "e7-white-studio", "s7-p7-color",
      "founder-marketing", "zhaoqing-factory", "p7-coffee-story", "metalwork-shop",
      "p7-red-chair", "ciff-team-invitation", "core-patents", "p7-eight-scenes",
      "factory-feature", "founder-career-choice", "p7-ecommerce", "executive-office",
      "tooling-cost-story", "ciff-booth", "standing-desk", "factory-floor-story",
      "ciff-closing", "e7-outdoor", "women-in-manufacturing", "e5-jet-concept",
      "injection-molding", "brand-and-factory", "e5-upgrades", "balcony-setup",
      "factory-automation", "hong-kong-exhibition", "p7-illustrated-concept", "factory-showroom",
    ];

    const posters = document.createDocumentFragment();
    for (const cover of archiveCovers) {
      const poster = document.createElement("img");
      poster.src = `../assets/b2b/poster-wall/${cover}.webp`;
      poster.alt = "";
      poster.loading = "lazy";
      poster.decoding = "async";
      posters.append(poster);
    }
    wall.append(posters);
  }

  const player = document.querySelector("[data-founder-player]");
  const video = player?.querySelector("[data-founder-video]");
  const covers = [...document.querySelectorAll(".founder-cover[data-video-src]")];

  if (!video || !covers.length) return;

  const source = video.querySelector("source");

  covers.forEach((cover) => {
    cover.addEventListener("click", () => {
      const nextSource = cover.dataset.videoSrc;

      covers.forEach((item) => {
        const isCurrent = item === cover;
        item.classList.toggle("is-active", isCurrent);
        item.setAttribute("aria-pressed", String(isCurrent));
      });

      if (source.getAttribute("src") !== nextSource) {
        video.pause();
        source.setAttribute("src", nextSource);
        video.poster = cover.dataset.videoPoster;
        video.load();
      }

      video.play().catch(() => {});
    });
  });
});
