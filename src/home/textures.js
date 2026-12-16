import * as THREE from 'three'

// Sinh texture hành tinh bằng canvas — không cần tải file ảnh nào.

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

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function toTexture(c, { wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  if (wrap) t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

// Vẽ ellipse lặp ở 2 mép để texture không bị đường nối
function wrappedEllipse(ctx, W, x, y, rx, ry) {
  for (const dx of [-W, 0, W]) {
    ctx.beginPath()
    ctx.ellipse(x + dx, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

function gas(ctx, W, H, colors, r) {
  let y = 0
  while (y < H) {
    const h = 3 + r() * 22
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    ctx.fillRect(0, y, W, h + 1)
    y += h
  }
  // nhiễu loạn
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.05 + r() * 0.12
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    wrappedEllipse(ctx, W, r() * W, r() * H, 20 + r() * 90, 1 + r() * 4)
  }
  // cơn bão lớn
  ctx.globalAlpha = 0.55
  ctx.fillStyle = colors[colors.length - 1]
  wrappedEllipse(ctx, W, W * (0.2 + r() * 0.6), H * (0.55 + r() * 0.2), 34, 14)
  ctx.globalAlpha = 1
}

function rock(ctx, W, H, colors, r) {
  ctx.fillStyle = colors[0]
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 1400; i++) {
    ctx.globalAlpha = 0.08 + r() * 0.25
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    const rad = 2 + r() * 26
    wrappedEllipse(ctx, W, r() * W, r() * H, rad, rad * (0.6 + r() * 0.4))
  }
  // hố va chạm
  for (let i = 0; i < 70; i++) {
    const x = r() * W
    const y = r() * H
    const rad = 3 + r() * 12
    ctx.globalAlpha = 0.35
    ctx.fillStyle = '#00000088'
    wrappedEllipse(ctx, W, x, y, rad, rad)
    ctx.globalAlpha = 0.25
    ctx.fillStyle = '#ffffff55'
    wrappedEllipse(ctx, W, x - rad * 0.25, y - rad * 0.25, rad * 0.6, rad * 0.6)
  }
  ctx.globalAlpha = 1
}

function earth(ctx, W, H, colors, r) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#0b3d91')
  g.addColorStop(0.5, '#1565c0')
  g.addColorStop(1, '#0b3d91')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // lục địa = cụm nhiều vòng tròn
  for (let c = 0; c < 9; c++) {
    const cx = r() * W
    const cy = H * (0.2 + r() * 0.6)
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.85
      ctx.fillStyle = colors[Math.floor(r() * colors.length)]
      const rad = 4 + r() * 18
      wrappedEllipse(ctx, W, cx + (r() - 0.5) * 120, cy + (r() - 0.5) * 60, rad, rad * 0.8)
    }
  }
  // băng ở 2 cực
  ctx.globalAlpha = 0.9
  ctx.fillStyle = '#eef6ff'
  ctx.fillRect(0, 0, W, 14)
  ctx.fillRect(0, H - 14, W, 14)
  // mây
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = 0.08 + r() * 0.18
    ctx.fillStyle = '#ffffff'
    wrappedEllipse(ctx, W, r() * W, r() * H, 14 + r() * 50, 2 + r() * 6)
  }
  ctx.globalAlpha = 1
}

function ice(ctx, W, H, colors, r) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 500; i++) {
    ctx.globalAlpha = 0.06 + r() * 0.16
    ctx.fillStyle = r() > 0.5 ? '#ffffff' : colors[Math.floor(r() * colors.length)]
    wrappedEllipse(ctx, W, r() * W, r() * H, 10 + r() * 70, 1 + r() * 3)
  }
  ctx.strokeStyle = '#ffffff'
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.15 + r() * 0.2
    ctx.lineWidth = 0.6 + r()
    ctx.beginPath()
    let x = r() * W
    let y = r() * H
    ctx.moveTo(x, y)
    for (let k = 0; k < 6; k++) {
      x += (r() - 0.5) * 60
      y += (r() - 0.5) * 30
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

const PAINTERS = { gas, rock, earth, ice }

// scale < 1 -> texture nhỏ hơn (máy yếu / điện thoại), hình vẽ giữ nguyên tỉ lệ
export function makePlanetTexture({ type, colors, seed }, scale = 1) {
  const [c, ctx] = canvas(Math.round(1024 * scale), Math.round(512 * scale))
  ctx.scale(scale, scale)
  PAINTERS[type](ctx, 1024, 512, colors, rng(seed))
  return toTexture(c)
}

export function makeRingTexture(colors, seed = 1) {
  const [c, ctx] = canvas(512, 4)
  const r = rng(seed)
  for (let x = 0; x < c.width; x++) {
    const edge = Math.min(x / 40, (c.width - x) / 40, 1)
    ctx.globalAlpha = (0.25 + r() * 0.75) * edge * (r() > 0.92 ? 0.15 : 1)
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    ctx.fillRect(x, 0, 1, c.height)
  }
  return toTexture(c, { wrap: false })
}

export function makeGlowTexture(inner = '#ffd54f', outer = 'rgba(255,120,0,0)') {
  const [c, ctx] = canvas(256, 256)
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, inner)
  g.addColorStop(0.22, inner)
  g.addColorStop(0.4, 'rgba(255,160,0,0.35)')
  g.addColorStop(1, outer)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return toTexture(c, { wrap: false })
}

export function makeNebulaTexture(seed = 42, scale = 1) {
  const [c, ctx] = canvas(Math.round(2048 * scale), Math.round(1024 * scale))
  ctx.scale(scale, scale)
  const W = 2048
  const H = 1024
  const r = rng(seed)
  ctx.fillStyle = '#04050c'
  ctx.fillRect(0, 0, W, H)
  const tints = ['#3b1c6e', '#11306b', '#0d4f5c', '#5a1846', '#1a1f5e']
  for (let i = 0; i < 26; i++) {
    const x = r() * W
    const y = H * (0.25 + r() * 0.5)
    const rad = 120 + r() * 380
    for (const dx of [-W, 0, W]) {
      const g = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, rad)
      g.addColorStop(0, tints[Math.floor(r() * tints.length)] + '66')
      g.addColorStop(1, '#00000000')
      ctx.fillStyle = g
      ctx.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2)
    }
  }
  return toTexture(c)
}
