import { useEffect, useRef } from 'react'

/**
 * Con trỏ tùy biến: chấm + vòng tròn bám theo có quán tính.
 * - Phóng to khi rê vào link/nút, hiện chữ khi rê vào hành tinh.
 * - Các phần tử có [data-magnetic] bị "hút" nhẹ về phía con trỏ.
 * Tự tắt trên thiết bị cảm ứng.
 */
export default function Cursor({ label }) {
  const dot = useRef(null)
  const ring = useRef(null)

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const root = document.documentElement
    root.classList.add('has-cursor')

    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let rx = x
    let ry = y
    let raf = 0
    let magnet = null

    const move = (e) => {
      x = e.clientX
      y = e.clientY
      dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      root.classList.remove('cursor-hidden')

      const m = e.target.closest?.('[data-magnetic]')
      if (magnet && magnet !== m) {
        magnet.style.transform = ''
        magnet = null
      }
      if (m) {
        magnet = m
        const r = m.getBoundingClientRect()
        const dx = x - (r.left + r.width / 2)
        const dy = y - (r.top + r.height / 2)
        m.style.transform = `translate(${dx * 0.28}px, ${dy * 0.38}px)`
      }
    }
    const over = (e) => {
      const hit = e.target.closest?.('a, button, [data-hover]')
      ring.current.classList.toggle('is-link', !!hit)
    }
    const down = () => ring.current.classList.add('is-down')
    const up = () => ring.current.classList.remove('is-down')
    const leave = () => root.classList.add('cursor-hidden')

    const loop = () => {
      rx += (x - rx) * 0.16
      ry += (y - ry) * 0.16
      ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    loop()

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerover', over)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <div className="cursor-dot" ref={dot} aria-hidden="true" />
      <div className="cursor-ring" ref={ring} aria-hidden="true">
        <div className={`cursor-ring__circle${label ? ' has-label' : ''}`}>
          <span>{label}</span>
        </div>
      </div>
    </>
  )
}
