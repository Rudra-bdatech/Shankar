/**
 * /free-training — React port of the BDA funnel's training page, video player and unlock gate.
 *
 * Training rules:
 *  - `watched` counts only seconds of natural playback (seeks never count) and drives the unlock.
 *  - `maxWatched` is the furthest point reached by natural playback; seeking past it is refused,
 *    and a "seeked" safety net snaps back if Vimeo's own UI is used.
 *  - Progress is saved in localStorage for RESUME_DAYS. Speed 0.5x–2x is allowed and remembered.
 *
 * Everything that touches the browser runs in effects, so the page prerenders to full HTML.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Ban,
  CalendarCheck,
  Check,
  Gauge,
  Lock,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { FUNNEL as F } from "./config.js";
import { initFunnelPage, trackEvent, withAttribution } from "./lib.js";
import { Ic, InAppNotice, Steps, TrustedBy, WhatsAppFloat } from "./parts.jsx";

const MAX_NATURAL_DELTA = 1.5; // max timeupdate gap that still counts as normal playback
const SEEK_TOLERANCE = 1; // tolerance before the seeked safety net snaps back
const SAVE_EVERY_SECONDS = 5;
const MILESTONES = [25, 50, 75];
const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const RATE_KEY = "sk_training_speed";
const KEY_SEEK_SECONDS = 10;
const STORAGE_KEY = "sk_training_progress_" + F.VIMEO_VIDEO_ID;
const LOAD_ERROR = "The video couldn't load. Please refresh the page.";

const unlockMinutes = Math.max(1, Math.round(F.UNLOCK_SECONDS / 60));
const unlockLabel = F.UNLOCK_SECONDS < 60 ? F.UNLOCK_SECONDS + " sec" : unlockMinutes + " min";

/** mm:ss countdown, rounded up (used for "time left"). */
function formatCountdown(total) {
  const s = Math.max(0, Math.ceil(total));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
/** Player clock, rounded down, with hours when needed. */
function formatClock(total) {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
}

function loadRate() {
  try {
    const r = Number(window.localStorage.getItem(RATE_KEY));
    return PLAYBACK_RATES.includes(r) ? r : 1;
  } catch {
    return 1;
  }
}
function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d.ts || Date.now() - d.ts > F.RESUME_DAYS * 24 * 60 * 60 * 1000) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    const position = d.position || 0;
    return {
      watched: d.watched || 0,
      maxWatched: Math.max(d.maxWatched || 0, position),
      position,
      ts: d.ts,
      unlocked: d.unlocked,
      milestones: d.milestones || [],
    };
  } catch {
    return null;
  }
}
function saveProgress(p) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* storage blocked — progress just won't persist */
  }
}

const INITIAL = {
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
};

export default function FreeTraining() {
  const [st, setSt] = useState(INITIAL);
  const set = useCallback((patch) => setSt((s) => ({ ...s, ...patch })), []);
  const stRef = useRef(st);
  stRef.current = st;

  const [gateOpen, setGateOpen] = useState(false);
  const [ctaVisible, setCtaVisible] = useState(true);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [hover, setHover] = useState(null); // { x, time }
  const [dragTime, setDragTime] = useState(null);

  const mountRef = useRef(null);
  const wrapperRef = useRef(null);
  const seekRef = useRef(null);
  const speedRef = useRef(null);
  const ctaRef = useRef(null);
  const playerRef = useRef(null);
  const progressRef = useRef({ watched: 0, maxWatched: 0, position: 0, ts: Date.now(), milestones: [] });
  const lastSecondsRef = useRef(null); // baseline for natural playback; reset on every seek
  const lastSavedRef = useRef(0);
  const playTrackedRef = useRef(false);
  const draggingRef = useRef(false);

  const unlocked = st.watched >= F.UNLOCK_SECONDS;
  const remaining = Math.max(0, F.UNLOCK_SECONDS - st.watched);
  const pct = Math.min(100, (st.watched / F.UNLOCK_SECONDS) * 100);

  const persist = useCallback(() => {
    progressRef.current.ts = Date.now();
    saveProgress(progressRef.current);
    lastSavedRef.current = progressRef.current.watched;
  }, []);

  // ------------------------------------------------------------------ player

  useEffect(() => {
    initFunnelPage();

    const saved = loadProgress();
    if (saved) {
      progressRef.current = saved;
      lastSavedRef.current = saved.watched;
      set({ watched: saved.watched, maxWatched: saved.maxWatched, currentTime: saved.position });
    }
    if (!F.VIMEO_VIDEO_ID) return undefined;

    let cancelled = false;
    let player = null;
    let duration = 0;

    const checkThresholds = () => {
      const p = progressRef.current;
      if (!p.unlocked && p.watched >= F.UNLOCK_SECONDS) {
        p.unlocked = true;
        trackEvent("booking_unlocked", { video_id: F.VIMEO_VIDEO_ID, watched_seconds: Math.round(p.watched) });
        persist();
      }
      if (duration > 0) {
        const watchedPct = (p.watched / duration) * 100;
        for (const m of MILESTONES) {
          if (watchedPct >= m && !p.milestones.includes(m)) {
            p.milestones = [...p.milestones, m];
            trackEvent("training_progress_" + m, { video_id: F.VIMEO_VIDEO_ID });
            persist();
          }
        }
      }
    };

    const onHide = () => document.visibilityState === "hidden" && persist();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", persist);

    import("@vimeo/player")
      .then(({ default: Player }) => {
        if (cancelled) return;
        const opts = {
          controls: false, // needs a paid Vimeo plan; ignored otherwise (the safety net below still applies)
          keyboard: false,
          speed: true,
          pip: false,
          playsinline: true,
          dnt: true,
          title: false,
          byline: false,
          portrait: false,
        };
        if (F.VIMEO_HASH) opts.url = `https://vimeo.com/${F.VIMEO_VIDEO_ID}/${F.VIMEO_HASH}`;
        else opts.id = Number(F.VIMEO_VIDEO_ID);

        player = new Player(mountRef.current, opts);
        playerRef.current = player;

        player.on("timeupdate", (data) => {
          if (data.duration) duration = data.duration;
          const p = progressRef.current;
          const patch = {};
          const last = lastSecondsRef.current;
          if (last !== null) {
            const delta = data.seconds - last;
            if (delta > 0 && delta <= MAX_NATURAL_DELTA) {
              p.watched += delta;
              patch.watched = p.watched;
              // Only extend the frontier when playing on from inside the watched region.
              if (data.seconds > p.maxWatched && last <= p.maxWatched + MAX_NATURAL_DELTA) {
                p.maxWatched = data.seconds;
                patch.maxWatched = data.seconds;
              }
              checkThresholds();
            }
          }
          lastSecondsRef.current = data.seconds;
          p.position = data.seconds;
          if (p.watched - lastSavedRef.current >= SAVE_EVERY_SECONDS) persist();
          set({ ...patch, currentTime: data.seconds, duration: duration || stRef.current.duration });
        });

        player.on("seeking", (data) => {
          lastSecondsRef.current = data.seconds;
        });
        player.on("seeked", (data) => {
          const p = progressRef.current;
          // Safety net: any seek past the watched frontier is pulled back to maxWatched.
          if (data.seconds > p.maxWatched + SEEK_TOLERANCE) {
            lastSecondsRef.current = p.maxWatched;
            set({ currentTime: p.maxWatched });
            player.setCurrentTime(p.maxWatched).catch(() => {});
            return;
          }
          lastSecondsRef.current = data.seconds;
          p.position = data.seconds;
          set({ currentTime: data.seconds });
        });

        player.on("playbackratechange", (data) => {
          if (PLAYBACK_RATES.includes(data.playbackRate)) set({ playbackRate: data.playbackRate });
          else player.setPlaybackRate(1).catch(() => {});
        });
        player.on("volumechange", () => {
          player
            .getMuted()
            .then((m) => set({ muted: m }))
            .catch(() => {});
        });
        player.on("play", () => {
          if (!playTrackedRef.current) {
            playTrackedRef.current = true;
            trackEvent("training_play", { video_id: F.VIMEO_VIDEO_ID });
          }
          set({ playing: true, started: true });
        });
        player.on("pause", () => {
          persist();
          set({ playing: false });
        });
        player.on("ended", () => {
          progressRef.current.position = 0;
          persist();
          set({ playing: false });
        });

        return player
          .ready()
          .then(() => player.getDuration().catch(() => 0))
          .then(async (d) => {
            duration = d;
            const muted = await player.getMuted().catch(() => false);
            const savedRate = loadRate();
            let rate = 1;
            let speedSupported = true;
            await player.setPlaybackRate(savedRate).then(
              () => {
                rate = savedRate;
              },
              () => {
                speedSupported = false;
              }
            );
            const resumeAt = progressRef.current.position;
            if (resumeAt > 5 && (!d || resumeAt < d - 5)) {
              lastSecondsRef.current = resumeAt;
              await player.setCurrentTime(resumeAt).catch(() => {});
            }
            if (cancelled) return;
            checkThresholds();
            set({ duration: d, muted, playbackRate: rate, speedSupported, ready: true });
          });
      })
      .catch((e) => {
        console.error("Vimeo player failed to load", e);
        if (!cancelled) set({ error: LOAD_ERROR });
      });

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", persist);
      persist();
      player?.destroy().catch(() => {});
      playerRef.current = null;
    };
  }, [persist, set]);

  // ---------------------------------------------------------------- controls

  const play = useCallback(async () => {
    const player = playerRef.current;
    if (!player) return false;
    try {
      await player.play();
      return true;
    } catch {
      return false; // e.g. the browser blocked play without a direct gesture in the iframe
    }
  }, []);

  const togglePlay = useCallback(async () => {
    const player = playerRef.current;
    if (!player) return;
    const paused = await player.getPaused().catch(() => true);
    if (paused) play();
    else player.pause().catch(() => {});
  }, [play]);

  /** Seek, clamped to [0, maxWatched]. */
  const seek = useCallback(
    (seconds) => {
      const player = playerRef.current;
      if (!player) return;
      const target = Math.max(0, Math.min(seconds, progressRef.current.maxWatched));
      lastSecondsRef.current = target;
      progressRef.current.position = target;
      set({ currentTime: target });
      player.setCurrentTime(target).catch(() => {});
    },
    [set]
  );

  const toggleMute = async () => {
    const player = playerRef.current;
    if (!player) return;
    const next = !(await player.getMuted().catch(() => false));
    player.setMuted(next).catch(() => {});
    set({ muted: next });
  };

  const setPlaybackRate = (rate) => {
    const player = playerRef.current;
    if (!player || !PLAYBACK_RATES.includes(rate)) return;
    player.setPlaybackRate(rate).then(
      () => {
        try {
          window.localStorage.setItem(RATE_KEY, String(rate));
        } catch {
          /* ignore */
        }
        set({ playbackRate: rate });
      },
      () => set({ speedSupported: false })
    );
  };

  // Fullscreen: the wrapper (video + our control bar) goes fullscreen; iPhone falls back to Vimeo's own.
  const toggleFullscreen = useCallback(() => {
    const wrapper = wrapperRef.current;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else document.webkitExitFullscreen?.();
      return;
    }
    const nativeFs = () => playerRef.current?.requestFullscreen().catch(() => {});
    if (wrapper.requestFullscreen) wrapper.requestFullscreen().catch(nativeFs);
    else if (wrapper.webkitRequestFullscreen) wrapper.webkitRequestFullscreen();
    else nativeFs();
  }, []);

  useEffect(() => {
    const onFs = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      set({ isFullscreen: !!fsEl && fsEl === wrapperRef.current });
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
    };
  }, [set]);

  const onStart = async () => {
    if (!(await play())) set({ needsDirectTap: true }); // let taps reach Vimeo (iOS)
  };

  // Close the speed menu on outside click.
  useEffect(() => {
    if (!speedOpen) return undefined;
    const onDown = (e) => !speedRef.current?.contains(e.target) && setSpeedOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [speedOpen]);

  // ------------------------------------------------------------------- gate

  const prevFocusRef = useRef(null);
  const prevOverflowRef = useRef("");
  const gateOpenRef = useRef(false);
  const [gateMounted, setGateMounted] = useState(false);
  const [gateRequest, setGateRequest] = useState(0);
  const [gateSheet, setGateSheet] = useState(false);
  const gatePanelRef = useRef(null);
  const gatePlayRef = useRef(null);

  const openGate = () => {
    trackEvent("locked_cta_click", { watched_seconds: Math.round(stRef.current.watched) });
    if (!gateOpenRef.current) {
      prevFocusRef.current = document.activeElement;
      prevOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    setGateSheet(window.matchMedia("(max-width: 767px)").matches);
    setGateMounted(true);
    setGateRequest((n) => n + 1);
  };

  const closeGate = useCallback(() => {
    if (!gateOpenRef.current) return;
    gateOpenRef.current = false;
    setGateOpen(false);
    document.body.style.overflow = prevOverflowRef.current;
    prevFocusRef.current?.focus?.({ preventScroll: true });
  }, []);

  // The dialog mounts in its closed state first, then opens, so the open transition runs.
  useEffect(() => {
    if (!gateRequest) return undefined;
    void gatePanelRef.current?.offsetWidth;
    const t = setTimeout(() => {
      gateOpenRef.current = true;
      setGateOpen(true);
      gatePlayRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(t);
  }, [gateRequest]);

  // Unmount once the close transition has finished.
  useEffect(() => {
    if (gateOpen || !gateMounted) return undefined;
    const t = setTimeout(() => setGateMounted(false), 300);
    return () => clearTimeout(t);
  }, [gateOpen, gateMounted]);

  // Close the popup if the video unlocks while it is open.
  useEffect(() => {
    if (unlocked) closeGate();
  }, [unlocked, closeGate]);

  const onGatePlay = () => {
    if (!stRef.current.playing) play(); // from the click, so the browser treats play() as user-initiated
    closeGate();
    // Delay scroll until after the dialog's overflow cleanup runs.
    setTimeout(() => wrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  // Mobile bottom sheet: swipe down to close.
  const swipe = useRef({ active: false, startY: 0, lastY: 0, lastT: 0, velocity: 0 });
  const onPanelDown = (e) => {
    if (!gateSheet || e.target.closest("button")) return;
    const s = swipe.current;
    Object.assign(s, { active: true, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.transition = "none";
  };
  const onPanelMove = (e) => {
    const s = swipe.current;
    if (!s.active) return;
    const dy = e.clientY - s.startY;
    const dt = e.timeStamp - s.lastT;
    if (dt > 0) s.velocity = ((e.clientY - s.lastY) / dt) * 1000;
    s.lastY = e.clientY;
    s.lastT = e.timeStamp;
    e.currentTarget.style.transform = `translateY(${Math.max(0, dy * 0.6)}px)`; // elastic only downwards
  };
  const onPanelUp = (e) => {
    const s = swipe.current;
    if (!s.active) return;
    s.active = false;
    e.currentTarget.style.transition = "";
    if (e.clientY - s.startY > 100 || s.velocity > 500) closeGate();
    e.currentTarget.style.transform = "";
  };

  // --------------------------------------------------------------- keyboard

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSpeedOpen(false);
        closeGate();
        return;
      }
      if (gateOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target;
      const inPlayer = !!target && wrapperRef.current?.contains(target);
      const onPage = !target || target === document.body;
      if (!inPlayer && !onPage) return;
      const s = stRef.current;
      if (e.key === " " || e.key === "Spacebar") {
        if (target?.closest?.("button, a")) return;
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seek(s.currentTime - KEY_SEEK_SECONDS);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (s.currentTime < s.maxWatched) seek(Math.min(s.currentTime + KEY_SEEK_SECONDS, s.maxWatched));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [gateOpen, closeGate, togglePlay, seek]);

  // ---------------------------------------------------------------- seekbar

  const seekEnabled = st.ready && st.duration > 0;
  const isAllowed = (t) => t <= st.maxWatched + 0.25; // small tolerance at the edge of the watched fill
  const pctOf = (t) => (st.duration > 0 ? Math.min(100, (t / st.duration) * 100) : 0);
  const pointToTime = (clientX) => {
    const rect = seekRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
    return { x, time: rect.width ? (x / rect.width) * st.duration : 0 };
  };

  const onSeekDown = (e) => {
    if (!seekEnabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    const p = pointToTime(e.clientX);
    setHover(p);
    if (!isAllowed(p.time)) return; // locked region: do nothing
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragTime(Math.min(p.time, st.maxWatched));
  };
  const onSeekMove = (e) => {
    if (!seekEnabled) return;
    const p = pointToTime(e.clientX);
    setHover(p);
    if (draggingRef.current) setDragTime(Math.min(p.time, st.maxWatched)); // clamp drag to frontier
  };
  const endDrag = (e, commit) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const t = dragTime;
    setDragTime(null);
    if (e.pointerType !== "mouse") setHover(null);
    if (commit && t !== null) seek(t);
  };

  const shown = dragTime !== null ? dragTime : st.currentTime;
  const hoverAllowed = hover ? isAllowed(hover.time) : true;
  const hoverLocked = hover && !hoverAllowed && dragTime === null;
  const seekWidth = seekRef.current?.clientWidth || 0;

  // ---------------------------------------------------------------- booking

  // Sticky CTA: only after unlock, while the main CTA is off-screen.
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !ctaRef.current) return undefined;
    const io = new IntersectionObserver((entries) => setCtaVisible(entries[0].isIntersecting), { threshold: 0 });
    io.observe(ctaRef.current);
    return () => io.disconnect();
  }, []);

  const onBookClick = (e) => {
    e.currentTarget.href = withAttribution(F.BOOKING_URL); // built at click time so the latest attribution is included
    trackEvent("book_click", {
      placement: e.currentTarget.dataset.placement,
      watched_seconds: Math.round(stRef.current.watched),
    });
  };

  const showSticky = unlocked && !ctaVisible;
  const clock = formatCountdown(remaining);
  const showStart = st.ready && !st.started && !st.needsDirectTap;

  return (
    <div className="sk-funnel">
      <section className="sk-hero">
        <div className="sk-wrap-5xl">
          <InAppNotice />
          <Steps
            steps={[
              { label: "Registered", state: "done" },
              { label: "Watch training", state: unlocked ? "done" : "active" },
              { label: "Book call", state: unlocked ? "active" : "locked" },
            ]}
          />
          <div className="sk-head">
            <h1 className="sk-h1">{F.TRAINING_HEADLINE}</h1>
            <p className="sk-sub">{F.TRAINING_SUBHEADLINE}</p>
          </div>

          <div className="sk-video-frame">
            <div className={`sk-player${st.isFullscreen ? " is-fullscreen" : ""}`} ref={wrapperRef}>
              <div className="sk-stage">
                <div className="sk-mount" ref={mountRef} />
                <button
                  type="button"
                  className="sk-catch"
                  tabIndex={-1}
                  aria-label={st.playing ? "Pause" : "Play"}
                  hidden={!st.started}
                  onClick={togglePlay}
                  onDoubleClick={toggleFullscreen}
                />
                <button type="button" className="sk-start" aria-label="Play training" hidden={!showStart} onClick={onStart}>
                  <span className="sk-start-btn">
                    <Ic as={Play} className="sk-fill" />
                  </span>
                </button>
                <div className="sk-spinner-wrap" hidden={st.ready || !!st.error}>
                  <span className="sk-spinner" />
                </div>
                <p className="sk-tap" hidden={!(st.needsDirectTap && !st.started)}>
                  Tap the video to start
                </p>
              </div>

              <div className="sk-controls" hidden={!st.started}>
                <button
                  type="button"
                  className="sk-ctrl"
                  aria-label={st.playing ? "Pause" : "Play"}
                  disabled={!st.ready}
                  onClick={togglePlay}
                >
                  {st.playing ? <Ic as={Pause} className="sk-fill" /> : <Ic as={Play} className="sk-fill sk-play-nudge" />}
                </button>

                <div
                  className={`sk-seek${seekEnabled ? "" : " is-disabled"}${dragTime !== null ? " is-dragging" : ""}`}
                  ref={seekRef}
                  role="slider"
                  aria-label="Video progress"
                  tabIndex={-1}
                  aria-valuemin={0}
                  aria-valuemax={Math.round(st.duration)}
                  aria-valuenow={Math.round(shown)}
                  aria-valuetext={`${formatClock(shown)} of ${formatClock(st.duration)}. Watched up to ${formatClock(st.maxWatched)}.`}
                  style={{ cursor: !seekEnabled ? "default" : hover && !hoverAllowed ? "not-allowed" : "pointer" }}
                  onPointerDown={onSeekDown}
                  onPointerMove={onSeekMove}
                  onPointerUp={(e) => endDrag(e, true)}
                  onPointerCancel={(e) => endDrag(e, false)}
                  onPointerLeave={() => !draggingRef.current && setHover(null)}
                >
                  <div className="sk-seek-track">
                    <div className="sk-seek-fill" style={{ width: pctOf(st.maxWatched) + "%" }} />
                  </div>
                  <div className="sk-seek-head" style={{ left: pctOf(shown) + "%" }} />
                  {hover && seekEnabled && (
                    <div
                      className="sk-seek-tip"
                      style={{ left: Math.min(Math.max(hover.x, 22), Math.max(seekWidth - 22, 22)) + "px" }}
                    >
                      {formatClock(dragTime !== null ? dragTime : hover.time)}
                      {hoverLocked && <span className="sk-seek-tip-lock">Not watched yet</span>}
                    </div>
                  )}
                  {hover && seekEnabled && hoverLocked && (
                    <span className="sk-seek-ban" style={{ left: hover.x + "px" }}>
                      <Ic as={Ban} strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                <span className="sk-time">
                  {formatClock(st.currentTime)}
                  <span className="sk-time-sep"> / </span>
                  {formatClock(st.duration)}
                </span>

                <button
                  type="button"
                  className="sk-ctrl"
                  aria-label={st.muted ? "Unmute" : "Mute"}
                  disabled={!st.ready}
                  onClick={toggleMute}
                >
                  <Ic as={st.muted ? VolumeX : Volume2} />
                </button>

                <div className="sk-speed" ref={speedRef} hidden={!st.speedSupported}>
                  <button
                    type="button"
                    className={`sk-speed-btn${speedOpen ? " is-open" : ""}`}
                    aria-haspopup="menu"
                    aria-expanded={speedOpen}
                    aria-label={`Playback speed ${st.playbackRate}x`}
                    disabled={!st.ready}
                    onClick={() => setSpeedOpen((v) => !v)}
                  >
                    <Ic as={Gauge} />
                    {st.playbackRate !== 1 && <span className="sk-speed-val">{st.playbackRate}x</span>}
                  </button>
                  {speedOpen && (
                    <div className="sk-speed-menu" role="menu" aria-label="Playback speed">
                      {[...PLAYBACK_RATES].reverse().map((r) => {
                        const active = r === st.playbackRate;
                        return (
                          <button
                            key={r}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            className={`sk-speed-item${active ? " is-active" : ""}`}
                            onClick={() => {
                              setPlaybackRate(r);
                              setSpeedOpen(false);
                            }}
                          >
                            <Ic as={Check} className={active ? "" : "sk-invisible"} />
                            {r === 1 ? "1x (Normal)" : r + "x"}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="sk-ctrl"
                  aria-label={st.isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  disabled={!st.ready}
                  onClick={toggleFullscreen}
                >
                  <Ic as={st.isFullscreen ? Minimize : Maximize} />
                </button>
              </div>
            </div>
          </div>
          {st.error && <p className="sk-error">{st.error}</p>}

          <div className="sk-cta-card" ref={ctaRef}>
            <div>
              {unlocked ? (
                <div className="sk-unlocked">
                  <Ic as={CalendarCheck} />
                  Unlocked — pick a time for your free call
                </div>
              ) : (
                <div className="sk-lockrow">
                  <span className="sk-lock-tile">
                    <Ic as={Lock} />
                  </span>
                  <div className="sk-lock-main">
                    <div className="sk-lock-top">
                      <p className="sk-lock-title">
                        <Ic as={Lock} className="sk-lock-inline" />
                        <span>Unlocks after {unlockLabel} of watching</span>
                      </p>
                      <p className="sk-timer sk-timer-sm" aria-live="polite">
                        {clock}
                      </p>
                    </div>
                    <div className="sk-bar">
                      <div className="sk-bar-fill" style={{ width: pct + "%" }} />
                    </div>
                  </div>
                  <div className="sk-timer-lg-wrap">
                    <p className="sk-timer sk-timer-lg" aria-live="polite">
                      {clock}
                    </p>
                    <p className="sk-timer-cap">remaining</p>
                  </div>
                </div>
              )}
            </div>
            <div className="sk-cta-actions">
              {unlocked ? (
                <>
                  <a
                    className="sk-btn sk-btn-primary sk-btn-lg sk-btn-grow"
                    data-placement="main"
                    href={F.BOOKING_URL}
                    onClick={onBookClick}
                  >
                    Book my call
                    <Ic as={ArrowRight} className="sk-arrow" />
                  </a>
                  <p className="sk-cta-note">The call is free, with no obligation.</p>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="sk-btn sk-btn-locked sk-btn-lg"
                    aria-disabled="true"
                    aria-haspopup="dialog"
                    onClick={openGate}
                  >
                    <Ic as={Lock} />
                    Watch {unlockLabel} to unlock
                  </button>
                  <p className="sk-cta-note">Keep watching. This unlocks on its own. The call is free, with no obligation.</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <TrustedBy />

      <div className={`sk-sticky${showSticky ? " is-shown" : ""}`} aria-hidden={!showSticky}>
        <div className="sk-sticky-inner">
          <p className="sk-sticky-text">Your free strategy call is unlocked</p>
          <a
            className="sk-btn sk-btn-primary sk-btn-sm"
            data-placement="sticky"
            href={F.BOOKING_URL}
            onClick={onBookClick}
            tabIndex={showSticky ? undefined : -1}
          >
            Book my call
            <Ic as={ArrowRight} />
          </a>
        </div>
      </div>

      {gateMounted && (
        <div
          className={`sk-gate${gateSheet ? " is-sheet" : ""}${gateOpen ? " is-open" : ""}`}
          onClick={(e) => e.target === e.currentTarget && closeGate()}
        >
          <div
            className="sk-gate-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sk-gate-title"
            aria-describedby="sk-gate-desc"
            ref={gatePanelRef}
            onPointerDown={onPanelDown}
            onPointerMove={onPanelMove}
            onPointerUp={onPanelUp}
            onPointerCancel={onPanelUp}
          >
            <span className="sk-gate-handle" aria-hidden="true" />
            <button type="button" className="sk-gate-close" aria-label="Close" onClick={closeGate}>
              <Ic as={X} />
            </button>
            <span className="sk-gate-lock">
              <Ic as={Lock} />
            </span>
            <h2 className="sk-gate-title" id="sk-gate-title">
              Watch for {unlockLabel} to unlock booking
            </h2>
            <p className="sk-gate-desc" id="sk-gate-desc">
              Watch the training video for {unlockLabel} and the Book my call button will unlock on its own.
            </p>
            <div className="sk-gate-progress">
              <div className="sk-gate-row">
                <p className="sk-gate-label">Time left to unlock</p>
                <p className="sk-gate-time" aria-live="polite">
                  {clock}
                </p>
              </div>
              <div className="sk-bar">
                <div className="sk-bar-fill" style={{ width: pct + "%" }} />
              </div>
            </div>
            <button
              type="button"
              className="sk-btn sk-btn-primary sk-btn-block sk-gate-play"
              ref={gatePlayRef}
              onClick={onGatePlay}
            >
              Continue watching
            </button>
          </div>
        </div>
      )}

      <WhatsAppFloat />
    </div>
  );
}
