const FRAME_COUNT = 235;
const framePath = (index) => {
  const num = String(index + 1).padStart(3, '0');
  return `./frames/ezgif-frame-${num}.jpg`;
};

const canvas = document.getElementById('frame-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const scrollStage = document.getElementById('scroll-stage');

const loader = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderCount = document.getElementById('loader-count');
const loaderPercent = document.getElementById('loader-percent');

const frameNumberEl = document.getElementById('frame-number');
const railProgress = document.getElementById('rail-progress');
const railStops = Array.from(document.querySelectorAll('.rail-stop'));
const storyCards = Array.from(document.querySelectorAll('.story-card'));
const heroIntro = document.getElementById('hero-intro');

const autoplayBtn = document.getElementById('autoplay-btn');
const autoplayIcon = document.getElementById('autoplay-icon');
const autoplayLabel = document.getElementById('autoplay-label');
const replayBtn = document.getElementById('replay-btn');

const colorButtons = Array.from(document.querySelectorAll('[data-mode]'));
const bookingForm = document.getElementById('booking-form');
const bookingConfirmation = document.getElementById('booking-confirmation');
const galleryImages = Array.from(document.querySelectorAll('.gallery-img'));

const images = new Array(FRAME_COUNT);
let loadedCount = 0;
let targetProgress = 0;
let currentProgress = 0;
let lastRenderedIndex = -1;
let isAutoPlaying = false;
let autoPlayLastTime = 0;

/**
 * Live website color mode switcher (black | white | red).
 */
function applyColorMode(mode) {
  const validModes = ['black', 'white', 'red'];
  const nextMode = validModes.includes(mode) ? mode : 'black';
  document.documentElement.setAttribute('data-color-mode', nextMode);

  colorButtons.forEach((btn) => {
    const active = btn.dataset.mode === nextMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  try {
    localStorage.setItem('innova-crysta-color-mode', nextMode);
  } catch {
    // Ignore storage restrictions.
  }
}

colorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyColorMode(btn.dataset.mode);
  });
});

try {
  const savedMode = localStorage.getItem('innova-crysta-color-mode');
  if (savedMode) applyColorMode(savedMode);
} catch {
  // Ignore storage restrictions.
}

/**
 * Attach local frame fallbacks to gallery images in case external URLs fail offline.
 */
galleryImages.forEach((img) => {
  img.addEventListener('error', () => {
    const fallback = img.dataset.fallback;
    if (fallback && !img.dataset.fallbackApplied) {
      img.dataset.fallbackApplied = 'true';
      img.src = fallback;
    }
  });
});

/**
 * Resize canvas cleanly to match devicePixelRatio and viewport size.
 */
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  lastRenderedIndex = -1;
}

/**
 * Draw an image with object-fit: cover behavior centered in the viewport.
 */
function drawFrame(index) {
  const img = images[index];
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const viewRatio = vw / vh;

  let drawW;
  let drawH;
  let offsetX;
  let offsetY;

  if (viewRatio > imgRatio) {
    drawW = vw;
    drawH = vw / imgRatio;
    offsetX = 0;
    offsetY = (vh - drawH) * 0.5;
  } else {
    drawH = vh;
    drawW = vh * imgRatio;
    offsetX = (vw - drawW) * 0.5;
    offsetY = 0;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

/**
 * Compute normalized scroll progress [0..1] across the sticky scroll stage.
 */
function getScrollProgress() {
  const rect = scrollStage.getBoundingClientRect();
  const maxScrollable = scrollStage.offsetHeight - window.innerHeight;
  if (maxScrollable <= 0) return 0;
  const scrolled = Math.min(Math.max(-rect.top, 0), maxScrollable);
  return scrolled / maxScrollable;
}

/**
 * Scroll smoothly to a normalized progress [0..1] inside the scroll stage.
 */
function scrollToProgress(progress) {
  const maxScrollable = scrollStage.offsetHeight - window.innerHeight;
  const stageTop = scrollStage.getBoundingClientRect().top + window.scrollY;
  const destination = stageTop + Math.min(Math.max(progress, 0), 1) * maxScrollable;
  window.scrollTo({ top: destination, behavior: 'smooth' });
}

function setAutoPlay(enabled) {
  isAutoPlaying = enabled;
  autoPlayLastTime = performance.now();
  autoplayBtn.classList.toggle('is-playing', enabled);
  autoplayBtn.setAttribute('aria-pressed', String(enabled));
  autoplayIcon.textContent = enabled ? '❚❚' : '▶';
  autoplayLabel.textContent = enabled ? 'Cruising' : 'Auto-Cruise';
}

function updateUI(progress) {
  const frameIndex = Math.min(
    FRAME_COUNT - 1,
    Math.max(0, Math.round(progress * (FRAME_COUNT - 1)))
  );

  frameNumberEl.textContent = String(frameIndex + 1).padStart(3, '0');
  railProgress.style.width = `${(progress * 100).toFixed(2)}%`;

  // Fade away "The Innova Crysta" heading & top-features subheading by 30% scroll
  if (heroIntro) {
    const fadeStart = 0.14;
    const fadeEnd = 0.3;
    let opacity = 1;
    let lift = 0;

    if (progress >= fadeEnd) {
      opacity = 0;
      lift = -20;
    } else if (progress > fadeStart) {
      const t = (progress - fadeStart) / (fadeEnd - fadeStart);
      opacity = 1 - t;
      lift = -20 * t;
    }

    heroIntro.style.opacity = opacity.toFixed(3);
    heroIntro.style.transform = `translate(-50%, ${lift.toFixed(1)}px)`;
    heroIntro.style.visibility = opacity <= 0.01 ? 'hidden' : 'visible';
  }

  storyCards.forEach((card) => {
    const start = parseFloat(card.dataset.start);
    const end = parseFloat(card.dataset.end);
    const active = progress >= start && progress <= end;
    card.classList.toggle('is-active', active);
  });

  let activeStop = 0;
  railStops.forEach((stop, i) => {
    const target = parseFloat(stop.dataset.target);
    if (progress >= target - 0.14) activeStop = i;
  });
  railStops.forEach((stop, i) => {
    stop.classList.toggle('active', i === activeStop);
  });

  return frameIndex;
}

/**
 * Main render loop with smooth scroll damping and optional auto-cruise playback.
 */
function tick(now) {
  if (isAutoPlaying) {
    const dt = Math.min((now - autoPlayLastTime) / 1000, 0.05);
    autoPlayLastTime = now;
    const maxScrollable = scrollStage.offsetHeight - window.innerHeight;
    const stageTop = scrollStage.getBoundingClientRect().top + window.scrollY;
    const nextProgress = Math.min(1, getScrollProgress() + dt * 0.095);
    window.scrollTo({ top: stageTop + nextProgress * maxScrollable, behavior: 'instant' });
    if (nextProgress >= 1) {
      setAutoPlay(false);
    }
  }

  targetProgress = getScrollProgress();
  currentProgress += (targetProgress - currentProgress) * 0.14;
  if (Math.abs(targetProgress - currentProgress) < 0.0004) {
    currentProgress = targetProgress;
  }

  const frameIndex = updateUI(currentProgress);
  if (frameIndex !== lastRenderedIndex) {
    drawFrame(frameIndex);
    lastRenderedIndex = frameIndex;
  }

  requestAnimationFrame(tick);
}

/**
 * Preload all 235 frames with a concurrency pool and a fail-safe timeout.
 */
function preloadAllFrames() {
  let nextIndex = 0;
  const concurrency = 12;

  return new Promise((resolve) => {
    let resolved = false;
    const finish = () => {
      if (resolved) return;
      resolved = true;
      resolve();
    };

    const safetyTimer = setTimeout(finish, 8000);

    function onOneSettled() {
      loadedCount += 1;
      const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
      loaderBar.style.width = `${pct}%`;
      loaderCount.textContent = `${loadedCount} / ${FRAME_COUNT} frames`;
      loaderPercent.textContent = `${pct}%`;

      if (loadedCount === 1) {
        drawFrame(0);
      }
      if (loadedCount >= FRAME_COUNT) {
        clearTimeout(safetyTimer);
        finish();
      } else {
        loadNext();
      }
    }

    function loadNext() {
      if (nextIndex >= FRAME_COUNT) return;
      const idx = nextIndex++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = onOneSettled;
      img.onerror = onOneSettled;
      img.src = framePath(idx);
      images[idx] = img;
    }

    for (let i = 0; i < concurrency; i++) {
      loadNext();
    }
  });
}

// Inline booking confirmation (replaces blocking alert)
if (bookingForm && bookingConfirmation) {
  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = document.getElementById('booking-name')?.value.trim() || 'Guest';
    const city = document.getElementById('booking-city')?.value.trim() || 'your city';
    const variant = document.getElementById('booking-variant')?.value || 'Innova Crysta ZX';
    bookingConfirmation.textContent = `Thank you, ${name}! Your VIP test-drive request for ${variant} in ${city} has been received. Our concierge specialist will reach out within 30 minutes.`;
    bookingConfirmation.classList.remove('hidden');
    bookingForm.reset();
  });
}

// Event bindings
window.addEventListener('resize', () => {
  resizeCanvas();
  const frameIndex = updateUI(currentProgress);
  drawFrame(frameIndex);
});

window.addEventListener(
  'wheel',
  () => {
    if (isAutoPlaying) setAutoPlay(false);
  },
  { passive: true }
);

window.addEventListener(
  'touchstart',
  () => {
    if (isAutoPlaying) setAutoPlay(false);
  },
  { passive: true }
);

autoplayBtn.addEventListener('click', () => {
  if (!isAutoPlaying && getScrollProgress() >= 0.99) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    currentProgress = 0;
  }
  setAutoPlay(!isAutoPlaying);
});

replayBtn.addEventListener('click', () => {
  setAutoPlay(false);
  scrollToProgress(0);
});

railStops.forEach((btn) => {
  btn.addEventListener('click', () => {
    setAutoPlay(false);
    scrollToProgress(parseFloat(btn.dataset.target));
  });
});

// Boot
resizeCanvas();
preloadAllFrames().then(() => {
  currentProgress = getScrollProgress();
  const initialIndex = updateUI(currentProgress);
  drawFrame(initialIndex);
  loader.classList.add('is-ready');
  requestAnimationFrame(tick);
});
