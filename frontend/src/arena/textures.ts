import { CanvasTexture, SRGBColorSpace } from 'three'

function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

export function floorLabel(label: string) {
  return paint(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#ffffffad')
    g.addColorStop(0.55, '#ffffff38')
    g.addColorStop(1, '#ffffff84')
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 512)
    c.fillStyle = '#ffffff50'
    for (let x = 20; x < 1010; x += 16) for (let y = 20; y < 500; y += 16) c.fillRect(x, y, 3, 3)
    c.strokeStyle = '#fff'
    c.lineWidth = 6
    c.beginPath()
    c.roundRect(5, 5, 1014, 502, 32)
    c.stroke()
    c.fillStyle = 'white'
    c.font = 'bold 76px sans-serif'
    c.textAlign = 'center'
    c.fillText(label.toUpperCase(), 512, 280, 940)
  })
}

export function spotlight() {
  return paint(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 0)
    g.addColorStop(0, '#fff0')
    g.addColorStop(0.5, '#fff')
    g.addColorStop(1, '#fff0')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 256)
    c.globalCompositeOperation = 'destination-in'
    const fade = c.createLinearGradient(0, 0, 0, 256)
    fade.addColorStop(0, '#fff0')
    fade.addColorStop(1, '#fff')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 256)
  })
}

export function halo() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.23, '#ffffff93')
    g.addColorStop(1, '#fff0')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}

// Procedural backlit audience strip. These silhouettes never represent inventory.
export function silhouettes() {
  return paint(1024, 160, (c) => {
    let seed = 111
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let x = 4; x < 1030; x += 37 + random() * 9) {
      const y = 42 + random() * 21,
        r = 9 + random() * 3
      const light = c.createLinearGradient(x, y - r, x, y + 75)
      light.addColorStop(0, '#fda2b2')
      light.addColorStop(0.12, '#573e62')
      light.addColorStop(0.4, random() < 0.5 ? '#352745' : '#131322')
      light.addColorStop(1, '#090916')
      c.fillStyle = light
      c.beginPath()
      c.ellipse(x, y, r, r * 1.24, 0, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.moveTo(x - 7, y + 6)
      c.lineTo(x - 7, y + 14)
      c.quadraticCurveTo(x - 22, y + 15, x - 22, y + 26)
      c.lineTo(x - 18, 160)
      c.lineTo(x + 18, 160)
      c.lineTo(x + 22, y + 26)
      c.quadraticCurveTo(x + 22, y + 15, x + 7, y + 14)
      c.lineTo(x + 7, y + 6)
      c.fill()
      if (random() > 0.53) {
        const hand = x + 13 + random() * 14
        c.lineWidth = 6
        c.strokeStyle = '#291e37'
        c.beginPath()
        c.moveTo(x + 16, y + 24)
        c.lineTo(x + 27, y - 1)
        c.lineTo(hand, y - 29)
        c.stroke()
        if (random() > 0.45) {
          c.fillStyle = '#fff1d9'
          c.fillRect(hand - 3, y - 37, 6, 10)
        }
      }
    }
  })
}

// A radial, pixel-pitched LED show graphic, independent of the artist photos.
export function ledWall() {
  return paint(1024, 512, (c) => {
    c.fillStyle = '#180e27'
    c.fillRect(0, 0, 1024, 512)
    for (let y = 0; y < 512; y += 3)
      for (let x = 0; x < 1024; x += 3) {
        const a = Math.atan2(y - 256, x - 512),
          r = Math.hypot(x - 512, y - 256)
        const petals = Math.abs(Math.sin(a * 8 + 0.4 * Math.cos(r / 40)))
        const wave = Math.cos(r * 0.052 + petals * 3)
        const power = 0.55 + 0.25 * wave + 0.2 * Math.cos(32 * a + r * 0.026) + Math.max(0, 1 - r / 70)
        c.fillStyle = 'hsl(' + (314 + power * 85) + ' 98% ' + Math.min(96, 12 + power * 71) + '%)'
        c.fillRect(x, y, 2.85, 2.85)
      }
  })
}

export function seatNumbers(labels: string[]) {
  return paint(1024, 640, (c) => {
    c.fillStyle = '#131423'
    c.font = 'bold 48px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    labels.forEach((label, i) =>
      c.fillText(label, (i % 8) * 128 + 64, Math.floor(i / 8) * 64 + 32, 119),
    )
  })
}
