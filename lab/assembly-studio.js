(() => {
  const players = document.querySelectorAll('.studio-player[data-video-src]');
  if (!players.length) return;

  const activeVideos = new Set();

  players.forEach((stage) => {
    const posterBtn = stage.querySelector('.studio-poster');
    if (!posterBtn) return;

    posterBtn.addEventListener('click', () => {
      const src = stage.dataset.videoSrc;
      if (!src) return;

      activeVideos.forEach((v) => {
        if (!v.paused) v.pause();
      });

      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      if (stage.dataset.videoPoster) video.poster = stage.dataset.videoPoster;
      if (stage.dataset.videoLabel) video.setAttribute('aria-label', stage.dataset.videoLabel);

      const source = document.createElement('source');
      source.src = src;
      source.type = 'video/mp4';
      video.appendChild(source);

      video.addEventListener('play', () => {
        activeVideos.forEach((other) => {
          if (other !== video && !other.paused) other.pause();
        });
      });

      activeVideos.add(video);
      stage.replaceChildren(video);
      video.play().catch(() => {
        // Controls stay visible if browser blocks programmatic play.
      });
    }, { once: true });
  });
})();
