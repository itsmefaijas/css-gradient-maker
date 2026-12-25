(function () {
  'use strict';
  var G = window.Grad, $ = function (id) { return document.getElementById(id); }, KEY = 'css-gradient-v1';
  var g = JSON.parse(JSON.stringify(G.PRESETS[0].g)), sel = 0;
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stops && s.stops.length >= 2) g = s; } catch (e) {}
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function sync() { $('type').value = g.type; $('angle').value = g.angle || 0; $('shape').value = g.shape || 'circle'; $('x').value = g.x == null ? 50 : g.x; $('y').value = g.y == null ? 50 : g.y; $('repeating').checked = !!g.repeating; }
  function render() {
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {}
    var css = G.toCss(g);
    $('preview').style.background = css;
    $('bar').style.background = G.toCss({ type: 'linear', angle: 90, stops: g.stops });
    $('angleVal').textContent = (g.angle || 0) + '°';
    $('angleBox').hidden = g.type === 'radial'; $('shapeBox').hidden = g.type !== 'radial'; $('posBox').hidden = g.type === 'linear';
    $('css').textContent = G.declaration(g); $('tw').textContent = G.tailwind(g);
    drawStops();
  }
  function drawStops() {
    var bar = $('bar'), box = $('stops'); bar.textContent = ''; box.textContent = '';
    g.stops.forEach(function (s, i) {
      var h = el('div', 'handle' + (i === sel ? ' sel' : '')); h.style.left = s.pos + '%'; h.style.background = s.color; h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', 'Stop ' + (i + 1)); h.setAttribute('aria-valuenow', s.pos);
      h.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); sel = i; var rect = bar.getBoundingClientRect(); function mv(ev) { s.pos = Math.round(Math.min(100, Math.max(0, (ev.clientX - rect.left) / rect.width * 100))); render(); } function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); } window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); render(); });
      h.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { s.pos = Math.min(100, Math.max(0, s.pos + (e.key === 'ArrowLeft' ? -1 : 1))); render(); bar.children[i].focus(); } });
      bar.appendChild(h);
      var row = el('div', 'stop'), c = el('input'), p = el('input'), t = el('input'), d = el('button');
      c.type = 'color'; c.value = /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#000000'; c.setAttribute('aria-label', 'Stop ' + (i + 1) + ' colour');
      t.value = s.color; t.setAttribute('aria-label', 'Stop ' + (i + 1) + ' colour value'); t.size = 12;
      p.type = 'number'; p.min = 0; p.max = 100; p.value = s.pos; p.setAttribute('aria-label', 'Stop ' + (i + 1) + ' position');
      d.type = 'button'; d.textContent = '✕'; d.disabled = g.stops.length <= 2; d.setAttribute('aria-label', 'Remove stop ' + (i + 1));
      c.oninput = function () { s.color = c.value; t.value = c.value; render(); };
      t.onchange = function () { s.color = t.value.trim() || s.color; render(); };
      p.oninput = function () { s.pos = Math.min(100, Math.max(0, Number(p.value) || 0)); render(); };
      d.onclick = function () { g.stops.splice(i, 1); sel = 0; render(); };
      row.appendChild(c); row.appendChild(t); row.appendChild(p); row.appendChild(document.createTextNode('%')); row.appendChild(d); box.appendChild(row);
    });
  }
  $('bar').addEventListener('click', function (e) {
    if (e.target !== $('bar')) return;
    var r = $('bar').getBoundingClientRect(), pos = r.width ? Math.round((e.clientX - r.left) / r.width * 100) : 50;
    g.stops.push({ color: G.colorAt(g.stops, pos), pos: pos }); sel = g.stops.length - 1; render();
  });
  ['type', 'angle', 'shape', 'x', 'y', 'repeating'].forEach(function (k) { $(k).addEventListener('input', function () { g.type = $('type').value; g.angle = Number($('angle').value); g.shape = $('shape').value; g.x = Number($('x').value); g.y = Number($('y').value); g.repeating = $('repeating').checked; render(); }); });
  $('repeating').addEventListener('change', function () { g.repeating = $('repeating').checked; render(); });
  $('type').addEventListener('change', function () { g.type = $('type').value; render(); });
  $('random').onclick = function () { g = G.random(); sync(); render(); };
  $('reverse').onclick = function () { g.stops.forEach(function (s) { s.pos = 100 - s.pos; }); render(); };
  G.PRESETS.forEach(function (p) { var b = el('button'); b.type = 'button'; b.textContent = p.name; b.style.background = G.toCss(p.g); b.onclick = function () { g = JSON.parse(JSON.stringify(p.g)); sync(); render(); }; $('presets').appendChild(b); });
  $('import').addEventListener('change', function () { var p = G.parse($('import').value); $('err').hidden = !!p; if (!p) { $('err').textContent = 'Could not read that gradient. Paste something like linear-gradient(90deg, #000, #fff).'; return; } g = p; sync(); render(); });
  function copy(id) { if (navigator.clipboard) navigator.clipboard.writeText($(id).textContent); }
  $('copyCss').onclick = function () { copy('css'); }; $('copyTw').onclick = function () { copy('tw'); };
  sync(); render();
})();
