(() => {
  const find = (selector) => document.querySelector(selector);
  const WAIT_DELAY_MS = 450;
  const RETRY_WAIT_DELAY_MS = 160;
  const SLOW_DELAY_MS = 5000;

  let activeVideo = null;
  let globalPlayEpoch = 0;
  const videoStates = new WeakMap();
  const stageOverlays = new WeakMap();
  let allVideos = [];

  function isCollapsed(video) {
    return Boolean(video.closest(".phone-collapsed"));
  }

  function isVisibleVideo(video) {
    return !video.hidden && !isCollapsed(video);
  }

  function getMediaSource(video) {
    const source = video.querySelector("source");
    return source ? source.getAttribute("src") || "" : video.getAttribute("src") || "";
  }

  function hasMediaFailure(video, state = videoStates.get(video)) {
    return Boolean(video.error) || (Boolean(state?.attemptedLoad) && video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE);
  }

  function ensureStage(video) {
    const existing = video.closest(".reel-screen, .founder-player, .b2b-video-frame, .starship-video, .b2b-video-stage");
    if (existing) return existing;
    const stage = document.createElement("div");
    stage.className = "b2b-video-stage";
    video.before(stage);
    stage.append(video);
    return stage;
  }

  function ensureOverlay(stage) {
    let overlay = stageOverlays.get(stage);
    if (overlay) return overlay;

    const root = document.createElement("div");
    root.className = "video-feedback";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    root.hidden = true;

    const dot = document.createElement("span");
    dot.className = "video-feedback__dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.className = "video-feedback__text";

    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "video-feedback__retry";
    retry.textContent = "重试";
    retry.hidden = true;

    root.append(dot, text, retry);
    stage.append(root);

    overlay = { root, text, retry, owner: null };
    retry.addEventListener("click", (event) => {
      event.stopPropagation();
      if (overlay.owner) retryPlay(overlay.owner);
    });

    stageOverlays.set(stage, overlay);
    return overlay;
  }

  function clearTimers(state) {
    if (state.waitTimer) {
      clearTimeout(state.waitTimer);
      state.waitTimer = 0;
    }
    if (state.slowTimer) {
      clearTimeout(state.slowTimer);
      state.slowTimer = 0;
    }
  }

  function renderOverlay(video, mode, message, showRetry) {
    const state = videoStates.get(video);
    if (!state) return;
    const { overlay } = state;

    if (mode === "idle") {
      state.mode = "idle";
      if (overlay.owner === video) {
        overlay.root.hidden = true;
        overlay.root.removeAttribute("data-state");
        overlay.text.textContent = "";
        overlay.retry.hidden = true;
        overlay.owner = null;
      }
      return;
    }

    if (!isVisibleVideo(video)) return;

    state.mode = mode;
    overlay.owner = video;
    overlay.root.dataset.state = mode;
    overlay.text.textContent = message;
    overlay.retry.hidden = !showRetry;
    overlay.root.hidden = false;
  }

  function clearStatus(video) {
    const state = videoStates.get(video);
    if (!state) return;
    clearTimers(state);
    renderOverlay(video, "idle", "", false);
  }

  function scheduleWaiting(video, { isRetry = false } = {}) {
    const state = videoStates.get(video);
    if (!state || state.intent !== "play" || state.mode === "error" || !isVisibleVideo(video)) return;
    if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !video.paused && !video.ended) {
      clearStatus(video);
      return;
    }

    const reqId = state.reqId;
    const alreadyShown = state.mode === "waiting" || state.mode === "slow";
    if (!alreadyShown && !state.waitTimer) {
      const delay = isRetry ? RETRY_WAIT_DELAY_MS : WAIT_DELAY_MS;
      state.waitTimer = setTimeout(() => {
        state.waitTimer = 0;
        if (state.reqId !== reqId || state.intent !== "play" || state.mode === "error" || !isVisibleVideo(video)) return;
        if (hasMediaFailure(video)) {
          showFailure(video, "视频加载失败");
          return;
        }
        if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !video.paused && !video.ended) {
          clearStatus(video);
          return;
        }
        const label = isRetry ? "正在重试…" : video.currentTime > 0 ? "正在缓冲…" : "正在加载…";
        renderOverlay(video, "waiting", label, false);
      }, delay);
    }

    if (!state.slowTimer) {
      state.slowTimer = setTimeout(() => {
        state.slowTimer = 0;
        if (state.reqId !== reqId || state.intent !== "play" || state.mode === "error" || !isVisibleVideo(video)) return;
        if (hasMediaFailure(video)) {
          showFailure(video, "视频加载失败");
          return;
        }
        if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !video.paused && !video.ended) {
          clearStatus(video);
          return;
        }
        renderOverlay(video, "slow", "网络较慢，仍在加载…", true);
      }, SLOW_DELAY_MS);
    }
  }

  function showFailure(video, message = "视频加载失败") {
    const state = videoStates.get(video);
    if (!state || !isVisibleVideo(video)) return;
    clearTimers(state);
    state.intent = "idle";
    state.awaitingLoadStart = false;
    state.resumeTime = 0;
    renderOverlay(video, "error", message, true);
    if (activeVideo === video) activeVideo = null;
    if (!video.paused) video.pause();
  }

  function stopVideo(video, { clear = true } = {}) {
    const state = videoStates.get(video);
    if (!state) {
      if (!video.paused) video.pause();
      return;
    }
    state.reqId += 1;
    state.intent = "idle";
    state.awaitingLoadStart = false;
    state.resumeTime = 0;
    clearTimers(state);
    if (clear) renderOverlay(video, "idle", "", false);
    if (activeVideo === video) activeVideo = null;
    if (!video.paused) {
      video.pause();
    }
  }

  function stopAllVideos(except = null) {
    allVideos.forEach((other) => {
      if (other !== except) stopVideo(other, { clear: true });
    });
  }

  function claimPlayback(video) {
    globalPlayEpoch += 1;
    stopAllVideos(video);
    activeVideo = video;
    return globalPlayEpoch;
  }

  function handlePlayRejection(video, err) {
    const name = err?.name || "";
    if (name === "AbortError") {
      if (hasMediaFailure(video)) showFailure(video, "视频加载失败");
      return;
    }
    if (name === "NotAllowedError") {
      showFailure(video, "未能自动播放");
      return;
    }
    showFailure(video, "视频加载失败");
  }

  function startPlay(video, { forceReload = false, isRetry = false } = {}) {
    const state = videoStates.get(video);
    if (!state || !isVisibleVideo(video)) return;

    const reqId = ++state.reqId;
    const epoch = claimPlayback(video);
    const shouldReload = forceReload || hasMediaFailure(video, state) || state.mode === "error";

    clearTimers(state);
    renderOverlay(video, "idle", "", false);
    state.intent = "play";
    state.attemptedLoad = true;
    state.requestedSrc = getMediaSource(video);

    if (shouldReload) {
      const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      state.resumeTime = current > 0.5 && (!Number.isFinite(video.duration) || current < video.duration - 0.5) ? current : 0;
      state.awaitingLoadStart = true;
      video.load();
    } else {
      state.resumeTime = 0;
    }

    scheduleWaiting(video, { isRetry });

    let promise;
    try {
      promise = video.play();
    } catch (err) {
      if (reqId === state.reqId && epoch === globalPlayEpoch) handlePlayRejection(video, err);
      return;
    }

    if (promise && typeof promise.then === "function") {
      promise.then(
        () => {
          if (activeVideo !== video || state.intent !== "play" || !isVisibleVideo(video)) {
            if (!video.paused) video.pause();
            return;
          }
          if (reqId !== state.reqId || epoch !== globalPlayEpoch) return;
          if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !video.paused && !video.ended) {
            clearStatus(video);
          }
        },
        (err) => {
          if (reqId !== state.reqId || epoch !== globalPlayEpoch || activeVideo !== video || state.intent !== "play" || !isVisibleVideo(video)) {
            return;
          }
          handlePlayRejection(video, err);
        }
      );
    }
  }

  function retryPlay(video) {
    startPlay(video, { forceReload: true, isRetry: true });
  }

  function registerVideo(video) {
    if (videoStates.has(video)) return;
    video.volume = 0.55;

    const stage = ensureStage(video);
    const overlay = ensureOverlay(stage);
    const state = {
      stage,
      overlay,
      reqId: 0,
      intent: "idle",
      mode: "idle",
      waitTimer: 0,
      slowTimer: 0,
      attemptedLoad: false,
      awaitingLoadStart: false,
      resumeTime: 0,
      requestedSrc: getMediaSource(video),
    };
    videoStates.set(video, state);

    video.addEventListener("loadstart", () => {
      state.awaitingLoadStart = false;
    });

    video.addEventListener("loadedmetadata", () => {
      state.awaitingLoadStart = false;
      if (state.resumeTime > 0 && state.intent === "play") {
        const target = state.resumeTime;
        state.resumeTime = 0;
        if (Number.isFinite(video.duration) && target < video.duration - 0.5) {
          try {
            video.currentTime = target;
          } catch {}
        }
      }
    });

    video.addEventListener("play", () => {
      if (video.paused) return;
      if (!isVisibleVideo(video)) {
        stopVideo(video, { clear: true });
        return;
      }
      if (activeVideo === video && state.intent === "play") {
        scheduleWaiting(video);
        return;
      }
      if (hasMediaFailure(video, state) || state.mode === "error") {
        retryPlay(video);
        return;
      }
      state.reqId += 1;
      claimPlayback(video);
      state.intent = "play";
      state.attemptedLoad = true;
      state.requestedSrc = getMediaSource(video);
      renderOverlay(video, "idle", "", false);
      scheduleWaiting(video);
    });

    video.addEventListener("playing", () => {
      state.awaitingLoadStart = false;
      if (activeVideo !== video || state.intent !== "play" || !isVisibleVideo(video)) {
        stopVideo(video, { clear: true });
        return;
      }
      clearStatus(video);
    });

    video.addEventListener("timeupdate", () => {
      if (activeVideo !== video && !video.paused) {
        stopVideo(video, { clear: false });
        return;
      }
      if ((state.mode === "waiting" || state.mode === "slow") && !video.paused && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        clearStatus(video);
      }
    });

    video.addEventListener("waiting", () => {
      if (state.intent === "play" && activeVideo === video && !video.paused) scheduleWaiting(video);
    });

    video.addEventListener("stalled", () => {
      if (state.intent === "play" && activeVideo === video && !video.paused) scheduleWaiting(video);
    });

    video.addEventListener("pause", () => {
      if (!video.paused) return;
      if (state.mode === "error" || hasMediaFailure(video, state)) return;
      if (state.intent !== "play" && state.mode !== "waiting" && state.mode !== "slow") return;
      state.reqId += 1;
      state.intent = "idle";
      clearTimers(state);
      renderOverlay(video, "idle", "", false);
      if (activeVideo === video) activeVideo = null;
    });

    video.addEventListener("ended", () => {
      state.reqId += 1;
      state.intent = "idle";
      clearStatus(video);
      if (activeVideo === video) activeVideo = null;
    });

    const onMediaError = (event) => {
      if (state.awaitingLoadStart) return;
      if (event.target instanceof HTMLSourceElement) {
        if (event.target.getAttribute("src") !== state.requestedSrc) return;
        if (event.target.nextElementSibling?.tagName === "SOURCE") return;
      }
      if (state.intent !== "play") return;
      if (activeVideo && activeVideo !== video) return;
      showFailure(video, "视频加载失败");
    };

    video.addEventListener("error", onMediaError);
    video.querySelectorAll("source").forEach((srcEl) => {
      srcEl.addEventListener("error", onMediaError);
    });
  }

  function observeMobileCollapses() {
    const sections = document.querySelectorAll(
      ".b2b-selection, .b2b-recent--official, .concept-series, .founder-series"
    );
    if (!sections.length || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const section = mutation.target;
        if (section instanceof Element && section.classList.contains("phone-collapsed")) {
          section.querySelectorAll("video").forEach((video) => {
            stopVideo(video, { clear: true });
          });
        }
      }
    });
    sections.forEach((section) => {
      observer.observe(section, { attributes: true, attributeFilter: ["class"] });
    });
  }

  function setupPosterWall() {
    const wall = document.querySelector("[data-founder-poster-wall]");
    if (!wall || wall.childElementCount) return;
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

  function setupFounderSwitcher() {
    const player = document.querySelector("[data-founder-player]");
    const video = player?.querySelector("[data-founder-video]");
    const covers = [...document.querySelectorAll(".founder-cover[data-video-src]")];
    if (!video || !covers.length) return;

    const source = video.querySelector("source");
    if (!source) return;

    covers.forEach((cover) => {
      function select(play) {
        const nextSource = cover.dataset.videoSrc;
        const state = videoStates.get(video);
        const changed = source.getAttribute("src") !== nextSource;

        covers.forEach((item) => {
          const isCurrent = item === cover;
          item.classList.toggle("is-active", isCurrent);
          item.setAttribute("aria-pressed", String(isCurrent));
        });

        if (changed) {
          stopVideo(video, { clear: true });
          source.setAttribute("src", nextSource);
          delete video.dataset.poster;
          video.poster = cover.dataset.videoPoster;
          if (state) state.awaitingLoadStart = true;
          video.load();
        } else if (!play) {
          stopVideo(video, { clear: true });
        }

        if (play) {
          const needsReload = !changed && (hasMediaFailure(video) || state?.mode === "error");
          if (!changed && !needsReload && !video.paused && !video.ended && activeVideo === video) return;
          startPlay(video, { forceReload: needsReload, isRetry: needsReload });
        }
      }

      cover.addEventListener("click", () => select(true));
      cover.addEventListener("cue-film", () => select(false));
    });
  }

  function setupReel() {
    const section = find(".b2b-recent--official");
    const heading = find("#recent-product-factory");
    if (!section || !heading) return;

    const reel = document.createElement("div");
    reel.className = "product-reel";
    reel.innerHTML = `
      <div class="reel-screen"></div>
      <div class="reel-copy">
        <div class="reel-meta"><span></span></div>
        <div aria-live="polite"><h4></h4><p></p></div>
        <div class="reel-covers" role="group" aria-label="选片与播放控制"></div>
      </div>`;
    const bridge = section.querySelector(".b2b-workflow-bridge");
    if (bridge) bridge.before(reel);
    else section.append(reel);
    heading.id = "reel-heading";
    section.setAttribute("aria-labelledby", heading.id);
    reel.id = "recent-product-factory";

    reel.querySelector(".reel-meta").prepend(heading);
    const shots = ["p7-product.webp", "factory-aerial.webp", "breathe.jpg", "e1.webp"];
    const labels = ["P7 空间", "肇庆工厂", "街口到冰湖", "E1 开箱"];
    const times = ["00:15", "00:21", "00:13", "00:27"];
    let activeIndex = 0;

    const films = [...section.querySelectorAll("article")].map((article, i) => {
      const video = article.querySelector("video");
      const title = article.querySelector("h4").firstChild.textContent.trim();
      const note = article.querySelector("p:last-child").textContent;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "播放" + title);
      button.innerHTML = '<img alt="" loading="lazy"><span></span>';
      button.firstChild.src = "../assets/b2b/recent/" + shots[i];
      button.lastChild.textContent = labels[i];
      button.onclick = () => {
        const state = videoStates.get(video);
        const isCurrent = i === activeIndex && !video.hidden;
        if (!isCurrent) {
          show(i, true);
          return;
        }
        if (state?.mode === "error" || hasMediaFailure(video)) {
          startPlay(video, { forceReload: true, isRetry: true });
          return;
        }
        if (video.paused && state?.intent !== "play") {
          show(i, true);
        } else {
          stopVideo(video, { clear: true });
        }
      };
      const updateLabel = () => button.setAttribute("aria-label", (video.paused ? "播放" : "暂停") + title);
      video.addEventListener("play", updateLabel);
      video.addEventListener("pause", updateLabel);
      video.addEventListener("ended", updateLabel);
      video.addEventListener("error", updateLabel);
      reel.querySelector(".reel-covers").append(button);
      video.dataset.poster = button.firstChild.src;
      reel.firstElementChild.append(video);
      const cue = () => {
        show(i, false, { eagerPoster: true });
        video.focus({ preventScroll: true });
      };
      article.addEventListener("cue-film", cue);
      return { title, note, video, button };
    });

    function show(i, play, { eagerPoster = Boolean(play) } = {}) {
      activeIndex = i;
      films.forEach(({ video, button }, n) => {
        if (i !== n) stopVideo(video, { clear: true });
        video.hidden = n !== i;
        button.setAttribute("aria-pressed", String(i === n));
      });
      const { title, note, video } = films[i];
      if (eagerPoster && video.dataset.poster) {
        video.poster = video.dataset.poster;
        delete video.dataset.poster;
      }
      if (!play) stopVideo(video, { clear: true });
      reel.querySelector(".reel-meta span").textContent = times[i];
      reel.querySelector("h4").textContent = title;
      reel.querySelector("p").textContent = note;
      if (play) {
        const state = videoStates.get(video);
        const needsReload = hasMediaFailure(video) || state?.mode === "error";
        startPlay(video, { forceReload: needsReload, isRetry: needsReload });
      }
    }
    show(0, false, { eagerPoster: false });
  }

  function setupPicker() {
    const menu = document.createElement("dialog");
    menu.className = "film-index";
    menu.setAttribute("aria-label", "按作品选片");
    menu.innerHTML =
      '<header><h2>作品目录</h2><button type="button" aria-label="关闭目录">×</button></header><div class="film-columns"><div></div><div></div></div>';
    document.body.append(menu);
    const trigger = find(".choose-film");
    const pause = () => stopAllVideos();
    function open() {
      pause();
      menu.showModal();
    }
    if (trigger) trigger.onclick = open;
    menu.onclick = (e) => {
      if (e.target === menu || e.target.closest("header button")) menu.close();
    };
    const founders = [...document.querySelectorAll(".founder-cover")];
    const sections = [
      ["产品影像", [
        ["红椅 P7 · 导演手稿与成片", "#storyboard", "00:21"],
        ["黑色网布 · 让光沿着结构移动", ".b2b-piece--light", "00:20"],
      ]],
      ["产品与工厂", [
        ["P7 · 放进空间的样子", "#p7-product-title", "00:15"],
        ["21 秒，逛完肇庆工厂", "#factory-nov16-title", "00:21"],
        ["从街口，坐到冰湖边", "#breathe", "00:13"],
        ["E1 Ultra · 剪断、撕开、按下", "#e1", "00:27"],
      ]],
      ["上海 CIFF", [["展会现场与拍摄打法", "#ciff-exhibition", "图文"]]],
      ["AI 创意", [
        ["星舰点火 · 登陆火星", "#concept-films", "00:26"],
        ["P7 万圣夜 · 幽灵来试坐", "#p7-halloween-title", "00:19"],
        ["一椅六景 · 不拘一色", "#scenes-nov10-title", "00:18"],
        ["机位不动 · 十二种坐法", ".poses-feature", "00:21"],
      ]],
      ["创始人 IP", founders.map((cover, i) => [cover.dataset.videoTitle, "#founder-series", ["01:27", "01:37", "01:22", "01:02"][i], cover])],
    ];
    function jump([, selector, , cover]) {
      pause();
      if (menu.open) menu.close();
      if (cover) cover.dispatchEvent(new Event("cue-film"));
      const target = find(selector);
      target.dispatchEvent(new Event("reveal-film", { bubbles: true }));
      const scrollMode = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
      const reel = target.closest(".b2b-recent--official");
      if (reel) {
        reel.querySelector(".product-reel").scrollIntoView({ behavior: scrollMode, block: "center" });
        target.closest("article").dispatchEvent(new Event("cue-film"));
        return;
      }
      const panel = target.closest(".b2b-recent-film") || target;
      const chapter = selector === "#concept-films" || selector === "#founder-series" || selector === "#ciff-exhibition";
      if (!chapter) {
        const rect = panel.getBoundingClientRect();
        const offset = Math.max(100, (innerHeight - rect.height + 94) / 2);
        scrollBy({ top: rect.top - offset, behavior: scrollMode });
      } else panel.scrollIntoView({ behavior: scrollMode });
      const focus = panel.querySelector("video") || panel;
      if (!focus.matches("video,button")) focus.setAttribute("tabindex", "-1");
      focus.focus({ preventScroll: true });
    }
    const columns = menu.querySelectorAll(".film-columns > div");
    sections.forEach(([name, items], i) => {
      const group = document.createElement("section");
      group.innerHTML = `<h3>0${i + 1}　${name}</h3>`;
      items.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        const time = document.createElement("span");
        time.textContent = item[2];
        button.append(item[0], time);
        button.onclick = () => jump(item);
        group.append(button);
      });
      columns[i < 3 ? 0 : 1].append(group);
    });
    const actions = find(".cover-actions button");
    if (actions) actions.onclick = open;
    const links = [sections[0][1][1], sections[2][1][0], sections[3][1][3]];
    [...document.querySelectorAll(".hero-card")].forEach((card, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "查看" + links[i][0]);
      button.onclick = () => jump(links[i]);
      card.append(button);
    });
  }

  function addCues(selector, points) {
    const panel = find(selector);
    if (!panel) return;
    const film = panel.querySelector("video");
    const row = document.createElement("div");
    row.className = "film-cues";
    for (const [time, label] of points) {
      const cue = document.createElement("button");
      cue.type = "button";
      cue.textContent = "00:" + String(time).padStart(2, "0") + " " + label;
      cue.title = "暂停并跳到" + label;
      cue.onclick = () => {
        stopAllVideos();
        if (!film.readyState) {
          film.preload = "auto";
          film.load();
        }
        film.currentTime = time;
      };
      row.append(cue);
    }
    panel.querySelector(".piece-role").after(row);
  }

  function layout() {
    setupReel();
    allVideos = [...document.querySelectorAll(".project-page video")];
    allVideos.forEach(registerVideo);

    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting && video.dataset.poster) {
          video.poster = video.dataset.poster;
          delete video.dataset.poster;
        }
        if (!entry.isIntersecting && document.pictureInPictureElement !== video) {
          const state = videoStates.get(video);
          if (!video.paused || state?.intent === "play") {
            stopVideo(video, { clear: true });
          }
        }
      }
    });
    allVideos.forEach((v) => visibility.observe(v));

    setupPosterWall();
    setupFounderSwitcher();
    observeMobileCollapses();
    setupPicker();
    addCues("#storyboard", [[6, "五星脚"], [10, "面料触感"], [15, "底部结构"]]);
    addCues(".b2b-piece--light", [[4, "网布细节"], [8, "曲面"], [12, "坐垫边缘"]]);
    addCues(".starship-feature", [[3, "发射塔"], [6, "发射"], [18, "火星地表"]]);

    const red = find("#storyboard video");
    red.dataset.poster = "../assets/b2b/red-studio.webp";
    const board = find(".process-proof");
    find("#storyboard .b2b-piece-copy").append(board);
    const sheet = board.querySelector("img");
    const caption = board.querySelector("figcaption");
    const zoom = document.createElement("button");
    zoom.className = "board-zoom";
    zoom.type = "button";
    zoom.setAttribute("aria-label", "放大查看八镜头导演手稿");
    sheet.before(zoom);
    zoom.append(sheet);
    const dialog = document.createElement("dialog");
    dialog.className = "board-dialog";
    dialog.setAttribute("aria-label", "红椅短片导演手稿");
    dialog.innerHTML = '<button type="button" aria-label="关闭手稿">×</button>';
    document.body.append(dialog);
    zoom.onclick = () => {
      stopAllVideos();
      if (!dialog.querySelector("img")) dialog.append(sheet.cloneNode());
      dialog.showModal();
    };
    caption.onclick = () => zoom.click();
    dialog.onclick = (event) => {
      if (event.target === dialog || event.target.tagName === "BUTTON") dialog.close();
      else dialog.classList.toggle("full-size");
    };
    dialog.onclose = () => dialog.classList.remove("full-size");

    const heroMars = find(".starship-video video");
    heroMars.dataset.poster = "../assets/b2b/mars-landscape.webp";
    const mars = find(".starship-feature");
    find(".concept-heading").after(mars);
  }

  layout();
})();
