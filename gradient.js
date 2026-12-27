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

  // OKLab mixing keeps blends bright (no grey middle between blue and yellow, for example)
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function gam(v) { v = Math.min(1, Math.max(0, v)); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
  function toLab(c) {
    var r = lin(c[0]), g = lin(c[1]), b = lin(c[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function fromLab(L) {
    var l = Math.pow(L[0] + 0.3963377774 * L[1] + 0.2158037573 * L[2], 3), m = Math.pow(L[0] - 0.1055613458 * L[1] - 0.0638541728 * L[2], 3), s = Math.pow(L[0] - 0.0894841775 * L[1] - 1.2914855480 * L[2], 3);
    return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
  }
  function mixOklab(a, b, t) { var x = toLab(hexToRgb(a)), y = toLab(hexToRgb(b)); return rgbToHex(fromLab([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t])); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /** Add in-between stops mixed in OKLab (and eased) so the blend looks smooth. Only hex stops are mixed. */
  function smooth(g, perGap, eased) {
    var s = sorted(g.stops), out = [];
    for (var i = 0; i < s.length; i++) {
      out.push({ color: s[i].color, pos: s[i].pos });
      if (i === s.length - 1) break;
      var a = s[i], b = s[i + 1]; if (!hexToRgb(a.color) || !hexToRgb(b.color) || b.pos <= a.pos) continue;
      for (var k = 1; k <= (perGap || 4); k++) { var t = k / ((perGap || 4) + 1); out.push({ color: mixOklab(a.color, b.color, eased ? ease(t) : t), pos: Math.round((a.pos + (b.pos - a.pos) * t) * 10) / 10 }); }
    }
    return Object.assign({}, g, { stops: out });
  }
  /** Turn smooth bands into hard stripes: each colour runs to where the next one starts. */
  function hardStops(g) {
    var s = sorted(g.stops), out = [];
    s.forEach(function (x, i) { var end = i < s.length - 1 ? s[i + 1].pos : 100; out.push({ color: x.color, pos: x.pos }, { color: x.color, pos: end }); });
    return Object.assign({}, g, { stops: out });
  }
  /** Start and end points for a canvas gradient that matches CSS linear-gradient(angle) on w×h. */
  function canvasLine(angle, w, h) {
    var a = (angle % 360) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(h * dy), cx = w / 2, cy = h / 2;
    var q = function (v) { return Math.round(v * 1000) / 1000 + 0; };
    return { x0: q(cx - dx * len / 2), y0: q(cy - dy * len / 2), x1: q(cx + dx * len / 2), y1: q(cy + dy * len / 2) };
  }
  function attr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  /** The gradient as an SVG image (linear and radial). */
  function toSvg(g, w, h) {
    w = w || 1200; h = h || 630;
    var st = sorted(g.stops).map(function (s) { return '<stop offset="' + s.pos + '%" stop-color="' + attr(s.color) + '"/>'; }).join(''), def;
    if (g.type === 'radial') def = '<radialGradient id="g" cx="' + (g.x == null ? 50 : g.x) + '%" cy="' + (g.y == null ? 50 : g.y) + '%" r="' + (g.shape === 'ellipse' ? 70.7 : 50) + '%"' + (g.repeating ? ' spreadMethod="repeat"' : '') + '>' + st + '</radialGradient>';
    else { var L = canvasLine(g.angle == null ? 90 : g.angle, w, h); def = '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="' + r1(L.x0) + '" y1="' + r1(L.y0) + '" x2="' + r1(L.x1) + '" y2="' + r1(L.y1) + '"' + (g.repeating ? ' spreadMethod="repeat"' : '') + '>' + st + '</linearGradient>'; }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs>' + def + '</defs><rect width="100%" height="100%" fill="url(#g)"/></svg>';
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function textCss(g) { return 'background: ' + toCss(g) + ';\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;'; }
  function cssVar(g, name) { return ':root {\n  --' + (name || 'brand-gradient') + ': ' + toCss(g) + ';\n}\n\n.hero { background: var(--' + (name || 'brand-gradient') + '); }'; }
  function pack(g) { var j = JSON.stringify({ t: g.type, a: g.angle, s: g.shape, x: g.x, y: g.y, r: g.repeating ? 1 : 0, c: g.stops.map(function (x) { return [x.color, x.pos]; }) }); return encodeURIComponent(j); }
  function unpack(s) {
    try { var o = JSON.parse(decodeURIComponent(String(s).replace(/^#/, ''))); if (!o || !Array.isArray(o.c) || o.c.length < 2) return null;
      var type = ['linear', 'radial', 'conic'].indexOf(o.t) >= 0 ? o.t : 'linear';
      return { type: type, angle: Number(o.a) || 0, shape: o.s === 'ellipse' ? 'ellipse' : 'circle', x: Number(o.x) || 50, y: Number(o.y) || 50, repeating: !!o.r, stops: o.c.map(function (c) { return { color: String(c[0]).replace(/[;{}<>]/g, ''), pos: Math.min(100, Math.max(0, Number(c[1]) || 0)) }; }) };
    } catch (e) { return null; }
  }

  return { mixOklab: mixOklab, smooth: smooth, hardStops: hardStops, canvasLine: canvasLine, toSvg: toSvg, textCss: textCss, cssVar: cssVar, pack: pack, unpack: unpack, toCss: toCss, declaration: declaration, tailwind: tailwind, colorAt: colorAt, parse: parse, random: random, PRESETS: PRESETS, splitTop: splitTop };
});
