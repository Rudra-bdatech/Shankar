/**
 * /free-training — plain-JS port of the BDA funnel's:
 *   routes/free-training.tsx, useVimeoWatchTime.ts, TrainingVideoPlayer.tsx, UnlockGateDialog.tsx
 *
 * Training rules (same as the funnel):
 *  - `watched` counts only seconds of natural playback (seeks never count) and drives the unlock.
 *  - `maxWatched` is the furthest point reached by natural playback; seeking past it is refused,
 *    and a "seeked" safety net snaps back if Vimeo's own UI is used.
 *  - Progress is saved in localStorage for RESUME_DAYS. Speed 0.5x–2x is allowed and remembered.
 */
(function () {
  "use strict";
  var F = window.FUNNEL;
  var S = window.SKFunnel;
  var icon = S.icon;
  var root = document.getElementById("sk-free-training");
  if (!root) return;

  // --------------------------------------------------------------- constants

  var MAX_NATURAL_DELTA = 1.5; // max timeupdate gap that still counts as normal playback
  var SEEK_TOLERANCE = 1; // tolerance before the seeked safety net snaps back
  var SAVE_EVERY_SECONDS = 5;
  var MILESTONES = [25, 50, 75];
  var PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
  var RATE_KEY = "sk_training_speed";
  var KEY_SEEK_SECONDS = 10;
  var STORAGE_KEY = "sk_training_progress_" + F.VIMEO_VIDEO_ID;

  var unlockMinutes = Math.max(1, Math.round(F.UNLOCK_SECONDS / 60));
  var unlockLabel = F.UNLOCK_SECONDS < 60 ? F.UNLOCK_SECONDS + " sec" : unlockMinutes + " min";

  /** mm:ss countdown, rounded up (used for "time left"). */
  function formatCountdown(total) {
    var s = Math.max(0, Math.ceil(total));
    var m = Math.floor(s / 60);
    return String(m).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  /** Player clock, rounded down, with hours when needed. */
  function formatClock(total) {
    var s = Math.max(0, Math.floor(total));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var ss = String(s % 60).padStart(2, "0");
    return h ? h + ":" + String(m).padStart(2, "0") + ":" + ss : String(m).padStart(2, "0") + ":" + ss;
  }

  // ------------------------------------------------------------------ storage

  function loadRate() {
    try {
      var r = Number(window.localStorage.getItem(RATE_KEY));
      return PLAYBACK_RATES.indexOf(r) >= 0 ? r : 1;
    } catch (e) {
      return 1;
    }
  }
  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d.ts || Date.now() - d.ts > F.RESUME_DAYS * 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      var position = d.position || 0;
      return {
        watched: d.watched || 0,
        maxWatched: Math.max(d.maxWatched || 0, position),
        position: position,
        ts: d.ts,
        unlocked: d.unlocked,
        milestones: d.milestones || [],
      };
    } catch (e) {
      return null;
    }
  }
  function saveProgress(p) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (e) {
      /* storage blocked — progress just won't persist */
    }
  }

  // -------------------------------------------------------------------- state

  var st = {
    watched: 0,
    maxWatched: 0,
    currentTime: 0,
    duration: 0,
    playing: false,
    muted: false,
    playbackRate: 1,
    speedSupported: true,
    started: false,
    ready: false,
    error: null,
    needsDirectTap: false,
    isFullscreen: false,
    gateOpen: false,
    ctaVisible: true,
    speedOpen: false,
    hover: null, // { x, time }
    dragTime: null,
  };
  var progress = { watched: 0, maxWatched: 0, position: 0, ts: Date.now(), milestones: [] };
  var lastSeconds = null; // baseline for natural playback; reset on every seek
  var lastSavedWatched = 0;
  var playTracked = false;
  var player = null;

  function unlocked() {
    return st.watched >= F.UNLOCK_SECONDS;
  }

  // ------------------------------------------------------------------- markup

  root.innerHTML =
    '<section class="sk-hero">' +
    '<div class="sk-wrap-5xl">' +
    '<div id="sk-inapp"></div>' +
    '<ol class="sk-steps" id="sk-steps" aria-label="Your progress"></ol>' +
    '<div class="sk-head">' +
    '<h1 class="sk-h1">' + S.esc(F.TRAINING_HEADLINE) + "</h1>" +
    '<p class="sk-sub">' + S.esc(F.TRAINING_SUBHEADLINE) + "</p>" +
    "</div>" +
    // Video
    '<div class="sk-video-frame">' +
    '<div class="sk-player" id="sk-player">' +
    '<div class="sk-stage">' +
    '<div class="sk-mount" id="sk-mount"></div>' +
    '<button type="button" class="sk-catch" id="sk-catch" tabindex="-1" aria-label="Play" hidden></button>' +
    '<button type="button" class="sk-start" id="sk-start" aria-label="Play training" hidden>' +
    '<span class="sk-start-btn">' + icon("play", "sk-fill") + "</span></button>" +
    '<div class="sk-spinner-wrap" id="sk-spinner"><span class="sk-spinner"></span></div>' +
    '<p class="sk-tap" id="sk-tap" hidden>Tap the video to start</p>' +
    "</div>" +
    '<div class="sk-controls" id="sk-controls" hidden>' +
    '<button type="button" class="sk-ctrl" id="sk-play" aria-label="Play"></button>' +
    '<div class="sk-seek" id="sk-seek" role="slider" aria-label="Video progress" tabindex="-1">' +
    '<div class="sk-seek-track"><div class="sk-seek-fill" id="sk-seek-fill"></div></div>' +
    '<div class="sk-seek-head" id="sk-seek-head"></div>' +
    '<div class="sk-seek-tip" id="sk-seek-tip" hidden></div>' +
    '<span class="sk-seek-ban" id="sk-seek-ban" hidden>' + icon("ban", "", { strokeWidth: 2.5 }) + "</span>" +
    "</div>" +
    '<span class="sk-time" id="sk-time"></span>' +
    '<button type="button" class="sk-ctrl" id="sk-mute" aria-label="Mute"></button>' +
    '<div class="sk-speed" id="sk-speed">' +
    '<button type="button" class="sk-speed-btn" id="sk-speed-btn" aria-haspopup="menu" aria-expanded="false"></button>' +
    '<div class="sk-speed-menu" id="sk-speed-menu" role="menu" aria-label="Playback speed" hidden></div>' +
    "</div>" +
    '<button type="button" class="sk-ctrl" id="sk-fs" aria-label="Fullscreen"></button>' +
    "</div>" +
    "</div>" +
    "</div>" +
    '<p class="sk-error" id="sk-error" hidden></p>' +
    // Unlock status + CTA
    '<div class="sk-cta-card" id="sk-cta-card">' +
    '<div id="sk-cta-status"></div>' +
    '<div class="sk-cta-actions" id="sk-cta-actions"></div>' +
    "</div>" +
    "</div>" +
    "</section>" +
    '<section class="sk-trusted" id="sk-trusted"></section>';

  var $ = function (id) { return document.getElementById(id); };
  var mount = $("sk-mount");
  var wrapper = $("sk-player");
  var seekEl = $("sk-seek");

  S.mountInAppNotice($("sk-inapp"));
  S.renderTrustedBy($("sk-trusted"));

  // Sticky bottom CTA (shown after unlock while the main CTA is off-screen).
  var sticky = S.el(
    '<div class="sk-sticky" id="sk-sticky" aria-hidden="true">' +
      '<div class="sk-sticky-inner"><p class="sk-sticky-text">Your free strategy call is unlocked</p>' +
      '<a class="sk-btn sk-btn-primary sk-btn-sm" data-placement="sticky" href="#">Book my call' + icon("arrow-right") + "</a></div></div>"
  );
  document.body.appendChild(sticky);

  // Unlock gate dialog.
  var gate = S.el(
    '<div class="sk-gate" id="sk-gate" hidden>' +
      '<div class="sk-gate-panel" role="dialog" aria-modal="true" aria-labelledby="sk-gate-title" aria-describedby="sk-gate-desc">' +
      '<span class="sk-gate-handle" aria-hidden="true"></span>' +
      '<button type="button" class="sk-gate-close" aria-label="Close">' + icon("x") + "</button>" +
      '<span class="sk-gate-lock">' + icon("lock") + "</span>" +
      '<h2 class="sk-gate-title" id="sk-gate-title">Watch for ' + unlockLabel + " to unlock booking</h2>" +
      '<p class="sk-gate-desc" id="sk-gate-desc">Watch the training video for ' + unlockLabel +
      " and the Book my call button will unlock on its own.</p>" +
      '<div class="sk-gate-progress"><div class="sk-gate-row"><p class="sk-gate-label">Time left to unlock</p>' +
      '<p class="sk-gate-time" id="sk-gate-time" aria-live="polite"></p></div>' +
      '<div class="sk-bar"><div class="sk-bar-fill" id="sk-gate-bar"></div></div></div>' +
      '<button type="button" class="sk-btn sk-btn-primary sk-btn-block sk-gate-play" id="sk-gate-play">Continue watching</button>' +
      "</div></div>"
  );
  document.body.appendChild(gate);

  // ------------------------------------------------------------------- render

  var steps = $("sk-steps");
  var lastUnlockedRender = null;

  function bookingHref() {
    return S.withAttribution(F.BOOKING_URL);
  }

  function renderCta() {
    var u = unlocked();
    var remaining = Math.max(0, F.UNLOCK_SECONDS - st.watched);
    var pct = Math.min(100, (st.watched / F.UNLOCK_SECONDS) * 100);

    if (u !== lastUnlockedRender) {
      lastUnlockedRender = u;
      S.renderSteps(steps, [
        { label: "Registered", state: "done" },
        { label: "Watch training", state: u ? "done" : "active" },
        { label: "Book call", state: u ? "active" : "locked" },
      ]);
      $("sk-cta-status").innerHTML = u
        ? '<div class="sk-unlocked">' + icon("calendar-check") + "Unlocked — pick a time for your free call</div>"
        : '<div class="sk-lockrow">' +
          '<span class="sk-lock-tile">' + icon("lock") + "</span>" +
          '<div class="sk-lock-main"><div class="sk-lock-top">' +
          '<p class="sk-lock-title">' + icon("lock", "sk-lock-inline") + "<span>Unlocks after " + unlockLabel + " of watching</span></p>" +
          '<p class="sk-timer sk-timer-sm" id="sk-timer-sm" aria-live="polite"></p></div>' +
          '<div class="sk-bar"><div class="sk-bar-fill" id="sk-bar"></div></div></div>' +
          '<div class="sk-timer-lg-wrap"><p class="sk-timer sk-timer-lg" id="sk-timer-lg" aria-live="polite"></p>' +
          '<p class="sk-timer-cap">remaining</p></div></div>';
      $("sk-cta-actions").innerHTML = u
        ? '<a class="sk-btn sk-btn-primary sk-btn-lg sk-btn-grow" data-placement="main" href="' + S.esc(bookingHref()) + '">Book my call' +
          icon("arrow-right", "sk-arrow") + "</a>" +
          '<p class="sk-cta-note">The call is free, with no obligation.</p>'
        : '<button type="button" class="sk-btn sk-btn-locked sk-btn-lg" id="sk-locked-btn" aria-disabled="true" aria-haspopup="dialog">' +
          icon("lock") + "Watch " + unlockLabel + " to unlock</button>" +
          '<p class="sk-cta-note">Keep watching. This unlocks on its own. The call is free, with no obligation.</p>';
      if (u && st.gateOpen) closeGate(); // close the popup if the video unlocks while it is open
    }

    if (!u) {
      var clock = formatCountdown(remaining);
      $("sk-timer-sm").textContent = clock;
      $("sk-timer-lg").textContent = clock;
      $("sk-bar").style.width = pct + "%";
    }
    $("sk-gate-time").textContent = formatCountdown(remaining);
    $("sk-gate-bar").style.width = pct + "%";

    var showSticky = u && !st.ctaVisible;
    sticky.classList.toggle("is-shown", showSticky);
    sticky.setAttribute("aria-hidden", String(!showSticky));
  }

  function renderPlayer() {
    var showStart = st.ready && !st.started && !st.needsDirectTap;
    $("sk-start").hidden = !showStart;
    $("sk-catch").hidden = !st.started;
    $("sk-catch").setAttribute("aria-label", st.playing ? "Pause" : "Play");
    $("sk-spinner").hidden = st.ready || !!st.error;
    $("sk-tap").hidden = !(st.needsDirectTap && !st.started);
    $("sk-error").hidden = !st.error;
    $("sk-error").textContent = st.error || "";
    wrapper.classList.toggle("is-fullscreen", st.isFullscreen);

    var controls = $("sk-controls");
    controls.hidden = !st.started;
    if (!st.started) return;

    var playBtn = $("sk-play");
    playBtn.innerHTML = st.playing ? icon("pause", "sk-fill") : icon("play", "sk-fill sk-play-nudge");
    playBtn.setAttribute("aria-label", st.playing ? "Pause" : "Play");
    playBtn.disabled = !st.ready;

    $("sk-time").innerHTML = formatClock(st.currentTime) + '<span class="sk-time-sep"> / </span>' + formatClock(st.duration);

    var muteBtn = $("sk-mute");
    muteBtn.innerHTML = st.muted ? icon("volume-x") : icon("volume-2");
    muteBtn.setAttribute("aria-label", st.muted ? "Unmute" : "Mute");
    muteBtn.disabled = !st.ready;

    var fsBtn = $("sk-fs");
    fsBtn.innerHTML = st.isFullscreen ? icon("minimize") : icon("maximize");
    fsBtn.setAttribute("aria-label", st.isFullscreen ? "Exit fullscreen" : "Fullscreen");
    fsBtn.disabled = !st.ready;

    // Speed menu
    var speed = $("sk-speed");
    speed.hidden = !st.speedSupported;
    var sb = $("sk-speed-btn");
    sb.innerHTML = icon("gauge") + (st.playbackRate !== 1 ? '<span class="sk-speed-val">' + st.playbackRate + "x</span>" : "");
    sb.setAttribute("aria-label", "Playback speed " + st.playbackRate + "x");
    sb.setAttribute("aria-expanded", String(st.speedOpen));
    sb.classList.toggle("is-open", st.speedOpen);
    sb.disabled = !st.ready;
    var menu = $("sk-speed-menu");
    menu.hidden = !st.speedOpen;
    if (st.speedOpen) {
      menu.innerHTML = PLAYBACK_RATES.slice()
        .reverse()
        .map(function (r) {
          var active = r === st.playbackRate;
          return (
            '<button type="button" role="menuitemradio" aria-checked="' + active + '" data-rate="' + r + '" class="sk-speed-item' +
            (active ? " is-active" : "") + '">' + icon("check", active ? "" : "sk-invisible") + (r === 1 ? "1x (Normal)" : r + "x") + "</button>"
          );
        })
        .join("");
    }

    renderSeek();
  }

  function pctOf(t) {
    return st.duration > 0 ? Math.min(100, (t / st.duration) * 100) : 0;
  }
  function isAllowed(t) {
    return t <= st.maxWatched + 0.25; // small tolerance at the edge of the watched fill
  }

  function renderSeek() {
    var enabled = st.ready && st.duration > 0;
    var shown = st.dragTime !== null ? st.dragTime : st.currentTime;
    seekEl.classList.toggle("is-disabled", !enabled);
    seekEl.classList.toggle("is-dragging", st.dragTime !== null);
    seekEl.setAttribute("aria-valuemin", "0");
    seekEl.setAttribute("aria-valuemax", String(Math.round(st.duration)));
    seekEl.setAttribute("aria-valuenow", String(Math.round(shown)));
    seekEl.setAttribute(
      "aria-valuetext",
      formatClock(shown) + " of " + formatClock(st.duration) + ". Watched up to " + formatClock(st.maxWatched) + "."
    );
    $("sk-seek-fill").style.width = pctOf(st.maxWatched) + "%";
    $("sk-seek-head").style.left = pctOf(shown) + "%";

    var hover = st.hover;
    var hoverAllowed = hover ? isAllowed(hover.time) : true;
    seekEl.style.cursor = !enabled ? "default" : hover && !hoverAllowed ? "not-allowed" : "pointer";

    var tip = $("sk-seek-tip");
    var ban = $("sk-seek-ban");
    if (hover && enabled) {
      var w = seekEl.clientWidth;
      tip.hidden = false;
      tip.style.left = Math.min(Math.max(hover.x, 22), Math.max(w - 22, 22)) + "px";
      var locked = !hoverAllowed && st.dragTime === null;
      tip.innerHTML =
        formatClock(st.dragTime !== null ? st.dragTime : hover.time) +
        (locked ? '<span class="sk-seek-tip-lock">Not watched yet</span>' : "");
      ban.hidden = !locked;
      ban.style.left = hover.x + "px";
    } else {
      tip.hidden = true;
      ban.hidden = true;
    }
  }

  function render() {
    renderPlayer();
    renderCta();
  }

  // ------------------------------------------------------------------- player

  function persist() {
    progress.ts = Date.now();
    saveProgress(progress);
    lastSavedWatched = progress.watched;
  }

  function checkThresholds() {
    var p = progress;
    if (!p.unlocked && p.watched >= F.UNLOCK_SECONDS) {
      p.unlocked = true;
      S.trackEvent("booking_unlocked", { video_id: F.VIMEO_VIDEO_ID, watched_seconds: Math.round(p.watched) });
      persist();
    }
    if (st.duration > 0) {
      var pct = (p.watched / st.duration) * 100;
      MILESTONES.forEach(function (m) {
        if (pct >= m && p.milestones.indexOf(m) < 0) {
          p.milestones = p.milestones.concat([m]);
          S.trackEvent("training_progress_" + m, { video_id: F.VIMEO_VIDEO_ID });
          persist();
        }
      });
    }
  }

  function initPlayer() {
    var saved = loadProgress();
    if (saved) {
      progress = saved;
      lastSavedWatched = saved.watched;
      st.watched = saved.watched;
      st.maxWatched = saved.maxWatched;
      st.currentTime = saved.position;
    }
    render();

    if (!F.VIMEO_VIDEO_ID) return;
    if (!window.Vimeo || !window.Vimeo.Player) {
      st.error = "The video couldn't load. Please refresh the page.";
      render();
      return;
    }

    var opts = {
      controls: false, // needs a paid Vimeo plan; ignored otherwise (safety net below still applies)
      keyboard: false,
      speed: true,
      pip: false,
      playsinline: true,
      dnt: true,
      title: false,
      byline: false,
      portrait: false,
    };
    if (F.VIMEO_HASH) opts.url = "https://vimeo.com/" + F.VIMEO_VIDEO_ID + "/" + F.VIMEO_HASH;
    else opts.id = Number(F.VIMEO_VIDEO_ID);

    try {
      player = new window.Vimeo.Player(mount, opts);
    } catch (e) {
      console.error("Vimeo player failed to load", e);
      st.error = "The video couldn't load. Please refresh the page.";
      render();
      return;
    }

    player.on("timeupdate", function (data) {
      if (data.duration) st.duration = data.duration;
      var p = progress;
      if (lastSeconds !== null) {
        var delta = data.seconds - lastSeconds;
        if (delta > 0 && delta <= MAX_NATURAL_DELTA) {
          p.watched += delta;
          st.watched = p.watched;
          // Only extend the frontier when playing on from inside the watched region.
          if (data.seconds > p.maxWatched && lastSeconds <= p.maxWatched + MAX_NATURAL_DELTA) {
            p.maxWatched = data.seconds;
            st.maxWatched = data.seconds;
          }
          checkThresholds();
        }
      }
      lastSeconds = data.seconds;
      p.position = data.seconds;
      st.currentTime = data.seconds;
      if (p.watched - lastSavedWatched >= SAVE_EVERY_SECONDS) persist();
      render();
    });

    player.on("seeking", function (data) {
      lastSeconds = data.seconds;
    });
    player.on("seeked", function (data) {
      var p = progress;
      // Safety net: any seek past the watched frontier is pulled back to maxWatched.
      if (data.seconds > p.maxWatched + SEEK_TOLERANCE) {
        lastSeconds = p.maxWatched;
        st.currentTime = p.maxWatched;
        player.setCurrentTime(p.maxWatched).catch(function () {});
        render();
        return;
      }
      lastSeconds = data.seconds;
      p.position = data.seconds;
      st.currentTime = data.seconds;
      render();
    });

    player.on("playbackratechange", function (data) {
      if (PLAYBACK_RATES.indexOf(data.playbackRate) >= 0) {
        st.playbackRate = data.playbackRate;
        render();
      } else {
        player.setPlaybackRate(1).catch(function () {});
      }
    });
    player.on("volumechange", function () {
      player.getMuted().then(function (m) { st.muted = m; render(); }).catch(function () {});
    });

    player.on("play", function () {
      st.playing = true;
      st.started = true;
      if (!playTracked) {
        playTracked = true;
        S.trackEvent("training_play", { video_id: F.VIMEO_VIDEO_ID });
      }
      render();
    });
    player.on("pause", function () {
      st.playing = false;
      persist();
      render();
    });
    player.on("ended", function () {
      st.playing = false;
      progress.position = 0;
      persist();
      render();
    });

    player
      .ready()
      .then(function () {
        return player.getDuration().catch(function () { return 0; });
      })
      .then(function (d) {
        st.duration = d;
        return player.getMuted().catch(function () { return false; });
      })
      .then(function (m) {
        st.muted = m;
        var savedRate = loadRate();
        return player.setPlaybackRate(savedRate).then(
          function () { st.playbackRate = savedRate; },
          function () { st.speedSupported = false; }
        );
      })
      .then(function () {
        var resumeAt = progress.position;
        if (resumeAt > 5 && (!st.duration || resumeAt < st.duration - 5)) {
          lastSeconds = resumeAt;
          return player.setCurrentTime(resumeAt).catch(function () {});
        }
      })
      .then(function () {
        st.ready = true;
        checkThresholds();
        render();
      })
      .catch(function (e) {
        console.error("Vimeo player failed to load", e);
        st.error = "The video couldn't load. Please refresh the page.";
        render();
      });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") persist();
    });
    window.addEventListener("pagehide", persist);
  }

  // ----------------------------------------------------------------- controls

  function play() {
    if (!player) return Promise.resolve(false);
    return player.play().then(
      function () { return true; },
      function () { return false; } // e.g. browser blocked play without a direct gesture in the iframe
    );
  }

  function togglePlay() {
    if (!player) return;
    player.getPaused().catch(function () { return true; }).then(function (paused) {
      if (paused) play();
      else player.pause().catch(function () {});
    });
  }

  /** Seek, clamped to [0, maxWatched]. */
  function seek(seconds) {
    if (!player) return 0;
    var target = Math.max(0, Math.min(seconds, progress.maxWatched));
    lastSeconds = target;
    progress.position = target;
    st.currentTime = target;
    player.setCurrentTime(target).catch(function () {});
    render();
    return target;
  }

  function toggleMute() {
    if (!player) return;
    player.getMuted().catch(function () { return false; }).then(function (m) {
      var next = !m;
      player.setMuted(next).catch(function () {});
      st.muted = next;
      render();
    });
  }

  function setPlaybackRate(rate) {
    if (!player || PLAYBACK_RATES.indexOf(rate) < 0) return;
    player.setPlaybackRate(rate).then(
      function () {
        st.playbackRate = rate;
        try {
          window.localStorage.setItem(RATE_KEY, String(rate));
        } catch (e) {
          /* ignore */
        }
        render();
      },
      function () {
        st.speedSupported = false;
        render();
      }
    );
  }

  // Fullscreen: the wrapper (video + our control bar) goes fullscreen; iPhone falls back to Vimeo's own.
  function toggleFullscreen() {
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      return;
    }
    var nativeFs = function () {
      if (player) player.requestFullscreen().catch(function () {});
    };
    if (wrapper.requestFullscreen) wrapper.requestFullscreen().catch(nativeFs);
    else if (wrapper.webkitRequestFullscreen) wrapper.webkitRequestFullscreen();
    else nativeFs();
  }
  function onFsChange() {
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    st.isFullscreen = !!fsEl && fsEl === wrapper;
    render();
  }
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  $("sk-start").addEventListener("click", function () {
    play().then(function (ok) {
      if (!ok) {
        st.needsDirectTap = true; // let taps reach Vimeo (iOS)
        render();
      }
    });
  });
  $("sk-catch").addEventListener("click", togglePlay);
  $("sk-catch").addEventListener("dblclick", toggleFullscreen);
  $("sk-play").addEventListener("click", togglePlay);
  $("sk-mute").addEventListener("click", toggleMute);
  $("sk-fs").addEventListener("click", toggleFullscreen);

  $("sk-speed-btn").addEventListener("click", function () {
    st.speedOpen = !st.speedOpen;
    render();
  });
  $("sk-speed-menu").addEventListener("click", function (e) {
    var item = e.target.closest("[data-rate]");
    if (!item) return;
    setPlaybackRate(Number(item.getAttribute("data-rate")));
    st.speedOpen = false;
    render();
  });
  document.addEventListener("pointerdown", function (e) {
    if (st.speedOpen && !$("sk-speed").contains(e.target)) {
      st.speedOpen = false;
      render();
    }
  });

  // Keyboard: Space toggles, ← rewinds, → forwards only within the watched part.
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (st.speedOpen) {
        st.speedOpen = false;
        render();
      }
      if (st.gateOpen) closeGate();
      return;
    }
    if (st.gateOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var target = e.target;
    var inPlayer = !!target && wrapper.contains(target);
    var onPage = !target || target === document.body;
    if (!inPlayer && !onPage) return;
    if (e.key === " " || e.key === "Spacebar") {
      if (target && target.closest && target.closest("button, a")) return;
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seek(st.currentTime - KEY_SEEK_SECONDS);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (st.currentTime < st.maxWatched) seek(Math.min(st.currentTime + KEY_SEEK_SECONDS, st.maxWatched));
    }
  });

  // ------------------------------------------------------------------ seekbar

  var dragging = false;
  function pointToTime(clientX) {
    var rect = seekEl.getBoundingClientRect();
    var x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
    return { x: x, time: rect.width ? (x / rect.width) * st.duration : 0 };
  }
  function seekEnabled() {
    return st.ready && st.duration > 0;
  }
  seekEl.addEventListener("pointerdown", function (e) {
    if (!seekEnabled() || (e.pointerType === "mouse" && e.button !== 0)) return;
    var p = pointToTime(e.clientX);
    st.hover = p;
    if (!isAllowed(p.time)) {
      renderSeek();
      return; // locked region: do nothing
    }
    e.preventDefault();
    dragging = true;
    seekEl.setPointerCapture(e.pointerId);
    st.dragTime = Math.min(p.time, st.maxWatched);
    renderSeek();
  });
  seekEl.addEventListener("pointermove", function (e) {
    if (!seekEnabled()) return;
    var p = pointToTime(e.clientX);
    st.hover = p;
    if (dragging) st.dragTime = Math.min(p.time, st.maxWatched); // clamp drag to frontier
    renderSeek();
  });
  function endDrag(e, commit) {
    if (!dragging) return;
    dragging = false;
    if (seekEl.hasPointerCapture(e.pointerId)) seekEl.releasePointerCapture(e.pointerId);
    var t = st.dragTime;
    st.dragTime = null;
    if (e.pointerType !== "mouse") st.hover = null;
    if (commit && t !== null) seek(t);
    else renderSeek();
  }
  seekEl.addEventListener("pointerup", function (e) { endDrag(e, true); });
  seekEl.addEventListener("pointercancel", function (e) { endDrag(e, false); });
  seekEl.addEventListener("pointerleave", function () {
    if (!dragging) {
      st.hover = null;
      renderSeek();
    }
  });

  // ---------------------------------------------------------------- booking

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-placement]");
    if (!a) return;
    a.href = bookingHref(); // build at click time so the latest attribution is included
    S.trackEvent("book_click", { placement: a.getAttribute("data-placement"), watched_seconds: Math.round(st.watched) });
  });

  // Sticky CTA: only after unlock, while the main CTA is off-screen.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      function (entries) {
        st.ctaVisible = entries[0].isIntersecting;
        renderCta();
      },
      { threshold: 0 }
    ).observe($("sk-cta-card"));
  }

  // -------------------------------------------------------------- gate dialog

  var gatePanel = gate.querySelector(".sk-gate-panel");
  var prevFocus = null;
  var prevOverflow = "";
  var mobileMq = window.matchMedia("(max-width: 767px)");

  function openGate() {
    st.gateOpen = true;
    S.trackEvent("locked_cta_click", { watched_seconds: Math.round(st.watched) });
    prevFocus = document.activeElement;
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    gate.hidden = false;
    gatePanel.style.transform = "";
    gate.classList.toggle("is-sheet", mobileMq.matches);
    void gate.offsetWidth; // apply the closed state first so the open transition runs
    gate.classList.add("is-open");
    $("sk-gate-play").focus({ preventScroll: true });
    renderCta();
  }

  function closeGate() {
    if (!st.gateOpen) return;
    st.gateOpen = false;
    gate.classList.remove("is-open");
    document.body.style.overflow = prevOverflow;
    var done = function () {
      if (!st.gateOpen) gate.hidden = true;
    };
    setTimeout(done, 300);
    if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
  }

  root.addEventListener("click", function (e) {
    if (e.target.closest("#sk-locked-btn")) openGate();
  });
  gate.addEventListener("click", function (e) {
    if (e.target === gate) closeGate();
  });
  gate.querySelector(".sk-gate-close").addEventListener("click", closeGate);
  $("sk-gate-play").addEventListener("click", function () {
    if (!st.playing) play(); // from the click, so the browser treats play() as user-initiated
    closeGate();
    // Delay scroll until after the dialog's overflow cleanup runs.
    setTimeout(function () {
      wrapper.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  });

  // Mobile bottom sheet: swipe down to close.
  (function () {
    var startY = 0;
    var lastY = 0;
    var lastT = 0;
    var velocity = 0;
    var active = false;
    gatePanel.addEventListener("pointerdown", function (e) {
      if (!gate.classList.contains("is-sheet") || e.target.closest("button")) return;
      active = true;
      startY = lastY = e.clientY;
      lastT = e.timeStamp;
      velocity = 0;
      gatePanel.setPointerCapture(e.pointerId);
      gatePanel.style.transition = "none";
    });
    gatePanel.addEventListener("pointermove", function (e) {
      if (!active) return;
      var dy = e.clientY - startY;
      var dt = e.timeStamp - lastT;
      if (dt > 0) velocity = ((e.clientY - lastY) / dt) * 1000;
      lastY = e.clientY;
      lastT = e.timeStamp;
      // Elastic only downwards (0.6), none upwards.
      gatePanel.style.transform = "translateY(" + Math.max(0, dy * 0.6) + "px)";
    });
    function end(e) {
      if (!active) return;
      active = false;
      gatePanel.style.transition = "";
      var dy = e.clientY - startY;
      if (dy > 100 || velocity > 500) closeGate();
      gatePanel.style.transform = "";
    }
    gatePanel.addEventListener("pointerup", end);
    gatePanel.addEventListener("pointercancel", end);
  })();

  // --------------------------------------------------------------------- go

  initPlayer();
})();
