// El juego de la vida de Conway, en pixel art, de fondo.
// Una textura guarda el mundo (un toro: los bordes se tocan) y otra pasada lo pinta.
// Cada célula viva: r = viva, g = edad en generaciones, b = brillo suavizado, a = brasa al morir.
import {
  type Buffer,
  abs,
  buffer,
  dt,
  exp,
  first,
  floor,
  fract,
  fresh,
  int,
  length,
  max,
  min,
  mix,
  mod,
  picture,
  pointers,
  shader,
  size,
  smoothstep,
  step,
  time,
  unsigned,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'

const CELL = 5 // puntos por célula
const T = 0.62 // segundos por generación: lento, para que nada parpadee
const RAIN = 5 // cada cuántas generaciones cae una semilla nueva

function hash(x: number, y: number, s: number): number {
  let h = int(x) * 374761393 + int(y) * 668265263 + int(s) * 1274126177
  h = (h ^ (h >>> 13)) * 1103515245
  h = h ^ (h >>> 16)
  return unsigned(h) / 4294967296
}

// Gris por edad: nace blanca y se apaga hacia gris oscuro si se queda quieta.
function ageGray(a: number): number {
  let v = mix(0.94, 0.74, smoothstep(0, 3, a))
  v = mix(v, 0.52, smoothstep(3, 14, a))
  v = mix(v, 0.32, smoothstep(14, 50, a))
  return v
}

const life: Buffer = buffer({ scale: 1 / CELL, float: 16, filter: 'nearest', wrap: 'repeat' }, p => {
  const n = life.size
  const c = p.cell
  const self = life.sample((c + 0.5) / n)
  const sum =
    life.sample((c + vec2(-1, -1) + 0.5) / n).r +
    life.sample((c + vec2(0, -1) + 0.5) / n).r +
    life.sample((c + vec2(1, -1) + 0.5) / n).r +
    life.sample((c + vec2(-1, 0) + 0.5) / n).r +
    life.sample((c + vec2(1, 0) + 0.5) / n).r +
    life.sample((c + vec2(-1, 1) + 0.5) / n).r +
    life.sample((c + vec2(0, 1) + 0.5) / n).r +
    life.sample((c + vec2(1, 1) + 0.5) / n).r

  // ¿Este cuadro cambia de generación?
  const gen = floor(time / T)
  const tick = step(0.5, gen - floor((time - dt) / T))

  // Reglas de Conway: nace con 3 vecinas, sobrevive con 2 o 3.
  const was = step(0.5, self.r)
  const born = step(2.5, sum) * step(sum, 3.5)
  const keep = step(1.5, sum) * step(sum, 3.5)
  let alive = mix(was, mix(born, keep, was), tick)

  // Lluvia: cada pocas generaciones cae un parche al azar para que la vida no se apague.
  const rainGen = floor(gen / RAIN)
  const rainTick = tick * (1 - step(0.5, mod(gen, RAIN)))
  const rc = vec2(floor(vec2(hash(rainGen, 3, 11), hash(rainGen, 5, 13)) * n))
  const d0 = vec2(abs(c - rc))
  const d = vec2(min(d0, n - d0))
  alive = max(alive, rainTick * step(max(d.x, d.y), 3.5) * step(hash(c.x, c.y, gen), 0.45))

  // Tu dedo o tu clic siembra vida sobre el fondo libre; arrastrar dibuja.
  for (const q of pointers) {
    const dist = length((p.uv - q.where.xy) * size) / CELL
    const free = q.down * (1 - q.over)
    const press = free * step(q.age, 0)
    const drag = free * step(q.gone, 0)
    alive = max(alive, press * step(dist, 6.5) * step(hash(c.x, c.y, gen + 91), 0.5))
    alive = max(alive, drag * step(dist, 1.5))
  }

  const age = min(alive * was * (self.g + tick), 200)
  const show = mix(self.b, alive, 1 - exp(-dt * 5))
  const ember = max(self.a * exp(-dt * 0.4), was * (1 - alive))

  // Al empezar o cambiar de tamaño: una sopa aleatoria que aparece despacio.
  const seed = first || fresh ? 1 : 0
  const soup = step(hash(c.x, c.y, 7), 0.28)
  return vec4(mix(alive, soup, seed), mix(age, 0, seed), mix(show, 0, seed), mix(ember, 0, seed))
})

const scene = picture(p => {
  const n = life.size
  const g = vec2(p.uv * n)
  const c = vec2(floor(g))
  const f = vec2(fract(g))
  const s = life.sample((c + 0.5) / n)

  // Cada célula es un cuadro pequeño con un hueco fino alrededor.
  const gap = 0.14
  const inside = step(gap, f.x) * step(f.x, 1 - gap) * step(gap, f.y) * step(f.y, 1 - gap)

  // Más tenue al centro, donde se lee la conversación.
  const calm = mix(0.42, 1, smoothstep(0.14, 0.42, abs(p.uv.x - 0.5)))

  let v = s.a * 0.07 * inside * (1 - s.b) * calm // rastro gris de las que mueren
  v = mix(v, ageGray(s.g), s.b * inside * calm * 0.85)

  // Un halo tenue sigue al puntero.
  let glow = 0
  for (const q of pointers) {
    const dd = length((p.uv - q.where.xy) * size)
    glow = glow + exp(-(dd * dd) / 14400) * (1 - min(q.gone, 1))
  }
  v = v + glow * (0.03 + 0.15 * s.b * inside)

  return vec4(vec3(v), 1)
})

export default shader({ fps: 30, passes: [life, scene] })
