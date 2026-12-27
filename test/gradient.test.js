const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../gradient.js');

test('css output', () => {
  const g = { type: 'linear', angle: 90, stops: [{ color: '#fff', pos: 100 }, { color: '#000', pos: 0 }] };
  assert.equal(G.toCss(g), 'linear-gradient(90deg, #000 0%, #fff 100%)');
  assert.equal(G.toCss({ type: 'radial', shape: 'circle', x: 30, y: 40, repeating: true, stops: g.stops }), 'repeating-radial-gradient(circle at 30% 40%, #000 0%, #fff 100%)');
  assert.equal(G.toCss({ type: 'conic', angle: 45, stops: g.stops }), 'conic-gradient(from 45deg at 50% 50%, #000 0%, #fff 100%)');
  assert.equal(G.tailwind(g), 'bg-[linear-gradient(90deg,#000_0%,#fff_100%)]');
  assert.match(G.declaration(g), /^background: #000;\nbackground: linear-gradient/);
});

test('parse round trip and common forms', () => {
  for (const p of G.PRESETS) assert.equal(G.toCss(G.parse(G.toCss(p.g))), G.toCss(Object.assign({ x: 50, y: 50 }, p.g)), p.name);
  const a = G.parse('background-image: linear-gradient(to right, red, rgba(0, 0, 255, .5) 80%, #fff);');
  assert.equal(a.angle, 90); assert.deepEqual(a.stops.map(s => s.color), ['red', 'rgba(0, 0, 255, .5)', '#fff']); assert.equal(a.stops[1].pos, 80);
  assert.equal(G.parse('linear-gradient(0.25turn, #000, #fff)').angle, 90);
  assert.equal(G.parse('linear-gradient(#000, #fff)').angle, 180);
  assert.equal(G.parse('nonsense'), null);
});

test('colorAt and random', () => {
  assert.equal(G.colorAt([{ color: '#000000', pos: 0 }, { color: '#ffffff', pos: 100 }], 50), '#808080');
  let n = 0; const r = G.random(() => (n++ % 10) / 10); assert.equal(r.stops.length, 2); assert.match(r.stops[0].color, /^#[0-9a-f]{6}$/);
});

test('OKLab smooth stops and hard stops', () => {
  assert.equal(G.mixOklab('#000000', '#ffffff', 0), '#000000'); assert.equal(G.mixOklab('#000000', '#ffffff', 1), '#ffffff');
  const mid = G.mixOklab('#0000ff', '#ffff00', 0.5); // sRGB mix would be grey #808080
  assert.notEqual(mid, '#808080');
  const s = G.smooth({ type: 'linear', angle: 90, stops: [{ color: '#0000ff', pos: 0 }, { color: '#ffff00', pos: 100 }] }, 3);
  assert.deepEqual(s.stops.map(x => x.pos), [0, 25, 50, 75, 100]);
  const h = G.hardStops({ stops: [{ color: '#f00', pos: 0 }, { color: '#00f', pos: 50 }] });
  assert.deepEqual(h.stops, [{ color: '#f00', pos: 0 }, { color: '#f00', pos: 50 }, { color: '#00f', pos: 50 }, { color: '#00f', pos: 100 }]);
});

test('canvas line follows CSS angles', () => {
  assert.deepEqual(G.canvasLine(90, 200, 100), { x0: 0, y0: 50, x1: 200, y1: 50 });
  const d = G.canvasLine(180, 200, 100); assert.ok(Math.abs(d.x0 - 100) < 1e-9 && Math.abs(d.y0) < 1e-9 && Math.abs(d.y1 - 100) < 1e-9);
});

test('SVG, text, variable and share links', () => {
  const g = { type: 'linear', angle: 90, stops: [{ color: '#000', pos: 0 }, { color: '#fff', pos: 100 }] };
  assert.equal(G.toSvg(g, 200, 100), '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="200" y2="50"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#fff"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>');
  assert.match(G.toSvg({ type: 'radial', shape: 'circle', x: 30, y: 30, stops: g.stops }), /<radialGradient id="g" cx="30%" cy="30%" r="50%">/);
  assert.match(G.textCss(g), /background-clip: text;\ncolor: transparent;/);
  assert.match(G.cssVar(g, 'hero-bg'), /--hero-bg: linear-gradient\(90deg/);
  const back = G.unpack('#' + G.pack(Object.assign({ shape: 'circle', x: 50, y: 50, repeating: false }, g)));
  assert.equal(G.toCss(back), G.toCss(g));
  assert.equal(G.unpack('#garbage'), null);
});
