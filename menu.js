/* ══════════════════════════════════════════════════════
   INFINITE WARFARE — menu.js
   Datos y renderizado de personajes, armas, mapas, opciones
══════════════════════════════════════════════════════ */

'use strict';

/* ════════════════════════════════════════════════════
   DATOS DE PERSONAJES
══════════════════════════════════════════════════════ */
const CHARACTERS = [
  {
    id: 'spartan-117',
    name: 'SPARTAN-117',
    subtitle: 'JEFE MAESTRO',
    class: 'ASALTO TÁCTICO',
    color: '#00aaff',
    armorColor: '#1a3a5c',
    stats: { escudo: 95, vida: 80, velocidad: 70, fuerza: 90, precisión: 85, energía: 75 },
    lore: 'El Spartan más legendario de la historia de la UNSC. Veterano de incontables batallas contra el Covenant y el Flood.',
  },
  {
    id: 'spartan-ivana',
    name: 'SPARTAN-IV NOVA',
    subtitle: 'INFILTRADORA',
    class: 'ESPÍA FANTASMA',
    color: '#00ffcc',
    armorColor: '#0d3321',
    stats: { escudo: 70, vida: 75, velocidad: 95, fuerza: 65, precisión: 90, energía: 95 },
    lore: 'Especialista en operaciones encubiertas. Su armadura MIRAGE-IV puede volverse invisible por periodos cortos.',
  },
  {
    id: 'spartan-atlas',
    name: 'SPARTAN ATLAS',
    subtitle: 'BLINDADO PESADO',
    class: 'TANQUE DE PRIMERA LÍNEA',
    color: '#ff6b00',
    armorColor: '#3a1a00',
    stats: { escudo: 100, vida: 100, velocidad: 45, fuerza: 100, precisión: 65, energía: 60 },
    lore: 'La armadura MK-IX del Atlas es la más resistente jamás fabricada. Capaz de soportar impactos directos de vehículos Covenant.',
  },
  {
    id: 'spartan-vex',
    name: 'SPARTAN VEX',
    subtitle: 'FRANCOTIRADOR',
    class: 'TIRADOR DE ÉLITE',
    color: '#a855f7',
    armorColor: '#1a0a30',
    stats: { escudo: 65, vida: 70, velocidad: 80, fuerza: 60, precisión: 100, energía: 80 },
    lore: 'Su sistema de mira neural puede procesar objetivos a 2 kilómetros con precisión perfecta incluso en movimiento.',
  },
  {
    id: 'spartan-kira',
    name: 'SPARTAN KIRA',
    subtitle: 'INGENIERA DE COMBATE',
    class: 'SOPORTE TÉCNICO',
    color: '#00ff88',
    armorColor: '#0a2a15',
    stats: { escudo: 80, vida: 85, velocidad: 75, fuerza: 70, precisión: 80, energía: 100 },
    lore: 'Experta en sistemas de armas y tecnología Forerunner. Puede hackear torretas enemigas y desactivar campos de fuerza.',
  },
  {
    id: 'spartan-onyx',
    name: 'SPARTAN ONYX',
    subtitle: 'GUERRA BIOLÓGICA',
    class: 'COMBATIENTE MUTADO',
    color: '#ff1e1e',
    armorColor: '#300a0a',
    stats: { escudo: 85, vida: 95, velocidad: 85, fuerza: 95, precisión: 75, energía: 70 },
    lore: 'Sometido a modificaciones genéticas experimentales que potenciaron sus capacidades físicas al límite humano y más allá.',
  },
];

/* ════════════════════════════════════════════════════
   DATOS DE ARMAS
══════════════════════════════════════════════════════ */
const WEAPONS = [
  {
    id: 'assault-rifle',
    name: 'MA40 ASSAULT RIFLE',
    type: 'RIFLE DE ASALTO',
    icon: '🔫',
    rarity: 'uncommon',
    rarityLabel: 'POCO COMÚN',
    stats: { daño: 65, cadencia: 80, alcance: 60, precisión: 70, recarga: 75 },
    ammo: 32, reserve: 128, fireRate: 200, sfx: 'rifle',
    desc: 'Rifle estándar de la UNSC. Confiable y versátil en cualquier situación de combate.',
  },
  {
    id: 'plasma-shotgun',
    name: 'ESCOPETA DE PLASMA',
    type: 'ESCOPETA ENERGÉTICA',
    icon: '⚡',
    rarity: 'rare',
    rarityLabel: 'RARA',
    stats: { daño: 95, cadencia: 30, alcance: 25, precisión: 40, recarga: 55 },
    ammo: 6, reserve: 30, fireRate: 800, sfx: 'shotgun',
    desc: 'Devastadora a corta distancia. Los cartuchos de plasma atraviesan escudos ligeros.',
  },
  {
    id: 'laser-pistol',
    name: 'M6D LÁSER MAGNÉTICO',
    type: 'PISTOLA LÁSER',
    icon: '🔆',
    rarity: 'common',
    rarityLabel: 'COMÚN',
    stats: { daño: 45, cadencia: 60, alcance: 55, precisión: 85, recarga: 90 },
    ammo: 15, reserve: 60, fireRate: 400, sfx: 'rifle',
    desc: 'Pistola de energía compacta. Ideal como arma secundaria para situaciones de emergencia.',
  },
  {
    id: 'sniper-rifle',
    name: 'SRS99-AM SNIPER',
    type: 'FRANCOTIRADOR',
    icon: '🎯',
    rarity: 'epic',
    rarityLabel: 'ÉPICA',
    stats: { daño: 100, cadencia: 10, alcance: 100, precisión: 99, recarga: 40 },
    ammo: 4, reserve: 20, fireRate: 1500, sfx: 'sniper',
    desc: 'Rifle anti-material de largo alcance. Un disparo certero puede eliminar cualquier objetivo.',
  },
  {
    id: 'energy-sword',
    name: 'ESPADA DE ENERGÍA',
    type: 'ARMA CUERPO A CUERPO',
    icon: '⚔️',
    rarity: 'legendary',
    rarityLabel: 'LEGENDARIA',
    stats: { daño: 100, cadencia: 70, alcance: 10, precisión: 100, recarga: 100 },
    ammo: 100, reserve: 100, fireRate: 600, sfx: 'rifle',
    desc: 'Arma sagrada de los Élites Covenant. Su hoja de plasma puede cortar casi cualquier material.',
  },
  {
    id: 'plasma-grenade',
    name: 'GRANADA DE PLASMA',
    type: 'EXPLOSIVO',
    icon: '💥',
    rarity: 'rare',
    rarityLabel: 'RARA',
    stats: { daño: 90, cadencia: 20, alcance: 35, precisión: 50, recarga: 60 },
    ammo: 3, reserve: 9, fireRate: 1000, sfx: 'rifle',
    desc: 'Granada adhesiva de origen Covenant. Se pega a vehículos y enemigos antes de explotar.',
  },
];

/* ════════════════════════════════════════════════════
   DATOS DE MAPAS
══════════════════════════════════════════════════════ */
const MAPS = [
  {
    id: 'orbital-station',
    name: 'ESTACIÓN ORBITAL',
    desc: 'Plataforma de defensa en órbita baja. Combate en gravedad reducida.',
    badge: 'ÓRBITA BAJA',
    bgGradient: 'linear-gradient(135deg, #020a1a 0%, #061830 40%, #0a2040 100%)',
    accentColor: '#00d4ff',
    particleColor: '#00d4ff',
    bgDeco: '🛸',
  },
  {
    id: 'military-base',
    name: 'BASE MILITAR SIGMA',
    desc: 'Instalación subterránea de alta seguridad. Múltiples niveles de combate.',
    badge: 'CLASIFICADO',
    bgGradient: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a0a 40%, #2a1a00 100%)',
    accentColor: '#ff6b00',
    particleColor: '#ff6b00',
    bgDeco: '🏗️',
  },
  {
    id: 'alien-planet',
    name: 'PLANETA ZETA HALO',
    desc: 'Superficie alienígena con atmósfera tóxica. Estructuras Forerunner activas.',
    badge: 'ZONA PELIGROSA',
    bgGradient: 'linear-gradient(135deg, #080a02 0%, #0a1505 40%, #152005 100%)',
    accentColor: '#00ff88',
    particleColor: '#00ff88',
    bgDeco: '🌍',
  },
];

/* ════════════════════════════════════════════════════
   OPCIONES DE PERSONALIZACIÓN
══════════════════════════════════════════════════════ */
const CUSTOMIZE_DATA = {
  casco:     ['RECON', 'ODST', 'NOBLE', 'RECRUIT', 'GUNGNIR', 'SECURITY', 'HAYABUSA', 'CQC'],
  hombros:   ['RECON', 'ODST', 'SECURITY', 'GUNGNIR', 'KATANA', 'MARATHON'],
  pecho:     ['RECON', 'CQC', 'HAYABUSA', 'SECURITY', 'OPERATOR', 'MARK VI'],
  botas:     ['STANDARD', 'TACTICAL', 'GHOST', 'JUMP JET', 'THRUSTER'],
  visor:     ['AZUL', 'ROJO', 'VERDE', 'NARANJA', 'PÚRPURA', 'DORADO', 'BLANCO'],
  camuflaje: ['ÁRTICO', 'DESIERTO', 'SELVA', 'URBANO', 'STEALTH', 'VOID', 'CORAL'],
  emblema:   ['UNSC', 'SPARTAN', 'REACH', 'REQUIEM', 'INFINITY', 'RECLAIMER'],
  colores:   [
    { hex: '#1a3a5c', name: 'AZUL UNSC' },
    { hex: '#0d3321', name: 'VERDE MILITAR' },
    { hex: '#3a1a00', name: 'NARANJA FUEGO' },
    { hex: '#300a0a', name: 'ROJO SANGRE' },
    { hex: '#1a0a30', name: 'PÚRPURA OSCURO' },
    { hex: '#2a2a2a', name: 'NEGRO ÓNICE' },
    { hex: '#3a3010', name: 'DORADO ANTIGUO' },
    { hex: '#0a2a15', name: 'VERDE TÓXICO' },
  ],
};

/* ════════════════════════════════════════════════════
   MÓDULO DEL MENÚ
══════════════════════════════════════════════════════ */
const MENU = {

  charCanvas: null,
  charCtx: null,
  charRotation: 0,
  charAnimId: null,
  selectedCharIdx: 0,

  customCanvas: null,
  customCtx: null,
  customColor: '#1a3a5c',
  customAnimId: null,

  /* ── Inicializar selección de personajes ── */
  initCharSelect() {
    this.charCanvas = document.getElementById('charCanvas');
    this.charCtx    = this.charCanvas.getContext('2d');
    this.charCanvas.width  = 400;
    this.charCanvas.height = 500;
    this.buildCharList();
    this.updateCharInfo(0);
    this.startCharAnimation();

    document.getElementById('selectCharBtn').addEventListener('click', () => {
      IW.selectedChar = this.selectedCharIdx;
      playSfxClick();
      showToast('SPARTAN SELECCIONADO: ' + CHARACTERS[IW.selectedChar].name);
      showScreen('mapSelect');
      MENU.buildMaps();
    });
  },

  buildCharList() {
    const list = document.getElementById('charList');
    list.innerHTML = '';
    CHARACTERS.forEach((c, i) => {
      const card = document.createElement('div');
      card.className = 'char-card' + (i === 0 ? ' selected' : '');
      card.dataset.action = 'selectChar';
      card.dataset.idx    = i;
      card.style.animationDelay = (i * 0.08) + 's';
      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="char-card-swatch" style="background:${c.color};color:${c.color}"></span>
          <span class="char-card-name">${c.name}</span>
        </div>
        <div class="char-card-class">${c.class}</div>
      `;
      list.appendChild(card);
    });
  },

  updateCharInfo(idx) {
    this.selectedCharIdx = idx;
    const c = CHARACTERS[idx];

    // Marcar seleccionado
    document.querySelectorAll('.char-card').forEach((el, i) => {
      el.classList.toggle('selected', i === idx);
    });

    document.getElementById('charName').textContent  = c.name;
    document.getElementById('charClass').textContent = `CLASE: ${c.class}`;

    // Estadísticas
    const grid = document.getElementById('statsGrid');
    grid.innerHTML = '';
    Object.entries(c.stats).forEach(([label, val]) => {
      const row = document.createElement('div');
      row.className = 'stat-row';
      row.innerHTML = `
        <span class="stat-label">${label.toUpperCase()}</span>
        <div class="stat-bar-wrap">
          <div class="stat-bar" style="width:${val}%"></div>
        </div>
      `;
      grid.appendChild(row);
    });

    // Redibujar personaje
    this.drawCharacter(c);
  },

  drawCharacter(char) {
    const ctx = this.charCtx;
    const W = this.charCanvas.width;
    const H = this.charCanvas.height;
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2 + 20;

    // Aura de energía
    const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, 160);
    aura.addColorStop(0,   char.color + '20');
    aura.addColorStop(0.5, char.color + '08');
    aura.addColorStop(1,   'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 80, 160, 120, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sombra en el suelo
    ctx.save();
    ctx.translate(cx, cy + 180);
    ctx.scale(1, 0.3);
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 80);
    sg.addColorStop(0,   'rgba(0,0,0,0.6)');
    sg.addColorStop(1,   'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawSpartanFigure(ctx, cx, cy, char);
  },

  drawSpartanFigure(ctx, cx, cy, char) {
    const rot  = this.charRotation;
    const col  = char.armorColor;
    const glow = char.color;

    ctx.save();
    ctx.translate(cx, cy);

    // ── Piernas ──
    ctx.save();
    // Pierna izquierda
    ctx.fillStyle = col;
    ctx.shadowBlur  = 8; ctx.shadowColor = glow;
    ctx.beginPath();
    ctx.roundRect(-30, 100, 24, 80, 4);
    ctx.fill();
    // Pierna derecha
    ctx.beginPath();
    ctx.roundRect(6, 100, 24, 80, 4);
    ctx.fill();
    // Botas
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.roundRect(-34, 168, 28, 18, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(6, 168, 28, 18, 3); ctx.fill();
    ctx.restore();

    // ── Torso ──
    ctx.save();
    ctx.fillStyle = adjustColor(col, 20);
    ctx.shadowBlur  = 14; ctx.shadowColor = glow;
    ctx.beginPath();
    ctx.roundRect(-38, 20, 76, 85, 6);
    ctx.fill();
    // Detalle de pecho (emblem glow)
    ctx.fillStyle = glow + '40';
    ctx.beginPath(); ctx.ellipse(0, 55, 18, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glow;
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(0, 55, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ── Hombros ──
    ctx.save();
    ctx.fillStyle = adjustColor(col, 10);
    ctx.shadowBlur  = 10; ctx.shadowColor = glow;
    // Hombro izquierdo
    ctx.beginPath(); ctx.ellipse(-52, 30, 18, 22, -0.3, 0, Math.PI * 2); ctx.fill();
    // Hombro derecho
    ctx.beginPath(); ctx.ellipse(52, 30, 18, 22, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ── Brazos ──
    ctx.save();
    ctx.fillStyle = col;
    ctx.shadowBlur = 6; ctx.shadowColor = glow;
    // Brazo izquierdo
    ctx.beginPath(); ctx.roundRect(-62, 38, 18, 68, 4); ctx.fill();
    // Brazo derecho
    ctx.beginPath(); ctx.roundRect(44, 38, 18, 68, 4); ctx.fill();
    // Guantes
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.roundRect(-64, 100, 22, 16, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(42, 100, 22, 16, 3); ctx.fill();
    ctx.restore();

    // ── Cuello ──
    ctx.save();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.roundRect(-10, 10, 20, 16, 3); ctx.fill();
    ctx.restore();

    // ── Casco ──
    ctx.save();
    ctx.fillStyle = adjustColor(col, 30);
    ctx.shadowBlur = 20; ctx.shadowColor = glow;
    // Casco principal
    ctx.beginPath();
    ctx.moveTo(-32, 18);
    ctx.bezierCurveTo(-36, -20, -28, -60, 0, -65);
    ctx.bezierCurveTo(28, -60, 36, -20, 32, 18);
    ctx.closePath();
    ctx.fill();
    // Visera
    const visor = ctx.createLinearGradient(-20, -30, 20, -10);
    visor.addColorStop(0,   glow + 'cc');
    visor.addColorStop(0.5, glow + 'ff');
    visor.addColorStop(1,   glow + '88');
    ctx.fillStyle = visor;
    ctx.shadowBlur = 25; ctx.shadowColor = glow;
    ctx.beginPath();
    ctx.moveTo(-22, -14);
    ctx.bezierCurveTo(-24, -36, -16, -46, 0, -46);
    ctx.bezierCurveTo(16, -46, 24, -36, 22, -14);
    ctx.bezierCurveTo(14, -8, -14, -8, -22, -14);
    ctx.fill();
    // Reflejo en visera
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(-8, -30, 5, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  },

  startCharAnimation() {
    if (this.charAnimId) cancelAnimationFrame(this.charAnimId);
    const loop = () => {
      if (!this.charCanvas) return;
      this.charRotation += 0.008;
      // Solo redibujar con efecto de "respiración"
      const c = CHARACTERS[this.selectedCharIdx];
      const breathScale = 1 + Math.sin(Date.now() * 0.001) * 0.003;
      const ctx = this.charCtx;
      const W = this.charCanvas.width;
      const H = this.charCanvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W/2, H/2 + 20);
      ctx.scale(breathScale, breathScale);
      ctx.translate(-W/2, -(H/2 + 20));
      this.drawCharacter(c);
      ctx.restore();
      this.charAnimId = requestAnimationFrame(loop);
    };
    loop();
  },

  /* ── Armería ── */
  buildWeapons() {
    const grid   = document.getElementById('weaponsGrid');
    grid.innerHTML = '';
    WEAPONS.forEach((w, i) => {
      const card = document.createElement('div');
      card.className = 'weapon-card';
      card.dataset.action = 'selectWeapon';
      card.dataset.idx    = i;
      card.style.animationDelay = (i * 0.08) + 's';
      card.innerHTML = `
        <div class="wep-visual">${w.icon}</div>
        <div class="wep-card-name">${w.name}</div>
        <div class="wep-card-type">${w.type}</div>
        <div class="rarity-badge rarity-${w.rarity}">${w.rarityLabel}</div>
      `;
      grid.appendChild(card);
    });
  },

  showWeaponDetail(idx) {
    const w   = WEAPONS[idx];
    const det = document.getElementById('weaponDetail');
    document.getElementById('wepName').textContent  = w.name;
    document.getElementById('wepClass').textContent = w.type;
    document.getElementById('wepModel').textContent = w.icon;

    const stats = document.getElementById('wepStats');
    stats.innerHTML = '';
    Object.entries(w.stats).forEach(([label, val]) => {
      stats.innerHTML += `
        <div class="wep-stat-row">
          <span class="wep-stat-label">${label.toUpperCase()}</span>
          <div class="wep-stat-bar"><div class="wep-stat-fill" style="width:${val}%"></div></div>
          <span class="wep-stat-val">${val}</span>
        </div>
      `;
    });

    det.classList.add('visible');

    // Marcar seleccionado
    document.querySelectorAll('.weapon-card').forEach((el, i) => {
      el.classList.toggle('selected', i === idx);
    });

    IW.selectedWeapon = idx;
  },

  /* ── Mapas ── */
  buildMaps() {
    const grid = document.getElementById('mapsGrid');
    grid.innerHTML = '';
    MAPS.forEach((m, i) => {
      const card = document.createElement('div');
      card.className = 'map-card';
      card.dataset.action = 'selectMap';
      card.dataset.idx    = i;
      card.style.animationDelay = (i * 0.12) + 's';

      // Canvas de preview del mapa
      const canvas = document.createElement('canvas');
      canvas.className = 'map-bg';
      canvas.width  = 800;
      canvas.height = 450;
      card.appendChild(canvas);
      this.drawMapPreview(canvas.getContext('2d'), m, canvas.width, canvas.height);

      card.innerHTML += `
        <div class="map-overlay"></div>
        <div class="map-badge">${m.badge}</div>
        <div class="map-info">
          <div class="map-name">${m.name}</div>
          <div class="map-desc">${m.desc}</div>
        </div>
      `;
      grid.appendChild(card);
    });
  },

  drawMapPreview(ctx, map, W, H) {
    // Gradiente base
    const grad = ctx.createLinearGradient(0, 0, W, H);
    const stops = map.bgGradient.match(/#[0-9a-f]{6}|rgb[^)]+\)/gi) || ['#020810','#040c1a','#061025'];
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Rejilla holográfica
    ctx.strokeStyle = map.accentColor + '18';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Estructuras en silueta
    ctx.fillStyle = map.accentColor + '15';
    const structs = [
      [W*0.1, H*0.3, W*0.15, H*0.7],
      [W*0.3, H*0.2, W*0.12, H*0.8],
      [W*0.5, H*0.1, W*0.18, H*0.9],
      [W*0.7, H*0.25, W*0.14, H*0.75],
      [W*0.85, H*0.35, W*0.1, H*0.65],
    ];
    structs.forEach(([x, y, x2, y2]) => {
      ctx.fillRect(x, y, x2 - x, y2 - y);
    });

    // Suelo
    const floor = ctx.createLinearGradient(0, H*0.65, 0, H);
    floor.addColorStop(0, map.accentColor + '10');
    floor.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, H*0.65, W, H*0.35);

    // Luces decorativas
    for (let i = 0; i < 5; i++) {
      const lx = W * (0.15 + i * 0.18);
      const ly = H * (0.55 + Math.random() * 0.1);
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 30);
      lg.addColorStop(0,   map.accentColor + 'aa');
      lg.addColorStop(1,   'transparent');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, 30, 0, Math.PI * 2); ctx.fill();
    }
  },

  /* ── Personalización ── */
  buildCustomize() {
    this.customCanvas = document.getElementById('customCanvas');
    this.customCtx    = this.customCanvas.getContext('2d');
    this.customCanvas.width  = 400;
    this.customCanvas.height = 500;

    const panels = document.getElementById('customizePanels');
    panels.innerHTML = '';

    Object.entries(CUSTOMIZE_DATA).forEach(([cat, options]) => {
      const section = document.createElement('div');
      section.className = 'custom-section';
      const title = cat.charAt(0).toUpperCase() + cat.slice(1).toUpperCase();

      if (cat === 'colores') {
        section.innerHTML = `
          <div class="custom-section-title">${title}</div>
          <div class="custom-options">
            ${options.map(c => `
              <div class="color-swatch ${this.customColor === c.hex ? 'active' : ''}"
                   style="background:${c.hex};color:${c.hex}"
                   title="${c.name}"
                   data-color="${c.hex}">
              </div>
            `).join('')}
          </div>
        `;
        section.addEventListener('click', e => {
          const sw = e.target.closest('[data-color]');
          if (sw) {
            this.customColor = sw.dataset.color;
            section.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
            sw.classList.add('active');
            playSfxClick();
            this.renderCustomChar();
          }
        });
      } else {
        section.innerHTML = `
          <div class="custom-section-title">${title}</div>
          <div class="custom-options">
            ${options.map((opt, i) => `
              <button class="custom-opt${i === 0 ? ' active' : ''}">${opt}</button>
            `).join('')}
          </div>
        `;
        section.addEventListener('click', e => {
          if (e.target.classList.contains('custom-opt')) {
            section.querySelectorAll('.custom-opt').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            playSfxClick();
          }
        });
      }
      panels.appendChild(section);
    });

    this.renderCustomChar();
    this.startCustomAnimation();
  },

  renderCustomChar() {
    if (!this.customCtx) return;
    const ctx = this.customCtx;
    const W = this.customCanvas.width;
    const H = this.customCanvas.height;
    ctx.clearRect(0, 0, W, H);

    const mockChar = {
      color:       '#00d4ff',
      armorColor:  this.customColor || '#1a3a5c',
    };
    MENU.drawCharacter.call({ charCanvas: this.customCanvas, charCtx: ctx, charRotation: this.charRotation || 0 }, mockChar);
  },

  startCustomAnimation() {
    if (this.customAnimId) cancelAnimationFrame(this.customAnimId);
    const loop = () => {
      if (!this.customCanvas) return;
      this.charRotation = (this.charRotation || 0) + 0.005;
      this.renderCustomChar();
      this.customAnimId = requestAnimationFrame(loop);
    };
    loop();
  },

  /* ── Opciones ── */
  buildOptions() {
    const layout = document.getElementById('optionsLayout');
    layout.innerHTML = `
      <div class="options-group">
        <div class="options-group-title">AUDIO</div>
        <div class="opt-row">
          <span class="opt-name">Música</span>
          <div class="toggle-switch ${IW.musicEnabled ? 'on' : ''}" id="toggleMusic"></div>
        </div>
        <div class="opt-row">
          <span class="opt-name">Efectos de sonido</span>
          <div class="toggle-switch ${IW.sfxEnabled ? 'on' : ''}" id="toggleSfx"></div>
        </div>
        <div class="opt-row">
          <span class="opt-name">Volumen de música</span>
          <input type="range" class="opt-slider" min="0" max="100" value="${IW.musicVolume * 100}" id="sliderMusic">
        </div>
        <div class="opt-row">
          <span class="opt-name">Volumen de efectos</span>
          <input type="range" class="opt-slider" min="0" max="100" value="${IW.sfxVolume * 100}" id="sliderSfx">
        </div>
      </div>
      <div class="options-group">
        <div class="options-group-title">GRÁFICOS</div>
        <div class="opt-row">
          <span class="opt-name">Partículas</span>
          <div class="toggle-switch on" id="toggleParticles"></div>
        </div>
        <div class="opt-row">
          <span class="opt-name">Efectos de post-proceso</span>
          <div class="toggle-switch on" id="togglePost"></div>
        </div>
        <div class="opt-row">
          <span class="opt-name">Calidad de sombras</span>
          <input type="range" class="opt-slider" min="0" max="100" value="80" id="sliderShadow">
        </div>
      </div>
      <div class="options-group">
        <div class="options-group-title">CONTROLES</div>
        <div class="opt-row"><span class="opt-name">Mover</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">W A S D</span></div>
        <div class="opt-row"><span class="opt-name">Saltar</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">ESPACIO</span></div>
        <div class="opt-row"><span class="opt-name">Sprint</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">SHIFT</span></div>
        <div class="opt-row"><span class="opt-name">Disparar</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">CLICK IZQUIERDO</span></div>
        <div class="opt-row"><span class="opt-name">Recargar</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">R</span></div>
        <div class="opt-row"><span class="opt-name">Granada</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">G</span></div>
        <div class="opt-row"><span class="opt-name">Pausa</span><span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--neon-blue)">ESC</span></div>
      </div>
      <div class="options-group">
        <div class="options-group-title">JUEGO</div>
        <div class="opt-row">
          <span class="opt-name">Sensibilidad del ratón</span>
          <input type="range" class="opt-slider" min="0" max="100" value="50" id="sliderSens">
        </div>
        <div class="opt-row">
          <span class="opt-name">FOV (Campo de visión)</span>
          <input type="range" class="opt-slider" min="60" max="110" value="90" id="sliderFov">
        </div>
        <div class="opt-row">
          <span class="opt-name">Mostrar FPS</span>
          <div class="toggle-switch" id="toggleFps"></div>
        </div>
      </div>
    `;

    // Eventos de opciones
    layout.querySelector('#toggleMusic').addEventListener('click', function() {
      IW.musicEnabled = !IW.musicEnabled;
      this.classList.toggle('on', IW.musicEnabled);
      if (IW.musicGain) IW.musicGain.gain.value = IW.musicEnabled ? IW.musicVolume : 0;
    });
    layout.querySelector('#toggleSfx').addEventListener('click', function() {
      IW.sfxEnabled = !IW.sfxEnabled;
      this.classList.toggle('on', IW.sfxEnabled);
    });
    layout.querySelector('#sliderMusic').addEventListener('input', function() {
      IW.musicVolume = this.value / 100;
      if (IW.musicGain) IW.musicGain.gain.value = IW.musicEnabled ? IW.musicVolume : 0;
    });
    layout.querySelector('#sliderSfx').addEventListener('input', function() {
      IW.sfxVolume = this.value / 100;
      if (IW.sfxGain) IW.sfxGain.gain.value = IW.sfxVolume;
    });
  },
};

/* ════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════ */
function adjustColor(hex, amount) {
  const num = parseInt(hex.replace('#',''), 16);
  const r = Math.min(255, ((num >> 16) & 0xff) + amount);
  const g = Math.min(255, ((num >>  8) & 0xff) + amount);
  const b = Math.min(255, ((num      ) & 0xff) + amount);
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2,'0')).join('');
}

/* ── Inicializar cuando se muestre la pantalla ── */
document.addEventListener('click', e => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (action === 'play') {
    setTimeout(() => {
      if (document.getElementById('characterSelect') &&
          !document.getElementById('characterSelect').classList.contains('hidden')) {
        MENU.initCharSelect();
      }
    }, 100);
  }
});

// Inicializar selección de personaje cuando se muestre
const origShow = window.showScreen;
window.showScreen = function(id) {
  origShow(id);
  if (id === 'characterSelect') {
    setTimeout(() => MENU.initCharSelect(), 100);
  }
};

/* ── Datos exportados ── */
window.CHARACTERS = CHARACTERS;
window.WEAPONS    = WEAPONS;
window.MAPS       = MAPS;
window.MENU       = MENU;
window.adjustColor = adjustColor;
