// Una foto del juego de la vida en pixel art, para donde el shader no corre:
// el teléfono, "reducir movimiento" o un shader que falló. Misma paleta que vida.ts.

const W = 288, H = 180, CELL = 5, GENS = 70

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function simulate() {
  const rnd = rng(20261129)
  let alive = new Uint8Array(W * H), age = new Uint16Array(W * H)
  const died = new Int16Array(W * H).fill(-999)
  for (let i = 0; i < W * H; i++) alive[i] = rnd() < 0.28 ? 1 : 0
  for (let g = 0; g < GENS; g++) {
    const na = new Uint8Array(W * H), ng = new Uint16Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (dx || dy) s += alive[((y + dy + H) % H) * W + ((x + dx + W) % W)]
      }
      const i = y * W + x, was = alive[i]
      const now = was ? (s === 2 || s === 3) : s === 3
      na[i] = now ? 1 : 0
      ng[i] = now && was ? age[i] + 1 : 0
      if (was && !now) died[i] = g
    }
    // lluvia, como en el shader
    if (g % 5 === 0) {
      const cx = Math.floor(rnd() * W), cy = Math.floor(rnd() * H)
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (rnd() < 0.45) { const i = ((cy + dy + H) % H) * W + ((cx + dx + W) % W); if (!na[i]) { na[i] = 1; ng[i] = 0 } }
      }
    }
    alive = na; age = ng
  }
  return { alive, age, died }
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
function ageGray(a) {
  let v = lerp(0.94, 0.74, sstep(0, 3, a))
  v = lerp(v, 0.52, sstep(3, 14, a))
  v = lerp(v, 0.32, sstep(14, 50, a))
  return v
}
const BG = [0, 0, 0]
const hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')

export function buildStill() {
  const { alive, age, died } = simulate()
  // El gris de cada casilla ('' = vacía).
  const shade = new Array(W * H).fill('')
  const young = new Set()
  for (let i = 0; i < W * H; i++) {
    if (alive[i]) {
      const a = Math.min(age[i], 50), v = Math.round(ageGray(a) * 0.85 * 16) / 16
      shade[i] = hex([v, v, v])
      if (a < 3) young.add(shade[i])
    } else if (GENS - died[i] < 10) {
      const v = 0.07 * Math.ceil((1 - (GENS - died[i]) / 10) * 2) / 2
      shade[i] = hex([v, v, v])
    }
  }
  // Cada racha de casillas del mismo gris en una fila es una sola línea punteada:
  // trazo de 4, hueco de 1, así cada célula queda como un cuadro de 4x4.
  const groups = new Map()
  for (let y = 0; y < H; y++) {
    let x = 0
    while (x < W) {
      const c = shade[y * W + x]
      if (!c) { x++; continue }
      let k = x
      while (k < W && shade[y * W + k] === c) k++
      const g = groups.get(c) || { d: '', x: 0, y: 0 }
      const sx = x * CELL + 0.5, sy = y * CELL + 2.5, len = (k - x) * CELL - 1
      g.d += (g.d ? `m${sx - g.x} ${sy - g.y}` : `M${sx} ${sy}`) + `h${len}`
      g.x = sx + len; g.y = sy
      groups.set(c, g)
      x = k
    }
  }
  let paths = ''
  for (const [color, g] of groups) {
    paths += `<path${young.has(color) ? ' class="y"' : ''} d="${g.d}" stroke="${color}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * CELL} ${H * CELL}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">`
    // las recién nacidas respiran despacio
    + `<style>.y{animation:breathe 6s ease-in-out infinite}@keyframes breathe{50%{opacity:.7}}</style>`
    + `<defs><linearGradient id="calm" x1="0" x2="1" y1="0" y2="0"><stop offset="0.08" stop-color="#000000" stop-opacity="0"/><stop offset="0.36" stop-color="#000000" stop-opacity="0.58"/>`
    + `<stop offset="0.64" stop-color="#000000" stop-opacity="0.58"/><stop offset="0.92" stop-color="#000000" stop-opacity="0"/></linearGradient></defs>`
    + `<rect width="100%" height="100%" fill="${hex(BG)}"/>`
    + `<g fill="none" stroke-width="4" stroke-dasharray="4 1">${paths}</g>`
    + `<rect width="100%" height="100%" fill="url(#calm)"/>`
    + `</svg>`
}
