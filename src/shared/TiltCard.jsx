import { useRef } from 'react'

/**
 * Thẻ nghiêng 3D theo con trỏ chuột, có lớp "glare" phản chiếu ánh sáng.
 * Trên màn hình cảm ứng thẻ đứng yên (không gây khó chịu khi cuộn).
 */
export default function TiltCard({ children, className = '', max = 12, glare = true, as: Tag = 'div', ...rest }) {
  const ref = useRef(null)
  const frame = useRef(0)

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`)
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
      el.classList.add('is-tilting')
    })
  }

  const onLeave = () => {
    const el = ref.current
    cancelAnimationFrame(frame.current)
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.classList.remove('is-tilting')
  }

  return (
    <Tag ref={ref} className={`tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} {...rest}>
      <div className="tilt__inner">
        {children}
        {glare && <span className="tilt__glare" aria-hidden="true" />}
      </div>
    </Tag>
  )
}
