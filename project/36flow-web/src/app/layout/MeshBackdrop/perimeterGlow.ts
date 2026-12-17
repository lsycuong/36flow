/**
 * Mathematical Perimeter Tracking for 360° Border Glow
 * Ported from GetLayers (ok/index.html)
 */

export interface PerimeterPoint {
  x: number
  y: number
}

export function getPerimeterPoint(
  t: number,
  w: number,
  h: number,
  cr: number,
): PerimeterPoint {
  const straightX = Math.max(0, w - 2 * cr)
  const straightY = Math.max(0, h - 2 * cr)
  const arcLen = (Math.PI / 2) * cr
  const totalPerimeter = 2 * straightX + 2 * straightY + 4 * arcLen
  if (totalPerimeter <= 0) return { x: 0, y: 0 }

  let dist = ((t % 1) * totalPerimeter + totalPerimeter) % totalPerimeter

  if (dist < straightX) return { x: cr + dist, y: 0 }
  dist -= straightX

  if (dist < arcLen) {
    const angle = -Math.PI / 2 + (Math.PI / 2) * (dist / arcLen)
    return { x: w - cr + cr * Math.cos(angle), y: cr + cr * Math.sin(angle) }
  }
  dist -= arcLen

  if (dist < straightY) return { x: w, y: cr + dist }
  dist -= straightY

  if (dist < arcLen) {
    const angle = (Math.PI / 2) * (dist / arcLen)
    return { x: w - cr + cr * Math.cos(angle), y: h - cr + cr * Math.sin(angle) }
  }
  dist -= arcLen

  if (dist < straightX) return { x: w - cr - dist, y: h }
  dist -= straightX

  if (dist < arcLen) {
    const angle = Math.PI / 2 + (Math.PI / 2) * (dist / arcLen)
    return { x: cr + cr * Math.cos(angle), y: h - cr + cr * Math.sin(angle) }
  }
  dist -= arcLen

  if (dist < straightY) return { x: 0, y: h - cr - dist }
  dist -= straightY

  const angle = Math.PI + (Math.PI / 2) * (dist / arcLen)
  return { x: cr + cr * Math.cos(angle), y: cr + cr * Math.sin(angle) }
}
