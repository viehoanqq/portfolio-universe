import { useState } from 'react'
import { profile } from '../data/profile'
import TiltCard from '../shared/TiltCard'

const ext = { target: '_blank', rel: 'noreferrer' }

function About() {
  return (
    <>
      <div className="about-top">
        <TiltCard className="holo-card" max={18}>
          <img src={profile.avatar} alt={profile.name} />
          <div className="holo-card__meta">
            <strong>{profile.name}</strong>
            <span>{profile.role}</span>
          </div>
          <span className="holo-card__badge">
            <i className="fas fa-circle" /> {profile.status}
          </span>
        </TiltCard>
        <div className="fact-grid">
          {profile.facts.map((f, i) => (
            <div className="fact reveal" style={{ '--d': i }} key={f.label}>
              <span>{f.label}</span>
              <strong>{f.value}</strong>
            </div>
          ))}
        </div>
      </div>
      {profile.summary.map((p, i) => (
        <p className="lead reveal" style={{ '--d': i + 4 }} key={i}>
          {p}
        </p>
      ))}
      <div className="chips reveal" style={{ '--d': 6 }}>
        {profile.values.map((v) => (
          <span className="chip chip--soft" key={v}>
            {v}
          </span>
        ))}
      </div>
      <p className="muted reveal" style={{ '--d': 7 }}>
        <i className="fas fa-location-dot" /> {profile.location}
      </p>
    </>
  )
}

function Skills() {
  return (
    <div className="skill-groups">
      {profile.skills.map((g, gi) => (
        <TiltCard className={`skill-card reveal${g.primary ? ' is-primary' : ''}`} style={{ '--d': gi }} max={8} key={g.group}>
          <h4>
            <i className={g.icon} /> {g.group}
          </h4>
          <div className="chips">
            {g.items.map((s) => (
              <span className={`chip${s === g.highlight ? ' chip--star' : ''}`} data-hover key={s}>
                {s}
              </span>
            ))}
          </div>
        </TiltCard>
      ))}
    </div>
  )
}

function Journey() {
  const items = [
    ...profile.experience.map((e) => ({
      kind: 'Experience',
      icon: 'fas fa-briefcase',
      title: e.title,
      org: e.company,
      period: e.period,
      points: e.points,
    })),
    ...profile.education.map((e) => ({
      kind: 'Education',
      icon: 'fas fa-graduation-cap',
      title: e.degree,
      org: e.school,
      period: e.period,
      points: e.points,
    })),
  ]
  return (
    <ol className="timeline">
      {items.map((it, i) => (
        <li className="reveal" style={{ '--d': i * 2 }} key={it.title}>
          <span className="timeline__dot">
            <i className={it.icon} />
          </span>
          <div className="timeline__body">
            <span className="timeline__kind">
              {it.kind} · {it.period}
            </span>
            <h4>{it.title}</h4>
            <p className="timeline__org">{it.org}</p>
            <ul>
              {it.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Projects() {
  return (
    <div className="project-list">
      {profile.projects.map((p, i) => (
        <TiltCard className="project-card reveal" style={{ '--d': i * 2 }} max={7} key={p.name}>
          {p.image && (
            <div className="project-card__img">
              <img src={p.image} alt={`${p.name} preview`} loading="lazy" />
            </div>
          )}
          <div className="project-card__body">
            <span className="project-card__type">{p.type}</span>
            <h4>{p.name}</h4>
            <p>{p.summary}</p>
            <p className="project-card__role">
              <i className="fas fa-user-astronaut" /> {p.role} · Team of {p.team}
            </p>
            <div className="chips">
              {p.stack.map((s) => (
                <span className="chip chip--mini" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <div className="link-row">
              {p.links.map((l) => (
                <a className="text-link" href={l.url} {...ext} key={l.url}>
                  <i className={l.icon} /> {l.label}
                </a>
              ))}
            </div>
          </div>
        </TiltCard>
      ))}
    </div>
  )
}

function Portfolio() {
  return (
    <>
      <TiltCard className="cta-card reveal" max={10}>
        <i className="fas fa-id-card-clip cta-card__icon" />
        <h4>Looking for the formal version?</h4>
        <p>
          A clean, recruiter-ready portfolio with my experience, projects and education — plus my CV as a PDF.
        </p>
        <div className="btn-row">
          <a className="btn btn--primary" href={profile.sites.portfolio} {...ext} data-magnetic>
            <i className="fas fa-arrow-up-right-from-square" /> Open portfolio
          </a>
          <a className="btn btn--ghost" href={profile.cv} {...ext} data-magnetic>
            <i className="fas fa-file-pdf" /> View CV
          </a>
        </div>
      </TiltCard>
      <div className="mini-links reveal" style={{ '--d': 2 }}>
        <a href={profile.sites.lego} {...ext}>
          <i className="fas fa-cubes" /> Lego World Store <small>legoshop.hoangnv.id.vn</small>
        </a>
        <a href={profile.socials[0].url} {...ext}>
          <i className="fab fa-github" /> GitHub <small>github.com/viehoanqq</small>
        </a>
      </div>
    </>
  )
}

function EmailCopy({ email, delay }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${email}`
    }
  }
  return (
    <button className="email-big reveal" style={{ '--d': delay }} onClick={copy} data-magnetic>
      <span>{email}</span>
      <small>{copied ? 'Copied to clipboard ✓' : 'Click to copy'}</small>
    </button>
  )
}

function Contact() {
  return (
    <>
      <p className="lead reveal">
        Have a project, an internship or a role in mind? My inbox is always open.
      </p>
      {profile.emails.map((e, i) => (
        <EmailCopy email={e} delay={i + 1} key={e} />
      ))}
      <div className="btn-row reveal" style={{ '--d': 3 }}>
        <a className="btn btn--primary" href={`mailto:${profile.emails[0]}`} data-magnetic>
          <i className="fas fa-paper-plane" /> Send email
        </a>
        <a className="btn btn--ghost" href={profile.phoneHref} data-magnetic>
          <i className="fas fa-phone" /> {profile.phone}
        </a>
      </div>
      <div className="social-grid reveal" style={{ '--d': 3 }}>
        {profile.socials.map((s) => (
          <a className="social-tile" href={s.url} {...ext} key={s.name} data-magnetic>
            <i className={s.icon} />
            <span>{s.name}</span>
          </a>
        ))}
      </div>
    </>
  )
}

const SECTIONS = { about: About, skills: Skills, journey: Journey, projects: Projects, portfolio: Portfolio, contact: Contact }

export default function Panel({ planet, open, onClose, onPrev, onNext, prevTitle, nextTitle }) {
  const Body = SECTIONS[planet.id]
  return (
    <aside className={`panel${open ? ' is-open' : ''}`} style={{ '--accent': planet.glow }} aria-hidden={!open} inert={!open}>
      <header className="panel__head">
        <div>
          <span className="panel__no">
            {planet.no} / 0{Object.keys(SECTIONS).length}
          </span>
          <h2>{planet.title}</h2>
          <p>{planet.tagline}</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close panel" data-magnetic>
          <i className="fas fa-xmark" />
        </button>
      </header>
      {/* key = id -> mỗi lần đổi hành tinh nội dung chạy lại hiệu ứng */}
      <div className="panel__body" key={planet.id}>
        <Body />
      </div>
      <footer className="panel__foot">
        <button onClick={onPrev} data-hover>
          <i className="fas fa-arrow-left" /> {prevTitle}
        </button>
        <button onClick={onNext} data-hover>
          {nextTitle} <i className="fas fa-arrow-right" />
        </button>
      </footer>
    </aside>
  )
}
