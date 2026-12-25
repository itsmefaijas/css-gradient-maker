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
