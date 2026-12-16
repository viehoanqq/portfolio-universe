import { useEffect, useRef, useState } from 'react'

// Tự lấy file nhạc đầu tiên trong src/home/music/ (đổi bài = thay file trong thư mục đó)
const files = import.meta.glob('./music/*.{mp3,m4a,ogg,wav,opus}', { eager: true, query: '?url', import: 'default' })
const SRC = Object.values(files)[0] ?? null

const VOLUME_KEY = 'hoangnv-volume-v2'
const MUSIC_KEY = 'hoangnv-music' // 'off' = người xem đã tự tắt -> không tự phát nữa
const DEFAULT_VOLUME = 0.25 // nhạc nền nhỏ
const COLS = 9
const ROWS = 6
const CELL = 4
const GAP = 1
// màu từ hàng dưới lên trên
const COLORS = ['#ffc107', '#ffab00', '#ff8f00', '#ff80ab', '#b388ff', '#7c4dff']

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key)
    localStorage.setItem(key, value)
  } catch {
    /* trình duyệt chặn storage */
  }
  return null
}

function readVolume() {
  const raw = store(VOLUME_KEY)
  const v = raw === null ? NaN : Number(raw)
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_VOLUME
}

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/* Vệ tinh pixel-art (SVG, mỗi ô = 1 pixel) */
function SatelliteArt({ className = 'sat__art' }) {
  const panel = (x) => (
    <g>
      <rect x={x} y="5" width="8" height="6" fill="#1e88e5" />
      <rect x={x} y="5" width="8" height="1" fill="#64b5f6" />
      {[2, 4, 6].map((dx) => (
        <rect key={dx} x={x + dx} y="5" width="0.5" height="6" fill="#0d47a1" />
      ))}
      <rect x={x} y="8" width="8" height="0.5" fill="#0d47a1" />
    </g>
  )
  return (
    <svg className={className} viewBox="0 0 24 16" shapeRendering="crispEdges" aria-hidden="true">
      {panel(0)}
      <rect x="8" y="7.5" width="1.5" height="1" fill="#90a4ae" />
      <rect x="14.5" y="7.5" width="1.5" height="1" fill="#90a4ae" />
      <rect x="9.5" y="4" width="5" height="8" fill="#ffc107" />
      <rect x="9.5" y="4" width="5" height="1" fill="#ffe082" />
      <rect x="13.5" y="5" width="1" height="7" fill="#ff8f00" />
      <rect x="10.5" y="6" width="2" height="2" fill="#0b0d18" />
      <rect x="10.5" y="6" width="1" height="1" fill="#64ffda" />
      <rect x="11.5" y="1" width="1" height="3" fill="#b0bec5" />
      <rect x="10.5" y="1" width="3" height="0.75" fill="#cfd8dc" />
      <rect className="sat__light" x="11.5" y="0" width="1" height="1" fill="#ff5252" />
      {panel(16)}
    </svg>
  )
}

export default function MusicSatellite() {
  const audioRef = useRef(null)
  const canvasRef = useRef(null)
  const rootRef = useRef(null)
  const playingRef = useRef(false)
  const lastVolume = useRef(DEFAULT_VOLUME)
  const fadeRef = useRef(0)
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(readVolume)
  const [time, setTime] = useState({ cur: 0, dur: 0 })

  useEffect(() => {
    playingRef.current = playing
  }, [playing])

  const volRef = useRef(volume)
  useEffect(() => {
    volRef.current = volume
    cancelAnimationFrame(fadeRef.current)
    if (audioRef.current) audioRef.current.volume = volume
    if (volume > 0) lastVolume.current = volume
    store(VOLUME_KEY, String(volume))
  }, [volume])

  // Vào trang là phát nhạc nền nhỏ (tăng dần âm lượng).
  // Trình duyệt chặn tự phát có tiếng -> thử ngay, không được thì phát ở lần bấm / chạm / gõ phím đầu tiên.
  useEffect(() => {
    const el = audioRef.current
    if (!el || store(MUSIC_KEY) === 'off') return

    const fadeIn = () => {
      const target = volRef.current
      const start = performance.now()
      el.volume = 0
      const step = (now) => {
        const k = Math.min(1, (now - start) / 2000)
        el.volume = target * k
        if (k < 1) fadeRef.current = requestAnimationFrame(step)
      }
      fadeRef.current = requestAnimationFrame(step)
    }

    const events = ['pointerdown', 'keydown', 'touchstart']
    const cleanup = () => events.forEach((ev) => window.removeEventListener(ev, onGesture, true))
    const tryPlay = () =>
      el
        .play()
        .then(() => {
          cleanup()
          fadeIn()
        })
        .catch(() => {})
    function onGesture(e) {
      // bấm vào nút điều khiển nhạc thì để nút đó tự xử lý
      if (e.target.closest?.('.sat__pop')) return cleanup()
      tryPlay()
    }

    events.forEach((ev) => window.addEventListener(ev, onGesture, true))
    tryPlay()
    return () => {
      cleanup()
      cancelAnimationFrame(fadeRef.current)
    }
  }, [])

  // Pixel nhảy (hiệu ứng trang trí, không phân tích âm thanh)
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = COLS * (CELL + GAP) - GAP
    const H = ROWS * (CELL + GAP) - GAP
    c.width = W * dpr
    c.height = H * dpr
    c.style.width = `${W}px`
    c.style.height = `${H}px`
    const ctx = c.getContext('2d')
    ctx.scale(dpr, dpr)

    const level = new Array(COLS).fill(0)
    const peak = new Array(COLS).fill(0)
    const target = new Array(COLS).fill(0)
    let raf = 0
    let last = performance.now()
    let nextHit = 0

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = now / 1000
      const on = playingRef.current

      if (on) {
        if (now >= nextHit) {
          for (let i = 0; i < COLS; i++) {
            const bell = 1 - Math.abs(i - (COLS - 1) / 2) / COLS
            target[i] = 0.2 + Math.random() * 0.8 * (0.55 + bell * 0.45)
          }
          nextHit = now + 120 + Math.random() * 160
        }
      } else {
        for (let i = 0; i < COLS; i++) target[i] = 0.14 + 0.1 * Math.sin(t * 2.2 + i * 0.7)
      }

      ctx.clearRect(0, 0, W, H)
      for (let i = 0; i < COLS; i++) {
        level[i] += (target[i] - level[i]) * Math.min(1, dt * (on ? 16 : 6))
        peak[i] = Math.max(level[i], peak[i] - dt * 0.7)
        const lit = Math.max(1, Math.round(level[i] * ROWS))
        const peakRow = Math.min(ROWS - 1, Math.round(peak[i] * ROWS))
        const x = i * (CELL + GAP)
        for (let r = 0; r < ROWS; r++) {
          const y = H - (r + 1) * (CELL + GAP) + GAP
          if (r < lit) {
            ctx.globalAlpha = on ? 1 : 0.45
            ctx.fillStyle = COLORS[r]
          } else if (on && r === peakRow) {
            ctx.globalAlpha = 0.9
            ctx.fillStyle = '#ffffff'
          } else {
            ctx.globalAlpha = 1
            ctx.fillStyle = 'rgba(255,255,255,0.07)'
          }
          ctx.fillRect(x, y, CELL, CELL)
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Đóng bảng khi bấm ra ngoài / nhấn Esc (chặn Esc để không bị "về trang chủ")
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  if (!SRC) return null

  const a = () => audioRef.current
  const toggle = () => {
    const el = a()
    if (el.paused) {
      store(MUSIC_KEY, 'on')
      el.play().catch(() => setPlaying(false))
    } else {
      store(MUSIC_KEY, 'off')
      el.pause()
    }
  }
  const stop = () => {
    const el = a()
    store(MUSIC_KEY, 'off')
    el.pause()
    el.currentTime = 0
    setTime((t) => ({ ...t, cur: 0 }))
  }
  const toggleMute = () => setVolume((v) => (v > 0 ? 0 : lastVolume.current || DEFAULT_VOLUME))

  const volIcon = volume === 0 ? 'fa-volume-xmark' : volume < 0.5 ? 'fa-volume-low' : 'fa-volume-high'

  return (
    <div className={`sat${playing ? ' is-playing' : ''}${open ? ' is-open' : ''}`} ref={rootRef}>
      <audio
        ref={audioRef}
        src={SRC}
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          e.currentTarget.volume = volume
          setTime({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration })
        }}
        onTimeUpdate={(e) => setTime({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration })}
      />

      <button className="sat__btn" onClick={() => setOpen((o) => !o)} aria-label="Music" aria-expanded={open} title="Music">
        <canvas ref={canvasRef} className="sat__eq" aria-hidden="true" />
        <span className="sat__body">
          <SatelliteArt />
        </span>
      </button>

      <div className="sat__pop" role="dialog" aria-label="Music player" aria-hidden={!open} inert={!open}>
        <div className="sat__head">
          <span className="sat__icon">
            <SatelliteArt className="sat__icon-art" />
          </span>
          <span className="sat__name">Music</span>
          <span className="sat__state">
            <i className={`fas ${playing ? 'fa-circle-play' : 'fa-circle-pause'}`} /> {playing ? 'Playing' : 'Paused'}
          </span>
        </div>

        <input
          className="sat__range sat__seek"
          type="range"
          min="0"
          max={time.dur || 0}
          step="0.1"
          value={Math.min(time.cur, time.dur || 0)}
          onChange={(e) => {
            a().currentTime = Number(e.target.value)
            setTime((t) => ({ ...t, cur: Number(e.target.value) }))
          }}
          aria-label="Seek"
          style={{ '--p': `${time.dur ? (time.cur / time.dur) * 100 : 0}%` }}
        />
        <div className="sat__time">
          <span>
            <i className="far fa-clock" /> {fmt(time.cur)}
          </span>
          <span>{fmt(time.dur)}</span>
        </div>

        <div className="sat__controls">
          <button className="sat__ctl" onClick={stop} aria-label="Stop" title="Stop">
            <i className="fas fa-stop" />
          </button>
          <button className="sat__ctl sat__ctl--main" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'}>
            <i className={`fas ${playing ? 'fa-pause' : 'fa-play'}`} />
          </button>
          <button className="sat__ctl" onClick={toggleMute} aria-label={volume === 0 ? 'Unmute' : 'Mute'} title={volume === 0 ? 'Unmute' : 'Mute'}>
            <i className={`fas ${volume === 0 ? 'fa-volume-xmark' : 'fa-volume-off'}`} />
          </button>
        </div>

        <div className="sat__vol">
          <i className={`fas ${volIcon}`} />
          <input
            className="sat__range"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
            style={{ '--p': `${volume * 100}%` }}
          />
          <span>{Math.round(volume * 100)}%</span>
        </div>
      </div>
    </div>
  )
}
