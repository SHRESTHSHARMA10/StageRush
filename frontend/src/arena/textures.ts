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
