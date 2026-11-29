// NAME: Vinyl Player
// AUTHOR: itzanmol234-lab
// DESCRIPTION: Apple Music / MD Vinyl-style full-screen turntable screen for Spotify

(function VinylPlayerExtension() {
  const OVERLAY_ID = "vp-vinyl-overlay";
  const STYLE_ID = "vp-vinyl-styles";

  const VINYL_ICON_SVG = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 1.25a5.75 5.75 0 1 1 0 11.5 5.75 5.75 0 0 1 0-11.5zm0 2.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5zm0 1.9a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7z"/></svg>`;
  const FALLBACK_ART =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#18181b"/><circle cx="200" cy="200" r="110" fill="#27272a"/><circle cx="200" cy="200" r="24" fill="#09090b"/></svg>`
    );

  let isOpen = false;
  let isQueueOpen = false;
  let progressInterval = null;
  let lastArtUrl = "";
  let toggleButton = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${OVERLAY_ID} {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: #0a0a0d;
        font-family: var(--font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif);
        color: #fff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.35s ease;
        user-select: none;
      }

      #${OVERLAY_ID}.vp-visible {
        opacity: 1;
        pointer-events: auto;
      }

      .vp-ambient-bg {
        position: absolute;
        top: -25%;
        left: -25%;
        width: 150%;
        height: 150%;
        background-size: cover;
        background-position: center;
        filter: blur(100px) saturate(190%) brightness(0.42);
        transform: scale(1.08);
        z-index: 1;
        transition: background-image 1.1s ease-in-out;
        opacity: 0.9;
      }

      .vp-ambient-overlay {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at center, rgba(12, 12, 16, 0.25) 20%, rgba(8, 8, 10, 0.84) 100%);
        z-index: 2;
      }

      .vp-top-actions {
        position: absolute;
        top: 20px;
        right: 24px;
        z-index: 40;
        display: flex;
        gap: 10px;
      }

      .vp-icon-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: rgba(255, 255, 255, 0.8);
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(20px);
        transition: all 0.2s ease;
      }

      .vp-icon-btn:hover,
      .vp-icon-btn.vp-active {
        background: rgba(255, 255, 255, 0.2);
        color: #fff;
        transform: scale(1.06);
      }

      /* Queue Slide-Out Panel */
      .vp-queue-panel {
        position: absolute;
        top: 72px;
        right: 24px;
        bottom: 56px;
        width: 320px;
        max-width: calc(100vw - 48px);
        z-index: 35;
        background: rgba(20, 20, 26, 0.72);
        backdrop-filter: blur(40px) saturate(170%);
        -webkit-backdrop-filter: blur(40px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 20px;
        box-shadow: 0 24px 54px rgba(0, 0, 0, 0.6),
                    inset 0 1px 0 rgba(255, 255, 255, 0.14);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        opacity: 0;
        transform: translateX(28px);
        pointer-events: none;
        transition: opacity 0.25s ease, transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .vp-queue-panel.vp-queue-visible {
        opacity: 1;
        transform: translateX(0);
        pointer-events: auto;
      }

      .vp-queue-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 18px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }

      .vp-queue-title {
        font-size: 14px;
        font-weight: 600;
        color: #fff;
        letter-spacing: 0.2px;
      }

      .vp-queue-count {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.5);
      }

      .vp-queue-list {
        flex: 1;
        overflow-y: auto;
        padding: 8px 10px 14px;
      }

      .vp-queue-list::-webkit-scrollbar {
        width: 5px;
      }

      .vp-queue-list::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.18);
        border-radius: 4px;
      }

      .vp-queue-item {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 8px 10px;
        border-radius: 12px;
        cursor: pointer;
        transition: background 0.18s ease;
      }

      .vp-queue-item:hover {
        background: rgba(255, 255, 255, 0.1);
      }

      .vp-queue-art {
        width: 40px;
        height: 40px;
        border-radius: 6px;
        object-fit: cover;
        flex-shrink: 0;
        background: #18181b;
      }

      .vp-queue-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1;
      }

      .vp-queue-name {
        font-size: 13px;
        font-weight: 500;
        color: #fff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .vp-queue-artist {
        font-size: 11.5px;
        color: rgba(255, 255, 255, 0.6);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }

      .vp-queue-empty {
        padding: 36px 16px;
        text-align: center;
        font-size: 13px;
        color: rgba(255, 255, 255, 0.5);
      }

      .vp-container {
        position: relative;
        z-index: 10;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: 24px;
      }

      .vp-turntable {
        position: relative;
        width: 660px;
        height: 380px;
        margin-bottom: 34px;
        transform-origin: center center;
      }

      @media (max-width: 760px), (max-height: 620px) {
        .vp-turntable {
          transform: scale(0.76);
          margin-bottom: 0;
        }
      }

      .vp-jacket-wrap {
        position: absolute;
        left: 0;
        top: 10px;
        width: 360px;
        height: 360px;
        z-index: 20;
        filter: drop-shadow(-15px 25px 40px rgba(0, 0, 0, 0.75))
                drop-shadow(0 5px 15px rgba(0, 0, 0, 0.5));
      }

      .vp-jacket {
        width: 100%;
        height: 100%;
        border-radius: 8px;
        overflow: hidden;
        background: #18181b;
        position: relative;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.15);
        cursor: pointer;
      }

      .vp-jacket img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .vp-jacket::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, transparent 45%, rgba(0, 0, 0, 0.35) 100%);
        pointer-events: none;
      }

      .vp-vinyl-wrap {
        position: absolute;
        left: 195px;
        top: 15px;
        width: 350px;
        height: 350px;
        z-index: 10;
        cursor: pointer;
        filter: drop-shadow(0 15px 35px rgba(0, 0, 0, 0.85));
        transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .vp-vinyl {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: radial-gradient(circle, #101013 0%, #151518 70%, #0a0a0d 100%);
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.06),
                    inset 0 0 25px rgba(0, 0, 0, 0.95);
        animation: vp-spin 3.2s linear infinite;
        animation-play-state: paused;
      }

      .vp-vinyl.vp-spinning {
        animation-play-state: running;
      }

      .vp-vinyl::before {
        content: "";
        position: absolute;
        inset: 10px;
        border-radius: 50%;
        background: repeating-radial-gradient(
          circle,
          rgba(255, 255, 255, 0.04) 0px,
          rgba(255, 255, 255, 0.04) 1px,
          transparent 2px,
          transparent 4px
        );
        pointer-events: none;
      }

      .vp-vinyl::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: conic-gradient(
          from 35deg,
          transparent 0deg,
          rgba(255, 255, 255, 0.1) 32deg,
          transparent 65deg,
          transparent 180deg,
          rgba(255, 255, 255, 0.1) 212deg,
          transparent 245deg
        );
        pointer-events: none;
      }

      .vp-vinyl-label {
        width: 122px;
        height: 122px;
        border-radius: 50%;
        overflow: hidden;
        position: relative;
        z-index: 5;
        box-shadow: 0 0 0 4px #0d0d10,
                    0 0 12px rgba(0, 0, 0, 0.85);
        background: #1c1c20;
      }

      .vp-vinyl-label img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        filter: saturate(115%);
      }

      .vp-spindle-hole {
        position: absolute;
        width: 15px;
        height: 15px;
        border-radius: 50%;
        background: radial-gradient(circle, #333 0%, #111 100%);
        border: 1.5px solid rgba(255, 255, 255, 0.35);
        z-index: 10;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.8);
      }

      @keyframes vp-spin {
        100% {
          transform: rotate(360deg);
        }
      }

      .vp-tonearm {
        position: absolute;
        top: -15px;
        right: 0;
        width: 140px;
        height: 250px;
        z-index: 30;
        transform-origin: 108px 28px;
        transform: rotate(-28deg);
        transition: transform 0.9s cubic-bezier(0.34, 1.25, 0.64, 1);
        pointer-events: none;
        filter: drop-shadow(-8px 14px 14px rgba(0, 0, 0, 0.75));
      }

      .vp-tonearm.vp-playing {
        transform: rotate(6deg);
      }

      .vp-tonearm-base {
        position: absolute;
        top: 10px;
        right: 14px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 35%, #f1f5f9 0%, #64748b 45%, #1e293b 100%);
        box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.45),
                    0 4px 12px rgba(0, 0, 0, 0.8);
      }

      .vp-tonearm-rod {
        position: absolute;
        top: 30px;
        right: 32px;
        width: 6px;
        height: 175px;
        background: linear-gradient(to right, #94a3b8 0%, #ffffff 40%, #64748b 100%);
        border-radius: 3px;
        transform: rotate(15deg);
        transform-origin: top center;
      }

      .vp-tonearm-head {
        position: absolute;
        bottom: -6px;
        left: -9px;
        width: 24px;
        height: 36px;
        background: linear-gradient(135deg, #242b35 0%, #0f172a 100%);
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        transform: rotate(-18deg);
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.6);
      }

      .vp-tonearm-head::after {
        content: "";
        position: absolute;
        bottom: -4px;
        left: 9px;
        width: 6px;
        height: 6px;
        background: #f59e0b;
        border-radius: 1px;
      }

      .vp-pill {
        position: relative;
        z-index: 25;
        display: flex;
        align-items: center;
        gap: 22px;
        padding: 14px 26px;
        background: rgba(24, 24, 30, 0.68);
        backdrop-filter: blur(40px) saturate(170%);
        -webkit-backdrop-filter: blur(40px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 50px;
        box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55),
                    inset 0 1px 0 rgba(255, 255, 255, 0.16);
        width: 580px;
        max-width: 90vw;
      }

      .vp-track-meta {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }

      .vp-track-title {
        font-size: 15px;
        font-weight: 600;
        color: #fff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-bottom: 2px;
        letter-spacing: -0.2px;
      }

      .vp-track-artist {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.68);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .vp-progress-container {
        width: 100%;
        height: 5px;
        background: rgba(255, 255, 255, 0.16);
        border-radius: 4px;
        margin-top: 8px;
        cursor: pointer;
        position: relative;
        transition: height 0.15s ease;
      }

      .vp-progress-container:hover {
        height: 7px;
      }

      .vp-progress-fill {
        height: 100%;
        width: 0%;
        background: #ffffff;
        border-radius: 4px;
        transition: width 0.15s linear;
      }

      .vp-time-display {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.45);
        margin-top: 5px;
        font-variant-numeric: tabular-nums;
      }

      .vp-controls {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .vp-btn {
        background: none;
        border: none;
        color: #fff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        transition: all 0.2s ease;
        opacity: 0.85;
      }

      .vp-btn:hover {
        opacity: 1;
        transform: scale(1.08);
        background: rgba(255, 255, 255, 0.12);
      }

      .vp-btn:active {
        transform: scale(0.95);
      }

      .vp-btn-play {
        width: 44px;
        height: 44px;
        background: rgba(255, 255, 255, 0.16);
        border: 1px solid rgba(255, 255, 255, 0.28);
      }

      .vp-btn-play:hover {
        background: #fff;
        color: #000;
      }

      .vp-btn svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .vp-btn-play svg {
        width: 20px;
        height: 20px;
      }

      .vp-hint {
        position: absolute;
        bottom: 14px;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.35);
        z-index: 30;
        letter-spacing: 0.5px;
      }
    `;
    document.head.appendChild(style);
  }

  function createOverlay() {
    if (document.getElementById(OVERLAY_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.innerHTML = `
      <div class="vp-ambient-bg" id="vpAmbientBg"></div>
      <div class="vp-ambient-overlay"></div>

      <div class="vp-top-actions">
        <button class="vp-icon-btn" id="vpQueueBtn" title="Queue (Q)">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h12v2H3v-2z"/>
          </svg>
        </button>
        <button class="vp-icon-btn" id="vpFsBtn" title="Toggle Fullscreen (F)">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
          </svg>
        </button>
        <button class="vp-icon-btn" id="vpCloseBtn" title="Close (Esc)">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
      </div>

      <div class="vp-queue-panel" id="vpQueuePanel">
        <div class="vp-queue-header">
          <span class="vp-queue-title">Up Next</span>
          <span class="vp-queue-count" id="vpQueueCount"></span>
        </div>
        <div class="vp-queue-list" id="vpQueueList"></div>
      </div>

      <div class="vp-container">
        <div class="vp-turntable">
          <div class="vp-jacket-wrap" id="vpJacketWrap" title="Click to Play/Pause">
            <div class="vp-jacket">
              <img id="vpCoverImg" src="" alt="Album Art" />
            </div>
          </div>

          <div class="vp-vinyl-wrap" id="vpVinylWrap" title="Click to Play/Pause">
            <div class="vp-vinyl" id="vpVinyl">
              <div class="vp-vinyl-label">
                <img id="vpLabelImg" src="" alt="Record Label" />
              </div>
              <div class="vp-spindle-hole"></div>
            </div>
          </div>

          <div class="vp-tonearm" id="vpTonearm">
            <div class="vp-tonearm-base"></div>
            <div class="vp-tonearm-rod">
              <div class="vp-tonearm-head"></div>
            </div>
          </div>
        </div>

        <div class="vp-pill">
          <div class="vp-track-meta">
            <div class="vp-track-title" id="vpTrackTitle">No Track Playing</div>
            <div class="vp-track-artist" id="vpTrackArtist">Play a song in Spotify</div>

            <div class="vp-progress-container" id="vpProgressBar">
              <div class="vp-progress-fill" id="vpProgressFill"></div>
            </div>

            <div class="vp-time-display">
              <span id="vpCurrentTime">0:00</span>
              <span id="vpTotalTime">0:00</span>
            </div>
          </div>

          <div class="vp-controls">
            <button class="vp-btn" id="vpPrevBtn" title="Previous (Left Arrow)">
              <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
            </button>

            <button class="vp-btn vp-btn-play" id="vpPlayBtn" title="Play/Pause (Space)">
              <svg id="vpPlayIcon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              <svg id="vpPauseIcon" viewBox="0 0 24 24" style="display:none;"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            </button>

            <button class="vp-btn" id="vpNextBtn" title="Next (Right Arrow)">
              <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
            </button>
          </div>
        </div>
      </div>

      <div class="vp-hint">F for Fullscreen • Space to Play/Pause • Left/Right to Skip • Esc to Close</div>
    `;

    document.body.appendChild(overlay);

    // Wire UI events
    document.getElementById("vpQueueBtn").addEventListener("click", toggleQueue);
    document.getElementById("vpCloseBtn").addEventListener("click", closeOverlay);
    document.getElementById("vpFsBtn").addEventListener("click", toggleFullscreen);
    document.getElementById("vpJacketWrap").addEventListener("click", () => Spicetify.Player.togglePlay());
    document.getElementById("vpVinylWrap").addEventListener("click", () => Spicetify.Player.togglePlay());
    document.getElementById("vpPlayBtn").addEventListener("click", () => Spicetify.Player.togglePlay());
    document.getElementById("vpPrevBtn").addEventListener("click", () => Spicetify.Player.back());
    document.getElementById("vpNextBtn").addEventListener("click", () => Spicetify.Player.next());
    document.getElementById("vpProgressBar").addEventListener("click", handleSeek);

    overlay.addEventListener("dblclick", (e) => {
      if (e.target.closest(".vp-pill") || e.target.closest("button")) return;
      toggleFullscreen();
    });
  }

  function formatTime(ms) {
    if (!ms || isNaN(ms) || ms < 0) return "0:00";
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function resolveCoverUrl(metadata) {
    const raw =
      metadata?.image_xlarge_url ||
      metadata?.image_url ||
      metadata?.image_large_url ||
      metadata?.image_small_url ||
      "";
    if (!raw) return FALLBACK_ART;
    if (raw.startsWith("spotify:image:")) {
      return raw.replace("spotify:image:", "https://i.scdn.co/image/");
    }
    return raw;
  }

  function updateUI() {
    if (!isOpen) return;

    const data = Spicetify.Player.data;
    const meta = data?.item?.metadata;

    const titleEl = document.getElementById("vpTrackTitle");
    const artistEl = document.getElementById("vpTrackArtist");
    const coverImg = document.getElementById("vpCoverImg");
    const labelImg = document.getElementById("vpLabelImg");
    const ambientBg = document.getElementById("vpAmbientBg");
    const vinyl = document.getElementById("vpVinyl");
    const tonearm = document.getElementById("vpTonearm");
    const playIcon = document.getElementById("vpPlayIcon");
    const pauseIcon = document.getElementById("vpPauseIcon");

    if (!titleEl) return;

    titleEl.textContent = meta?.title || data?.item?.name || "No Track Playing";
    const artist = meta?.artist_name || "Spotify";
    const album = meta?.album_title || "";
    artistEl.textContent = album ? `${artist} • ${album}` : artist;

    const artUrl = resolveCoverUrl(meta);
    if (artUrl !== lastArtUrl) {
      lastArtUrl = artUrl;
      coverImg.src = artUrl;
      labelImg.src = artUrl;
      ambientBg.style.backgroundImage = `url('${artUrl}')`;
    }

    const playing = Spicetify.Player.isPlaying();
    if (playing) {
      vinyl.classList.add("vp-spinning");
      tonearm.classList.add("vp-playing");
      playIcon.style.display = "none";
      pauseIcon.style.display = "block";
    } else {
      vinyl.classList.remove("vp-spinning");
      tonearm.classList.remove("vp-playing");
      playIcon.style.display = "block";
      pauseIcon.style.display = "none";
    }

    updateProgress();
    if (isQueueOpen) renderQueue();
  }

  function renderQueue() {
    const listEl = document.getElementById("vpQueueList");
    const countEl = document.getElementById("vpQueueCount");
    if (!listEl) return;

    const rawQueue =
      Spicetify.Queue?.nextTracks ||
      Spicetify.Player.data?.nextItems ||
      [];

    const tracks = rawQueue
      .map((entry) => entry?.contextTrack || entry)
      .filter((t) => t && (t.metadata?.title || t.name))
      .slice(0, 30);

    if (countEl) {
      countEl.textContent = tracks.length ? `${tracks.length} tracks` : "";
    }

    if (!tracks.length) {
      listEl.innerHTML = `<div class="vp-queue-empty">Queue is empty</div>`;
      return;
    }

    listEl.innerHTML = "";
    tracks.forEach((track) => {
      const meta = track.metadata || {};
      const title = meta.title || track.name || "Unknown Track";
      const artist = meta.artist_name || track.artists?.map((a) => a.name).join(", ") || "";
      const artUrl = resolveCoverUrl(meta);
      const uri = track.uri;

      const item = document.createElement("div");
      item.className = "vp-queue-item";

      const img = document.createElement("img");
      img.className = "vp-queue-art";
      img.src = artUrl;
      img.alt = "";

      const metaDiv = document.createElement("div");
      metaDiv.className = "vp-queue-meta";

      const nameDiv = document.createElement("div");
      nameDiv.className = "vp-queue-name";
      nameDiv.textContent = title;

      const artistDiv = document.createElement("div");
      artistDiv.className = "vp-queue-artist";
      artistDiv.textContent = artist;

      metaDiv.appendChild(nameDiv);
      metaDiv.appendChild(artistDiv);
      item.appendChild(img);
      item.appendChild(metaDiv);

      if (uri) {
        item.addEventListener("click", () => {
          Spicetify.Player.playUri(uri);
        });
      }

      listEl.appendChild(item);
    });
  }

  function toggleQueue() {
    isQueueOpen = !isQueueOpen;
    const panel = document.getElementById("vpQueuePanel");
    const btn = document.getElementById("vpQueueBtn");
    if (panel) panel.classList.toggle("vp-queue-visible", isQueueOpen);
    if (btn) btn.classList.toggle("vp-active", isQueueOpen);
    if (isQueueOpen) renderQueue();
  }

  function updateProgress() {
    if (!isOpen) return;
    const progressFill = document.getElementById("vpProgressFill");
    const currentEl = document.getElementById("vpCurrentTime");
    const totalEl = document.getElementById("vpTotalTime");
    if (!progressFill) return;

    const progress = Spicetify.Player.getProgress() || 0;
    const duration = Spicetify.Player.getDuration() || 0;

    if (duration > 0) {
      const pct = Math.max(0, Math.min(100, (progress / duration) * 100));
      progressFill.style.width = `${pct}%`;
      currentEl.textContent = formatTime(progress);
      totalEl.textContent = formatTime(duration);
    } else {
      progressFill.style.width = "0%";
      currentEl.textContent = "0:00";
      totalEl.textContent = "0:00";
    }
  }

  function handleSeek(e) {
    const duration = Spicetify.Player.getDuration();
    if (!duration || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    Spicetify.Player.seek(ratio * duration);
    updateProgress();
    if (isQueueOpen) renderQueue();
  }

  function renderQueue() {
    const listEl = document.getElementById("vpQueueList");
    const countEl = document.getElementById("vpQueueCount");
    if (!listEl) return;

    const rawQueue =
      Spicetify.Queue?.nextTracks ||
      Spicetify.Player.data?.nextItems ||
      [];

    const tracks = rawQueue
      .map((entry) => entry?.contextTrack || entry)
      .filter((t) => t && (t.metadata?.title || t.name))
      .slice(0, 30);

    if (countEl) {
      countEl.textContent = tracks.length ? `${tracks.length} tracks` : "";
    }

    if (!tracks.length) {
      listEl.innerHTML = `<div class="vp-queue-empty">Queue is empty</div>`;
      return;
    }

    listEl.innerHTML = "";
    tracks.forEach((track) => {
      const meta = track.metadata || {};
      const title = meta.title || track.name || "Unknown Track";
      const artist = meta.artist_name || track.artists?.map((a) => a.name).join(", ") || "";
      const artUrl = resolveCoverUrl(meta);
      const uri = track.uri;

      const item = document.createElement("div");
      item.className = "vp-queue-item";

      const img = document.createElement("img");
      img.className = "vp-queue-art";
      img.src = artUrl;
      img.alt = "";

      const metaDiv = document.createElement("div");
      metaDiv.className = "vp-queue-meta";

      const nameDiv = document.createElement("div");
      nameDiv.className = "vp-queue-name";
      nameDiv.textContent = title;

      const artistDiv = document.createElement("div");
      artistDiv.className = "vp-queue-artist";
      artistDiv.textContent = artist;

      metaDiv.appendChild(nameDiv);
      metaDiv.appendChild(artistDiv);
      item.appendChild(img);
      item.appendChild(metaDiv);

      if (uri) {
        item.addEventListener("click", () => {
          Spicetify.Player.playUri(uri);
        });
      }

      listEl.appendChild(item);
    });
  }

  function toggleQueue() {
    isQueueOpen = !isQueueOpen;
    const panel = document.getElementById("vpQueuePanel");
    const btn = document.getElementById("vpQueueBtn");
    if (panel) panel.classList.toggle("vp-queue-visible", isQueueOpen);
    if (btn) btn.classList.toggle("vp-active", isQueueOpen);
    if (isQueueOpen) renderQueue();
  }

  function toggleFullscreen() {
    const overlay = document.getElementById(OVERLAY_ID);
    if (!document.fullscreenElement) {
      (overlay || document.documentElement).requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function openOverlay() {
    injectStyles();
    createOverlay();
    isOpen = true;
    if (toggleButton) toggleButton.active = true;
    const overlay = document.getElementById(OVERLAY_ID);
    overlay.classList.add("vp-visible");
    updateUI();

    if (progressInterval) clearInterval(progressInterval);
    progressInterval = setInterval(updateProgress, 250);
  }

  function closeOverlay() {
    isOpen = false;
    if (toggleButton) toggleButton.active = false;
    const overlay = document.getElementById(OVERLAY_ID);
    if (overlay) overlay.classList.remove("vp-visible");
    if (progressInterval) {
      clearInterval(progressInterval);
      progressInterval = null;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function toggleOverlay() {
    if (isOpen) closeOverlay();
    else openOverlay();
  }

  function handleKeydown(e) {
    if (e.target?.matches?.("input, textarea") || e.target?.isContentEditable) return;

    // Ctrl+Shift+V (or Cmd+Shift+V on macOS) toggles Vinyl Player anywhere in Spotify
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyV") {
      e.preventDefault();
      toggleOverlay();
      return;
    }

    if (!isOpen) return;

    if (e.code === "Escape") {
      e.preventDefault();
      closeOverlay();
    } else if (e.code === "Space") {
      e.preventDefault();
      Spicetify.Player.togglePlay();
    } else if (e.code === "ArrowRight") {
      e.preventDefault();
      Spicetify.Player.next();
    } else if (e.code === "ArrowLeft") {
      e.preventDefault();
      Spicetify.Player.back();
    } else if (e.code === "KeyF") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.code === "KeyQ") {
      e.preventDefault();
      toggleQueue();
    }
  }

  let initAttempts = 0;
  function init() {
    if (typeof Spicetify === "undefined" || !Spicetify?.Player) {
      if (++initAttempts < 50) setTimeout(init, 300);
      return;
    }

    const TopbarButton = Spicetify.Topbar?.Button;
    const PlaybarButton = Spicetify.Playbar?.Button;
    if (!TopbarButton && !PlaybarButton) {
      if (++initAttempts < 50) setTimeout(init, 300);
      return;
    }

    if (TopbarButton) {
      toggleButton = new TopbarButton(
        "Vinyl Player (Ctrl+Shift+V)",
        VINYL_ICON_SVG,
        toggleOverlay,
        false,
        false
      );
      if (toggleButton?.element) {
        toggleButton.element.style.color = "var(--spice-text, #fff)";
      }
    } else {
      toggleButton = new PlaybarButton(
        "Vinyl Player (Ctrl+Shift+V)",
        VINYL_ICON_SVG,
        toggleOverlay,
        false,
        false
      );
    }

    Spicetify.Player.addEventListener("songchange", updateUI);
    Spicetify.Player.addEventListener("onplaypause", updateUI);
    window.addEventListener("keydown", handleKeydown);
  }

  init();
})();
