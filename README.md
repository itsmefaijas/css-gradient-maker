# CSS Gradient Maker

Design CSS gradients visually and copy the code. Linear, radial and conic gradients, any number of colour stops, presets, random ideas, and a parser so you can paste an existing gradient and keep editing it.

**Live demo:** https://itsmefaijas.github.io/css-gradient-maker/

## Features

- Linear (angle), radial (circle/ellipse and centre) and conic (start angle and centre), plus repeating versions
- Drag stops on the bar (or use arrow keys), click the bar to add a stop with the blended colour there
- Edit each stop's colour (any CSS colour) and position; reverse the order
- Presets: Gulf sky, Desert sunset, Kerala green, Gold, Sea glow, Colour wheel; and a random button
- Paste `linear-gradient(to right, red, blue)` (or `turn`/`rad` angles, missing positions) to import it
- Copy CSS with a solid fallback, or a Tailwind arbitrary class like `bg-[linear-gradient(90deg,#000_0%,#fff_100%)]`
- "Smooth the blend" adds eased in-between stops mixed in OKLab, so blue to yellow does not turn grey in the middle
- Hard stripes in one click
- Gradient text CSS, a CSS variable, and an SVG version
- Download as PNG (wallpaper, phone, share image or square) or SVG
- Favourites saved on your device, and a share link

## Use it in code

```js
const Grad = require('./gradient.js');
Grad.toCss({ type: 'linear', angle: 90, stops: [{ color: '#000', pos: 0 }, { color: '#fff', pos: 100 }] });
Grad.parse('radial-gradient(circle at 30% 30%, #74d3f4, #0b1f33)');
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
