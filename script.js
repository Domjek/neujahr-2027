(() => {
  'use strict';

  /**
   * Zentrale Konfiguration: Alle Firmenname-Texte, Glückswünsche und Effekte an einer Stelle.
   */
  const CARD_CONFIG = {
    targetDateISO: '2027-01-01T00:00:00',
    celebrationBadge: '★ Willkommen 2027 ★',

    frontTitle: 'Frohes neues Jahr 2027',
    frontSubtitle: 'Wir bringen auch 2027 Frische in Form · Bitte anklicken',

    brandKicker: 'Firmenname · Qualität & Frische',
    headlineDefault: 'Frohes neues Jahr 2027!',
    headlinePersonalizedPrefix: 'Frohes neues Jahr, ',
    headlinePersonalizedSuffix: '!',

    salutation: 'Liebe Kolleginnen und Kollegen,',
    paragraphs: [
      'ob fein gewürfelt, knackig in Scheiben oder perfekt gemischt – auch im vergangenen Jahr haben wir gemeinsam wieder echte Frische in Bestform gebracht!',
      'Danke für euren starken Einsatz und eure Leidenschaft für beste Qualität. Wir wünschen euch und euren Liebsten ein gesundes, rundum gelungenes und frisches Jahr 2027!'
    ],

    toastButtonLabel: 'Auf ein frisches 2027 anstoßen',
    luckyWishes: [
      '🌶️ 2027: Scharf auf Erfolg & randvoll mit Frische!',
      '🧅 Keine Tränen beim Zwiebelschneiden – nur Freudentränen!',
      '🥦 Bleibt knackig, gesund & voller frischer Ideen!',
      '✨ Ein perfekter Mix aus Qualität, Teamgeist & Glück!',
      '🥂 100 % Frische, 0 % Stillstand – auf unser 2027!',
      '❤️ Mit Leidenschaft für beste Qualität ins neue Jahr!'
    ],

    senderClosing: 'Herzliche Grüße',
    senderName: 'Euer Firmenname-Team',
    senderMotto: 'Wir bringen Frische in Form',
    flipHintText: 'Zum Umdrehen anklicken',

    stars: {
      countDesktop: 78,
      countMobile: 46,
      countReduced: 24,
      dustDesktop: 28,
      dustMobile: 16
    },

    fireworks: {
      minIntervalMs: 2200,
      maxIntervalMs: 3800,
      palettes: [
        ['#fff8e2', '#fae7b0', '#e2b857', '#d89b3c'],
        ['#fff2ee', '#e05054', '#c8282c', '#fae7b0'],
        ['#fff8e2', '#7ed184', '#3d9a44', '#fae7b0'],
        ['#fff4ec', '#f7b8b0', '#e2b857', '#ffdcb8']
      ],
      heartPalette: ['#fff2ee', '#f26a6e', '#c8282c', '#fae7b0']
    },

    burst: {
      count: 48,
      countReduced: 10,
      colors: ['#fff8e2', '#fae7b0', '#e2b857', '#e05054', '#7ed184']
    },

    tilt: {
      maxDegrees: 10
    }
  };

  /* ========================================================================
     DOM-Referenzen & Media-Queries
     ======================================================================== */
  const stage = document.getElementById('stage');
  const cardScene = document.getElementById('card-scene');
  const flipHint = document.getElementById('flip-hint');
  const countdownText = document.getElementById('countdown-text');
  const toastBtn = document.getElementById('toast-btn');
  const luckyWishEl = document.getElementById('lucky-wish');
  const fireworkBtn = document.getElementById('firework-btn');
  const soundBtn = document.getElementById('sound-btn');

  const skyCanvas = document.getElementById('sky-canvas');
  const burstCanvas = document.getElementById('burst-canvas');
  const skyCtx = skyCanvas ? skyCanvas.getContext('2d') : null;
  const burstCtx = burstCanvas ? burstCanvas.getContext('2d') : null;

  const hoverTiltQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let isFlipped = false;
  let hasFlippedOnce = false;
  let wishIndex = -1;
  let skyClickCount = 0;
  let wishRevealTimer = null;
  let countdownTimer = null;
  let celebratedArrival = false;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* ========================================================================
     Zero-Dependency Web Audio Synthesizer (standardmäßig stumm)
     ======================================================================== */
  const SoundFX = (() => {
    let ctx = null;
    let enabled = false;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          ctx = new AudioCtx();
        }
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone(freq, startOffset, duration, gainPeak, type = 'sine') {
      const audio = ensureContext();
      if (!audio || !enabled) {
        return;
      }
      const now = audio.currentTime + startOffset;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    function playNoiseBurst(duration, gainPeak, cutoffHz) {
      const audio = ensureContext();
      if (!audio || !enabled) {
        return;
      }
      const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
      const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 2.2);
      }

      const source = audio.createBufferSource();
      source.buffer = buffer;

      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, audio.currentTime);

      const gain = audio.createGain();
      gain.gain.setValueAtTime(gainPeak, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      source.start();
    }

    return {
      toggle() {
        enabled = !enabled;
        if (enabled) {
          ensureContext();
          playTone(784, 0, 0.22, 0.045, 'triangle');
          playTone(1174.66, 0.07, 0.3, 0.035, 'sine');
        }
        return enabled;
      },
      playFlip() {
        playTone(659.25, 0, 0.24, 0.03, 'triangle');
        playTone(987.77, 0.06, 0.28, 0.025, 'sine');
      },
      playFirework() {
        if (!enabled) {
          return;
        }
        playNoiseBurst(0.28, 0.055, 540);
      },
      playClink() {
        if (!enabled) {
          return;
        }
        playTone(2180, 0, 0.42, 0.045, 'sine');
        playTone(3270, 0.01, 0.34, 0.024, 'sine');
        playTone(587.33, 0.08, 0.26, 0.03, 'triangle');
        playTone(783.99, 0.15, 0.28, 0.03, 'triangle');
        playTone(1046.5, 0.22, 0.38, 0.034, 'sine');
      }
    };
  })();

  /* ========================================================================
     Texte & XSS-sichere Personalisierung via ?name=
     ======================================================================== */
  function setElementText(id, text) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = text;
    }
  }

  function getPersonalizedName() {
    const params = new URLSearchParams(window.location.search);
    const rawName = params.get('name');
    if (!rawName) {
      return '';
    }
    return rawName.trim().replace(/\s+/g, ' ').slice(0, 60);
  }

  function applyCardContent() {
    setElementText('front-title', CARD_CONFIG.frontTitle);
    setElementText('front-subtitle', CARD_CONFIG.frontSubtitle);
    setElementText('brand-kicker', CARD_CONFIG.brandKicker);
    setElementText('greeting-salutation', CARD_CONFIG.salutation);
    setElementText('greeting-p1', CARD_CONFIG.paragraphs[0] || '');
    setElementText('greeting-p2', CARD_CONFIG.paragraphs[1] || '');
    setElementText('toast-btn-label', CARD_CONFIG.toastButtonLabel);
    setElementText('sender-closing', CARD_CONFIG.senderClosing);
    setElementText('sender-name', CARD_CONFIG.senderName);
    setElementText('sender-motto', CARD_CONFIG.senderMotto);
    setElementText('flip-hint-text', CARD_CONFIG.flipHintText);

    const name = getPersonalizedName();
    const headline = name
      ? `${CARD_CONFIG.headlinePersonalizedPrefix}${name}${CARD_CONFIG.headlinePersonalizedSuffix}`
      : CARD_CONFIG.headlineDefault;

    setElementText('greeting-headline', headline);
    if (name) {
      document.title = `Firmenname – ${headline}`;
    }
  }

  /* ========================================================================
     Live-Silvester-Countdown bis 01.01.2027 00:00:00
     ======================================================================== */
  const targetTimestamp = new Date(CARD_CONFIG.targetDateISO).getTime();

  function padTwo(num) {
    return String(num).padStart(2, '0');
  }

  function updateCountdown() {
    if (!countdownText) {
      return;
    }

    const diffMs = targetTimestamp - Date.now();
    if (diffMs <= 0 || Number.isNaN(diffMs)) {
      countdownText.textContent = CARD_CONFIG.celebrationBadge;
      if (!celebratedArrival) {
        celebratedArrival = true;
        if (!reducedMotionQuery.matches) {
          launchHeartSalvo();
        }
      }
      return;
    }

    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    if (days > 0) {
      countdownText.textContent = `Noch ${days} T · ${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)} bis 2027`;
    } else {
      countdownText.textContent = `Noch ${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)} bis 2027`;
    }
  }

  function startCountdown() {
    updateCountdown();
    if (countdownTimer !== null) {
      return;
    }
    countdownTimer = window.setInterval(updateCountdown, 1000);
  }

  function stopCountdown() {
    if (countdownTimer === null) {
      return;
    }
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }

  /* ========================================================================
     3D-Karten-Flip, Holografie-Tilt, Anstoßen & Himmel-Klick
     ======================================================================== */
  function resetTilt() {
    if (!cardScene) {
      return;
    }
    cardScene.classList.remove('is-tilting');
    cardScene.style.setProperty('--tilt-x', '0deg');
    cardScene.style.setProperty('--tilt-y', '0deg');
    cardScene.style.setProperty('--glare-x', '50%');
    cardScene.style.setProperty('--glare-y', '50%');
    cardScene.style.setProperty('--holo-x', '50%');
    cardScene.style.setProperty('--holo-y', '50%');
  }

  function toggleCardFlip() {
    if (!cardScene) {
      return;
    }

    isFlipped = !isFlipped;
    cardScene.classList.toggle('is-flipped', isFlipped);
    cardScene.setAttribute('aria-pressed', String(isFlipped));

    if (!hasFlippedOnce && flipHint) {
      hasFlippedOnce = true;
      flipHint.classList.add('is-hidden');
    }

    SoundFX.playFlip();
    spawnCardBurst();
    if (!reducedMotionQuery.matches) {
      launchHeartSalvo();
    }
  }

  function handleToastClick(event) {
    event.stopPropagation();

    if (CARD_CONFIG.luckyWishes.length > 0 && luckyWishEl) {
      wishIndex = (wishIndex + 1) % CARD_CONFIG.luckyWishes.length;
      const nextWish = CARD_CONFIG.luckyWishes[wishIndex];

      luckyWishEl.classList.remove('is-visible');
      if (wishRevealTimer !== null) {
        window.clearTimeout(wishRevealTimer);
      }
      wishRevealTimer = window.setTimeout(() => {
        luckyWishEl.textContent = nextWish;
        luckyWishEl.classList.add('is-visible');
      }, 90);
    }

    if (toastBtn) {
      toastBtn.classList.remove('is-clinking');
      void toastBtn.offsetWidth;
      toastBtn.classList.add('is-clinking');
      spawnChampagneFountain(toastBtn.getBoundingClientRect());
    }

    SoundFX.playClink();
    if (!reducedMotionQuery.matches) {
      launchHeartRocket(pickSideX(), randomBetween(viewportHeight * 0.14, viewportHeight * 0.34));
      launchSalvo(3);
    }
  }

  function bindInteractions() {
    if (cardScene) {
      cardScene.addEventListener('click', (event) => {
        if (event.target.closest('button')) {
          return;
        }
        toggleCardFlip();
      });

      cardScene.addEventListener('keydown', (event) => {
        if (event.target.closest('button')) {
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleCardFlip();
        }
      });

      cardScene.addEventListener('pointermove', (event) => {
        if (
          event.pointerType !== 'mouse' ||
          !hoverTiltQuery.matches ||
          reducedMotionQuery.matches
        ) {
          return;
        }

        const rect = cardScene.getBoundingClientRect();
        if (!rect.width || !rect.height) {
          return;
        }

        const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        const maxDeg = CARD_CONFIG.tilt.maxDegrees;

        const tiltX = (-normY * maxDeg).toFixed(2);
        const tiltY = (normX * maxDeg).toFixed(2);
        const pctX = ((normX + 1) * 50).toFixed(1);
        const pctY = ((normY + 1) * 50).toFixed(1);
        const holoX = (20 + (normX + 1) * 30).toFixed(1);
        const holoY = (20 + (normY + 1) * 30).toFixed(1);

        cardScene.style.setProperty('--tilt-x', `${tiltX}deg`);
        cardScene.style.setProperty('--tilt-y', `${tiltY}deg`);
        cardScene.style.setProperty('--glare-x', `${pctX}%`);
        cardScene.style.setProperty('--glare-y', `${pctY}%`);
        cardScene.style.setProperty('--holo-x', `${holoX}%`);
        cardScene.style.setProperty('--holo-y', `${holoY}%`);
        cardScene.classList.add('is-tilting');
      });

      cardScene.addEventListener('pointerleave', resetTilt);
      cardScene.addEventListener('pointercancel', resetTilt);
    }

    if (toastBtn) {
      toastBtn.addEventListener('click', handleToastClick);
    }

    if (fireworkBtn) {
      fireworkBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        launchHeartRocket(pickSideX(), randomBetween(viewportHeight * 0.14, viewportHeight * 0.34));
        launchSalvo(reducedMotionQuery.matches ? 1 : 4);
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const isOn = SoundFX.toggle();
        soundBtn.classList.toggle('is-sound-on', isOn);
        soundBtn.setAttribute('aria-pressed', String(isOn));
        soundBtn.setAttribute('aria-label', isOn ? 'Sound ausschalten' : 'Sound einschalten');
      });
    }

    // Klick in den Himmel: jede 3. Rakete ist ein Firmenname-Herz-Feuerwerk
    if (stage) {
      stage.addEventListener('click', (event) => {
        if (event.target.closest('#card-scene, .hud-controls, #flip-hint')) {
          return;
        }
        skyClickCount += 1;
        if (skyClickCount % 3 === 0) {
          launchHeartRocket(event.clientX, event.clientY);
        } else {
          launchRocketTo(event.clientX, event.clientY);
        }
      });
    }

    // Dezente Wunderkerzen-Spur auf Desktop-Mausbewegungen
    let lastTrailTime = 0;
    window.addEventListener('pointermove', (event) => {
      if (
        event.pointerType !== 'mouse' ||
        !hoverTiltQuery.matches ||
        reducedMotionQuery.matches
      ) {
        return;
      }
      const now = performance.now();
      if (now - lastTrailTime < 45) {
        return;
      }
      lastTrailTime = now;
      spawnCursorSpark(event.clientX, event.clientY);
    }, { passive: true });
  }

  /* ========================================================================
     Physik-Feuerwerk (inkl. Herz-Explosion!), Sternenhimmel & Champagner
     ======================================================================== */
  const stars = [];
  const goldDust = [];
  const rockets = [];
  const fwParticles = [];
  const burstParticles = [];
  let burstCanvasNeedsClear = false;
  let styleCounter = 0;
  let nextAutoRocketAt = 0;
  let rafId = null;
  let lastFrameTime = 0;
  const salvoTimers = [];

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickSideX() {
    return Math.random() < 0.5
      ? randomBetween(viewportWidth * 0.1, viewportWidth * 0.31)
      : randomBetween(viewportWidth * 0.69, viewportWidth * 0.9);
  }

  function syncSkyPopulation() {
    const isMobile = viewportWidth < 640;
    const starTarget = reducedMotionQuery.matches
      ? CARD_CONFIG.stars.countReduced
      : isMobile
        ? CARD_CONFIG.stars.countMobile
        : CARD_CONFIG.stars.countDesktop;

    while (stars.length < starTarget) {
      stars.push({
        x: Math.random() * viewportWidth,
        y: Math.random() * viewportHeight * 0.85,
        radius: randomBetween(0.7, 1.9),
        baseAlpha: randomBetween(0.28, 0.85),
        twinkleFreq: randomBetween(0.9, 2.4),
        phase: randomBetween(0, Math.PI * 2),
        tint: Math.random() > 0.7 ? '#fae7b0' : '#e8f5ee'
      });
    }
    if (stars.length > starTarget) {
      stars.length = starTarget;
    }

    const dustTarget = reducedMotionQuery.matches
      ? 0
      : isMobile
        ? CARD_CONFIG.stars.dustMobile
        : CARD_CONFIG.stars.dustDesktop;

    while (goldDust.length < dustTarget) {
      goldDust.push({
        x: Math.random() * viewportWidth,
        y: Math.random() * viewportHeight,
        radius: randomBetween(1.1, 2.6),
        vy: randomBetween(-14, -6),
        driftAmp: randomBetween(6, 16),
        driftFreq: randomBetween(0.4, 0.9),
        phase: randomBetween(0, Math.PI * 2),
        alpha: randomBetween(0.18, 0.45)
      });
    }
    if (goldDust.length > dustTarget) {
      goldDust.length = dustTarget;
    }
  }

  function resizeCanvases() {
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const [canvas, ctx] of [
      [skyCanvas, skyCtx],
      [burstCanvas, burstCtx]
    ]) {
      if (!canvas || !ctx) {
        continue;
      }
      canvas.width = Math.round(viewportWidth * dpr);
      canvas.height = Math.round(viewportHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    syncSkyPopulation();
  }

  function launchRocketTo(targetX, targetY, forcedStyle = null, forcedPalette = null) {
    if (!skyCtx) {
      return;
    }
    const clampedX = Math.max(28, Math.min(viewportWidth - 28, targetX));
    const clampedY = Math.max(54, Math.min(viewportHeight * 0.72, targetY));

    const startX = clampedX + randomBetween(-60, 60);
    const startY = viewportHeight + 10;
    const distance = Math.hypot(clampedX - startX, clampedY - startY);
    const speed = randomBetween(520, 680);
    const flightDuration = Math.max(0.42, Math.min(0.95, distance / speed));
    const palette = forcedPalette || pickRandom(CARD_CONFIG.fireworks.palettes);

    rockets.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: clampedX,
      targetY: clampedY,
      elapsed: 0,
      duration: flightDuration,
      color: palette[0],
      palette,
      style: forcedStyle,
      trail: []
    });
  }

  function launchHeartRocket(targetX, targetY) {
    launchRocketTo(targetX, targetY, 'heart', CARD_CONFIG.fireworks.heartPalette);
  }

  function launchRandomRocket() {
    const sideRoll = Math.random();
    let x;
    if (sideRoll < 0.4) {
      x = randomBetween(viewportWidth * 0.08, viewportWidth * 0.33);
    } else if (sideRoll < 0.8) {
      x = randomBetween(viewportWidth * 0.67, viewportWidth * 0.92);
    } else {
      x = randomBetween(viewportWidth * 0.3, viewportWidth * 0.7);
    }
    const y = randomBetween(viewportHeight * 0.12, viewportHeight * 0.38);
    launchRocketTo(x, y);
  }

  function launchSalvo(count) {
    for (let i = 0; i < count; i += 1) {
      salvoTimers.push(window.setTimeout(launchRandomRocket, i * 190));
    }
  }

  function launchHeartSalvo() {
    launchHeartRocket(pickSideX(), randomBetween(viewportHeight * 0.16, viewportHeight * 0.34));
    launchSalvo(2);
  }

  function explodeFirework(x, y, palette, forcedStyle) {
    const styles = ['heart', 'chrysanthemum', 'willow', 'ring', 'starburst'];
    const style = forcedStyle || styles[styleCounter % styles.length];
    styleCounter += 1;

    SoundFX.playFirework();

    const baseCount = reducedMotionQuery.matches
      ? 24
      : viewportWidth < 640
        ? 46
        : 64;

    if (style === 'heart') {
      const heartCount = reducedMotionQuery.matches ? 28 : 54;
      const scale = viewportWidth < 640 ? 6.2 : 8.4;
      for (let i = 0; i < heartCount; i += 1) {
        const t = (Math.PI * 2 * i) / heartCount;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        fwParticles.push({
          x,
          y,
          vx: hx * scale * randomBetween(0.95, 1.05),
          vy: hy * scale * randomBetween(0.95, 1.05),
          size: randomBetween(2.0, 3.3),
          color: i % 4 === 0 ? '#fae7b0' : palette[i % palette.length],
          life: 0,
          maxLife: randomBetween(1.15, 1.65),
          gravity: 34,
          drag: 0.2,
          twinkle: i % 3 === 0,
          isStar: i % 9 === 0
        });
      }
      return;
    }

    if (style === 'ring') {
      const ringSpeed = randomBetween(135, 195);
      for (let i = 0; i < baseCount; i += 1) {
        const angle = (Math.PI * 2 * i) / baseCount;
        const speed = ringSpeed * randomBetween(0.95, 1.05);
        fwParticles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: randomBetween(1.8, 3.0),
          color: palette[i % palette.length],
          life: 0,
          maxLife: randomBetween(0.95, 1.35),
          gravity: 56,
          drag: 0.22,
          twinkle: false,
          isStar: i % 8 === 0
        });
      }
      return;
    }

    if (style === 'willow') {
      const count = Math.round(baseCount * 0.9);
      for (let i = 0; i < count; i += 1) {
        const angle = randomBetween(0, Math.PI * 2);
        const speed = randomBetween(60, 175);
        fwParticles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          size: randomBetween(1.6, 2.7),
          color: i % 2 === 0 ? '#fae7b0' : '#e2b857',
          life: 0,
          maxLife: randomBetween(1.4, 2.1),
          gravity: 122,
          drag: 0.34,
          twinkle: true,
          isStar: false
        });
      }
      return;
    }

    if (style === 'starburst') {
      const points = 5;
      for (let i = 0; i < baseCount; i += 1) {
        const t = (Math.PI * 2 * i) / baseCount;
        const r = 0.58 + 0.42 * Math.abs(Math.cos((points * t) / 2));
        const speed = r * randomBetween(155, 220);
        fwParticles.push({
          x,
          y,
          vx: Math.cos(t) * speed,
          vy: Math.sin(t) * speed,
          size: randomBetween(1.9, 3.3),
          color: palette[i % palette.length],
          life: 0,
          maxLife: randomBetween(1.0, 1.5),
          gravity: 68,
          drag: 0.25,
          twinkle: true,
          isStar: i % 5 === 0
        });
      }
      return;
    }

    // Chrysanthemum
    for (let i = 0; i < baseCount; i += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(55, 225) * (0.45 + 0.55 * Math.sqrt(Math.random()));
      fwParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: randomBetween(1.8, 3.2),
        color: palette[i % palette.length],
        life: 0,
        maxLife: randomBetween(0.95, 1.55),
        gravity: 82,
        drag: 0.24,
        twinkle: i % 4 === 0,
        isStar: i % 9 === 0
      });
    }
  }

  function spawnCardBurst() {
    if (!burstCtx || !cardScene) {
      return;
    }

    const rect = cardScene.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const count = reducedMotionQuery.matches
      ? CARD_CONFIG.burst.countReduced
      : CARD_CONFIG.burst.count;
    const colors = CARD_CONFIG.burst.colors;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    for (let i = 0; i < count; i += 1) {
      const edge = i % 4;
      let x;
      let y;

      if (edge === 0) {
        x = randomBetween(rect.left, rect.right);
        y = rect.top;
      } else if (edge === 1) {
        x = rect.right;
        y = randomBetween(rect.top, rect.bottom);
      } else if (edge === 2) {
        x = randomBetween(rect.left, rect.right);
        y = rect.bottom;
      } else {
        x = rect.left;
        y = randomBetween(rect.top, rect.bottom);
      }

      const angle = Math.atan2(y - centerY, x - centerX) + randomBetween(-0.5, 0.5);
      const speed = reducedMotionQuery.matches
        ? randomBetween(28, 65)
        : randomBetween(85, 240);

      burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomBetween(14, 48),
        size: randomBetween(3.2, 7.6),
        rotation: randomBetween(0, Math.PI * 2),
        rotationSpeed: randomBetween(-4.5, 4.5),
        life: 0,
        maxLife: randomBetween(0.75, 1.3),
        color: colors[i % colors.length],
        gravity: 74,
        drag: 0.18,
        shape: i % 3 === 2 ? 'dot' : 'star'
      });
    }

    burstCanvasNeedsClear = true;
  }

  function spawnChampagneFountain(buttonRect) {
    if (!burstCtx || !buttonRect.width) {
      return;
    }

    const originX = buttonRect.left + buttonRect.width / 2;
    const originY = buttonRect.top + buttonRect.height / 2;
    const count = reducedMotionQuery.matches ? 10 : 38;
    const colors = ['#fff8e2', '#fae7b0', '#f3d27a', '#e05054', '#7ed184'];

    for (let i = 0; i < count; i += 1) {
      const spread = randomBetween(-Math.PI * 0.85, -Math.PI * 0.15);
      const speed = randomBetween(110, 310);
      burstParticles.push({
        x: originX + randomBetween(-28, 28),
        y: originY + randomBetween(-6, 6),
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed,
        size: randomBetween(2.6, 6.2),
        rotation: randomBetween(0, Math.PI * 2),
        rotationSpeed: randomBetween(-5, 5),
        life: 0,
        maxLife: randomBetween(0.85, 1.45),
        color: colors[i % colors.length],
        gravity: 165,
        drag: 0.32,
        shape: i % 2 === 0 ? 'bubble' : 'star'
      });
    }

    burstCanvasNeedsClear = true;
  }

  function spawnCursorSpark(x, y) {
    if (!burstCtx) {
      return;
    }
    const colors = ['#fff8e2', '#fae7b0', '#e05054', '#7ed184'];
    for (let i = 0; i < 2; i += 1) {
      burstParticles.push({
        x: x + randomBetween(-3, 3),
        y: y + randomBetween(-3, 3),
        vx: randomBetween(-24, 24),
        vy: randomBetween(-22, 16),
        size: randomBetween(1.8, 3.4),
        rotation: randomBetween(0, Math.PI * 2),
        rotationSpeed: randomBetween(-3, 3),
        life: 0,
        maxLife: randomBetween(0.32, 0.55),
        color: pickRandom(colors),
        gravity: 34,
        drag: 0.35,
        shape: i === 0 ? 'star' : 'dot'
      });
    }
    burstCanvasNeedsClear = true;
  }

  function drawFourPointStar(ctx, size) {
    const inner = size * 0.32;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(inner, -inner);
    ctx.lineTo(size, 0);
    ctx.lineTo(inner, inner);
    ctx.lineTo(0, size);
    ctx.lineTo(-inner, inner);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-inner, -inner);
    ctx.closePath();
    ctx.fill();
  }

  function updateAndDrawSky(dt, nowMs, elapsedSec) {
    if (!skyCtx) {
      return;
    }

    skyCtx.clearRect(0, 0, viewportWidth, viewportHeight);

    // 1. Funkelnde Sterne
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const twinkle = reducedMotionQuery.matches
        ? 0.85
        : 0.62 + 0.38 * Math.sin(elapsedSec * s.twinkleFreq + s.phase);
      skyCtx.globalAlpha = s.baseAlpha * twinkle;
      skyCtx.fillStyle = s.tint;
      skyCtx.beginPath();
      skyCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      skyCtx.fill();
    }

    // 2. Schwebender goldener Champagner-Staub
    for (let i = 0; i < goldDust.length; i += 1) {
      const d = goldDust[i];
      d.y += d.vy * dt;
      d.x += Math.sin(elapsedSec * d.driftFreq + d.phase) * d.driftAmp * dt;
      if (d.y < -12) {
        d.y = viewportHeight + 10;
        d.x = Math.random() * viewportWidth;
      }
      skyCtx.globalAlpha = d.alpha;
      skyCtx.fillStyle = '#fae7b0';
      skyCtx.beginPath();
      skyCtx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      skyCtx.fill();
    }

    skyCtx.globalAlpha = 1;

    // 3. Automatisches Feuerwerk
    if (!reducedMotionQuery.matches && nowMs >= nextAutoRocketAt) {
      launchRandomRocket();
      nextAutoRocketAt =
        nowMs + randomBetween(CARD_CONFIG.fireworks.minIntervalMs, CARD_CONFIG.fireworks.maxIntervalMs);
    }

    // 4. Fliegende Raketen
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.elapsed += dt;
      const t = Math.min(1, r.elapsed / r.duration);
      const eased = 1 - Math.pow(1 - t, 2.2);

      r.x = r.startX + (r.targetX - r.startX) * eased;
      r.y = r.startY + (r.targetY - r.startY) * eased;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) {
        r.trail.shift();
      }

      for (let j = 0; j < r.trail.length; j += 1) {
        const pt = r.trail[j];
        const frac = (j + 1) / r.trail.length;
        skyCtx.globalAlpha = frac * 0.6;
        skyCtx.fillStyle = r.color;
        skyCtx.beginPath();
        skyCtx.arc(pt.x, pt.y, 1.2 + frac * 1.4, 0, Math.PI * 2);
        skyCtx.fill();
      }

      if (t >= 1) {
        explodeFirework(r.targetX, r.targetY, r.palette, r.style);
        rockets.splice(i, 1);
      }
    }

    // 5. Feuerwerks-Funken
    for (let i = fwParticles.length - 1; i >= 0; i -= 1) {
      const p = fwParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        fwParticles.splice(i, 1);
        continue;
      }

      const dragFactor = Math.pow(p.drag, dt);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const progress = p.life / p.maxLife;
      const twinkleFactor =
        p.twinkle && progress > 0.45
          ? 0.45 + 0.55 * Math.abs(Math.sin(elapsedSec * 22 + i))
          : 1;
      const alpha = Math.max(0, (1 - progress * progress) * twinkleFactor);

      skyCtx.save();
      skyCtx.globalAlpha = alpha;
      skyCtx.fillStyle = p.color;
      skyCtx.shadowColor = p.color;
      skyCtx.shadowBlur = 7;

      if (p.isStar) {
        skyCtx.translate(p.x, p.y);
        drawFourPointStar(skyCtx, p.size * 1.8);
      } else {
        skyCtx.beginPath();
        skyCtx.arc(p.x, p.y, p.size * (1 - progress * 0.35), 0, Math.PI * 2);
        skyCtx.fill();
      }
      skyCtx.restore();
    }

    skyCtx.globalAlpha = 1;
  }

  function updateAndDrawBurst(dt) {
    if (!burstCtx) {
      return;
    }

    if (burstParticles.length === 0) {
      if (burstCanvasNeedsClear) {
        burstCtx.clearRect(0, 0, viewportWidth, viewportHeight);
        burstCanvasNeedsClear = false;
      }
      return;
    }

    burstCtx.clearRect(0, 0, viewportWidth, viewportHeight);

    for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
      const p = burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        burstParticles.splice(i, 1);
        continue;
      }

      const dragFactor = Math.pow(p.drag, dt);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;

      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress * progress);
      const scale = 1 - progress * 0.3;

      burstCtx.save();
      burstCtx.translate(p.x, p.y);
      burstCtx.rotate(p.rotation);
      burstCtx.scale(scale, scale);
      burstCtx.globalAlpha = alpha;
      burstCtx.fillStyle = p.color;
      burstCtx.shadowColor = 'rgba(250, 231, 176, 0.72)';
      burstCtx.shadowBlur = 7;

      if (p.shape === 'star') {
        drawFourPointStar(burstCtx, p.size);
      } else if (p.shape === 'bubble') {
        burstCtx.strokeStyle = p.color;
        burstCtx.lineWidth = 1.2;
        burstCtx.beginPath();
        burstCtx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
        burstCtx.fillStyle = 'rgba(255, 248, 226, 0.25)';
        burstCtx.fill();
        burstCtx.stroke();
      } else {
        burstCtx.beginPath();
        burstCtx.arc(0, 0, p.size * 0.44, 0, Math.PI * 2);
        burstCtx.fill();
      }
      burstCtx.restore();
    }
  }

  function animate(timestamp) {
    if (!lastFrameTime) {
      lastFrameTime = timestamp;
    }

    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    lastFrameTime = timestamp;

    updateAndDrawSky(dt, timestamp, timestamp / 1000);
    updateAndDrawBurst(dt);

    rafId = window.requestAnimationFrame(animate);
  }

  function startAnimationLoop() {
    if (rafId !== null) {
      return;
    }
    lastFrameTime = 0;
    rafId = window.requestAnimationFrame(animate);
  }

  function stopAnimationLoop() {
    if (rafId === null) {
      return;
    }
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  function init() {
    applyCardContent();
    bindInteractions();
    resizeCanvases();
    startCountdown();
    startAnimationLoop();

    // Kleines Firmenname-Herz-Begrüßungsfeuerwerk kurz nach dem Öffnen
    if (!reducedMotionQuery.matches) {
      nextAutoRocketAt = performance.now() + 2500;
      salvoTimers.push(window.setTimeout(launchHeartSalvo, 420));
    }

    window.addEventListener('resize', resizeCanvases, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAnimationLoop();
        stopCountdown();
      } else {
        startCountdown();
        startAnimationLoop();
      }
    });

    const handleReducedMotionChange = () => {
      if (reducedMotionQuery.matches) {
        resetTilt();
      }
      syncSkyPopulation();
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }
  }

  init();
})();
