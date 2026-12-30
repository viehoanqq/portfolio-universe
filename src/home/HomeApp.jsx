import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { profile } from '../data/profile'
import Cursor from './Cursor'
import MusicSatellite from './MusicSatellite'
import Panel from './Panels'
import { PLANETS } from './planets'
import './home.css'

// three.js khá nặng -> tách chunk, hero hiện ngay trong lúc tải
const Scene = lazy(() => import('./Scene'))

const N = PLANETS.length
const mod = (n, m) => ((n % m) + m) % m
const ext = { target: '_blank', rel: 'noreferrer' }

// '#about' -> 0, '#explore' -> -1, không có -> null
function readHash() {
  if (typeof window === 'undefined') return null
  const id = window.location.hash.slice(1)
  if (!id) return null
  if (id === 'explore') return -1
  const i = PLANETS.findIndex((p) => p.id === id)
  return i >= 0 ? i : null
}

// Trình duyệt có tạo được WebGL không? (bị chặn / tắt tăng tốc phần cứng -> false)
function hasWebGL() {
  if (typeof window === 'undefined') return false
  if (new URLSearchParams(window.location.search).has('no3d')) return false
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

// Bắt lỗi khi dựng cảnh 3D -> chuyển sang nền CSS thay vì trắng trang
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err) {
    console.warn('3D scene disabled:', err?.message)
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

// Nền vũ trụ bằng CSS khi không có 3D
function SpaceFallback() {
  return (
    <div className="space-fallback" aria-hidden="true">
      <div className="space-fallback__orbit" />
      <div className="space-fallback__sun" />
    </div>
  )
}

function detectLowPower() {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  if (q.has('lite')) return true
  if (q.has('full')) return false
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cores = navigator.hardwareConcurrency || 4
  return reduce || coarse || cores <= 4
}

/* Chữ chạy vai trò */
function RoleTyper({ roles }) {
  const [text, setText] = useState('')
  useEffect(() => {
    let i = 0
    let pos = 0
    let deleting = false
    let timer
    const tick = () => {
      const word = roles[i]
      pos += deleting ? -1 : 1
      setText(word.slice(0, pos))
      let wait = deleting ? 35 : 70
      if (!deleting && pos === word.length) {
        deleting = true
        wait = 1700
      } else if (deleting && pos === 0) {
        deleting = false
        i = (i + 1) % roles.length
        wait = 350
      }
      timer = setTimeout(tick, wait)
    }
    timer = setTimeout(tick, 600)
    return () => clearTimeout(timer)
  }, [roles])
  return (
    <span className="typer">
      {text}
      <span className="typer__caret" />
    </span>
  )
}

/* Tên tách từng chữ: rê chuột vào chữ nào chữ đó bật lên 3D */
function SplitName({ text }) {
  return (
    <span className="split" aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span className="split__word" key={wi} aria-hidden="true">
          {[...word].map((ch, ci) => (
            <span className="split__char" style={{ '--i': wi * 6 + ci }} key={ci}>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

/* Hero: cả khối nghiêng theo chuột, các lớp có độ sâu khác nhau (translateZ) */
function Hero({ visible, onStart }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    let raf = 0
    const onMove = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5
        const y = e.clientY / window.innerHeight - 0.5
        ref.current?.style.setProperty('--hx', `${(x * 14).toFixed(2)}deg`)
        ref.current?.style.setProperty('--hy', `${(-y * 10).toFixed(2)}deg`)
      })
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <section className={`hero${visible ? ' is-visible' : ''}`} aria-hidden={!visible} inert={!visible}>
      <div className="hero__stage" ref={ref}>
        <p className="hero__greet depth-1">
          {profile.avatar ? (
            <img src={profile.avatar} alt="" className="hero__avatar" />
          ) : (
            <span className="hero__avatar hero__avatar--initials" aria-hidden="true">
              {profile.initials}
            </span>
          )}
          Xin chào, chào mừng đến thế giới của tôi
        </p>
        <h1 className="hero__title depth-3">
          <span className="hero__iam">Tôi là</span>
          <SplitName text={profile.name} />
        </h1>
        <p className="hero__role depth-2">
          <RoleTyper roles={profile.roles} />
        </p>
        <p className="hero__desc depth-1">{profile.intro}</p>
        <div className="hero__actions depth-2">
          <button className="btn btn--primary btn--lg" onClick={onStart} data-magnetic>
            <i className="fas fa-rocket" /> Khám phá hành trình
          </button>
          <a className="btn btn--ghost btn--lg" href={profile.cv} {...ext} data-magnetic>
            <i className="fas fa-file-pdf" /> Xem CV
          </a>
        </div>
        <div className="hero__socials depth-1">
          {profile.socials.map((s) => (
            <a href={s.url} {...ext} title={s.name} aria-label={s.name} key={s.name} data-magnetic>
              <i className={s.icon} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

/* Tiêu đề lớn của hành tinh đang ở phía trước */
function FocusTitle({ planet, visible, onOpen }) {
  return (
    <section className={`focus${visible ? ' is-visible' : ''}`} style={{ '--accent': planet.glow }} aria-hidden={!visible} inert={!visible}>
      <div className="focus__inner" key={planet.id}>
        <span className="focus__no">{planet.no}</span>
        <h2 className="focus__title" data-text={planet.title}>
          {planet.title}
        </h2>
        <p className="focus__tag">{planet.tagline}</p>
        <button className="btn btn--accent" onClick={onOpen} data-magnetic>
          Khám phá mục này <i className="fas fa-arrow-right" />
        </button>
      </div>
    </section>
  )
}

/* Gợi ý thao tác ở giữa đáy màn hình */
function Hint({ mode }) {
  return (
    <div className={`hint${mode !== 'open' ? ' is-visible' : ''}`} key={mode}>
      {mode === 'home' ? (
        <>
          <span className="mouse" /> Cuộn, vuốt hoặc chọn một hành tinh
        </>
      ) : (
        <>
          <kbd>←</kbd>
          <kbd>→</kbd> di chuyển · <kbd>Enter</kbd> mở · <kbd>Esc</kbd> quay lại
        </>
      )}
    </div>
  )
}

function Loader({ done }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setGone(true), 1200)
    return () => clearTimeout(t)
  }, [done])
  if (gone) return null
  return (
    <div className={`loader${done ? ' is-done' : ''}`} aria-hidden={done}>
      <div className="loader__orbit">
        <span />
      </div>
      <p>
        <b>{profile.initials}</b>
      </p>
      <small>Đang chuẩn bị hành trình…</small>
    </div>
  )
}

export default function HomeApp() {
  const [focus, setFocus] = useState(() => Math.max(readHash() ?? 0, 0))
  const [started, setStarted] = useState(() => readHash() !== null)
  const [open, setOpen] = useState(() => (readHash() ?? -1) >= 0)
  const [hovered, setHovered] = useState(null)
  const [cursorLabel, setCursorLabel] = useState(null)
  const [ready, setReady] = useState(false)
  const [webgl, setWebgl] = useState(hasWebGL)
  const disable3D = useCallback(() => {
    setWebgl(false)
    setHovered(null)
  }, [])
  const [minTimeDone, setMinTimeDone] = useState(false)
  const [lowPower] = useState(detectLowPower)

  const index = mod(focus, N)
  const planet = PLANETS[index]
  const mode = open ? 'open' : started ? 'explore' : 'home'

  const state = useRef({ open, started })
  useEffect(() => {
    state.current = { open, started }
  }, [open, started])
  const lock = useRef(0)

  const travel = useCallback((dir) => {
    const now = performance.now()
    if (now - lock.current < 520) return
    lock.current = now
    if (!state.current.started) {
      setStarted(true)
      return
    }
    setFocus((f) => f + dir)
  }, [])

  const goTo = useCallback((i, land = true) => {
    setStarted(true)
    setFocus((f) => {
      let d = i - mod(f, N)
      if (d > N / 2) d -= N
      if (d < -N / 2) d += N
      return f + d
    })
    if (land) setOpen(true)
  }, [])

  const goHome = useCallback(() => {
    setOpen(false)
    setStarted(false)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), 1100)
    return () => clearTimeout(t)
  }, [])

  // Deep link: /#projects mở thẳng mục dự án
  useEffect(() => {
    const hash = open ? `#${planet.id}` : started ? '#explore' : ''
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
    }
  }, [open, started, planet])

  useEffect(() => {
    const onHash = () => {
      const h = readHash()
      if (h === null) goHome()
      else if (h < 0) {
        setOpen(false)
        setStarted(true)
      } else goTo(h, true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [goTo, goHome])

  // Bàn phím
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      const { open: isOpen, started: isStarted } = state.current
      if (e.key === 'ArrowRight' || (!isOpen && e.key === 'ArrowDown')) {
        e.preventDefault()
        travel(1)
      } else if (e.key === 'ArrowLeft' || (!isOpen && e.key === 'ArrowUp')) {
        e.preventDefault()
        travel(-1)
      } else if (e.key === 'Enter' && isStarted && !isOpen && e.target === document.body) {
        setOpen(true)
      } else if (e.key === 'Escape') {
        if (isOpen) setOpen(false)
        else goHome()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [travel, goHome])

  // Con lăn chuột + vuốt (khi panel mở thì để cuộn nội dung panel)
  useEffect(() => {
    const onWheel = (e) => {
      if (state.current.open || Math.abs(e.deltaY) < 8 || e.target.closest?.('.sat')) return
      travel(e.deltaY > 0 ? 1 : -1)
    }
    let sx = 0
    let sy = 0
    const onStart = (e) => {
      sx = e.touches[0].clientX
      sy = e.touches[0].clientY
    }
    const onEnd = (e) => {
      if (e.target.closest?.('.panel, .sat')) return
      const dx = e.changedTouches[0].clientX - sx
      const dy = e.changedTouches[0].clientY - sy
      const big = Math.max(Math.abs(dx), Math.abs(dy))
      if (big < 50) return
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1
      travel(dir)
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
    }
  }, [travel])

  useEffect(() => {
    document.title = open ? `${planet.title} · ${profile.name}` : `${profile.name} · Trang chủ`
  }, [open, planet])

  const prev = PLANETS[mod(index - 1, N)]
  const next = PLANETS[mod(index + 1, N)]

  return (
    <div className={`home mode-${mode}`}>
      <Loader done={(ready || !webgl) && minTimeDone} />
      <Cursor label={cursorLabel} />

      <div className="scene">
        {!webgl && <SpaceFallback />}
        {webgl && (
        <SceneBoundary onFail={disable3D}>
        <Suspense fallback={null}>
          <Scene
            planets={PLANETS}
            focus={focus}
            mode={mode}
            hovered={hovered}
            setHovered={setHovered}
            setCursorLabel={setCursorLabel}
            onSelect={(i) => goTo(i, true)}
            onSun={goHome}
            onMiss={() => setOpen(false)}
            onReady={() => setReady(true)}
            onLost={disable3D}
            lowPower={lowPower}
          />
        </Suspense>
        </SceneBoundary>
        )}
      </div>

      <header className="topbar">
        <button className="logo" onClick={goHome} data-hover aria-label="Về trang chủ">
          {profile.initials}<span>.</span>
        </button>
        <nav className="topbar__nav">
          <MusicSatellite />
          <a href={profile.cv} {...ext} className="pill" data-magnetic>
            <i className="fas fa-file-arrow-down" /> Xem CV
          </a>
        </nav>
      </header>

      <Hero visible={mode === 'home'} onStart={() => setStarted(true)} />
      <FocusTitle planet={planet} visible={mode === 'explore'} onOpen={() => setOpen(true)} />
      <Hint mode={mode} />

      <Panel
        planet={planet}
        open={open}
        onClose={() => setOpen(false)}
        onPrev={() => goTo(mod(index - 1, N))}
        onNext={() => goTo(mod(index + 1, N))}
        prevTitle={prev.title}
        nextTitle={next.title}
      />

      <nav className="dock" aria-label="Các mục nội dung">
        {PLANETS.map((p, i) => (
          <button
            key={p.id}
            className={`dock__item${i === index && mode !== 'home' ? ' is-active' : ''}`}
            style={{ '--accent': p.glow }}
            onClick={() => goTo(i, true)}
            onMouseEnter={() => mode === 'explore' && goTo(i, false)}
            data-hover
          >
            <span className="dock__planet" />
            <span className="dock__label">{p.title}</span>
          </button>
        ))}
      </nav>

      <div className="status">
        <span className="status__dot" /> {profile.status}
      </div>
    </div>
  )
}
