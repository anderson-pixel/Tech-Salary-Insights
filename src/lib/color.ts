export type Rgb = readonly [number, number, number]

export const SEQUENTIAL_STOPS: readonly string[] = [
  '#0A1B3D',
  '#0E2A5C',
  '#12407F',
  '#1757A8',
  '#1F71CE',
  '#2F8FE4',
  '#54AAF0',
  '#8FC8F8',
  '#BFE0FD',
]

export const SERIES_STOPS: readonly string[] = [
  '#132B52',
  '#1B3F7A',
  '#2456A6',
  '#2F6FCE',
  '#4A93E8',
  '#7BBBF6',
]

export const NEGATIVE_COLOR = '#0E2A5C'

export const NO_DATA_COLOR = '#111820'
export const GRID_COLOR = 'rgba(96, 165, 250, 0.12)'
export const AXIS_COLOR = '#6E8FB8'

const LIGHTNESS_OFFSETS = [0, 13, -11, 18, -5, 8, -17, 15]

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const int = Number.parseInt(full, 16)
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255]
}

function rgbToHex([r, g, b]: Rgb): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const toLinear = (channel: number) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const toGamma = (channel: number) => {
  const c = channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, c * 255))
}

function mixLinear(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    toGamma(toLinear(a[0]) + (toLinear(b[0]) - toLinear(a[0])) * t),
    toGamma(toLinear(a[1]) + (toLinear(b[1]) - toLinear(a[1])) * t),
    toGamma(toLinear(a[2]) + (toLinear(b[2]) - toLinear(a[2])) * t),
  ]
}

function sampleRgb(stops: readonly string[], t: number): Rgb {
  const clamped = clamp01(t)
  const segments = stops.length - 1
  if (segments <= 0) return hexToRgb(stops[0] ?? '#000000')
  const scaled = clamped * segments
  const index = Math.min(segments - 1, Math.floor(scaled))
  return mixLinear(hexToRgb(stops[index]), hexToRgb(stops[index + 1]), scaled - index)
}

export function sampleScale(stops: readonly string[], t: number): string {
  return rgbToHex(sampleRgb(stops, t))
}

export function sequentialColor(t: number): string {
  return sampleScale(SEQUENTIAL_STOPS, t)
}

export function sequentialStops(count = 12): string[] {
  return Array.from({ length: count }, (_, i) => sequentialColor(count === 1 ? 0.5 : i / (count - 1)))
}

export function seriesRampColor(t: number): string {
  return sampleScale(SERIES_STOPS, t)
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return [h * 360, s, l]
}

function hslToRgb([h, s, l]: [number, number, number]): Rgb {
  const hn = (((h % 360) + 360) % 360) / 360
  if (s === 0) {
    const v = l * 255
    return [v, v, v]
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  return [channel(hn + 1 / 3) * 255, channel(hn) * 255, channel(hn - 1 / 3) * 255]
}

export function shiftLightness(hex: string, delta: number): string {
  const [h, s, l] = rgbToHsl(hexToRgb(hex))
  return rgbToHex(hslToRgb([h, s, clamp01(l + delta / 100)]))
}

export function seriesColor(index: number, total: number): string {
  const t = total <= 1 ? 0.45 : index / (total - 1)
  const base = seriesRampColor(t)
  return shiftLightness(base, LIGHTNESS_OFFSETS[index % LIGHTNESS_OFFSETS.length] ?? 0)
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp01(alpha)})`
}

export interface NumericDomain {
  min: number
  max: number
}

export function normalizeToDomain(value: number, domain: NumericDomain, easing: 'linear' | 'sqrt' = 'linear'): number {
  const { min, max } = domain
  const span = max - min
  if (span <= 0) return 0.5
  const t = clamp01((value - min) / span)
  return easing === 'sqrt' ? Math.sqrt(t) : t
}

export function magnitudeColor(value: number | null, domain: NumericDomain, easing: 'linear' | 'sqrt' = 'linear'): string {
  if (value === null || !Number.isFinite(value)) return NO_DATA_COLOR
  return sequentialColor(normalizeToDomain(value, domain, easing))
}

export function readableTextColor(background: string): string {
  const [r, g, b] = hexToRgb(background)
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
  return luminance > 0.32 ? '#04121F' : '#ffffff'
}

export function gradientCss(stops: readonly string[], angle = '90deg'): string {
  return `linear-gradient(${angle}, ${stops.join(', ')})`
}
