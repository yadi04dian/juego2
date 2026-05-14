/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — maps.js
   Tres mapas completos: estación orbital, base militar,
   planeta alienígena — con paredes, luces y atmósfera
══════════════════════════════════════════════════════ */

'use strict';

/* ═══════════════════════════════════════════════════
   MAPA BASE — propiedades comunes
═══════════════════════════════════════════════════ */
class GameMap {
  constructor(config) {
    this.id       = config.id;
    this.name     = config.name;
    this.w        = config.w || 1200;
    this.h        = config.h || 800;
    this.walls    = config.walls || [];
    this.lights   = config.lights || [];
    this.bgColor  = config.bgColor  || '#020810';
    this.gridColor = config.gridColor || 'rgba(0,212,255,0.06)';
    this.gridSize  = config.gridSize  || 50;
    this.accentColor = config.accentColor || '#00d4ff';
    this.fogColor    = config.fogColor    || 'rgba(2,8,16,0.0)';
    this.atmosphereParticles = [];
    this.time = 0;

    // Inicializar partículas de atmósfera
    this.initAtmosphere(config.atmosphereConfig || {});
  }

  initAtmosphere(cfg) {
    const count = cfg.count || 40;
    for (let i = 0; i < count; i++) {
      this.atmosphereParticles.push(this.newAtmosphereParticle(cfg, true));
    }
  }

  newAtmosphereParticle(cfg, randomY = false) {
    return {
      x: Math.random() * this.w,
      y: randomY ? Math.random() * this.h : this.h + 10,
      vx: (Math.random() - 0.5) * (cfg.driftX || 0.3),
      vy: -(cfg.riseSpeed || 0.4) - Math.random() * 0.3,
      r:  (cfg.minR || 1) + Math.random() * (cfg.maxR || 2),
      opacity: 0.2 + Math.random() * 0.5,
      color: cfg.color || '#00d4ff',
      pulse: Math.random() * Math.PI * 2,
    };
  }

  update() {
    this.time++;
    const cfg = this._atmosphereCfg || {};
    for (let i = this.atmosphereParticles.length - 1; i >= 0; i--) {
      const p = this.atmosphereParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.03;
      if (p.y < -10) {
        this.atmosphereParticles[i] = this.newAtmosphereParticle(cfg);
      }
    }
  }

  /* ─── Render del mapa ─── */
  draw(ctx) {
    const W = this.w, H = this.h;

    // ── Fondo ──
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(0, 0, W, H);

    // ── Rejilla ──
    ctx.strokeStyle = this.gridColor;
    ctx.lineWidth   = 0.5;
    for (let x = 0; x < W; x += this.gridSize) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += this.gridSize) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // ── Decoraciones específicas del mapa ──
    this.drawDecorations(ctx);

    // ── Luces de ambiente ──
    this.drawLights(ctx);

    // ── Paredes ──
    this.drawWalls(ctx);

    // ── Partículas de atmósfera ──
    this.drawAtmosphere(ctx);
  }

  drawDecorations(ctx) {} // override en subclases

  drawWalls(ctx) {
    this.walls.forEach(wall => {
      // Sombra de pared
      ctx.save();
      ctx.shadowBlur  = 15;
      ctx.shadowColor = this.accentColor + '44';
      ctx.fillStyle   = wall.color || '#0a1428';
      ctx.strokeStyle = this.accentColor + '66';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.roundRect(wall.x, wall.y, wall.w, wall.h, wall.r || 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Línea de borde brillante superior/izquierda
      ctx.save();
      ctx.strokeStyle = this.accentColor + '40';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(wall.x, wall.y + wall.h);
      ctx.lineTo(wall.x, wall.y);
      ctx.lineTo(wall.x + wall.w, wall.y);
      ctx.stroke();
      ctx.restore();
    });
  }

  drawLights(ctx) {
    this.lights.forEach((light, i) => {
      const pulse = 0.7 + 0.3 * Math.sin(this.time * 0.02 + i * 1.1);
      const grd = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.r * pulse);
      grd.addColorStop(0,   (light.color || this.accentColor) + 'cc');
      grd.addColorStop(0.3, (light.color || this.accentColor) + '30');
      grd.addColorStop(1,   'transparent');
      ctx.save();
      ctx.globalAlpha = light.alpha || 0.5;
      ctx.fillStyle   = grd;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r * 2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Punto de luz central
      ctx.globalAlpha = (light.alpha || 0.5) * 2;
      ctx.fillStyle   = light.color || this.accentColor;
      ctx.shadowBlur  = 12;
      ctx.shadowColor = light.color || this.accentColor;
      ctx.beginPath();
      ctx.arc(light.x, light.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  drawAtmosphere(ctx) {
    this.atmosphereParticles.forEach(p => {
      const op = p.opacity * (0.6 + 0.4 * Math.sin(p.pulse));
      ctx.save();
      ctx.globalAlpha = op;
      ctx.fillStyle   = p.color;
      ctx.shadowBlur  = p.r * 4;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  /* ── Minimapa ── */
  drawMinimap(ctx, mmW, mmH) {
    const scaleX = mmW / this.w;
    const scaleY = mmH / this.h;

    // Fondo
    ctx.clearRect(0, 0, mmW, mmH);
    ctx.fillStyle = 'rgba(0,5,15,0.9)';
    ctx.beginPath();
    ctx.arc(mmW/2, mmH/2, mmW/2, 0, Math.PI*2);
    ctx.fill();

    // Paredes en el minimapa
    ctx.save();
    ctx.beginPath();
    ctx.arc(mmW/2, mmH/2, mmW/2, 0, Math.PI*2);
    ctx.clip();

    this.walls.forEach(wall => {
      ctx.fillStyle = this.accentColor + '50';
      ctx.fillRect(wall.x * scaleX, wall.y * scaleY, wall.w * scaleX, wall.h * scaleY);
    });

    ctx.restore();
  }
}

/* ═══════════════════════════════════════════════════
   MAPA 1: ESTACIÓN ORBITAL
═══════════════════════════════════════════════════ */
class OrbitalStationMap extends GameMap {
  constructor() {
    super({
      id: 'orbital-station',
      name: 'ESTACIÓN ORBITAL',
      w: 1200, h: 800,
      bgColor:      '#020810',
      gridColor:    'rgba(0,212,255,0.05)',
      accentColor:  '#00d4ff',
      atmosphereConfig: {
        count: 50,
        color: '#00d4ff',
        riseSpeed: 0.3,
        driftX: 0.4,
        minR: 0.8, maxR: 2.5,
      },
      walls: [
        // Perímetro interior (anillos de la estación)
        { x: 50,  y: 50,  w: 1100, h: 20,  color: '#0a1a2e' },
        { x: 50,  y: 730, w: 1100, h: 20,  color: '#0a1a2e' },
        { x: 50,  y: 50,  w: 20,   h: 700, color: '#0a1a2e' },
        { x: 1130,y: 50,  w: 20,   h: 700, color: '#0a1a2e' },
        // Módulos centrales
        { x: 250, y: 200, w: 120, h: 80,  color: '#081424' },
        { x: 450, y: 120, w: 80,  h: 140, color: '#081424' },
        { x: 680, y: 180, w: 150, h: 60,  color: '#081424' },
        { x: 880, y: 220, w: 80,  h: 120, color: '#081424' },
        // Túneles
        { x: 200, y: 370, w: 80,  h: 120, color: '#081424' },
        { x: 400, y: 340, w: 200, h: 30,  color: '#081424' },
        { x: 700, y: 360, w: 30,  h: 120, color: '#081424' },
        { x: 850, y: 380, w: 200, h: 25,  color: '#081424' },
        // Zona inferior
        { x: 280, y: 560, w: 100, h: 80,  color: '#081424' },
        { x: 500, y: 580, w: 80,  h: 100, color: '#081424' },
        { x: 700, y: 550, w: 160, h: 60,  color: '#081424' },
        { x: 950, y: 570, w: 80,  h: 110, color: '#081424' },
      ],
      lights: [
        { x: 150, y: 150, r: 60,  color: '#00d4ff', alpha: 0.4 },
        { x: 600, y: 400, r: 80,  color: '#00aaff', alpha: 0.35 },
        { x: 1050,y: 150, r: 60,  color: '#00d4ff', alpha: 0.4 },
        { x: 150, y: 650, r: 60,  color: '#0066ff', alpha: 0.3 },
        { x: 1050,y: 650, r: 60,  color: '#0066ff', alpha: 0.3 },
        { x: 600, y: 160, r: 50,  color: '#00ffcc', alpha: 0.25 },
        { x: 600, y: 640, r: 50,  color: '#00ffcc', alpha: 0.25 },
      ],
    });
    this._atmosphereCfg = { count: 50, color: '#00d4ff', riseSpeed: 0.3, driftX: 0.4, minR: 0.8, maxR: 2.5 };

    // Planetas de fondo
    this.planets = [
      { x: 900, y: 140, r: 90,  color1: '#001a3a', color2: '#003366', ring: true  },
      { x: 200, y: 600, r: 50,  color1: '#1a0a00', color2: '#331500', ring: false },
    ];
  }

  drawDecorations(ctx) {
    const W = this.w, H = this.h;

    // Planetas en el fondo
    this.planets.forEach(p => {
      const g = ctx.createRadialGradient(p.x - p.r*0.3, p.y - p.r*0.3, p.r*0.1, p.x, p.y, p.r);
      g.addColorStop(0, p.color2);
      g.addColorStop(1, p.color1);
      ctx.save();
      ctx.fillStyle = g;
      ctx.shadowBlur = 30;
      ctx.shadowColor = p.color2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();

      // Anillo del planeta
      if (p.ring) {
        ctx.strokeStyle = p.color2 + '80';
        ctx.lineWidth   = 6;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(1, 0.3);
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.6, 0, Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    });

    // Barras de energía en las paredes
    const energyBars = [
      { x: 70, y: 100, len: 60, horiz: false },
      { x: 70, y: 600, len: 80, horiz: false },
      { x: 1110,y: 200, len: 100, horiz: false },
      { x: 200, y: 70,  len: 100, horiz: true },
      { x: 700, y: 70,  len: 100, horiz: true },
    ];
    energyBars.forEach((b, i) => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.03 + i);
      ctx.save();
      ctx.globalAlpha = pulse * 0.8;
      ctx.strokeStyle = '#00d4ff';
      ctx.lineWidth   = 3;
      ctx.shadowBlur  = 10;
      ctx.shadowColor = '#00d4ff';
      ctx.beginPath();
      if (b.horiz) {
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.len, b.y);
      } else {
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x, b.y + b.len);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Ventanas al espacio (esquinas)
    const windows = [
      { x: 80, y: 80, w: 80, h: 60 },
      { x: 1040, y: 80, w: 80, h: 60 },
      { x: 80, y: 660, w: 80, h: 60 },
      { x: 1040, y: 660, w: 80, h: 60 },
    ];
    windows.forEach(win => {
      const g = ctx.createLinearGradient(win.x, win.y, win.x + win.w, win.y + win.h);
      g.addColorStop(0, 'rgba(0,50,100,0.3)');
      g.addColorStop(1, 'rgba(0,20,50,0.1)');
      ctx.fillStyle   = g;
      ctx.strokeStyle = '#00d4ff33';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.roundRect(win.x, win.y, win.w, win.h, 4);
      ctx.fill();
      ctx.stroke();
    });
  }
}

/* ═══════════════════════════════════════════════════
   MAPA 2: BASE MILITAR SIGMA
═══════════════════════════════════════════════════ */
class MilitaryBaseMap extends GameMap {
  constructor() {
    super({
      id: 'military-base',
      name: 'BASE MILITAR SIGMA',
      w: 1200, h: 800,
      bgColor:     '#06050a',
      gridColor:   'rgba(255,107,0,0.04)',
      accentColor: '#ff6b00',
      atmosphereConfig: {
        count: 30,
        color: '#ff6b00',
        riseSpeed: 0.2,
        driftX: 0.5,
        minR: 1, maxR: 3,
      },
      walls: [
        // Perímetro
        { x: 30,  y: 30,  w: 1140, h: 18, color: '#1a0e00' },
        { x: 30,  y: 752, w: 1140, h: 18, color: '#1a0e00' },
        { x: 30,  y: 30,  w: 18,   h: 740, color: '#1a0e00' },
        { x: 1152,y: 30,  w: 18,   h: 740, color: '#1a0e00' },
        // Salas
        { x: 100, y: 100, w: 200, h: 150, color: '#100800' },
        { x: 400, y: 80,  w: 150, h: 120, color: '#100800' },
        { x: 700, y: 100, w: 100, h: 200, color: '#100800' },
        { x: 950, y: 80,  w: 180, h: 140, color: '#100800' },
        // Corredor central
        { x: 340, y: 360, w: 520, h: 30,  color: '#100800' },
        // Habitaciones inferiores
        { x: 100, y: 550, w: 160, h: 140, color: '#100800' },
        { x: 350, y: 520, w: 120, h: 180, color: '#100800' },
        { x: 600, y: 560, w: 200, h: 100, color: '#100800' },
        { x: 900, y: 530, w: 180, h: 160, color: '#100800' },
        // Columnas
        { x: 500, y: 220, w: 30,  h: 100, color: '#100800' },
        { x: 650, y: 220, w: 30,  h: 100, color: '#100800' },
        { x: 500, y: 460, w: 30,  h: 80,  color: '#100800' },
        { x: 650, y: 460, w: 30,  h: 80,  color: '#100800' },
      ],
      lights: [
        { x: 200,  y: 200,  r: 70,  color: '#ff6b00', alpha: 0.35 },
        { x: 600,  y: 400,  r: 90,  color: '#ff4400', alpha: 0.3  },
        { x: 1000, y: 200,  r: 70,  color: '#ff6b00', alpha: 0.35 },
        { x: 200,  y: 620,  r: 60,  color: '#ffaa00', alpha: 0.25 },
        { x: 1000, y: 620,  r: 60,  color: '#ffaa00', alpha: 0.25 },
        { x: 600,  y: 150,  r: 50,  color: '#ff2200', alpha: 0.2  },
        { x: 600,  y: 650,  r: 50,  color: '#ff2200', alpha: 0.2  },
      ],
    });
    this._atmosphereCfg = { count: 30, color: '#ff6b00', riseSpeed: 0.2, driftX: 0.5, minR: 1, maxR: 3 };
    this.sparks = [];
    for (let i = 0; i < 15; i++) this.addSpark();
  }

  addSpark() {
    this.sparks.push({
      x: 50 + Math.random() * (this.w - 100),
      y: 50 + Math.random() * (this.h - 100),
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
      life: 20 + Math.random() * 40,
      maxLife: 60,
      r: 1 + Math.random() * 2,
    });
  }

  update() {
    super.update();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx; s.y += s.vy;
      s.life--;
      if (s.life <= 0) { this.sparks.splice(i, 1); this.addSpark(); }
    }
  }

  drawDecorations(ctx) {
    // Tuberías en las paredes
    const pipes = [
      { x: 50, y: 250, len: 200, horiz: false, col: '#331100' },
      { x: 50, y: 450, len: 200, horiz: false, col: '#331100' },
      { x: 1100, y: 300, len: 150, horiz: false, col: '#331100' },
      { x: 150, y: 50, len: 200, horiz: true, col: '#331100' },
      { x: 800, y: 50, len: 200, horiz: true, col: '#331100' },
    ];
    pipes.forEach(p => {
      ctx.save();
      ctx.strokeStyle = p.col;
      ctx.lineWidth   = 8;
      ctx.beginPath();
      if (p.horiz) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len, p.y); }
      else         { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + p.len); }
      ctx.stroke();
      ctx.restore();
    });

    // Señales de advertencia
    const signs = [
      { x: 120, y: 480 },
      { x: 1020, y: 480 },
      { x: 560, y: 730 },
    ];
    signs.forEach((s, i) => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.04 + i * 2);
      ctx.save();
      ctx.globalAlpha = pulse * 0.8;
      ctx.fillStyle   = '#ff4400';
      ctx.shadowBlur  = 15;
      ctx.shadowColor = '#ff4400';
      ctx.font        = 'bold 20px Arial';
      ctx.textAlign   = 'center';
      ctx.fillText('⚠', s.x, s.y);
      ctx.restore();
    });

    // Chispas eléctricas
    this.sparks.forEach(s => {
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle   = '#ff8800';
      ctx.shadowBlur  = 8;
      ctx.shadowColor = '#ff6600';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    });

    // Pantallas HUD decorativas
    const screens = [
      { x: 110, y: 290, w: 60, h: 40 },
      { x: 990, y: 290, w: 60, h: 40 },
    ];
    screens.forEach((sc, i) => {
      ctx.fillStyle = 'rgba(255,100,0,0.1)';
      ctx.strokeStyle = '#ff6b0055';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.roundRect(sc.x, sc.y, sc.w, sc.h, 3);
      ctx.fill();
      ctx.stroke();
      // Líneas de "datos"
      for (let j = 0; j < 4; j++) {
        const pulse = 0.2 + 0.8 * Math.abs(Math.sin(this.time * 0.05 + j * 0.8 + i));
        const lw = sc.w * pulse * 0.8;
        ctx.fillStyle = '#ff6b0066';
        ctx.beginPath();
        ctx.roundRect(sc.x + 4, sc.y + 6 + j * 8, lw, 3, 1);
        ctx.fill();
      }
    });
  }
}

/* ═══════════════════════════════════════════════════
   MAPA 3: PLANETA ZETA HALO
═══════════════════════════════════════════════════ */
class AlienPlanetMap extends GameMap {
  constructor() {
    super({
      id: 'alien-planet',
      name: 'PLANETA ZETA HALO',
      w: 1200, h: 800,
      bgColor:     '#040801',
      gridColor:   'rgba(0,255,136,0.04)',
      accentColor: '#00ff88',
      atmosphereConfig: {
        count: 60,
        color: '#00ff88',
        riseSpeed: 0.35,
        driftX: 0.6,
        minR: 0.5, maxR: 2,
      },
      walls: [
        // Bordes orgánicos
        { x: 40,  y: 40,  w: 1120, h: 16, color: '#021405', r: 4 },
        { x: 40,  y: 744, w: 1120, h: 16, color: '#021405', r: 4 },
        { x: 40,  y: 40,  w: 16,   h: 720, color: '#021405', r: 4 },
        { x: 1144,y: 40,  w: 16,   h: 720, color: '#021405', r: 4 },
        // Estructuras Forerunner (forma irregular)
        { x: 150, y: 120, w: 160, h: 100, color: '#031a0a', r: 8 },
        { x: 400, y: 80,  w: 80,  h: 180, color: '#031a0a', r: 6 },
        { x: 600, y: 100, w: 200, h: 60,  color: '#031a0a', r: 6 },
        { x: 900, y: 120, w: 160, h: 120, color: '#031a0a', r: 8 },
        // Rocas centrales
        { x: 280, y: 300, w: 100, h: 80,  color: '#041208', r: 10 },
        { x: 500, y: 340, w: 60,  h: 120, color: '#041208', r: 8  },
        { x: 750, y: 300, w: 120, h: 70,  color: '#041208', r: 10 },
        // Ruinas alienígenas inferiores
        { x: 120, y: 560, w: 180, h: 100, color: '#031a0a', r: 8 },
        { x: 400, y: 590, w: 100, h: 140, color: '#031a0a', r: 6 },
        { x: 650, y: 560, w: 160, h: 80,  color: '#031a0a', r: 8 },
        { x: 920, y: 570, w: 150, h: 120, color: '#031a0a', r: 8 },
        // Pilares Forerunner
        { x: 560, y: 220, w: 24,  h: 180, color: '#052010', r: 4 },
        { x: 620, y: 400, w: 24,  h: 160, color: '#052010', r: 4 },
      ],
      lights: [
        { x: 230,  y: 170,  r: 80,  color: '#00ff88', alpha: 0.3  },
        { x: 980,  y: 180,  r: 80,  color: '#00cc66', alpha: 0.3  },
        { x: 600,  y: 400,  r: 100, color: '#00ffaa', alpha: 0.25 },
        { x: 210,  y: 610,  r: 70,  color: '#44ff00', alpha: 0.25 },
        { x: 990,  y: 630,  r: 70,  color: '#00ff66', alpha: 0.25 },
        { x: 600,  y: 130,  r: 60,  color: '#00ff44', alpha: 0.2  },
      ],
    });
    this._atmosphereCfg = { count: 60, color: '#00ff88', riseSpeed: 0.35, driftX: 0.6, minR: 0.5, maxR: 2 };
    this.glowOrbs = Array.from({ length: 8 }, (_, i) => ({
      x: 100 + i * 140,
      y: 100 + Math.sin(i * 1.2) * 60,
      r: 6 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() > 0.5 ? '#00ff88' : '#44ff00',
    }));
  }

  drawDecorations(ctx) {
    // Nebulosa de fondo
    const nebula = ctx.createRadialGradient(600, 400, 0, 600, 400, 500);
    nebula.addColorStop(0,   'rgba(0,30,10,0.4)');
    nebula.addColorStop(0.5, 'rgba(0,15,5,0.2)');
    nebula.addColorStop(1,   'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, this.w, this.h);

    // Orbes de energía Forerunner flotantes
    this.glowOrbs.forEach((orb, i) => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.025 + orb.phase);
      const floatY = orb.y + Math.sin(this.time * 0.015 + orb.phase) * 8;
      const grd = ctx.createRadialGradient(orb.x, floatY, 0, orb.x, floatY, orb.r * 3);
      grd.addColorStop(0,   orb.color + 'dd');
      grd.addColorStop(0.4, orb.color + '44');
      grd.addColorStop(1,   'transparent');
      ctx.save();
      ctx.globalAlpha = 0.6 + 0.4 * pulse;
      ctx.fillStyle   = grd;
      ctx.shadowBlur  = 20;
      ctx.shadowColor = orb.color;
      ctx.beginPath();
      ctx.arc(orb.x, floatY, orb.r, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    });

    // Glyphs Forerunner en las paredes (símbolos decorativos)
    const glyphs = ['⬡', '⬢', '◈', '⊛', '⊕'];
    const glyphPositions = [
      { x: 190, y: 155 }, { x: 975, y: 165 },
      { x: 580, y: 115 }, { x: 300, y: 330 },
      { x: 750, y: 320 },
    ];
    glyphPositions.forEach((g, i) => {
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 0.02 + i));
      ctx.save();
      ctx.globalAlpha = pulse * 0.7;
      ctx.fillStyle   = '#00ff88';
      ctx.shadowBlur  = 15;
      ctx.shadowColor = '#00ff88';
      ctx.font        = '18px Arial';
      ctx.textAlign   = 'center';
      ctx.textBaseline= 'middle';
      ctx.fillText(glyphs[i], g.x, g.y);
      ctx.restore();
    });

    // Suelo brillante alienígena
    for (let x = 60; x < this.w - 60; x += 80) {
      for (let y = 60; y < this.h - 60; y += 80) {
        if (Math.random() > 0.98) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 20);
          g.addColorStop(0,   '#00ff8822');
          g.addColorStop(1,   'transparent');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 20, 0, Math.PI*2);
          ctx.fill();
        }
      }
    }
  }
}

/* ═══════════════════════════════════════════════════
   FÁBRICA DE MAPAS
═══════════════════════════════════════════════════ */
const MAP_FACTORY = {
  create(idx) {
    switch (idx) {
      case 0:  return new OrbitalStationMap();
      case 1:  return new MilitaryBaseMap();
      case 2:  return new AlienPlanetMap();
      default: return new OrbitalStationMap();
    }
  },
};

window.MAP_FACTORY = MAP_FACTORY;
window.GameMap     = GameMap;
