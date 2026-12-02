(() => {
  'use strict';

  // ---------------------------------------------------------------- state
  const KEY = 'siren-spin-v1';
  const HISTORY_KEY = 'siren-spin-history';   // sessionStorage: gone once the tab is closed
  const MAX_ITEMS = 80;
  // Chance of each item relative to a normal one. "never" stays on the wheel but is never drawn.
  const WEIGHT = { normal: 1, rare: 0.1, never: 0 };
  const CHANCES = [['normal', 'Normal'], ['rare', 'Langka'], ['never', 'Tidak pernah']];
  const PALETTE = [
    { bg: '#0b2a45', fg: '#ffffff' },
    { bg: '#22c7dd', fg: '#0b2a45' },
    { bg: '#143b5e', fg: '#ffffff' },
    { bg: '#9be6f0', fg: '#0b2a45' },
    { bg: '#0a7f90', fg: '#ffffff' },
    { bg: '#f0b02b', fg: '#0b2a45' },
  ];
  const SAMPLE = () => ({
    title: 'SIREN Spin',
    removeAfter: false,
    sound: true,
    items: ['Merch SIREN', 'Voucher kopi', 'Stiker', 'Tumbler', 'Snack', 'Motor'].map((name) => ({
      id: uid(), name, chance: name === 'Motor' ? 'never' : name === 'Tumbler' ? 'rare' : 'normal', out: false,
    })),
  });

  function uid() { return Math.random().toString(36).slice(2, 10); }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return SAMPLE();
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.items)) return SAMPLE();
      return {
        title: typeof s.title === 'string' ? s.title : '',
        removeAfter: Boolean(s.removeAfter),
        sound: s.sound !== false,
        items: s.items.filter((i) => i && typeof i.name === 'string').map((i) => ({
          id: i.id || uid(), name: i.name.slice(0, 40), out: Boolean(i.out),
          // first version stored a never: true/false flag
          chance: WEIGHT[i.chance] !== undefined ? i.chance : (i.never ? 'never' : 'normal'),
        })),
      };
    } catch (e) {
      return SAMPLE();
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
  }
  function loadHistory() {
    try {
      const h = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(h) ? h.slice(0, 100) : [];
    } catch (e) { return []; }
  }
  function saveHistory() {
    try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) { /* keep in memory */ }
  }

  let state = load();
  let history = loadHistory();
  save();   // drops a history left in localStorage by the first version
  const onWheel = () => state.items.filter((i) => !i.out);
  const pickable = () => onWheel().filter((i) => WEIGHT[i.chance] > 0);
  function drawWinner(pool) {
    const total = pool.reduce((t, i) => t + WEIGHT[i.chance], 0);
    let x = Math.random() * total;
    for (const i of pool) { x -= WEIGHT[i.chance]; if (x < 0) return i; }
    return pool[pool.length - 1];
  }
  function chanceOf(item) {
    if (item.out) return null;
    const total = pickable().reduce((t, i) => t + WEIGHT[i.chance], 0);
    return total ? (WEIGHT[item.chance] / total) * 100 : 0;
  }

  // ---------------------------------------------------------------- dom
  const $ = (id) => document.getElementById(id);
  const wheel = $('wheel');
  const ctx = wheel.getContext('2d');
  const spinBtn = $('spinBtn');
  const pointer = document.querySelector('.pointer');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rotation = 0;          // radians, clockwise
  let spinning = false;

  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function colourFor(index, count) {
    // Keep the last slice from matching the first one next to it.
    if (count > 1 && index === count - 1 && index % PALETTE.length === 0) return PALETTE[2];
    return PALETTE[index % PALETTE.length];
  }

  // ---------------------------------------------------------------- wheel drawing
  function sizeCanvas() {
    const css = wheel.getBoundingClientRect().width || 560;
    const px = Math.round(css * Math.min(window.devicePixelRatio || 1, 2));
    if (wheel.width !== px) { wheel.width = px; wheel.height = px; }
  }

  function fitText(text, maxWidth, size) {
    // Shrink first (down to 70 %), cut with an ellipsis only after that.
    let px = size;
    const setFont = () => { ctx.font = `700 ${px}px "Plus Jakarta Sans", system-ui, sans-serif`; };
    setFont();
    while (ctx.measureText(text).width > maxWidth && px > size * 0.7) { px -= 1; setFont(); }
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
    return t + '…';
  }

  function drawWheel() {
    sizeCanvas();
    const items = onWheel();
    const W = wheel.width, r = W / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, W);
    ctx.translate(r, r);

    if (!items.length) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = '#e8eef3'; ctx.fill();
      ctx.fillStyle = '#8496a7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.round(W * 0.035)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText('Belum ada pilihan', 0, -W * 0.2);
      return;
    }

    const n = items.length, seg = (Math.PI * 2) / n;
    const fontSize = Math.round(Math.max(W * 0.024, Math.min(W * 0.05, (W * 0.5) / Math.max(n, 6))));
    items.forEach((item, i) => {
      const start = -Math.PI / 2 + i * seg, end = start + seg;
      const c = colourFor(i, n);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, start, end); ctx.closePath();
      ctx.fillStyle = c.bg; ctx.fill();
      if (n > 1) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(2, W * 0.004); ctx.stroke(); }

      ctx.save();
      const mid = start + seg / 2;
      ctx.rotate(mid);
      ctx.fillStyle = c.fg; ctx.textBaseline = 'middle';
      const arcRoom = 2 * r * 0.62 * Math.sin(Math.min(seg, Math.PI) / 2);
      const size = Math.min(fontSize, arcRoom * 0.55);
      const label = fitText(item.name, r * 0.66, size);
      // Every label runs the same way, from the hub out to the rim, so the wheel
      // stays consistent at any angle it stops at.
      ctx.textAlign = 'right';
      ctx.fillText(label, r * 0.88, 0);
      ctx.restore();
    });

    // inner ring for the hub
    ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  }

  function applyRotation() { wheel.style.transform = `rotate(${rotation}rad)`; }

  // ---------------------------------------------------------------- sound
  let audio = null;
  function unlockAudio() {
    // Called from the click itself: browsers only start audio from a user gesture.
    if (!state.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch (e) { audio = null; }
  }
  function click() {
    if (!state.sound || !audio) return;
    try {
      const t = audio.currentTime;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1400, t);
      o.frequency.exponentialRampToValueAtTime(500, t + 0.04);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + 0.06);
    } catch (e) { /* no audio */ }
  }

  // ---------------------------------------------------------------- spin
  const TAU = Math.PI * 2;
  const mod = (a, m) => ((a % m) + m) % m;
  const ease = (t) => 1 - Math.pow(1 - t, 4);

  function segmentUnderPointer(rot, n) {
    return Math.floor(mod(-rot, TAU) / (TAU / n)) % n;
  }

  function spin() {
    if (spinning) return;
    const items = onWheel();
    const pool = pickable();
    if (!items.length) { toast('Tambahkan pilihan dulu di Pengaturan.'); return; }
    if (!pool.length) { toast('Tidak ada pilihan yang bisa terpilih. Cek Pengaturan.'); return; }
    unlockAudio();

    const winner = drawWinner(pool);
    const k = items.indexOf(winner), n = items.length, seg = TAU / n;
    const u = 0.15 + Math.random() * 0.7;                 // land inside the slice, away from its edges
    const target = -(k + u) * seg;
    const turns = reduced ? 1 : 6 + Math.floor(Math.random() * 3);
    const delta = mod(target - rotation, TAU) + turns * TAU;
    const from = rotation, duration = reduced ? 1200 : 5200 + Math.random() * 1200;

    spinning = true;
    spinBtn.disabled = true;
    $('spinHint').textContent = 'Memutar...';
    let last = segmentUnderPointer(rotation, n), lastTick = 0, t0 = null;

    const frame = (now) => {
      if (t0 === null) t0 = now;
      const p = Math.min(1, (now - t0) / duration);
      rotation = from + delta * ease(p);
      applyRotation();
      const s = segmentUnderPointer(rotation, n);
      if (s !== last && now - lastTick > 28) {
        last = s; lastTick = now;
        pointer.classList.remove('tick'); void pointer.offsetWidth; pointer.classList.add('tick');
        click();
      }
      if (p < 1) requestAnimationFrame(frame);
      else finish(winner);
    };
    requestAnimationFrame(frame);
  }

  function finish(winner) {
    rotation = mod(rotation, TAU);
    applyRotation();
    history.unshift({ name: winner.name, at: Date.now() });
    history = history.slice(0, 100);
    saveHistory();
    renderSide(true);
    $('resultName').textContent = winner.name;
    $('resultNote').textContent = state.removeAfter ? 'Pilihan ini akan dihapus dari roda.' : '';
    $('resultModal').hidden = false;
    $('resultOk').focus();
    $('resultOk').dataset.id = winner.id;
    if (!reduced) confetti();
  }

  function closeResult() {
    if ($('resultModal').hidden) return;
    $('resultModal').hidden = true;
    if (state.removeAfter) {
      const item = state.items.find((i) => i.id === $('resultOk').dataset.id);
      if (item) { item.out = true; save(); }
      rotation = 0;
      wheel.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
    }
    spinning = false;
    renderSpin();
    spinBtn.focus();
  }

  // ---------------------------------------------------------------- confetti
  function confetti() {
    const c = $('confetti'), g = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    g.scale(dpr, dpr);
    const colours = ['#22c7dd', '#0b2a45', '#f0b02b', '#9be6f0', '#0a7f90'];
    const parts = Array.from({ length: 150 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.42,
      vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, a: Math.random() * TAU,
      va: (Math.random() - 0.5) * 0.3, c: colours[Math.floor(Math.random() * colours.length)],
    }));
    const t0 = performance.now();
    const step = (now) => {
      const e = now - t0;
      g.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a);
        g.globalAlpha = Math.max(0, 1 - e / 2200);
        g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      });
      if (e < 2200) requestAnimationFrame(step);
      else g.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- spin view render
  function renderSide(fresh) {
    const list = $('history');
    list.innerHTML = '';
    history.forEach((h, i) => {
      const li = document.createElement('li');
      if (fresh && i === 0) li.className = 'new';
      const n = document.createElement('span'); n.className = 'n'; n.textContent = String(history.length - i);
      const name = document.createElement('span'); name.textContent = h.name;
      const t = document.createElement('span'); t.className = 't';
      t.textContent = new Date(h.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      li.append(n, name, t);
      list.append(li);
    });
    $('historyEmpty').hidden = history.length > 0;
    $('clearHistory').hidden = history.length === 0;
    const last = $('lastResult');
    if (history.length) { last.textContent = history[0].name; last.classList.remove('muted'); }
    else { last.textContent = 'Belum ada'; last.classList.add('muted'); }
  }

  function renderSpin() {
    $('spinTitle').textContent = state.title || 'SIREN Spin';
    document.title = `${state.title || 'SIREN Spin'} · SIREN`;
    drawWheel();
    applyRotation();
    const items = onWheel(), pool = pickable();
    let hint = 'Tekan SPIN atau tombol spasi';
    if (!state.items.length) hint = 'Belum ada pilihan. Isi dulu di Pengaturan.';
    else if (!items.length || (!pool.length && state.items.some((i) => i.out))) hint = 'Undian selesai. Kembalikan pilihan di Pengaturan untuk mulai lagi.';
    else if (!pool.length) hint = 'Tidak ada pilihan yang bisa terpilih. Cek Pengaturan.';
    $('spinHint').textContent = hint;
    spinBtn.disabled = spinning || !pool.length;
    renderSide(false);
  }

  // ---------------------------------------------------------------- settings render
  const ICON_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg>';

  function renderSettings() {
    $('titleInput').value = state.title;
    $('removeToggle').checked = state.removeAfter;
    $('soundToggle').checked = state.sound;
    const list = $('itemList');
    list.innerHTML = '';
    const wheelItems = onWheel();
    state.items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'item' + (item.out ? ' is-out' : '');

      const dot = document.createElement('span');
      dot.className = 'dot';
      const wi = wheelItems.indexOf(item);
      dot.style.background = item.out ? '#cad4dd' : colourFor(wi, wheelItems.length).bg;

      const name = document.createElement('input');
      name.type = 'text'; name.value = item.name; name.maxLength = 40; name.setAttribute('aria-label', 'Nama pilihan');
      name.addEventListener('change', () => {
        const v = name.value.trim();
        if (!v) { name.value = item.name; return; }
        item.name = v; save(); toast('Tersimpan');
      });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

      const tags = document.createElement('div');
      tags.className = 'tags';
      if (item.out) {
        const out = document.createElement('span'); out.className = 'tag out'; out.textContent = 'Sudah terpilih';
        tags.append(out);
      } else {
        const pct = document.createElement('span');
        pct.className = 'pct' + (item.chance === 'rare' ? ' rare' : '');
        const p = chanceOf(item);
        pct.textContent = p === 0 ? '0%' : p < 10 ? `${p.toFixed(1).replace('.', ',')}%` : `${Math.round(p)}%`;
        pct.title = 'Peluang terpilih saat ini';
        const seg = document.createElement('div');
        seg.className = 'seg'; seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', `Peluang ${item.name}`);
        CHANCES.forEach(([value, text]) => {
          const lab = document.createElement('label');
          lab.className = `seg-opt seg-${value}`;
          const rb = document.createElement('input');
          rb.type = 'radio'; rb.name = `chance-${item.id}`; rb.value = value; rb.checked = item.chance === value;
          rb.addEventListener('change', () => {
            if (value === 'never' && pickable().length === 1 && pickable()[0] === item) {
              toast('Minimal satu pilihan harus bisa terpilih.');
              renderSettings();
              return;
            }
            item.chance = value; save(); renderSettings();
          });
          lab.append(rb, document.createTextNode(text));
          seg.append(lab);
        });
        tags.append(pct, seg);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      if (item.out) {
        btn.className = 'icon-btn restore-btn'; btn.title = 'Kembalikan ke roda'; btn.setAttribute('aria-label', `Kembalikan ${item.name}`);
        btn.innerHTML = ICON_BACK;
        btn.addEventListener('click', () => { item.out = false; save(); renderSettings(); });
      } else {
        btn.className = 'icon-btn'; btn.title = 'Hapus'; btn.setAttribute('aria-label', `Hapus ${item.name}`);
        btn.innerHTML = ICON_DEL;
        btn.addEventListener('click', () => {
          state.items = state.items.filter((i) => i !== item);
          save(); renderSettings();
        });
      }

      li.append(dot, name, tags, btn);
      list.append(li);
    });
    const outCount = state.items.filter((i) => i.out).length;
    $('countBadge').textContent = state.items.length ? `${wheelItems.length} di roda${outCount ? ` · ${outCount} sudah terpilih` : ''}` : '';
    $('restoreAll').hidden = outCount === 0;
    $('itemsEmpty').hidden = state.items.length > 0;
  }

  function addNames(names) {
    const clean = names.map((n) => n.trim().slice(0, 40)).filter(Boolean);
    if (!clean.length) return;
    const room = MAX_ITEMS - state.items.length;
    if (room <= 0) { toast(`Maksimal ${MAX_ITEMS} pilihan.`); return; }
    clean.slice(0, room).forEach((name) => state.items.push({ id: uid(), name, chance: 'normal', out: false }));
    save(); renderSettings();
    toast(clean.length > room ? `Ditambahkan ${room}, batas ${MAX_ITEMS} pilihan.` : clean.length > 1 ? `${clean.length} pilihan ditambahkan` : 'Ditambahkan');
  }

  // ---------------------------------------------------------------- events
  spinBtn.addEventListener('click', spin);
  $('resultOk').addEventListener('click', closeResult);
  $('resultModal').addEventListener('click', (e) => { if (e.target === $('resultModal')) closeResult(); });
  $('clearHistory').addEventListener('click', () => { history = []; saveHistory(); renderSide(false); });

  $('addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    addNames([$('addInput').value]);
    $('addInput').value = '';
    $('addInput').focus();
  });
  $('addInput').addEventListener('paste', (e) => {
    const text = (e.clipboardData || window.clipboardData).getData('text');
    if (/\r?\n/.test(text.trim())) { e.preventDefault(); addNames(text.split(/\r?\n/)); }
  });
  $('titleInput').addEventListener('input', () => { state.title = $('titleInput').value; save(); });
  $('removeToggle').addEventListener('change', () => { state.removeAfter = $('removeToggle').checked; save(); });
  $('soundToggle').addEventListener('change', () => { state.sound = $('soundToggle').checked; save(); });
  $('restoreAll').addEventListener('click', () => { state.items.forEach((i) => { i.out = false; }); save(); renderSettings(); toast('Semua pilihan kembali ke roda'); });
  // Two-step reset instead of window.confirm, which some embeds block.
  $('resetAll').addEventListener('click', () => {
    const b = $('resetAll');
    if (b.dataset.armed !== '1') {
      b.dataset.armed = '1';
      b.textContent = 'Yakin? Klik lagi untuk reset';
      clearTimeout(b.timer);
      b.timer = setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Reset ke contoh awal'; }, 4000);
      return;
    }
    clearTimeout(b.timer);
    b.dataset.armed = ''; b.textContent = 'Reset ke contoh awal';
    state = SAMPLE(); save(); history = []; saveHistory(); renderSettings(); toast('Kembali ke contoh awal');
  });

  // ---------------------------------------------------------------- display mode
  // Full screen, no menu and no way into Pengaturan until the operator leaves it.
  const exitBtn = $('exitDisplay');
  let usedFullscreen = false, exitTimer;
  const inDisplay = () => document.body.classList.contains('display');
  function flashExit() {
    if (!inDisplay()) return;
    exitBtn.classList.add('show');
    clearTimeout(exitTimer);
    exitTimer = setTimeout(() => exitBtn.classList.remove('show'), 2500);
  }
  function enterDisplay() {
    if (location.hash === '#pengaturan') location.hash = '#spin';
    document.body.classList.add('display');
    usedFullscreen = false;
    const el = document.documentElement;
    try {
      const p = el.requestFullscreen ? el.requestFullscreen() : (el.webkitRequestFullscreen && el.webkitRequestFullscreen());
      if (p && p.then) p.then(() => { usedFullscreen = true; }).catch(() => {});
    } catch (e) { /* no full screen here: the layout still hides the menu */ }
    requestAnimationFrame(drawWheel);
    flashExit();
  }
  function exitDisplay() {
    document.body.classList.remove('display');
    exitBtn.classList.remove('show');
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ } }
    requestAnimationFrame(drawWheel);
  }
  $('displayBtn').addEventListener('click', enterDisplay);
  exitBtn.addEventListener('click', exitDisplay);
  ['mousemove', 'touchstart'].forEach((ev) => document.addEventListener(ev, flashExit, { passive: true }));
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs && usedFullscreen && inDisplay()) exitDisplay();   // Esc ends full screen: leave display mode too
    else requestAnimationFrame(drawWheel);
  }));

  document.addEventListener('keydown', (e) => {
    if (!$('resultModal').hidden && (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) {
      e.preventDefault(); closeResult(); return;
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === ' ' && !typing && current === 'spin') { e.preventDefault(); spin(); }
    if ((e.key === 'f' || e.key === 'F') && !typing && current === 'spin' && !spinning && !inDisplay()) enterDisplay();
    if (e.key === 'Escape' && inDisplay()) exitDisplay();
  });

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawWheel, 120); });

  // ---------------------------------------------------------------- routing
  let current = 'spin';
  function route() {
    const want = location.hash === '#pengaturan' ? 'pengaturan' : 'spin';
    if ((spinning || inDisplay()) && want !== 'spin') { location.hash = '#spin'; return; }
    current = want;
    $('view-spin').hidden = want !== 'spin';
    $('view-pengaturan').hidden = want !== 'pengaturan';
    document.querySelectorAll('.tabs a').forEach((a) => {
      if (a.dataset.tab === want) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (want === 'spin') { rotation = mod(rotation, TAU); renderSpin(); } else renderSettings();
  }
  window.addEventListener('hashchange', route);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (current === 'spin') drawWheel(); });
  route();
})();
