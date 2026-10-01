import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { geoMercator, geoPath } from 'd3-geo'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')

const WIDTH = 900
const HEIGHT = 640
const SIMPLIFY_TOLERANCE = 0.28
const MIN_RING_AREA = 1.2

const source = JSON.parse(
  readFileSync(resolve(here, 'vendor', 'brazil-states.geojson'), 'utf8').replace(/^\uFEFF/, ''),
)

const projection = geoMercator().fitSize([WIDTH, HEIGHT], source)
const path = geoPath(projection)

const round = (n) => {
  const r = Math.round(n * 10) / 10
  return Object.is(r, -0) ? 0 : r
}

const ringArea = (ring) => {
  let area = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  }
  return Math.abs(area) / 2
}

const perpendicularDistance = (point, start, end) => {
  const [px, py] = point
  const [ax, ay] = start
  const [bx, by] = end
  const dx = bx - ax
  const dy = by - ay
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(px - ax, py - ay)
  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

const simplifyRing = (ring, tolerance) => {
  if (ring.length <= 4) return ring
  const keep = new Uint8Array(ring.length)
  keep[0] = 1
  keep[ring.length - 1] = 1
  const stack = [[0, ring.length - 1]]
  while (stack.length) {
    const [first, last] = stack.pop()
    let maxDistance = 0
    let index = -1
    for (let i = first + 1; i < last; i++) {
      const distance = perpendicularDistance(ring[i], ring[first], ring[last])
      if (distance > maxDistance) {
        maxDistance = distance
        index = i
      }
    }
    if (maxDistance > tolerance && index !== -1) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  return ring.filter((_, i) => keep[i] === 1)
}

const flattenRings = (feature) => {
  const type = feature.geometry?.type
  const coordinates = feature.geometry?.coordinates ?? []
  const polygons = type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : []
  return polygons
    .map((polygon) =>
      polygon
        .map((ring) => ring.map((point) => projection(point)).filter(Boolean))
        .filter((ring) => ring.length > 3),
    )
    .flat()
}

const buildPath = (rings) =>
  rings
    .map((ring) => `M${ring.map(([x, y]) => `${round(x)},${round(y)}`).join('L')}Z`)
    .join('')

const bboxOf = (rings) => {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const ring of rings) {
    for (const [x, y] of ring) {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  return [round(minX), round(minY), round(maxX), round(maxY)].map((value) => (value === 0 ? 0 : value))
}

const states = source.features
  .map((feature) => {
    const rings = flattenRings(feature)
    const kept = rings
      .map((ring) => ({ ring, area: ringArea(ring) }))
      .filter(({ area }) => area >= MIN_RING_AREA)
      .sort((a, b) => b.area - a.area)
      .map(({ ring }) => simplifyRing(ring, SIMPLIFY_TOLERANCE))
      .filter((ring) => ring.length > 3)
    const safe = kept.length ? kept : rings
    const centroid = path.centroid(feature)
    return {
      uf: feature.properties.sigla,
      name: feature.properties.name,
      d: buildPath(safe),
      cx: round(centroid[0]),
      cy: round(centroid[1]),
      bbox: bboxOf(safe),
    }
  })
  .filter((state) => state.uf && state.d)
  .sort((a, b) => a.uf.localeCompare(b.uf))

const output = {
  width: WIDTH,
  height: HEIGHT,
  attribution: 'Geometria dos estados via click_that_hood (MIT)',
  states: states.map(({ uf, name, d, cx, cy, bbox }) => ({ uf, name, d, cx, cy, bbox })),
}

const target = resolve(root, 'src', 'data', 'brazil-states.json')
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, JSON.stringify(output))

const bytes = JSON.stringify(output).length
console.log(`wrote ${states.length} states -> ${target} (${(bytes / 1024).toFixed(0)} KB)`)
for (const state of states) {
  console.log(`  ${state.uf} ${(state.d.length / 1024).toFixed(1)} KB`)
}
