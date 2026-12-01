// Campo de flores no pé do topo: três camadas de colinas feitas de milhares de pontinhos rosados,
// manchas mais escuras em vinho na frente, hastes douradas finas e alguns brilhos.
// O sorteio usa semente fixa, então o desenho é sempre o mesmo; só redesenha quando a largura muda.

const SEMENTE = 20261201

const CAMADAS = [
  { base: 0.34, amp: 0.08, f: 2.2, ph: 0.6, cores: ['#F3D0DE', '#ECBDD0', '#FAE3EC', '#E5B0C6'], dens: 0.17, rad: [1.1, 2.5], esc: 0 },
  { base: 0.52, amp: 0.09, f: 3.1, ph: 2.1, cores: ['#EAB2C9', '#E19BB9', '#F6D9E5', '#D688AA'], dens: 0.21, rad: [1.3, 2.9], esc: 0.18 },
  { base: 0.7, amp: 0.08, f: 2.6, ph: 4.2, cores: ['#E4A3BE', '#F2CCDB', '#D27BA2', '#FFF0F6'], dens: 0.26, rad: [1.4, 3.3], esc: 0.38 },
]
const ESCURAS = ['#8E2A5A', '#7A2350', '#A23D6D', '#6A1D45']
const VOLTA = Math.PI * 2

/** Gerador de números pseudoaleatórios (Park–Miller) com semente fixa. */
function aleatorio(semente) {
  let s = semente
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export function desenharCampo(cv) {
  const W = cv.clientWidth
  const H = cv.clientHeight
  if (!W || !H) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.round(W * dpr)
  cv.height = Math.round(H * dpr)
  const x = cv.getContext('2d')
  if (!x) return
  x.setTransform(dpr, 0, 0, dpr, 0, 0)
  x.clearRect(0, 0, W, H)
  x.lineCap = 'round'
  const r = aleatorio(SEMENTE)

  const crista = (px, base, amp, f, ph) =>
    H * base + Math.sin((px / W) * Math.PI * f + ph) * H * amp + Math.sin((px / W) * Math.PI * f * 2.3 + ph * 1.7) * H * amp * 0.45

  const haste = (gx, gy, hh, a) => {
    const b = (r() - 0.5) * 12
    x.strokeStyle = 'rgba(190,160,105,' + a + ')'
    x.lineWidth = 1
    x.beginPath()
    x.moveTo(gx, gy)
    x.quadraticCurveTo(gx + b * 0.25, gy - hh * 0.6, gx + b, gy - hh)
    x.stroke()
  }

  const ponto = (px, py, rad, cor) => {
    x.fillStyle = cor
    x.beginPath()
    x.arc(px, py, rad, 0, VOLTA)
    x.fill()
  }

  // hastes no fundo
  for (let i = 0; i < Math.round(W / 22); i++) {
    const gx = r() * W
    haste(gx, crista(gx, 0.34, 0.08, 2.2, 0.6) + 6, 16 + r() * 30, 0.3 + r() * 0.35)
  }

  for (const c of CAMADAS) {
    const manchas = []
    for (let k = 0; k < Math.round(W / 170); k++) manchas.push([r() * W, H * (c.base + 0.1 + r() * 0.35), 30 + r() * 55])
    const n = Math.round((W * H * c.dens) / 4)
    for (let i = 0; i < n; i++) {
      const px = r() * W
      const topo = crista(px, c.base, c.amp, c.f, c.ph)
      if (topo >= H) continue
      const py = topo + Math.pow(r(), 1.5) * (H - topo) + 2
      let cor = c.cores[Math.floor(r() * c.cores.length)]
      if (c.esc) {
        for (const [cx, cy, cr] of manchas) {
          if (Math.hypot(px - cx, (py - cy) * 1.4) < cr * (0.6 + r() * 0.5) && r() < c.esc + 0.35) {
            cor = ESCURAS[Math.floor(r() * ESCURAS.length)]
            break
          }
        }
      }
      const rad = c.rad[0] + r() * (c.rad[1] - c.rad[0])
      ponto(px, py, rad, cor)
      if (rad > 2 && r() < 0.5) ponto(px - rad * 0.35, py - rad * 0.35, rad * 0.35, 'rgba(255,255,255,.55)')
    }
    for (let i = 0; i < Math.round(W / 60); i++) {
      const gx = r() * W
      haste(gx, crista(gx, c.base, c.amp, c.f, c.ph) + 4 + r() * 10, 12 + r() * 24, 0.45 + r() * 0.35)
    }
  }

  // brilhos
  for (let i = 0; i < Math.round(W / 90); i++) {
    const sx = r() * W
    const sy = r() * H * 0.4
    const g = x.createRadialGradient(sx, sy, 0, sx, sy, 5)
    g.addColorStop(0, 'rgba(255,255,255,.95)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ponto(sx, sy, 5, g)
  }
}

/** Desenha agora e de novo só quando a largura do canvas mudar. */
export function iniciarCampo(cv) {
  if (!cv) return
  let largura = 0
  let raf = 0
  const talvez = () => {
    if (cv.clientWidth === largura) return
    largura = cv.clientWidth
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => desenharCampo(cv))
  }
  if ('ResizeObserver' in window) new ResizeObserver(talvez).observe(cv)
  else {
    talvez()
    window.addEventListener('resize', talvez)
  }
}
