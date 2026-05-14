/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — main.js
   Motor principal: loop, audio, partículas, pantallas
══════════════════════════════════════════════════════ */

'use strict';

/* ────────────────────────────────────────────────────
   ESTADO GLOBAL
──────────────────────────────────────────────────── */
const IW = {
  /* Estado de la aplicación */
  currentScreen: 'loadingScreen',
  selectedChar:  0,
  selectedMap:   0,
  selectedWeapon: 0,

  /* Audio */
  audioCtx: null,
  musicGain: null,
  sfxGain:   null,
  musicEnabled: true,
  sfxEnabled:   true,
  musicVolume: 0.4,
  sfxVolume:   0.8,

  /* Partículas globales (menú) */
  bgParticles: [],

  /* Cursor custom */
  cursorX: 0,
  cursorY: 0,

  /* Canvas de fondo */
  bgCanvas: null,
  bgCtx: null,
  stars: [],

  /* Callbacks de fotograma */
  rafId: null,
};

/* ════════════════════════════════════════════════════
   INICIALIZACIÓN
══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initBgCanvas();
  initCursor();
  initAudioContext();
  runLoadingSequence();
  requestAnimationFrame(globalLoop);
});

/* ─── Canvas de fondo (estrellas) ─── */
function initBgCanvas() {
  const canvas = document.getElementById('bgCanvas');
  IW.bgCanvas = canvas;
  IW.bgCtx    = canvas.getContext('2d');
  resizeBgCanvas();
  window.addEventListener('resize', resizeBgCanvas);

  // Generar estrellas
  IW.stars = Array.from({ length: 280 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.5 + 0.2,
    speed: Math.random() * 0.00015 + 0.00005,
    opacity: Math.random() * 0.8 + 0.2,
    pulse: Math.random() * Math.PI * 2,
    color: Math.random() > 0.85 ? '#00d4ff' :
           Math.random() > 0.7  ? '#a0c4ff' : '#ffffff',
  }));

  // Nebulosas de fondo
  IW.nebulae = Array.from({ length: 4 }, () => ({
    x: Math.random(),
    y: Math.random(),
    rx: 200 + Math.random() * 300,
    ry: 150 + Math.random() * 200,
    hue: Math.random() > 0.5 ? '200' : '260',
    alpha: 0.04 + Math.random() * 0.04,
  }));
}

function resizeBgCanvas() {
  IW.bgCanvas.width  = window.innerWidth;
  IW.bgCanvas.height = window.innerHeight;
}

/* ─── Cursor personalizado ─── */
function initCursor() {
  const cursor = document.createElement('div');
  cursor.className = 'custom-cursor';
  cursor.innerHTML = '<div class="cursor-ring"></div><div class="cursor-dot"></div>';
  document.body.appendChild(cursor);

  document.addEventListener('mousemove', e => {
    IW.cursorX = e.clientX;
    IW.cursorY = e.clientY;
    cursor.style.left = e.clientX + 'px';
    cursor.style.top  = e.clientY + 'px';
  });

  document.addEventListener('mousedown', () => cursor.classList.add('clicking'));
  document.addEventListener('mouseup',   () => cursor.classList.remove('clicking'));

  document.addEventListener('mouseover', e => {
    if (e.target.matches('button, a, [data-action], .nav-btn, .char-card, .weapon-card, .map-card'))
      cursor.classList.add('hovering');
    else
      cursor.classList.remove('hovering');
  });
}

/* ─── AudioContext ─── */
function initAudioContext() {
  try {
    IW.audioCtx  = new (window.AudioContext || window.webkitAudioContext)();
    IW.musicGain = IW.audioCtx.createGain();
    IW.sfxGain   = IW.audioCtx.createGain();
    IW.musicGain.gain.value = IW.musicVolume;
    IW.sfxGain.gain.value   = IW.sfxVolume;
    IW.musicGain.connect(IW.audioCtx.destination);
    IW.sfxGain.connect(IW.audioCtx.destination);
  } catch(e) {
    console.warn('AudioContext no disponible');
  }
}

/* ─── Loop global (fondo + FPS independiente) ─── */
function globalLoop(ts) {
  drawBackground(ts);
  requestAnimationFrame(globalLoop);
}

function drawBackground(ts) {
  const ctx = IW.bgCtx;
  const W = IW.bgCanvas.width;
  const H = IW.bgCanvas.height;
  ctx.clearRect(0, 0, W, H);

  // Fondo degradado espacial
  const grad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W,H)/1.4);
  grad.addColorStop(0,   '#061025');
  grad.addColorStop(0.5, '#040c1e');
  grad.addColorStop(1,   '#020810');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Nebulosas
  IW.nebulae.forEach(n => {
    const g = ctx.createRadialGradient(n.x*W, n.y*H, 0, n.x*W, n.y*H, n.rx);
    g.addColorStop(0,   `hsla(${n.hue},80%,55%,${n.alpha})`);
    g.addColorStop(0.5, `hsla(${n.hue},60%,35%,${n.alpha*0.4})`);
    g.addColorStop(1,   'transparent');
    ctx.save();
    ctx.scale(1, n.ry/n.rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x*W, n.y*H*(n.rx/n.ry), n.rx, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  });

  // Estrellas
  IW.stars.forEach(s => {
    s.y -= s.speed;
    if (s.y < 0) { s.y = 1; s.x = Math.random(); }
    s.pulse += 0.02;
    const op = s.opacity * (0.7 + 0.3 * Math.sin(s.pulse));
    ctx.save();
    ctx.globalAlpha = op;
    ctx.fillStyle = s.color;
    ctx.shadowBlur  = s.r > 1 ? 6 : 0;
    ctx.shadowColor = s.color;
    ctx.beginPath();
    ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

/* ════════════════════════════════════════════════════
   SECUENCIA DE CARGA
══════════════════════════════════════════════════════ */
const LOAD_STEPS = [
  'INICIALIZANDO SISTEMAS...',
  'CARGANDO ARMADURA MJOLNIR...',
  'CALIBRANDO SENSORES NEURONALES...',
  'CONECTANDO AL SERVIDOR UNSC...',
  'CARGANDO ARSENAL DE COMBATE...',
  'PREPARANDO ZONAS DE COMBATE...',
  'INICIALIZANDO IA ENEMIGA...',
  'SINCRONIZANDO HUD...',
  'SISTEMAS LISTOS — SPARTAN EN LÍNEA',
];

function runLoadingSequence() {
  const bar    = document.getElementById('loadBar');
  const status = document.getElementById('loadStatus');
  let step = 0;

  function nextStep() {
    if (step >= LOAD_STEPS.length) {
      setTimeout(() => {
        document.getElementById('loadingScreen').classList.add('fade-out');
        setTimeout(() => {
          document.getElementById('loadingScreen').style.display = 'none';
          showScreen('mainMenu');
          spawnMenuParticles();
        }, 800);
      }, 400);
      return;
    }
    status.textContent = LOAD_STEPS[step];
    bar.style.width = ((step + 1) / LOAD_STEPS.length * 100) + '%';
    step++;
    setTimeout(nextStep, 260 + Math.random() * 200);
  }
  setTimeout(nextStep, 600);
}

/* ════════════════════════════════════════════════════
   GESTIÓN DE PANTALLAS
══════════════════════════════════════════════════════ */
function showScreen(id) {
  // Ocultar actual
  const prev = document.querySelector('.screen:not(.hidden)');
  if (prev) prev.classList.add('hidden');

  const screen = document.getElementById(id);
  if (!screen) return;
  screen.classList.remove('hidden');
  screen.classList.add('fade-in');
  IW.currentScreen = id;

  // Eliminar clase de animación después
  screen.addEventListener('animationend', () => screen.classList.remove('fade-in'), { once: true });
}

function goBack(targetId) {
  showScreen(targetId);
}

/* ════════════════════════════════════════════════════
   AUDIO SINTÉTICO
══════════════════════════════════════════════════════ */

/** Genera un tono simple */
function playTone(freq, duration, type = 'sine', gainVal = 0.15) {
  if (!IW.audioCtx || !IW.sfxEnabled) return;
  try {
    const osc  = IW.audioCtx.createOscillator();
    const gain = IW.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(IW.sfxGain);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, IW.audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, IW.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, IW.audioCtx.currentTime + duration);
    osc.start();
    osc.stop(IW.audioCtx.currentTime + duration);
  } catch(e) {}
}

/** Sonido de clic de UI */
function playSfxClick() {
  playTone(880, 0.08, 'square', 0.1);
  setTimeout(() => playTone(1200, 0.05, 'square', 0.06), 40);
}

/** Sonido de hover */
function playSfxHover() {
  playTone(660, 0.05, 'sine', 0.05);
}

/** Sonido de disparo */
function playSfxShoot(type = 'rifle') {
  if (!IW.audioCtx || !IW.sfxEnabled) return;
  try {
    const bufSize = IW.audioCtx.sampleRate * 0.12;
    const buffer  = IW.audioCtx.createBuffer(1, bufSize, IW.audioCtx.sampleRate);
    const data    = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2);
    }
    const src  = IW.audioCtx.createBufferSource();
    const gain = IW.audioCtx.createGain();
    const filter = IW.audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = type === 'sniper' ? 200 : type === 'shotgun' ? 100 : 800;
    filter.Q.value = 0.8;
    src.buffer = buffer;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(IW.sfxGain);
    gain.gain.value = 0.6;
    src.start();
  } catch(e) {}
}

/** Sonido de explosión */
function playSfxExplosion() {
  if (!IW.audioCtx || !IW.sfxEnabled) return;
  try {
    const dur  = IW.audioCtx.sampleRate * 0.6;
    const buf  = IW.audioCtx.createBuffer(1, dur, IW.audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < dur; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dur, 1.5);
    }
    const src  = IW.audioCtx.createBufferSource();
    const gain = IW.audioCtx.createGain();
    const filter = IW.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    src.buffer = buf;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(IW.sfxGain);
    gain.gain.value = 0.8;
    src.start();
  } catch(e) {}
}

/** Sonido de escudo */
function playSfxShield() {
  playTone(440, 0.3, 'sine', 0.15);
  playTone(550, 0.2, 'sine', 0.08);
}

/** Sonido de daño recibido */
function playSfxHit() {
  playTone(200, 0.15, 'sawtooth', 0.25);
}

/** Sonido de recarga */
function playSfxReload() {
  playTone(300, 0.1, 'square', 0.12);
  setTimeout(() => playTone(500, 0.1, 'square', 0.1), 120);
  setTimeout(() => playTone(700, 0.08, 'square', 0.08), 260);
}

/** Genera música ambiental procedural */
function startAmbientMusic() {
  if (!IW.audioCtx || !IW.musicEnabled) return;
  const notes = [55, 65.4, 73.4, 82.4, 98, 110];
  let idx = 0;

  function playNote() {
    if (!IW.musicEnabled) return;
    const osc  = IW.audioCtx.createOscillator();
    const gain = IW.audioCtx.createGain();
    const rev  = IW.audioCtx.createConvolver();
    osc.connect(gain);
    gain.connect(IW.musicGain);
    osc.type = 'sine';
    osc.frequency.value = notes[idx % notes.length] * (Math.random() > 0.7 ? 2 : 1);
    idx++;
    gain.gain.setValueAtTime(0, IW.audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, IW.audioCtx.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(0, IW.audioCtx.currentTime + 2.5);
    osc.start();
    osc.stop(IW.audioCtx.currentTime + 3);
    setTimeout(playNote, 1800 + Math.random() * 1200);
  }
  playNote();
}

/* ════════════════════════════════════════════════════
   PARTÍCULAS DEL MENÚ
══════════════════════════════════════════════════════ */
function spawnMenuParticles() {
  const container = document.getElementById('mainMenu');
  if (!container) return;

  function spawnOne() {
    if (IW.currentScreen !== 'mainMenu') return;
    const p = document.createElement('div');
    p.className = 'menu-particle';
    const size  = Math.random() * 3 + 1;
    const dur   = 6 + Math.random() * 8;
    const delay = Math.random() * 2;
    const colors = ['#00d4ff','#00ffcc','#0a84ff','#a855f7','#ff6b00'];
    const color  = colors[Math.floor(Math.random() * colors.length)];

    p.style.cssText = `
      width:${size}px;height:${size}px;
      left:${Math.random()*100}%;
      bottom:-10px;
      background:${color};
      box-shadow:0 0 ${size*3}px ${color};
      animation-duration:${dur}s;
      animation-delay:${delay}s;
    `;
    container.appendChild(p);
    setTimeout(() => p.remove(), (dur + delay) * 1000);
    setTimeout(spawnOne, 300 + Math.random() * 500);
  }
  spawnOne();
  startAmbientMusic();
}

/* ════════════════════════════════════════════════════
   EFECTOS VISUALES UTILITARIOS
══════════════════════════════════════════════════════ */

/** Crea un popup de puntos en pantalla */
function createScorePopup(x, y, text, color = '#ff6b00') {
  const el = document.createElement('div');
  el.className = 'score-popup';
  el.textContent = text;
  el.style.left  = x + 'px';
  el.style.top   = y + 'px';
  el.style.color = color;
  document.getElementById('hud').appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/** Añade entrada al kill feed */
function addKillFeed(text, color = '#fff') {
  const feed  = document.getElementById('killFeed');
  const entry = document.createElement('div');
  entry.className = 'kill-entry';
  entry.textContent = text;
  entry.style.borderLeftColor = color;
  feed.appendChild(entry);
  setTimeout(() => {
    entry.style.transition = 'opacity 0.5s ease';
    entry.style.opacity = '0';
    setTimeout(() => entry.remove(), 500);
  }, 2500);
}

/* ════════════════════════════════════════════════════
   DELEGACIÓN DE EVENTOS GLOBAL
══════════════════════════════════════════════════════ */
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (btn) {
    if (IW.audioCtx && IW.audioCtx.state === 'suspended') {
      IW.audioCtx.resume();
    }
    playSfxClick();
    handleAction(btn.dataset.action, btn);
  }

  const backBtn = e.target.closest('[data-back]');
  if (backBtn) {
    playSfxClick();
    showScreen(backBtn.dataset.back);
  }
});

document.addEventListener('mouseover', e => {
  if (e.target.closest('.nav-btn, .char-card, .weapon-card, .map-card'))
    playSfxHover();
});

function handleAction(action, el) {
  switch(action) {
    case 'play':
      showScreen('mapSelect');
      window.MENU && window.MENU.buildMaps();
      break;
    case 'multiplayer':
      // Mostrar modal "próximamente"
      showToast('MULTIJUGADOR EN LÍNEA — PRÓXIMAMENTE');
      break;
    case 'customize':
      showScreen('customizeScreen');
      window.MENU && window.MENU.buildCustomize();
      window.MENU && window.MENU.renderCustomChar();
      break;
    case 'weapons':
      showScreen('weaponsScreen');
      window.MENU && window.MENU.buildWeapons();
      break;
    case 'options':
      showScreen('optionsScreen');
      window.MENU && window.MENU.buildOptions();
      break;
    case 'exitGame':
      showToast('CERRANDO SESIÓN... — HASTA PRONTO, SPARTAN');
      break;
    case 'selectChar':
      IW.selectedChar = parseInt(el.dataset.idx || 0);
      window.MENU && window.MENU.updateCharInfo(IW.selectedChar);
      break;
    case 'selectWeapon':
      IW.selectedWeapon = parseInt(el.dataset.idx || 0);
      window.MENU && window.MENU.showWeaponDetail(IW.selectedWeapon);
      break;
    case 'selectMap':
      IW.selectedMap = parseInt(el.dataset.idx || 0);
      // Iniciar juego
      showScreen('gameScreen');
      setTimeout(() => window.GAME && window.GAME.init(), 100);
      break;
  }
}

/* ── Toast de notificación ── */
function showToast(msg) {
  const existing = document.querySelector('.iw-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'iw-toast';
  toast.textContent = msg;
  toast.style.cssText = `
    position:fixed; bottom:80px; left:50%; transform:translateX(-50%);
    background:rgba(0,10,25,0.9); border:1px solid rgba(0,212,255,0.4);
    color:#00d4ff; font-family:'Orbitron',sans-serif; font-size:0.7rem;
    letter-spacing:0.2em; padding:12px 30px; z-index:9999;
    box-shadow:0 0 20px rgba(0,212,255,0.3);
    animation:toastAnim 3s ease both;
    clip-path:polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
  `;
  document.body.appendChild(toast);

  // Inyectar keyframe si no existe
  if (!document.getElementById('toastStyle')) {
    const s = document.createElement('style');
    s.id = 'toastStyle';
    s.textContent = `@keyframes toastAnim {
      0%{opacity:0;transform:translateX(-50%) translateY(20px)}
      15%{opacity:1;transform:translateX(-50%) translateY(0)}
      70%{opacity:1;transform:translateX(-50%) translateY(0)}
      100%{opacity:0;transform:translateX(-50%) translateY(-10px)}
    }`;
    document.head.appendChild(s);
  }
  setTimeout(() => toast.remove(), 3000);
}

/* ════════════════════════════════════════════════════
   EXPONER API GLOBAL
══════════════════════════════════════════════════════ */
window.IW           = IW;
window.showScreen   = showScreen;
window.playSfxClick = playSfxClick;
window.playSfxShoot = playSfxShoot;
window.playSfxExplosion = playSfxExplosion;
window.playSfxShield    = playSfxShield;
window.playSfxHit       = playSfxHit;
window.playSfxReload    = playSfxReload;
window.createScorePopup = createScorePopup;
window.addKillFeed      = addKillFeed;
window.showToast        = showToast;
