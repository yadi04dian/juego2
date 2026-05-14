/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — enemies.js
   IA de enemigos: patrulla, detección, ataque, muerte
══════════════════════════════════════════════════════ */

'use strict';

/* ═══════════════════════════════════
   TIPOS DE ENEMIGOS
═══════════════════════════════════ */
const ENEMY_TYPES = {
  grunt: {
    label: 'GRUNT',
    radius: 14,
    health: 40,
    speed: 1.6,
    damage: 8,
    fireRate: 90,
    detectionRange: 280,
    attackRange: 200,
    score: 100,
    color: '#cc3300',
    armorColor: '#441100',
    glowColor: '#ff4400',
    bulletColor: '#ff4400',
    shootSound: 'rifle',
  },
  elite: {
    label: 'ÉLITE',
    radius: 18,
    health: 100,
    speed: 2.0,
    damage: 18,
    fireRate: 70,
    detectionRange: 340,
    attackRange: 240,
    score: 250,
    color: '#8844ff',
    armorColor: '#2a1155',
    glowColor: '#aa66ff',
    bulletColor: '#aa66ff',
    shootSound: 'rifle',
  },
  hunter: {
    label: 'HUNTER',
    radius: 28,
    health: 280,
    speed: 1.0,
    damage: 35,
    fireRate: 130,
    detectionRange: 320,
    attackRange: 280,
    score: 500,
    color: '#006644',
    armorColor: '#003322',
    glowColor: '#00ff88',
    bulletColor: '#00ff88',
    shootSound: 'sniper',
  },
  jackal: {
    label: 'JACKAL',
    radius: 13,
    health: 30,
    speed: 2.4,
    damage: 6,
    fireRate: 60,
    detectionRange: 320,
    attackRange: 300,
    score: 80,
    color: '#886600',
    armorColor: '#332200',
    glowColor: '#ffaa00',
    bulletColor: '#ffaa00',
    shootSound: 'rifle',
  },
  drone: {
    label: 'DRONE IA',
    radius: 11,
    health: 20,
    speed: 3.0,
    damage: 5,
    fireRate: 45,
    detectionRange: 380,
    attackRange: 260,
    score: 60,
    color: '#003388',
    armorColor: '#001133',
    glowColor: '#0066ff',
    bulletColor: '#0066ff',
    shootSound: 'rifle',
  },
};

/* ═══════════════════════════════════
   CLASE ENEMIGO
═══════════════════════════════════ */
class Enemy {
  constructor(x, y, type = 'grunt') {
    const def = ENEMY_TYPES[type];
    Object.assign(this, def);
    this.type    = type;
    this.x       = x;
    this.y       = y;
    this.vx      = 0;
    this.vy      = 0;
    this.maxHealth  = def.health;
    this.angle      = Math.random() * Math.PI * 2;
    this.alive      = true;
    this.dying      = false;
    this.dyingTimer = 0;

    // Estado de IA
    this.state          = 'patrol';   // patrol | alert | chase | attack | cover | retreat
    this.stateTimer     = 0;
    this.shootTimer     = Math.floor(Math.random() * def.fireRate);
    this.patrolAngle    = Math.random() * Math.PI * 2;
    this.patrolTimer    = 0;
    this.alertTimer     = 0;
    this.coverPoint     = null;
    this.coverTimer     = 0;
    this.lastPlayerX    = 0;
    this.lastPlayerY    = 0;
    this.canSeePlayer   = false;
    this.flashTimer     = 0; // flash de daño
    this.deathParticles = [];
    this.id = Math.random();
  }

  /* ─── Actualización principal ─── */
  update(player, mapData, bullets) {
    if (!this.alive) {
      this.updateDeathParticles();
      return;
    }
    if (this.dying) {
      this.dyingTimer++;
      this.updateDeathParticles();
      if (this.dyingTimer > 40) this.alive = false;
      return;
    }
    if (this.flashTimer > 0) this.flashTimer--;

    const dist = this.distTo(player);
    this.canSeePlayer = dist < this.detectionRange && !this.lineOfSightBlocked(player, mapData);

    this.updateAI(player, dist, mapData);
    this.updateShooting(player, dist, bullets);
    this.applyMovement(mapData);
  }

  /* ─── Máquina de estados de IA ─── */
  updateAI(player, dist, mapData) {
    this.stateTimer++;

    switch (this.state) {
      case 'patrol':
        this.doPatrol();
        if (this.canSeePlayer) {
          this.state = 'alert';
          this.alertTimer = 40;
        }
        break;

      case 'alert':
        this.vx *= 0.7; this.vy *= 0.7;
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        this.alertTimer--;
        if (this.alertTimer <= 0) {
          this.state = dist < this.attackRange ? 'attack' : 'chase';
        }
        if (!this.canSeePlayer && this.alertTimer <= 0) this.state = 'patrol';
        break;

      case 'chase':
        this.moveToward(player.x, player.y, this.speed);
        if (dist < this.attackRange && this.canSeePlayer) this.state = 'attack';
        if (!this.canSeePlayer && this.stateTimer > 180) this.state = 'patrol';
        break;

      case 'attack':
        // Círculo alrededor del jugador
        this.strafe(player);
        if (dist > this.attackRange * 1.4) this.state = 'chase';
        if (this.health < this.maxHealth * 0.3) this.state = 'retreat';
        break;

      case 'retreat':
        // Alejarse del jugador
        this.moveAwayFrom(player.x, player.y, this.speed * 1.2);
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        if (this.stateTimer > 90) {
          this.state = 'cover';
          this.stateTimer = 0;
          this.findCoverPoint(player, mapData);
        }
        break;

      case 'cover':
        if (this.coverPoint) {
          this.moveToward(this.coverPoint.x, this.coverPoint.y, this.speed * 0.8);
          const coverDist = Math.hypot(this.x - this.coverPoint.x, this.y - this.coverPoint.y);
          if (coverDist < 20 || this.stateTimer > 180) {
            this.state = 'attack';
            this.stateTimer = 0;
          }
        } else {
          this.state = 'attack';
        }
        break;
    }

    // Guardar última posición del jugador
    if (this.canSeePlayer) {
      this.lastPlayerX = player.x;
      this.lastPlayerY = player.y;
    }
  }

  doPatrol() {
    this.patrolTimer++;
    if (this.patrolTimer > 90 + Math.random() * 60) {
      this.patrolAngle += (Math.random() - 0.5) * 1.5;
      this.patrolTimer = 0;
    }
    this.vx = Math.cos(this.patrolAngle) * this.speed * 0.5;
    this.vy = Math.sin(this.patrolAngle) * this.speed * 0.5;
    this.angle = this.patrolAngle;
  }

  strafe(player) {
    // Movimiento lateral + acercarse/alejarse para mantener distancia ideal
    const idealDist = this.attackRange * 0.7;
    const dist = this.distTo(player);
    const toPlayer = Math.atan2(player.y - this.y, player.x - this.x);
    this.angle = toPlayer;

    const strafeAngle = toPlayer + Math.PI / 2 + Math.sin(Date.now() * 0.001) * 0.5;
    const radialFactor = (dist - idealDist) / idealDist;

    this.vx = Math.cos(strafeAngle) * this.speed + Math.cos(toPlayer) * radialFactor * this.speed;
    this.vy = Math.sin(strafeAngle) * this.speed + Math.sin(toPlayer) * radialFactor * this.speed;
  }

  moveToward(tx, ty, spd) {
    const dist = Math.hypot(tx - this.x, ty - this.y);
    if (dist < 2) return;
    const nx = (tx - this.x) / dist;
    const ny = (ty - this.y) / dist;
    this.vx = nx * spd;
    this.vy = ny * spd;
    this.angle = Math.atan2(ty - this.y, tx - this.x);
  }

  moveAwayFrom(tx, ty, spd) {
    const dist = Math.hypot(tx - this.x, ty - this.y);
    if (dist < 1) return;
    const nx = (this.x - tx) / dist;
    const ny = (this.y - ty) / dist;
    this.vx = nx * spd;
    this.vy = ny * spd;
  }

  findCoverPoint(player, mapData) {
    // Buscar punto a 120px del jugador en dirección opuesta
    const awayAngle = Math.atan2(this.y - player.y, this.x - player.x);
    const dist = 120;
    this.coverPoint = {
      x: this.x + Math.cos(awayAngle) * dist,
      y: this.y + Math.sin(awayAngle) * dist,
    };
  }

  lineOfSightBlocked(player, mapData) {
    if (!mapData || !mapData.walls) return false;
    // Raycast simplificado contra paredes
    for (const wall of mapData.walls) {
      if (this.lineIntersectsRect(this.x, this.y, player.x, player.y, wall)) return true;
    }
    return false;
  }

  lineIntersectsRect(x1, y1, x2, y2, rect) {
    // Verificar si el segmento cruza el rectángulo
    const sides = [
      [rect.x, rect.y, rect.x + rect.w, rect.y],
      [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
      [rect.x, rect.y + rect.h, rect.x + rect.w, rect.y + rect.h],
      [rect.x, rect.y, rect.x, rect.y + rect.h],
    ];
    for (const [x3, y3, x4, y4] of sides) {
      if (this.segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4)) return true;
    }
    return false;
  }

  segmentsIntersect(x1,y1,x2,y2,x3,y3,x4,y4) {
    const d1x = x2-x1, d1y = y2-y1;
    const d2x = x4-x3, d2y = y4-y3;
    const cross = d1x*d2y - d1y*d2x;
    if (Math.abs(cross) < 0.001) return false;
    const t = ((x3-x1)*d2y - (y3-y1)*d2x) / cross;
    const u = ((x3-x1)*d1y - (y3-y1)*d1x) / cross;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  /* ─── Disparo ─── */
  updateShooting(player, dist, bullets) {
    if (!this.canSeePlayer) return;
    if (dist > this.attackRange) return;

    this.shootTimer--;
    if (this.shootTimer <= 0) {
      this.shootTimer = this.fireRate + Math.floor(Math.random() * 30);
      this.shoot(player, bullets);
    }
  }

  shoot(player, bullets) {
    const spread = 0.12;
    const angle = Math.atan2(player.y - this.y, player.x - this.x) + (Math.random() - 0.5) * spread;
    bullets.push({
      x: this.x + Math.cos(angle) * (this.radius + 5),
      y: this.y + Math.sin(angle) * (this.radius + 5),
      vx: Math.cos(angle) * 9,
      vy: Math.sin(angle) * 9,
      damage: this.damage,
      life: 50,
      maxLife: 50,
      color: this.bulletColor,
      radius: 4,
      fromPlayer: false,
    });
    playSfxShoot(this.shootSound);
  }

  /* ─── Aplicar movimiento con colisiones ─── */
  applyMovement(mapData) {
    const map = mapData || { w: 800, h: 600, walls: [] };
    let nx = this.x + this.vx;
    let ny = this.y + this.vy;
    const r = this.radius;

    // Bordes del mapa
    nx = Math.max(r, Math.min(map.w - r, nx));
    ny = Math.max(r, Math.min(map.h - r, ny));

    this.x = nx;
    this.y = ny;

    // Separación de otros enemigos (evitar apilamiento)
    if (window.GAME && GAME.enemies) {
      GAME.enemies.forEach(other => {
        if (other === this || !other.alive) return;
        const d = Math.hypot(this.x - other.x, this.y - other.y);
        const minD = this.radius + other.radius + 2;
        if (d < minD && d > 0.01) {
          const push = (minD - d) * 0.35;
          const nx2 = (this.x - other.x) / d;
          const ny2 = (this.y - other.y) / d;
          this.x += nx2 * push;
          this.y += ny2 * push;
        }
      });
    }

    // Fricción
    this.vx *= 0.85;
    this.vy *= 0.85;
  }

  /* ─── Recibir daño ─── */
  takeDamage(amount) {
    if (!this.alive || this.dying) return;
    this.health -= amount;
    this.flashTimer = 8;

    if (this.health <= 0) {
      this.startDying();
    } else {
      // Reaccionar al daño
      if (this.state === 'patrol') {
        this.state = 'alert';
        this.alertTimer = 50;
      }
    }
  }

  startDying() {
    this.dying = true;
    this.dyingTimer = 0;
    this.vx = 0; this.vy = 0;
    // Crear partículas de muerte
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd   = 1 + Math.random() * 4;
      this.deathParticles.push({
        x: this.x, y: this.y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 30 + Math.random() * 20,
        r: 3 + Math.random() * 4,
        color: this.glowColor,
      });
    }
    playSfxExplosion();
  }

  updateDeathParticles() {
    for (let i = this.deathParticles.length - 1; i >= 0; i--) {
      const p = this.deathParticles[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.9; p.vy *= 0.9;
      p.life--;
      if (p.life <= 0) this.deathParticles.splice(i, 1);
    }
  }

  /* ─── Distancia al jugador ─── */
  distTo(player) {
    return Math.hypot(this.x - player.x, this.y - player.y);
  }

  /* ─── Render ─── */
  draw(ctx) {
    // Partículas de muerte
    this.deathParticles.forEach(p => {
      const t = p.life / 50;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle   = p.color;
      ctx.shadowBlur  = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (!this.alive) return;

    const cx = this.x;
    const cy = this.y;
    const t  = this.dying ? (1 - this.dyingTimer / 40) : 1;
    const flash = this.flashTimer > 0;

    ctx.save();
    ctx.globalAlpha = t;

    // ── Rango de detección (sutil) ──
    if (this.state === 'alert' || this.state === 'attack') {
      ctx.save();
      ctx.globalAlpha = 0.06 * t;
      ctx.fillStyle   = this.glowColor;
      ctx.beginPath();
      ctx.arc(cx, cy, this.detectionRange, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ── Cuerpo ──
    const bodyColor = flash ? '#ffffff' : this.armorColor;
    ctx.fillStyle   = bodyColor;
    ctx.shadowBlur  = flash ? 20 : 8;
    ctx.shadowColor = flash ? '#ffffff' : this.glowColor;
    ctx.beginPath();
    ctx.arc(cx, cy, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // ── Detalle interior ──
    ctx.fillStyle   = this.glowColor + (flash ? 'ff' : '99');
    ctx.shadowBlur  = 15;
    ctx.beginPath();
    ctx.arc(cx, cy, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // ── Dirección de mira ──
    ctx.strokeStyle = this.glowColor + 'cc';
    ctx.lineWidth   = 2;
    ctx.setLineDash([3, 3]);
    ctx.shadowBlur  = 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(this.angle) * this.radius,
               cy + Math.sin(this.angle) * this.radius);
    ctx.lineTo(cx + Math.cos(this.angle) * (this.radius + 12),
               cy + Math.sin(this.angle) * (this.radius + 12));
    ctx.stroke();
    ctx.setLineDash([]);

    // ── Barra de vida ──
    if (this.health < this.maxHealth) {
      const bw = this.radius * 2.4;
      const bx = cx - bw / 2;
      const by = cy - this.radius - 10;
      const pct = this.health / this.maxHealth;

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 4, 2);
      ctx.fill();

      const barColor = pct > 0.5 ? '#00ff88' : pct > 0.25 ? '#ffaa00' : '#ff2200';
      ctx.fillStyle   = barColor;
      ctx.shadowBlur  = 4;
      ctx.shadowColor = barColor;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * pct, 4, 2);
      ctx.fill();
    }

    // ── Etiqueta de tipo ──
    ctx.shadowBlur  = 0;
    ctx.fillStyle   = 'rgba(255,255,255,0.7)';
    ctx.font        = '9px "Share Tech Mono"';
    ctx.textAlign   = 'center';
    ctx.fillText(this.label, cx, cy - this.radius - 14);

    // ── Indicador de estado de alerta ──
    if (this.state === 'alert') {
      ctx.fillStyle  = '#ffdd00';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ffdd00';
      ctx.font = 'bold 16px Arial';
      ctx.fillText('!', cx, cy - this.radius - 22);
    }

    ctx.restore();
  }
}

/* ═══════════════════════════════════
   GESTOR DE ENEMIGOS
═══════════════════════════════════ */
const ENEMIES = {

  spawn(x, y, type) {
    return new Enemy(x, y, type);
  },

  spawnWave(mapData, waveNumber) {
    const enemies = [];
    const count   = 4 + waveNumber * 2;
    const map     = mapData || { w: 800, h: 600 };
    const safeRadius = 200; // no spawnear cerca del jugador

    const playerX = window.PLAYER ? PLAYER.x : map.w / 2;
    const playerY = window.PLAYER ? PLAYER.y : map.h / 2;

    const typePool = waveNumber < 2
      ? ['grunt', 'grunt', 'grunt', 'jackal']
      : waveNumber < 4
      ? ['grunt', 'grunt', 'elite', 'jackal', 'drone']
      : ['grunt', 'elite', 'elite', 'hunter', 'drone', 'jackal'];

    for (let i = 0; i < count; i++) {
      let x, y, attempts = 0;
      do {
        x = 60 + Math.random() * (map.w - 120);
        y = 60 + Math.random() * (map.h - 120);
        attempts++;
      } while (Math.hypot(x - playerX, y - playerY) < safeRadius && attempts < 20);

      const type = typePool[Math.floor(Math.random() * typePool.length)];
      enemies.push(new Enemy(x, y, type));
    }
    return enemies;
  },
};

window.ENEMIES    = ENEMIES;
window.Enemy      = Enemy;
window.ENEMY_TYPES = ENEMY_TYPES;
