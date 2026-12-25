/* CSS gradient model. Browser: window.Grad. Node: require('./gradient.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Grad = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function sorted(stops) { return stops.slice().sort(function (a, b) { return a.pos - b.pos; }); }
  function stopList(g) { return sorted(g.stops).map(function (s) { return s.color + ' ' + Math.round(s.pos * 10) / 10 + '%'; }).join(', '); }
  /** g: {type:'linear'|'radial'|'conic', angle, shape:'circle'|'ellipse', x, y, repeating, stops:[{color,pos}]} */
  function toCss(g) {
    var pre = g.repeating ? 'repeating-' : '', at = 'at ' + (g.x == null ? 50 : g.x) + '% ' + (g.y == null ? 50 : g.y) + '%';
    if (g.type === 'radial') return pre + 'radial-gradient(' + (g.shape || 'circle') + ' ' + at + ', ' + stopList(g) + ')';
    if (g.type === 'conic') return pre + 'conic-gradient(from ' + (g.angle || 0) + 'deg ' + at + ', ' + stopList(g) + ')';
    return pre + 'linear-gradient(' + (g.angle == null ? 90 : g.angle) + 'deg, ' + stopList(g) + ')';
  }
  function declaration(g) { var c = toCss(g); return 'background: ' + sorted(g.stops)[0].color + ';\nbackground: ' + c + ';'; }
  function tailwind(g) { return 'bg-[' + toCss(g).replace(/,\s*/g, ',').replace(/\s+/g, '_') + ']'; }
  function hexToRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbToHex(c) { return '#' + c.map(function (v) { return Math.round(v).toString(16).padStart(2, '0'); }).join(''); }
  /** colour at percentage p between existing stops (hex only) */
  function colorAt(stops, p) {
    var s = sorted(stops); if (p <= s[0].pos) return s[0].color; if (p >= s[s.length - 1].pos) return s[s.length - 1].color;
    for (var i = 0; i < s.length - 1; i++) if (p >= s[i].pos && p <= s[i + 1].pos) {
      var a = hexToRgb(s[i].color), b = hexToRgb(s[i + 1].color); if (!a || !b) return s[i].color;
      var t = (p - s[i].pos) / ((s[i + 1].pos - s[i].pos) || 1); return rgbToHex(a.map(function (v, k) { return v + (b[k] - v) * t; }));
    }
    return s[0].color;
  }
  /** split on commas not inside parentheses */
  function splitTop(s) { var out = [], d = 0, cur = ''; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }
  /** parse a CSS gradient back into the model (common forms) */
  function parse(css) {
    var m = /^\s*(?:background(?:-image)?\s*:\s*)?(repeating-)?(linear|radial|conic)-gradient\((.*)\)\s*;?\s*$/i.exec(String(css || '').trim());
    if (!m) return null;
    var g = { type: m[2].toLowerCase(), repeating: !!m[1], angle: m[2] === 'linear' ? 180 : 0, shape: 'ellipse', x: 50, y: 50, stops: [] }, parts = splitTop(m[3]), first = parts[0];
    var dirs = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270, 'to top right': 45, 'to right top': 45, 'to bottom right': 135, 'to right bottom': 135, 'to bottom left': 225, 'to left bottom': 225, 'to top left': 315, 'to left top': 315 };
    var head = true;
    if (g.type === 'linear' && /^-?[\d.]+(deg|turn|rad)$/.test(first)) { var a = parseFloat(first); g.angle = /turn$/.test(first) ? a * 360 : /rad$/.test(first) ? a * 180 / Math.PI : a; }
    else if (g.type === 'linear' && dirs[first.toLowerCase()] != null) g.angle = dirs[first.toLowerCase()];
    else if (g.type !== 'linear' && /(circle|ellipse|at |from )/i.test(first)) {
      var sh = /(circle|ellipse)/i.exec(first); if (sh) g.shape = sh[1].toLowerCase();
      var fr = /from\s+(-?[\d.]+)deg/i.exec(first); if (fr) g.angle = parseFloat(fr[1]);
      var pos = /at\s+([\d.]+)%\s+([\d.]+)%/i.exec(first); if (pos) { g.x = +pos[1]; g.y = +pos[2]; }
    } else head = false;
    var list = head ? parts.slice(1) : parts;
    list.forEach(function (p, i) {
      var mm = /^(.*?)(?:\s+(-?[\d.]+)%)?$/.exec(p), color = mm[1].trim();
      g.stops.push({ color: color, pos: mm[2] != null ? +mm[2] : null });
    });
    // fill missing positions evenly
    g.stops.forEach(function (s, i) { if (s.pos == null) s.pos = g.stops.length === 1 ? 0 : Math.round(i / (g.stops.length - 1) * 1000) / 10; });
    return g.stops.length >= 2 ? g : null;
  }
  function random(rand) {
    rand = rand || Math.random;
    var h = Math.floor(rand() * 360), hsl = function (hh, s, l) { s /= 100; l /= 100; var k = function (n) { return (n + hh / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); }; return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]); };
    return { type: 'linear', angle: [45, 90, 135, 160, 200][Math.floor(rand() * 5)], stops: [{ color: hsl(h, 80, 55), pos: 0 }, { color: hsl((h + 40 + rand() * 80) % 360, 85, 50), pos: 100 }] };
  }
  var PRESETS = [
    { name: 'Gulf sky', g: { type: 'linear', angle: 135, stops: [{ color: '#0b1f33', pos: 0 }, { color: '#1e9fe6', pos: 60 }, { color: '#74d3f4', pos: 100 }] } },
    { name: 'Desert sunset', g: { type: 'linear', angle: 180, stops: [{ color: '#ff9a3c', pos: 0 }, { color: '#ff6f61', pos: 50 }, { color: '#6a3093', pos: 100 }] } },
    { name: 'Kerala green', g: { type: 'linear', angle: 120, stops: [{ color: '#0f5132', pos: 0 }, { color: '#3cb371', pos: 100 }] } },
    { name: 'Gold', g: { type: 'linear', angle: 135, stops: [{ color: '#b8860b', pos: 0 }, { color: '#ffd700', pos: 50 }, { color: '#b8860b', pos: 100 }] } },
    { name: 'Sea glow', g: { type: 'radial', shape: 'circle', x: 30, y: 30, stops: [{ color: '#74d3f4', pos: 0 }, { color: '#0b1f33', pos: 100 }] } },
    { name: 'Colour wheel', g: { type: 'conic', angle: 0, stops: [{ color: '#ff0000', pos: 0 }, { color: '#ffff00', pos: 16.7 }, { color: '#00ff00', pos: 33.3 }, { color: '#00ffff', pos: 50 }, { color: '#0000ff', pos: 66.7 }, { color: '#ff00ff', pos: 83.3 }, { color: '#ff0000', pos: 100 }] } }
  ];
  return { toCss: toCss, declaration: declaration, tailwind: tailwind, colorAt: colorAt, parse: parse, random: random, PRESETS: PRESETS, splitTop: splitTop };
});
