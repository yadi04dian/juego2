/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — weapons.js
   Sistema de balas, explosiones y efectos de impacto
══════════════════════════════════════════════════════ */

'use strict';

/* ═══════════════════════════════════
   SISTEMA DE BALAS
═══════════════════════════════════ */
const BULLET_SYSTEM = {

  /* ─── Actualizar todas las balas ─── */
  update(bullets, enemies, player, mapData) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life--;

      // Desvanecer al final de vida
      b.alpha = Math.min(1, b.life / (b.maxLife * 0.3));

      // ── Verificar colisión con paredes ──
      if (mapData && mapData.walls) {
        let hitWall = false;
        for (const wall of mapData.walls) {
          if (b.x > wall.x && b.x < wall.x + wall.w &&
              b.y > wall.y && b.y < wall.y + wall.h) {
            hitWall = true;
            this.spawnImpactParticles(b.x, b.y, b.color, 8);
            break;
          }
        }
        if (hitWall) { bullets.splice(i, 1); continue; }
      }

      // ── Verificar límites del mapa ──
      const map = mapData || { w: 800, h: 600 };
      if (b.x < 0 || b.x > map.w || b.y < 0 || b.y > map.h) {
        bullets.splice(i, 1);
        continue;
      }

      // ── Vida agotada ──
      if (b.life <= 0) {
        bullets.splice(i, 1);
        continue;
      }

      // ── Colisión con enemigos (balas del jugador) ──
      if (b.fromPlayer && enemies) {
        let hit = false;
        for (let j = 0; j < enemies.length; j++) {
          const e = enemies[j];
          if (!e.alive || e.dying) continue;
          const dist = Math.hypot(b.x - e.x, b.y - e.y);
          if (dist < e.radius + b.radius) {
            e.takeDamage(b.damage);
            this.spawnImpactParticles(b.x, b.y, e.glowColor, 12);

            // Mostrar hit marker
            const hm = document.getElementById('hitMarker');
            if (hm) {
              hm.classList.remove('hidden');
              clearTimeout(hm._hideTimer);
              hm._hideTimer = setTimeout(() => hm.classList.add('hidden'), 150);
            }

            // Si murió, dar puntos al jugador
            if (!e.alive || e.dying) {
              if (window.PLAYER) {
                PLAYER.kills++;
                PLAYER.score += e.score;
                createScorePopup(
                  window.innerWidth / 2 + (Math.random() - 0.5) * 100,
                  window.innerHeight / 2 - 80,
                  `+${e.score}`,
                  '#ff6b00'
                );
                addKillFeed(`SPARTAN eliminó a ${e.label} +${e.score}pts`, '#ff6b00');
              }
            }
            hit = true;
            break;
          }
        }
        if (hit) { bullets.splice(i, 1); continue; }
      }

      // ── Colisión con jugador (balas enemigas) ──
      if (!b.fromPlayer && player && player.alive) {
        const dist = Math.hypot(b.x - player.x, b.y - player.y);
        if (dist < player.radius + b.radius) {
          player.takeDamage(b.damage);
          this.spawnImpactParticles(b.x, b.y, '#ff3300', 10);
          bullets.splice(i, 1);
        }
      }
    }
  },

  /* ─── Partículas de impacto ─── */
  impactParticles: [],

  spawnImpactParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd   = 1 + Math.random() * 4;
      this.impactParticles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 15 + Math.random() * 15,
        maxLife: 30,
        r: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  },

  updateParticles() {
    for (let i = this.impactParticles.length - 1; i >= 0; i--) {
      const p = this.impactParticles[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.88; p.vy *= 0.88;
      p.life--;
      if (p.life <= 0) this.impactParticles.splice(i, 1);
    }
  },

  /* ─── Render de balas ─── */
  drawBullets(ctx, bullets) {
    bullets.forEach(b => {
      ctx.save();
      ctx.globalAlpha = b.alpha !== undefined ? b.alpha : 1;
      ctx.fillStyle   = b.color;
      ctx.shadowBlur  = 10;
      ctx.shadowColor = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Trayectoria (trail)
      if (b.fromPlayer) {
        ctx.globalAlpha = (b.alpha || 1) * 0.3;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 4, b.y - b.vy * 4);
        ctx.strokeStyle = b.color;
        ctx.lineWidth   = b.radius;
        ctx.stroke();
      }
      ctx.restore();
    });
  },

  /* ─── Render de partículas de impacto ─── */
  drawParticles(ctx) {
    this.impactParticles.forEach(p => {
      const t = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = t * 0.9;
      ctx.fillStyle   = p.color;
      ctx.shadowBlur  = 6;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },
};

/* ═══════════════════════════════════
   SISTEMA DE EXPLOSIONES
═══════════════════════════════════ */
const EXPLOSION_SYSTEM = {
  explosions: [],

  create(x, y, radius, damage, color = '#ff6b00') {
    this.explosions.push({
      x, y,
      radius,
      maxRadius: radius,
      damage,
      color,
      life: 30,
      maxLife: 30,
      hasDealtDamage: false,
      particles: this.createParticles(x, y, color, radius),
      shockwave: { r: 0, maxR: radius * 1.5 },
    });
  },

  createParticles(x, y, color, radius) {
    return Array.from({ length: 24 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const spd   = 2 + Math.random() * (radius / 15);
      return {
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 25 + Math.random() * 20,
        r: 3 + Math.random() * 5,
        color: Math.random() > 0.4 ? color : '#ffdd00',
      };
    });
  },

  update(enemies, player) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life--;
      ex.shockwave.r += ex.shockwave.maxR / ex.maxLife * 2;

      // Aplicar daño una sola vez
      if (!ex.hasDealtDamage) {
        ex.hasDealtDamage = true;

        // Daño a enemigos
        if (enemies) {
          enemies.forEach(e => {
            if (!e.alive || e.dying) return;
            const dist = Math.hypot(e.x - ex.x, e.y - ex.y);
            if (dist < ex.radius) {
              const falloff = 1 - dist / ex.radius;
              e.takeDamage(Math.floor(ex.damage * falloff));
            }
          });
        }

        // Daño al jugador
        if (player && player.alive) {
          const dist = Math.hypot(player.x - ex.x, player.y - ex.y);
          if (dist < ex.radius * 0.6) {
            player.takeDamage(Math.floor(ex.damage * 0.5));
          }
        }
      }

      // Actualizar partículas
      for (let j = ex.particles.length - 1; j >= 0; j--) {
        const p = ex.particles[j];
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.92; p.vy *= 0.92;
        p.life--;
        if (p.life <= 0) ex.particles.splice(j, 1);
      }

      if (ex.life <= 0 && ex.particles.length === 0) {
        this.explosions.splice(i, 1);
      }
    }
  },

  draw(ctx) {
    this.explosions.forEach(ex => {
      const t = ex.life / ex.maxLife;

      // ── Onda de choque ──
      ctx.save();
      ctx.globalAlpha = t * 0.4;
      ctx.strokeStyle = ex.color;
      ctx.lineWidth   = 2;
      ctx.shadowBlur  = 15;
      ctx.shadowColor = ex.color;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.shockwave.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // ── Destello central ──
      if (t > 0.5) {
        const flashT = (t - 0.5) * 2;
        const grd = ctx.createRadialGradient(ex.x, ex.y, 0, ex.x, ex.y, ex.maxRadius * flashT);
        grd.addColorStop(0,   `rgba(255,255,200,${flashT * 0.9})`);
        grd.addColorStop(0.3, ex.color + Math.floor(flashT * 200).toString(16).padStart(2,'0'));
        grd.addColorStop(1,   'transparent');
        ctx.save();
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.maxRadius * flashT, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ── Humo ──
      const smokeR = ex.maxRadius * (1 - t);
      const smokeG = ctx.createRadialGradient(ex.x, ex.y, 0, ex.x, ex.y, smokeR);
      smokeG.addColorStop(0,   `rgba(60,40,20,${t * 0.5})`);
      smokeG.addColorStop(1,   'transparent');
      ctx.save();
      ctx.fillStyle = smokeG;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, smokeR * 1.5, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();

      // ── Partículas de explosión ──
      ex.particles.forEach(p => {
        const pt = p.life / 45;
        ctx.save();
        ctx.globalAlpha = pt * 0.9;
        ctx.fillStyle   = p.color;
        ctx.shadowBlur  = 8;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * pt, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
      });
    });
  },
};

window.BULLET_SYSTEM    = BULLET_SYSTEM;
window.EXPLOSION_SYSTEM = EXPLOSION_SYSTEM;
