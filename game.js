/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — game.js
   Motor principal del juego: loop, oleadas, minimapa, pausa
══════════════════════════════════════════════════════ */

'use strict';

/* ════════════════════════════════════════════════════
   MÓDULO PRINCIPAL DEL JUEGO
══════════════════════════════════════════════════════ */
const GAME = {

  /* ── Canvas y contexto ── */
  canvas: null,
  ctx: null,
  mmCanvas: null,
  mmCtx: null,
  W: 0, H: 0,

  /* ── Estado de juego ── */
  running: false,
  paused: false,
  rafId: null,
  lastTime: 0,
  frame: 0,

  /* ── Entidades ── */
  map: null,
  enemies: [],
  bullets: [],

  /* ── Sistema de oleadas ── */
  wave: 0,
  waveTimer: 0,
  waveDuration: 3600,   // frames hasta siguiente oleada (60 seg)
  betweenWaves: false,
  betweenTimer: 0,

  /* ── Temporizador de misión ── */
  missionTime: 300,     // segundos
  missionTimer: 0,      // frames acumulados

  /* ── Cámara ── */
  camX: 0, camY: 0,
  camTargetX: 0, camTargetY: 0,
  camShake: 0,

  /* ════════════════════════════════════════════════
     INICIALIZACIÓN
  ════════════════════════════════════════════════ */
  init() {
    this.canvas   = document.getElementById('gameCanvas');
    this.ctx      = this.canvas.getContext('2d');
    this.mmCanvas = document.getElementById('minimap');
    this.mmCtx    = this.mmCanvas.getContext('2d');

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    // Crear mapa según selección
    this.map = MAP_FACTORY.create(IW.selectedMap);

    // Inicializar jugador
    PLAYER.init(this.map.w, this.map.h);
    PLAYER.bindInput(this.canvas);

    // Añadir elemento de recarga al HUD
    this.injectReloadBar();

    // Añadir vignette de daño
    const vig = document.createElement('div');
    vig.className = 'damage-vignette';
    document.getElementById('gameScreen').appendChild(vig);

    // Primera oleada
    this.wave   = 0;
    this.enemies = [];
    this.bullets = [];
    this.missionTimer = 0;
    BULLET_SYSTEM.impactParticles = [];
    EXPLOSION_SYSTEM.explosions   = [];

    this.spawnWave();
    this.running = true;
    this.paused  = false;

    // Controles de pausa/gameover
    this.bindGameControls();

    // Iniciar loop
    this.lastTime = performance.now();
    this.loop(this.lastTime);

    // Actualizar nombre de mapa
    const mn = window.MAPS ? MAPS[IW.selectedMap] : null;
    if (mn) showToast('ZONA DE COMBATE: ' + mn.name);
  },

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.W = this.canvas.width;
    this.H = this.canvas.height;
  },

  injectReloadBar() {
    if (document.querySelector('.reload-progress')) return;
    const el = document.createElement('div');
    el.className = 'reload-progress';
    el.innerHTML = `<div class="reload-text">RECARGANDO...</div>
                    <div class="reload-bar-wrap">
                      <div class="reload-bar-fill" style="width:0%"></div>
                    </div>`;
    document.getElementById('hud').appendChild(el);
  },

  bindGameControls() {
    // Pausa
    document.addEventListener('keydown', e => {
      if (e.code === 'Escape' && this.running) this.togglePause();
    });

    document.getElementById('resumeBtn')?.addEventListener('click', () => this.togglePause());
    document.getElementById('pauseExitBtn')?.addEventListener('click', () => {
      this.running = false;
      cancelAnimationFrame(this.rafId);
      showScreen('mainMenu');
      spawnMenuParticles();
    });

    document.getElementById('goRetryBtn')?.addEventListener('click', () => {
      document.getElementById('gameoverOverlay').classList.add('hidden');
      this.init();
    });

    document.getElementById('goMenuBtn')?.addEventListener('click', () => {
      document.getElementById('gameoverOverlay').classList.add('hidden');
      this.running = false;
      cancelAnimationFrame(this.rafId);
      showScreen('mainMenu');
    });
  },

  togglePause() {
    this.paused = !this.paused;
    document.getElementById('pauseOverlay').classList.toggle('hidden', !this.paused);
    playSfxClick();
    if (!this.paused) {
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
  },

  /* ════════════════════════════════════════════════
     LOOP PRINCIPAL
  ════════════════════════════════════════════════ */
  loop(ts) {
    if (!this.running || this.paused) return;
    const dt = Math.min((ts - this.lastTime) / 16.67, 3);
    this.lastTime = ts;
    this.frame++;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(t => this.loop(t));
  },

  /* ════════════════════════════════════════════════
     UPDATE
  ════════════════════════════════════════════════ */
  update(dt) {
    // ── Jugador ──
    PLAYER.update(this.map);

    // ── Cámara ──
    this.updateCamera();

    // ── Mapa ──
    this.map.update();

    // ── Enemigos ──
    this.enemies.forEach(e => e.update(PLAYER, this.map, this.bullets));
    this.enemies = this.enemies.filter(e => e.alive || e.deathParticles.length > 0);

    // ── Balas ──
    BULLET_SYSTEM.update(this.bullets, this.enemies, PLAYER, this.map);
    BULLET_SYSTEM.updateParticles();

    // ── Explosiones ──
    EXPLOSION_SYSTEM.update(this.enemies, PLAYER);

    // ── Oleadas ──
    this.updateWaves();

    // ── Timer de misión ──
    this.updateMissionTimer(dt);

    // ── Camera shake decay ──
    if (this.camShake > 0) this.camShake *= 0.85;
  },

  updateCamera() {
    // La cámara sigue al jugador centrándolo en el viewport
    this.camTargetX = PLAYER.x - this.W / 2;
    this.camTargetY = PLAYER.y - this.H / 2;

    // Clampear a los bordes del mapa
    this.camTargetX = Math.max(0, Math.min(this.map.w - this.W, this.camTargetX));
    this.camTargetY = Math.max(0, Math.min(this.map.h - this.H, this.camTargetY));

    // Suavizar movimiento de cámara
    this.camX += (this.camTargetX - this.camX) * 0.1;
    this.camY += (this.camTargetY - this.camY) * 0.1;
  },

  updateWaves() {
    if (this.betweenWaves) {
      this.betweenTimer--;
      if (this.betweenTimer <= 0) {
        this.betweenWaves = false;
        this.spawnWave();
      }
      return;
    }

    // Verificar si todos los enemigos murieron
    const aliveEnemies = this.enemies.filter(e => e.alive && !e.dying);
    if (aliveEnemies.length === 0 && this.enemies.every(e => !e.alive)) {
      this.betweenWaves = true;
      this.betweenTimer = 180; // 3 segundos entre oleadas
      this.wave++;
      showToast(`OLEADA ${this.wave} COMPLETADA — PREPARANDO SIGUIENTE...`);
      // Bonus de oleada
      if (window.PLAYER) {
        PLAYER.score += 500 * this.wave;
        createScorePopup(this.W / 2, this.H / 2 - 120, `¡OLEADA +${500 * this.wave}!`, '#00ff88');
      }
    }
  },

  spawnWave() {
    const newEnemies = ENEMIES.spawnWave(this.map, this.wave);
    this.enemies.push(...newEnemies);
    showToast(`⚠ OLEADA ${this.wave + 1} — ${newEnemies.length} ENEMIGOS DETECTADOS`);
    // Sacudir cámara
    this.camShake = 8;
    // Regenerar escudo entre oleadas
    if (window.PLAYER) {
      PLAYER.shield = Math.min(PLAYER.maxShield, PLAYER.shield + 30);
    }
  },

  updateMissionTimer(dt) {
    this.missionTimer += dt;
    const elapsed  = Math.floor(this.missionTimer / 60);
    const remaining = Math.max(0, this.missionTime - elapsed);
    const mins = Math.floor(remaining / 60).toString().padStart(2, '0');
    const secs = (remaining % 60).toString().padStart(2, '0');
    const timerEl = document.getElementById('hudTimer');
    if (timerEl) timerEl.textContent = `${mins}:${secs}`;

    if (remaining <= 0 && PLAYER.alive) {
      this.endGame(true);
    }

    // Alerta de tiempo bajo
    if (remaining <= 30 && remaining > 0 && this.frame % 60 < 5) {
      showToast('⚠ TIEMPO CRÍTICO');
    }
  },

  /* ════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════ */
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    // ── Camera shake ──
    const shakeX = (Math.random() - 0.5) * this.camShake;
    const shakeY = (Math.random() - 0.5) * this.camShake;

    ctx.save();
    ctx.translate(-this.camX + shakeX, -this.camY + shakeY);

    // ── Mapa ──
    this.map.draw(ctx);

    // ── Explosiones (debajo de entidades) ──
    EXPLOSION_SYSTEM.draw(ctx);

    // ── Partículas de impacto ──
    BULLET_SYSTEM.drawParticles(ctx);

    // ── Enemigos ──
    this.enemies.forEach(e => e.draw(ctx));

    // ── Jugador ──
    PLAYER.draw(ctx);

    // ── Balas ──
    BULLET_SYSTEM.drawBullets(ctx, this.bullets);

    ctx.restore();

    // ── Minimapa ──
    this.renderMinimap();

    // ── FPS (debug) ──
    if (this.frame % 30 === 0) this._fps = Math.round(1000 / ((performance.now() - this.lastTime + 0.001)));
  },

  renderMinimap() {
    const ctx = this.mmCtx;
    const mmW = this.mmCanvas.width;
    const mmH = this.mmCanvas.height;
    const r   = mmW / 2;

    // Clipear en círculo
    ctx.clearRect(0, 0, mmW, mmH);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r, 0, Math.PI * 2);
    ctx.clip();

    // Fondo
    ctx.fillStyle = 'rgba(0,5,15,0.88)';
    ctx.fillRect(0, 0, mmW, mmH);

    const scaleX = mmW / this.map.w;
    const scaleY = mmH / this.map.h;

    // Paredes
    this.map.walls.forEach(wall => {
      ctx.fillStyle = this.map.accentColor + '30';
      ctx.fillRect(wall.x * scaleX, wall.y * scaleY, wall.w * scaleX, wall.h * scaleY);
    });

    // Enemigos
    this.enemies.forEach(e => {
      if (!e.alive) return;
      ctx.fillStyle = e.glowColor;
      ctx.shadowBlur = 4; ctx.shadowColor = e.glowColor;
      ctx.beginPath();
      ctx.arc(e.x * scaleX, e.y * scaleY, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Jugador
    if (PLAYER.alive) {
      ctx.fillStyle   = '#00ffcc';
      ctx.shadowBlur  = 8;
      ctx.shadowColor = '#00ffcc';
      ctx.beginPath();
      ctx.arc(PLAYER.x * scaleX, PLAYER.y * scaleY, 4, 0, Math.PI * 2);
      ctx.fill();
      // Dirección de mira
      ctx.strokeStyle = '#00ffcc88';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(PLAYER.x * scaleX, PLAYER.y * scaleY);
      ctx.lineTo(
        (PLAYER.x + Math.cos(PLAYER.angle) * 20) * scaleX,
        (PLAYER.y + Math.sin(PLAYER.angle) * 20) * scaleY
      );
      ctx.stroke();
    }

    ctx.restore();

    // Borde del minimapa
    ctx.strokeStyle = this.map.accentColor + '66';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.arc(r, r, r - 0.5, 0, Math.PI * 2);
    ctx.stroke();
  },

  /* ════════════════════════════════════════════════
     EFECTOS DE JUEGO
  ════════════════════════════════════════════════ */
  createExplosion(x, y, radius, damage, color) {
    EXPLOSION_SYSTEM.create(x, y, radius, damage, color);
    this.camShake = Math.max(this.camShake, radius * 0.15);
    playSfxExplosion();
  },

  /* ════════════════════════════════════════════════
     FIN DE JUEGO
  ════════════════════════════════════════════════ */
  endGame(victory) {
    this.running = false;
    cancelAnimationFrame(this.rafId);

    const overlay = document.getElementById('gameoverOverlay');
    const title   = document.getElementById('goTitle');
    const score   = document.getElementById('goScore');
    const kills   = document.getElementById('goKills');

    if (title) {
      title.textContent = victory ? '¡MISIÓN COMPLETADA!' : 'SPARTAN CAÍDO';
      title.style.color = victory ? '#00ff88' : '#ff2200';
    }
    if (score) score.textContent = (PLAYER.score || 0).toLocaleString();
    if (kills) kills.textContent = PLAYER.kills || 0;

    overlay.classList.remove('hidden');
    playSfxExplosion();
  },
};

/* ── Añadir referencia a la función de explosión del jugador ── */
// Se llama desde player.js: GAME.createExplosion(...)
window.GAME = GAME;

/* ── Auto-iniciar desde eventos del menú ── */
// showScreen('gameScreen') → GAME.init() (llamado en main.js handleAction)
