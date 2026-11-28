(() => {
  'use strict';

  const STORE_KEY = 'verdad-o-reto:jugadores';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPIN_MS = reducedMotion ? 600 : 4200;
  const $ = (id) => document.getElementById(id);
  const random = (arr) => arr[Math.floor(Math.random() * arr.length)];

  let data = null;          // contenido de prompts.json
  let players = [];         // [{ name, gender, truths }]  truths = verdades seguidas
  let rotation = 0, spinning = false, lastIndex = -1, round = 0;
  let current = null, currentType = null;
  const used = new Set();   // preguntas ya salidas en esta partida

  // ---------- Datos ----------
  function loadPlayers() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (Array.isArray(saved)) players = saved.filter((p) => p && p.name && data.generos[p.gender]);
    } catch (e) { /* sin almacenamiento */ }
    players.forEach((p) => { p.truths = 0; });
  }
  function savePlayers() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(players.map(({ name, gender }) => ({ name, gender })))); } catch (e) { /* ignorar */ }
  }

  // ---------- Configuración ----------
  function renderGenders() {
    const box = $('gender-options');
    box.innerHTML = '';
    Object.entries(data.generos).forEach(([key, label], i) => {
      const l = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'gender';
      input.value = key;
      input.checked = i === 0;
      l.append(input, label);
      box.appendChild(l);
    });
  }

  function renderPlayers() {
    const list = $('player-list');
    list.innerHTML = '';
    players.forEach((p, i) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = p.name;
      const g = document.createElement('span');
      g.className = 'g';
      g.textContent = data.generos[p.gender];
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.setAttribute('aria-label', `Quitar a ${p.name}`);
      del.addEventListener('click', () => { players.splice(i, 1); savePlayers(); renderPlayers(); });
      li.append(name, g, del);
      list.appendChild(li);
    });
    $('player-count').textContent = players.length ? `(${players.length})` : '';
    $('start-btn').disabled = players.length < 2;
  }

  function addPlayer(e) {
    e.preventDefault();
    const input = $('player-input');
    const name = input.value.trim().replace(/\s+/g, ' ');
    const gender = (document.querySelector('input[name="gender"]:checked') || {}).value;
    $('msg').textContent = '';
    if (!name || !gender) return;
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      $('msg').textContent = `"${name}" ya está en la lista.`;
      return;
    }
    players.push({ name, gender, truths: 0 });
    input.value = '';
    input.focus();
    savePlayers();
    renderPlayers();
  }

  // ---------- Ruleta ----------
  const canvas = $('wheel');
  const ctx = canvas.getContext('2d');

  function drawWheel() {
    const size = canvas.clientWidth;
    if (!size) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim();
    const paper = css.getPropertyValue('--paper').trim();
    const paper2 = css.getPropertyValue('--paper-2').trim();
    const r = size / 2;
    const n = players.length;
    const seg = (2 * Math.PI) / n;
    const fontSize = Math.max(12, Math.min(20, size / (n > 8 ? 20 : 15)));
    const maxText = r * 0.6;

    ctx.clearRect(0, 0, size, size);
    players.forEach((p, i) => {
      // Alterna tinta / papel; si el número es impar, el último usa un tono intermedio.
      const dark = i % 2 === 0 && !(n % 2 === 1 && i === n - 1);
      const fill = dark ? ink : (n % 2 === 1 && i === n - 1 ? paper2 : paper);
      const start = -Math.PI / 2 + i * seg;

      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.arc(r, r, r, start, start + seg);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.translate(r, r);
      ctx.rotate(start + seg / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? paper : ink;
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      let label = p.name.toUpperCase();
      if (ctx.measureText(label).width > maxText) {
        while (label.length > 1 && ctx.measureText(label + '…').width > maxText) label = label.slice(0, -1);
        label += '…';
      }
      ctx.fillText(label, r - 14, 0);
      ctx.restore();
    });
  }

  function spin() {
    const n = players.length;
    if (spinning || n < 2) return;
    spinning = true;
    $('spin-btn').disabled = true;
    $('turn').classList.add('hidden');

    // Se elige primero al jugador (sin repetir el anterior si hay más de 2) y se gira hasta él.
    let idx;
    do { idx = Math.floor(Math.random() * n); } while (n > 2 && idx === lastIndex);
    const seg = 360 / n;
    const angle = idx * seg + seg * (0.2 + Math.random() * 0.6);
    const target = (360 - angle) % 360;
    const now = ((rotation % 360) + 360) % 360;
    rotation += (reducedMotion ? 1 : 5 + Math.floor(Math.random() * 3)) * 360 + ((target - now + 360) % 360);

    canvas.style.transition = `transform ${SPIN_MS}ms cubic-bezier(.17,.67,.12,.99)`;
    canvas.style.transform = `rotate(${rotation}deg)`;

    setTimeout(() => {
      spinning = false;
      lastIndex = idx;
      current = players[idx];
      round += 1;
      $('round').textContent = `Ronda ${String(round).padStart(2, '0')}`;
      $('spin-btn').disabled = false;
      showTurn();
      if (navigator.vibrate) navigator.vibrate(40);
    }, SPIN_MS + 50);
  }

  // ---------- Turno y regla de verdades ----------
  function showTurn() {
    const max = Number(data.maxVerdadesSeguidas) || 1;
    const blocked = current.truths >= max;
    $('turn-name').textContent = current.name;
    $('truth-btn').disabled = blocked;
    $('rule').textContent = blocked
      ? (max === 1 ? 'Ya elegiste verdad la última vez. Ahora toca reto.' : `Ya llevas ${max} verdades seguidas. Ahora toca reto.`)
      : '';
    $('turn').classList.remove('hidden');
  }

  function choose(type) {
    if (!current) return;
    const max = Number(data.maxVerdadesSeguidas) || 1;
    if (type === 'verdad' && current.truths >= max) return; // verificación
    current.truths = type === 'verdad' ? current.truths + 1 : 0;
    currentType = type;
    $('prompt-type').textContent = type === 'verdad' ? 'Verdad' : 'Reto';
    $('prompt-player').textContent = current.name;
    $('prompt-text').textContent = pickPrompt(type);
    $('prompt-modal').classList.remove('hidden');
  }

  // ---------- Preguntas ----------
  // Marcadores: {jugador} = otro jugador cualquiera, {hombre}/{mujer}/... = otro jugador de ese género.
  function fill(text) {
    const others = players.filter((p) => p !== current);
    const missing = [];
    const out = text.replace(/\{(\w+)\}/g, (m, key) => {
      const pool = key === 'jugador' ? others : others.filter((p) => p.gender === key);
      if (key !== 'jugador' && !data.generos[key]) return m;
      if (!pool.length) { missing.push(key); return m; }
      return random(pool).name;
    });
    return missing.length ? null : out;
  }

  function pickPrompt(type) {
    const q = data.preguntas || {};
    const list = [
      ...((q.todos && q.todos[type]) || []),
      ...((q[current.gender] && q[current.gender][type]) || [])
    ];
    // Solo preguntas cuyos marcadores se puedan completar con los jugadores actuales.
    const valid = list.map((t) => ({ t, filled: fill(t) })).filter((x) => x.filled);
    if (!valid.length) return type === 'verdad' ? 'No hay verdades cargadas. Agrégalas en prompts.json.' : 'No hay retos cargados. Agrégalos en prompts.json.';

    let fresh = valid.filter((x) => !used.has(x.t));
    if (!fresh.length) {
      valid.forEach((x) => used.delete(x.t));
      fresh = valid;
    }
    const pick = random(fresh);
    used.add(pick.t);
    return pick.filled;
  }

  // ---------- Navegación ----------
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    window.scrollTo(0, 0);
  }

  function startGame() {
    if (players.length < 2) return;
    lastIndex = -1;
    round = 0;
    current = null;
    players.forEach((p) => { p.truths = 0; });
    $('round').textContent = 'Ronda 00';
    $('turn').classList.add('hidden');
    showScreen('game');
    drawWheel();
  }

  function bindEvents() {
    $('player-form').addEventListener('submit', addPlayer);
    $('start-btn').addEventListener('click', startGame);
    $('back-btn').addEventListener('click', () => { if (!spinning) showScreen('setup'); });
    $('spin-btn').addEventListener('click', spin);
    $('truth-btn').addEventListener('click', () => choose('verdad'));
    $('dare-btn').addEventListener('click', () => choose('reto'));
    $('skip-btn').addEventListener('click', () => { $('prompt-text').textContent = pickPrompt(currentType); });
    $('done-btn').addEventListener('click', () => {
      $('prompt-modal').classList.add('hidden');
      $('turn').classList.add('hidden');
    });

    let t;
    const redraw = () => { clearTimeout(t); t = setTimeout(() => { if ($('game').classList.contains('active')) drawWheel(); }, 150); };
    window.addEventListener('resize', redraw);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  }

  // ---------- Inicio ----------
  fetch('prompts.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((json) => {
      data = json;
      if (!data.generos || !Object.keys(data.generos).length) throw new Error('Faltan "generos" en prompts.json');
      loadPlayers();
      renderGenders();
      renderPlayers();
      bindEvents();
    })
    .catch((err) => {
      $('msg').textContent = location.protocol === 'file:'
        ? 'Abre la página con un servidor local (ver README) para que cargue prompts.json.'
        : `No se pudo cargar prompts.json (${err.message}).`;
      $('player-form').querySelectorAll('input, button').forEach((el) => { el.disabled = true; });
    });
})();
