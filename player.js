/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — player.js
   Jugador: movimiento, físicas, escudo, disparo, HUD
══════════════════════════════════════════════════════ */

'use strict';

const PLAYER = {

  /* ── Posición y movimiento ── */
  x: 400, y: 300,
  vx: 0,  vy: 0,
  speed: 3.5,
  sprintMult: 1.7,
  angle: 0,           // ángulo de mira (radianes)
  radius: 18,

  /* ── Estado ── */
  health: 100,
  maxHealth: 100,
  shield: 100,
  maxShield: 100,
  shieldRegenDelay: 0,   // ticks hasta empezar a regenerar
  shieldRegenRate: 0.25,
  alive: true,
  sprinting: false,

  /* ── Arma actual ── */
  currentWeaponIdx: 0,
  ammo: 32,
  reserve: 128,
  reloading: false,
  reloadProgress: 0,
  reloadTime: 90,        // frames
  shootCooldown: 0,
  isShooting: false,

  /* ── Habilidades ── */
  grenadesLeft: 3,
  grenadeCooldown: 0,
  boostCooldown: 0,
  shieldAbilCooldown: 0,

  /* ── Estadísticas de partida ── */
  kills: 0,
  score: 0,
  damageDone: 0,

  /* ── Teclas presionadas ── */
  keys: {},
  mouseX: 0,
  mouseY: 0,
  shooting: false,

  /* ── Partículas del jugador ── */
  particles: [],
  thrusterParticles: [],

  /* ════════════════════════════════════════════════
     INIT
  ════════════════════════════════════════════════ */
  init(canvasW, canvasH) {
    this.x = canvasW / 2;
    this.y = canvasH / 2;
    this.health  = this.maxHealth;
    this.shield  = this.maxShield;
    this.alive   = true;
    this.kills   = 0;
    this.score   = 0;
    this.reloading = false;
    this.shootCooldown = 0;
    this.particles = [];
    this.thrusterParticles = [];

    // Copiar stats del arma seleccionada
    const wep = window.WEAPONS ? window.WEAPONS[IW.selectedWeapon] : null;
    if (wep) {
      this.ammo    = wep.ammo;
      this.reserve = wep.reserve;
    }
    this.updateHUD();
  },

  /* ════════════════════════════════════════════════
     EVENTOS DE INPUT
  ════════════════════════════════════════════════ */
  bindInput(canvas) {
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;

      // Acciones instantáneas
      if (e.code === 'KeyR' && !this.reloading && this.ammo < this.getWeapon().ammo && this.reserve > 0)
        this.startReload();
      if (e.code === 'KeyG') this.throwGrenade();
      if (e.code === 'KeyQ') this.activateBoost();
      if (e.code === 'KeyE') this.activateShieldAbility();
      if (e.code === 'Digit1') this.switchWeapon(0);
      if (e.code === 'Digit2') this.switchWeapon(1);
    });

    window.addEventListener('keyup', e => { this.keys[e.code] = false; });

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
    });

    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) this.shooting = true;
    });

    canvas.addEventListener('mouseup', e => {
      if (e.button === 0) this.shooting = false;
    });
  },

  /* ════════════════════════════════════════════════
     UPDATE — llamado cada frame
  ════════════════════════════════════════════════ */
  update(mapData) {
    if (!this.alive) return;

    this.updateMovement(mapData);
    this.updateAngle();
    this.updateShooting();
    this.updateReload();
    this.updateShieldRegen();
    this.updateCooldowns();
    this.updateParticles();
    this.updateHUD();
  },

  /* ── Movimiento WASD ── */
  updateMovement(mapData) {
    const k = this.keys;
    let dx = 0, dy = 0;

    if (k['KeyW'] || k['ArrowUp'])    dy -= 1;
    if (k['KeyS'] || k['ArrowDown'])  dy += 1;
    if (k['KeyA'] || k['ArrowLeft'])  dx -= 1;
    if (k['KeyD'] || k['ArrowRight']) dx += 1;

    // Normalizar diagonal
    if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

    this.sprinting = k['ShiftLeft'] || k['ShiftRight'];
    const spd = this.speed * (this.sprinting ? this.sprintMult : 1);

    this.vx = dx * spd;
    this.vy = dy * spd;

    // Aplicar velocidad con colisiones de borde
    const nextX = this.x + this.vx;
    const nextY = this.y + this.vy;

    const map = mapData || { w: 800, h: 600, walls: [] };
    const r = this.radius;

    if (nextX - r > 0 && nextX + r < map.w) this.x = nextX;
    if (nextY - r > 0 && nextY + r < map.h) this.y = nextY;

    // Colisión con paredes del mapa
    if (map.walls) {
      map.walls.forEach(wall => {
        this.resolveWallCollision(wall);
      });
    }

    // Partículas de propulsor al correr
    if ((dx !== 0 || dy !== 0) && this.sprinting) {
      this.spawnThruster();
    }
  },

  resolveWallCollision(wall) {
    const r = this.radius;
    const closestX = Math.max(wall.x, Math.min(this.x, wall.x + wall.w));
    const closestY = Math.max(wall.y, Math.min(this.y, wall.y + wall.h));
    const distX = this.x - closestX;
    const distY = this.y - closestY;
    const dist  = Math.sqrt(distX * distX + distY * distY);

    if (dist < r) {
      const overlap = r - dist;
      const nx = distX / (dist || 1);
      const ny = distY / (dist || 1);
      this.x += nx * overlap;
      this.y += ny * overlap;
    }
  },

  /* ── Ángulo de mira ── */
  updateAngle() {
    this.angle = Math.atan2(this.mouseY - this.y, this.mouseX - this.x);
  },

  /* ── Disparo ── */
  updateShooting() {
    if (this.shootCooldown > 0) { this.shootCooldown--; return; }
    if (!this.shooting || this.reloading) return;
    if (this.ammo <= 0) {
      if (this.reserve > 0) this.startReload();
      return;
    }

    const wep = this.getWeapon();
    this.shootCooldown = Math.floor(wep.fireRate / 16.67); // convertir ms → frames a 60fps

    this.ammo--;
    this.fireBullet(wep);
    playSfxShoot(wep.sfx);

    // Retroceso visual del crosshair
    const ch = document.getElementById('crosshair');
    if (ch) {
      ch.classList.add('spread');
      setTimeout(() => ch.classList.remove('spread'), 120);
    }

    // Partícula de fogonazo
    this.spawnMuzzleFlash();
  },

  fireBullet(wep) {
    if (!window.GAME) return;
    const spread = wep.id === 'plasma-shotgun' ? 0.25 : 0.04;
    const pellets = wep.id === 'plasma-shotgun' ? 6 : 1;

    for (let i = 0; i < pellets; i++) {
      const angle = this.angle + (Math.random() - 0.5) * spread;
      const speed = wep.id === 'sniper-rifle' ? 18 : wep.id === 'plasma-shotgun' ? 10 : 14;
      const dmg   = Math.floor(wep.stats.daño * (0.85 + Math.random() * 0.3) / pellets);

      GAME.bullets.push({
        x: this.x + Math.cos(this.angle) * 24,
        y: this.y + Math.sin(this.angle) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        damage: dmg,
        life: wep.id === 'plasma-shotgun' ? 20 : 60,
        maxLife: wep.id === 'plasma-shotgun' ? 20 : 60,
        color: wep.id === 'energy-sword' ? '#a855f7' :
               wep.id === 'laser-pistol' ? '#ff4444' :
               wep.id === 'sniper-rifle' ? '#ffffff' :
               wep.id === 'plasma-shotgun' ? '#00ffaa' : '#ffdd00',
        radius: wep.id === 'sniper-rifle' ? 3 :
                wep.id === 'plasma-shotgun' ? 5 : 4,
        fromPlayer: true,
      });
    }
  },

  /* ── Recarga ── */
  updateReload() {
    if (!this.reloading) return;
    this.reloadProgress++;

    // Actualizar barra de recarga
    const fill = document.querySelector('.reload-bar-fill');
    if (fill) fill.style.width = (this.reloadProgress / this.reloadTime * 100) + '%';

    if (this.reloadProgress >= this.reloadTime) {
      const wep     = this.getWeapon();
      const needed  = wep.ammo - this.ammo;
      const take    = Math.min(needed, this.reserve);
      this.ammo    += take;
      this.reserve -= take;
      this.reloading = false;
      this.reloadProgress = 0;

      // Ocultar barra
      const rp = document.querySelector('.reload-progress');
      if (rp) rp.classList.remove('active');

      playSfxReload();
    }
  },

  startReload() {
    if (this.reloading || this.reserve <= 0) return;
    this.reloading = true;
    this.reloadProgress = 0;
    const rp = document.querySelector('.reload-progress');
    if (rp) rp.classList.add('active');
    const lbl = document.querySelector('.reload-text');
    if (lbl) lbl.textContent = 'RECARGANDO...';
    playSfxReload();
  },

  /* ── Regeneración de escudo ── */
  updateShieldRegen() {
    if (this.shield >= this.maxShield) return;
    if (this.shieldRegenDelay > 0) { this.shieldRegenDelay--; return; }
    this.shield = Math.min(this.maxShield, this.shield + this.shieldRegenRate);
    if (Math.abs(this.shield - this.maxShield) < 5) playSfxShield();
  },

  /* ── Cooldowns de habilidades ── */
  updateCooldowns() {
    if (this.grenadeCooldown > 0) this.grenadeCooldown--;
    if (this.boostCooldown   > 0) this.boostCooldown--;
    if (this.shieldAbilCooldown > 0) this.shieldAbilCooldown--;

    // Actualizar UI de habilidades
    const maxG = 180, maxB = 240, maxS = 300;
    const setCd = (id, cur, max) => {
      const el = document.getElementById(id);
      if (el) el.style.transform = `scaleX(${1 - cur/max})`;
    };
    setCd('cdGrenade', this.grenadeCooldown, maxG);
    setCd('cdBoost',   this.boostCooldown,   maxB);
    setCd('cdShield',  this.shieldAbilCooldown, maxS);

    // Activar/desactivar slots
    const toggle = (id, active) => {
      const slot = document.getElementById(id);
      if (slot) slot.classList.toggle('active', active);
    };
    toggle('abilityGrenade', this.grenadeCooldown === 0 && this.grenadesLeft > 0);
    toggle('abilityBoost',   this.boostCooldown === 0);
    toggle('abilityShield',  this.shieldAbilCooldown === 0);
  },

  /* ── Partículas de propulsor ── */
  spawnThruster() {
    const angle = this.angle + Math.PI + (Math.random() - 0.5) * 0.8;
    this.thrusterParticles.push({
      x: this.x - Math.cos(this.angle) * 12,
      y: this.y - Math.sin(this.angle) * 12,
      vx: Math.cos(angle) * (1 + Math.random() * 2),
      vy: Math.sin(angle) * (1 + Math.random() * 2),
      life: 20 + Math.random() * 15,
      maxLife: 35,
      r: 2 + Math.random() * 3,
      color: Math.random() > 0.5 ? '#00d4ff' : '#ff6b00',
    });
  },

  spawnMuzzleFlash() {
    for (let i = 0; i < 8; i++) {
      const angle = this.angle + (Math.random() - 0.5) * 0.6;
      this.particles.push({
        x: this.x + Math.cos(this.angle) * 26,
        y: this.y + Math.sin(this.angle) * 26,
        vx: Math.cos(angle) * (2 + Math.random() * 4),
        vy: Math.sin(angle) * (2 + Math.random() * 4),
        life: 8 + Math.random() * 6,
        maxLife: 14,
        r: 2 + Math.random() * 3,
        color: '#ffdd00',
      });
    }
  },

  updateParticles() {
    [this.particles, this.thrusterParticles].forEach(arr => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.92; p.vy *= 0.92;
        p.life--;
        if (p.life <= 0) arr.splice(i, 1);
      }
    });
  },

  /* ════════════════════════════════════════════════
     DAÑO Y MUERTE
  ════════════════════════════════════════════════ */
  takeDamage(amount) {
    if (!this.alive) return;

    // El escudo absorbe primero
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, amount);
      this.shield  -= absorbed;
      amount       -= absorbed;
      this.shieldRegenDelay = 180; // 3 segundos sin regenerar
    }

    if (amount > 0) {
      this.health -= amount;
    }

    playSfxHit();

    // Flash de daño
    this.showDamageVignette();

    if (this.health <= 0) {
      this.health = 0;
      this.die();
    }

    // Alerta de escudo bajo
    const alert = document.getElementById('lowShieldAlert');
    if (alert) alert.classList.toggle('hidden', this.shield > 20);
  },

  showDamageVignette() {
    let vign = document.querySelector('.damage-vignette');
    if (!vign) {
      vign = document.createElement('div');
      vign.className = 'damage-vignette';
      document.getElementById('gameScreen').appendChild(vign);
    }
    vign.classList.add('flash');
    setTimeout(() => vign.classList.remove('flash'), 200);
  },

  die() {
    this.alive = false;
    playSfxExplosion();
    setTimeout(() => {
      if (window.GAME) GAME.endGame(false);
    }, 1000);
  },

  /* ════════════════════════════════════════════════
     HABILIDADES
  ════════════════════════════════════════════════ */
  throwGrenade() {
    if (this.grenadeCooldown > 0 || this.grenadesLeft <= 0 || !window.GAME) return;
    this.grenadesLeft--;
    this.grenadeCooldown = 180;
    playSfxExplosion();

    // Crear explosión en dirección de la mira
    const ex = this.x + Math.cos(this.angle) * 150;
    const ey = this.y + Math.sin(this.angle) * 150;
    GAME.createExplosion(ex, ey, 80, 60, '#ff6b00');
  },

  activateBoost() {
    if (this.boostCooldown > 0) return;
    this.boostCooldown = 240;
    // Impulso en dirección de movimiento
    const dx = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);
    const dy = (this.keys['KeyS'] ? 1 : 0) - (this.keys['KeyW'] ? 1 : 0);
    const len = Math.sqrt(dx*dx + dy*dy) || 1;
    this.vx += (dx/len) * 12;
    this.vy += (dy/len) * 12;
    // Partículas de boost
    for (let i = 0; i < 20; i++) this.spawnThruster();
    playSfxShield();
  },

  activateShieldAbility() {
    if (this.shieldAbilCooldown > 0) return;
    this.shieldAbilCooldown = 300;
    this.shield = Math.min(this.maxShield, this.shield + 50);
    playSfxShield();
    showToast('ESCUDO REFORZADO');
  },

  switchWeapon(idx) {
    IW.selectedWeapon = idx;
    const wep = window.WEAPONS ? window.WEAPONS[idx] : null;
    if (wep) {
      this.ammo    = wep.ammo;
      this.reserve = wep.reserve;
    }
    playSfxClick();
    // Activar UI
    document.querySelectorAll('.eq-weapon').forEach((el, i) => {
      el.classList.toggle('active', i === idx);
    });
  },

  /* ════════════════════════════════════════════════
     HUD
  ════════════════════════════════════════════════ */
  updateHUD() {
    // Vida
    const hp = document.getElementById('healthBar');
    const hv = document.getElementById('healthVal');
    if (hp) { hp.style.width = (this.health / this.maxHealth * 100) + '%'; hp.classList.toggle('low', this.health < 30); }
    if (hv) hv.textContent = Math.ceil(this.health);

    // Escudo
    const sp = document.getElementById('shieldBar');
    const sv = document.getElementById('shieldVal');
    if (sp) sp.style.width = (this.shield / this.maxShield * 100) + '%';
    if (sv) sv.textContent = Math.ceil(this.shield);

    // Munición
    const ac = document.getElementById('ammoCur');
    const ar = document.getElementById('ammoRes');
    if (ac) { ac.textContent = this.ammo; ac.classList.toggle('low', this.ammo <= 5); }
    if (ar) ar.textContent = this.reserve;

    // Hint de recarga
    const hint = document.getElementById('reloadHint');
    if (hint) hint.classList.toggle('visible', this.ammo === 0 && this.reserve > 0);

    // Nombre del arma
    const wn = document.getElementById('weaponNameHud');
    if (wn) {
      const wep = this.getWeapon();
      if (wep) wn.textContent = wep.name;
    }

    // Score y kills
    const sc = document.getElementById('hudScore');
    const kl = document.getElementById('hudKills');
    if (sc) sc.textContent = this.score.toLocaleString();
    if (kl) kl.textContent = this.kills;
  },

  /* ════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════ */
  draw(ctx) {
    if (!this.alive) return;

    // ── Partículas de propulsor ──
    this.thrusterParticles.forEach(p => {
      const t = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = t * 0.8;
      ctx.fillStyle   = p.color;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // ── Partículas de fogonazo ──
    this.particles.forEach(p => {
      const t = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle   = p.color;
      ctx.shadowBlur  = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const cx = this.x;
    const cy = this.y;

    // ── Escudo holográfico ──
    if (this.shield > 0) {
      const shieldAlpha = (this.shield / this.maxShield) * 0.35;
      ctx.save();
      ctx.globalAlpha = shieldAlpha;
      const shieldGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.radius + 12);
      shieldGrad.addColorStop(0,   'transparent');
      shieldGrad.addColorStop(0.7, 'rgba(0,212,255,0.1)');
      shieldGrad.addColorStop(1,   'rgba(0,212,255,0.6)');
      ctx.fillStyle = shieldGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, this.radius + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(0,212,255,${shieldAlpha * 2})`;
      ctx.lineWidth   = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // ── Sombra en el suelo ──
    ctx.save();
    ctx.translate(cx + 4, cy + 6);
    ctx.scale(1, 0.4);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
    shadow.addColorStop(0,   'rgba(0,0,0,0.5)');
    shadow.addColorStop(1,   'transparent');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ── Cuerpo del Spartan (top-down) ──
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.angle + Math.PI / 2);

    const armorColor = window.CHARACTERS ? window.CHARACTERS[IW.selectedChar].armorColor : '#1a3a5c';
    const glowColor  = window.CHARACTERS ? window.CHARACTERS[IW.selectedChar].color      : '#00d4ff';

    // Cuerpo principal
    ctx.shadowBlur  = 10;
    ctx.shadowColor = glowColor;
    ctx.fillStyle   = armorColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius - 2, this.radius + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Detalle de pecho
    ctx.fillStyle = glowColor + 'aa';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.ellipse(0, -4, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Visor (frente del casco)
    ctx.fillStyle   = glowColor;
    ctx.shadowBlur  = 20;
    ctx.shadowColor = glowColor;
    ctx.beginPath();
    ctx.ellipse(0, -(this.radius - 4), 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ── Indicador de dirección de mira ──
    ctx.save();
    ctx.translate(cx, cy);
    const aimLen = 28;
    ctx.strokeStyle = 'rgba(0,212,255,0.5)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.cos(this.angle) * (this.radius + 2), Math.sin(this.angle) * (this.radius + 2));
    ctx.lineTo(Math.cos(this.angle) * aimLen, Math.sin(this.angle) * aimLen);
    ctx.stroke();
    ctx.restore();

    // ── Arma visible ──
    this.drawWeapon(ctx, cx, cy);
  },

  drawWeapon(ctx, cx, cy) {
    const wep = this.getWeapon();
    if (!wep) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.angle);

    const wepColors = {
      'assault-rifle':  '#888',
      'plasma-shotgun': '#00ffaa',
      'laser-pistol':   '#ff4444',
      'sniper-rifle':   '#aaa',
      'energy-sword':   '#a855f7',
      'plasma-grenade': '#ff6b00',
    };
    const col = wepColors[wep.id] || '#888';

    ctx.fillStyle   = col;
    ctx.shadowBlur  = 8;
    ctx.shadowColor = col;

    if (wep.id === 'energy-sword') {
      // Espada
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(18, -2);
      ctx.lineTo(44, 0);
      ctx.lineTo(18, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Rifle genérico
      ctx.beginPath();
      ctx.roundRect(16, -3, wep.id === 'sniper-rifle' ? 36 : 24, 6, 2);
      ctx.fill();
      // Cañón
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.roundRect(wep.id === 'sniper-rifle' ? 50 : 38, -1.5, 6, 3, 1);
      ctx.fill();
    }

    ctx.restore();
  },

  /* ── Helper: obtener arma actual ── */
  getWeapon() {
    return window.WEAPONS ? (window.WEAPONS[IW.selectedWeapon] || window.WEAPONS[0]) : null;
  },
};

window.PLAYER = PLAYER;
