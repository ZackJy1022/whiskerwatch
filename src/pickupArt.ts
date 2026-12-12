export type PickupKind = 'health' | 'magnet'

const pictures: Partial<Record<PickupKind, HTMLCanvasElement>> = {}
const tau = Math.PI * 2

function paintPickup(kind: PickupKind) {
  const image = document.createElement('canvas')
  image.width = 88
  image.height = 88
  const c = image.getContext('2d')!
  c.translate(44, 44)
  c.scale(2, 2)
  c.lineJoin = 'round'
  c.lineCap = 'round'

  const shape = (d: string, fill: string, outline?: string, weight = 1.1) => {
    const p = new Path2D(d)
    c.fillStyle = fill
    c.fill(p)
    if (outline) {
      c.lineWidth = weight
      c.strokeStyle = outline
      c.stroke(p)
    }
  }
  const glow = c.createRadialGradient(0, 0, 4, 0, 0, 19)
  const hue = kind === 'health' ? '243,154,123' : '165,170,250'
  glow.addColorStop(0, 'rgba(' + hue + ',.43)')
  glow.addColorStop(1, 'rgba(' + hue + ',0)')
  c.fillStyle = glow
  c.fillRect(-20, -20, 40, 40)

  if (kind === 'health') {
    // A coral apothecary satchel with a gold clasp and cream cross.
    shape('M-4 -6.5V-9Q-4 -12 0 -12Q4 -12 4 -9V-6.5H2V-9Q2 -10 0 -10Q-2 -10 -2 -9V-6.5Z', '#dab98a', '#4d443e', .9)
    shape('M-10 -5.8Q-10 -7.8 -8 -7.8H8Q10 -7.8 10 -5.8L10.5 6.5Q10.5 9 8 9H-8Q-10.5 9 -10.5 6.5Z', '#ba6459', '#513f3a', 1.5)
    shape('M-9.6 -6.2Q0 -8 9.6 -6.1L9.3 -2Q3 .5 -1 .5Q-7 -.5 -9.5 -2Z', '#d88674')
    shape('M-2.3 -4.4H2.3V-.9H5.8V3.2H2.3V6.8H-2.3V3.2H-5.8V-.9H-2.3Z', '#fff0d2', '#ac6a52', .5)
    shape('M-9 -5.6L-7 -6V5.8L-9 5Z M7 -5.8L9 -5.7V5.8L7 6.2Z', '#e3aa82')
  } else {
    // A violet lodestone tipped in silver, open on the upper right.
    c.rotate(.48)
    shape('M-9 -9.5H-3.3V1.2C-3.3 5.8 3.3 5.8 3.3 1.2V-9.5H9V2C9 13.7 -9 13.7 -9 2Z', '#9885cb', '#36344b', 1.5)
    shape('M-7.8 1.8C-7.2 11.2 6.4 11.6 8 2C7 13 -8 12.4 -7.8 1.8Z', '#6c67a5')
    shape('M-9 -9.5H-3.3V-5.2H-9Z M3.3 -9.5H9V-5.2H3.3Z', '#d8e8e0', '#626582', .7)
    shape('M-.3 -12.6L2 -12.6L.9 -10H2.3L-1 -6L-.3 -9H-1.7Z', '#fbdfa3')
    shape('M-7.7 -3.8H-6V1.8L-7.4 3.4Z', '#c0a8e4')
  }
  return image
}

/** This illustration is shared by the garden floor and the field guide. */
export function drawPickup(c: CanvasRenderingContext2D, kind: PickupKind, x: number, y: number, phase: number) {
  const sprite = pictures[kind] ?? (pictures[kind] = paintPickup(kind))
  c.save()
  c.fillStyle = 'rgba(21,35,39,.23)'
  c.beginPath()
  c.ellipse(x, y + 7.7, 8.4, 2.4, 0, 0, tau)
  c.fill()
  const bob = Math.sin(phase * 2.65 + x * .061) * 1.1
  c.drawImage(sprite, x - 22, y - 23 + bob, 44, 44)
  c.restore()
}
