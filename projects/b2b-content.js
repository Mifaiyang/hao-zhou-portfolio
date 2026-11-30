document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("video").forEach((video) => {
    video.volume = 0.5;
    video.dataset.initialVolume = "0.5";
  });

  const wall = document.querySelector("[data-founder-poster-wall]");
  if (wall) {
    // Temporary repeats until the archive covers are ready.
    const archiveCovers = [
      "founder-ip/01-intro.jpg",
      "founder-ip/02-eighteen.jpg",
      "founder-ip/03-steelcase.jpg",
      "founder-cover-warehouse.jpg",
      "founder-ip/04-calculator.jpg",
      "light-shadow-poster.jpg",
      "ciff-red-cover.jpg",
      "ai-creative-cover.jpg",
      "starship-cover.jpg",
    ];

    const posters = document.createDocumentFragment();
    for (let index = 0; index < Math.max(48, archiveCovers.length); index += 1) {
      const poster = document.createElement("img");
      poster.src = "../assets/b2b/" + archiveCovers[index % archiveCovers.length];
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

  covers.forEach((cover) => {
    cover.addEventListener("click", () => {
      const wasPlaying = !video.paused;
      const nextSource = cover.dataset.videoSrc;

      covers.forEach((item) => {
        const isCurrent = item === cover;
        item.classList.toggle("is-active", isCurrent);
        item.setAttribute("aria-pressed", String(isCurrent));
      });

      if (video.querySelector("source").getAttribute("src") !== nextSource) {
        video.pause();
        video.querySelector("source").setAttribute("src", nextSource);
        video.poster = cover.dataset.videoPoster;
        video.load();
        video.volume = 0.5;
        video.dataset.initialVolume = "0.5";
      }

      if (wasPlaying) video.play().catch(() => {});
    });
  });
});
