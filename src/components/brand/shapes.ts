// Formas de la identidad Kuascua (shapes.svg): cuadrado, trapecio, rombo,
// círculo, cuenco (círculo cortado arriba), cúpula (cortado abajo), casa
// (pentágono con techo) y flecha. Cada función devuelve un `d` de SVG para
// una caja de `w × h` con origen en (x, y).

export type ShapeName =
  | 'square'
  | 'trapezoid'
  | 'trapezoidInverted'
  | 'diamond'
  | 'circle'
  | 'bowl'
  | 'dome'
  | 'house'
  | 'arrow';

const poly = (points: [number, number][]) =>
  `M${points.map(([px, py]) => `${px},${py}`).join('L')}Z`;

// Arco de círculo de radio r centrado en (cx, cy), cortado por una recta
// horizontal en `cutY`. `keep` dice qué lado del corte se conserva.
const cutCircle = (
  cx: number,
  cy: number,
  r: number,
  cutY: number,
  keep: 'below' | 'above',
) => {
  const dy = cutY - cy;
  const dx = Math.sqrt(Math.max(r * r - dy * dy, 0));
  const largeArc = keep === 'below' ? (dy < 0 ? 1 : 0) : dy > 0 ? 1 : 0;
  const sweep = keep === 'below' ? 1 : 0;
  return `M${cx - dx},${cutY}L${cx + dx},${cutY}A${r},${r} 0 ${largeArc} ${sweep} ${cx - dx},${cutY}Z`;
};

export function shapePath(
  shape: ShapeName,
  x: number,
  y: number,
  w: number,
  h: number,
): string {
  const r = x + w;
  const b = y + h;
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (shape) {
    case 'square':
      return poly([[x, y], [r, y], [r, b], [x, b]]);
    case 'trapezoid':
      return poly([[x + w * 0.08, y], [r - w * 0.08, y], [r, b], [x, b]]);
    case 'trapezoidInverted':
      return poly([[x, y], [r, y], [r - w * 0.08, b], [x + w * 0.08, b]]);
    case 'diamond':
      return poly([[cx, y], [r, cy], [cx, b], [x, cy]]);
    case 'circle': {
      const rad = Math.min(w, h) / 2;
      return `M${cx - rad},${cy}A${rad},${rad} 0 1 0 ${cx + rad},${cy}A${rad},${rad} 0 1 0 ${cx - rad},${cy}Z`;
    }
    case 'bowl': {
      // Círculo del ancho de la caja, con la parte de arriba recortada.
      const rad = w / 2;
      return cutCircle(cx, b - rad, rad, y, 'below');
    }
    case 'dome': {
      const rad = w / 2;
      return cutCircle(cx, y + rad, rad, b, 'above');
    }
    case 'house':
      return poly([
        [x, y + h * 0.14],
        [cx, y],
        [r, y + h * 0.14],
        [r, b],
        [x, b],
      ]);
    case 'arrow':
      return poly([
        [x, y],
        [x + w * 0.7, y],
        [r, cy],
        [x + w * 0.7, b],
        [x, b],
      ]);
  }
}
