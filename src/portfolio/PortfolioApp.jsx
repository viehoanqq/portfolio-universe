import { useEffect, useState } from 'react'
import { profile } from '../data/profile'
import './portfolio.css'

const ext = { target: '_blank', rel: 'noreferrer' }

const NAV = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
]

function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id))
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [ids])
  return active
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.pf-reveal')
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="pf-section pf-reveal">
      <h2 className="pf-section__title">{title}</h2>
      {children}
    </section>
  )
}

const ids = NAV.map((n) => n.id)
const YEAR = new Date().getFullYear()

export default function PortfolioApp() {
  const active = useActiveSection(ids)
  const [menu, setMenu] = useState(false)
  useReveal()

  return (
    <>
      <a className="pf-skip" href="#about">
        Skip to content
      </a>

      <header className="pf-nav">
        <div className="pf-container pf-nav__inner">
          <a href="#top" className="pf-brand">
            <img src={profile.avatar} alt="" />
            <span>{profile.name}</span>
          </a>
          <nav className={`pf-nav__links${menu ? ' is-open' : ''}`} aria-label="Sections">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} className={active === n.id ? 'is-active' : ''} onClick={() => setMenu(false)}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="pf-nav__actions">
            <a className="pf-btn pf-btn--primary pf-btn--sm" href={profile.cv} {...ext}>
              <i className="fas fa-download" /> Download CV
            </a>
            <button className="pf-menu" onClick={() => setMenu((m) => !m)} aria-label="Toggle menu" aria-expanded={menu}>
              <i className={`fas ${menu ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="pf-container">
        {/* ------------------------------------------------ Header / profile */}
        <section className="pf-hero">
          <div className="pf-hero__photo">
            <img src={profile.avatar} alt={profile.name} />
          </div>
          <div className="pf-hero__info">
            <span className="pf-badge">
              <span className="pf-badge__dot" /> {profile.status}
            </span>
            <h1>{profile.name}</h1>
            <p className="pf-hero__role">
              <strong className="pf-hero__headline">{profile.headline}</strong> · {profile.role} · Saigon University ·
              Class of 2027
            </p>
            <ul className="pf-contact-line">
              <li>
                <i className="fas fa-location-dot" /> {profile.city}
              </li>
              {profile.emails.map((e) => (
                <li key={e}>
                  <a href={`mailto:${e}`}>
                    <i className="fas fa-envelope" /> {e}
                  </a>
                </li>
              ))}
              <li>
                <a href={profile.phoneHref}>
                  <i className="fas fa-phone" /> {profile.phone}
                </a>
              </li>
              <li>
                <a href={profile.socials[0].url} {...ext}>
                  <i className="fab fa-github" /> github.com/viehoanqq
                </a>
              </li>
            </ul>
            <div className="pf-hero__actions">
              <a className="pf-btn pf-btn--primary" href={profile.cv} {...ext}>
                <i className="fas fa-file-pdf" /> View CV (PDF)
              </a>
              <a className="pf-btn" href={`mailto:${profile.emails[0]}`}>
                <i className="fas fa-paper-plane" /> Contact me
              </a>
            </div>
          </div>
        </section>

        <dl className="pf-facts pf-reveal">
          {profile.facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>

        {/* ------------------------------------------------ About */}
        <Section id="about" title="Professional Summary">
          {profile.summary.map((p, i) => (
            <p className="pf-text" key={i}>
              {p}
            </p>
          ))}
          <div className="pf-tags">
            {profile.values.map((v) => (
              <span className="pf-tag pf-tag--soft" key={v}>
                {v}
              </span>
            ))}
          </div>
        </Section>

        {/* ------------------------------------------------ Skills */}
        <Section id="skills" title="Technical Skills">
          <div className="pf-skills">
            {profile.skills.map((g) => (
              <div className={`pf-skill-row${g.primary ? ' is-primary' : ''}`} key={g.group}>
                <h3>
                  <i className={g.icon} /> {g.group}
                </h3>
                <div className="pf-tags">
                  {g.items.map((s) => (
                    <span className={`pf-tag${s === g.highlight ? ' pf-tag--star' : ''}`} key={s}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* ------------------------------------------------ Experience */}
        <Section id="experience" title="Work Experience">
          {profile.experience.map((e) => (
            <article className="pf-entry" key={e.company}>
              <div className="pf-entry__head">
                <div>
                  <h3>{e.title}</h3>
                  <p className="pf-entry__org">{e.company}</p>
                </div>
                <span className="pf-entry__date">{e.period}</span>
              </div>
              <ul className="pf-list">
                {e.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </article>
          ))}
        </Section>

        {/* ------------------------------------------------ Projects */}
        <Section id="projects" title={profile.projects.length > 1 ? 'Featured Projects' : 'Featured Project'}>
          <div className="pf-projects">
            {profile.projects.map((p) => (
              <article className={`pf-project${p.image ? ' has-image' : ''}`} key={p.name}>
                {p.image && (
                  <div className="pf-project__img">
                    <img src={p.image} alt={`${p.name} screenshot`} loading="lazy" />
                  </div>
                )}
                <div className="pf-project__body">
                  <div className="pf-entry__head">
                    <div>
                      <h3>{p.name}</h3>
                      <p className="pf-entry__org">{p.type}</p>
                    </div>
                  </div>
                  <p className="pf-project__meta">
                    <span>
                      <i className="fas fa-user" /> <strong>Role:</strong> {p.role}
                    </span>
                    <span>
                      <i className="fas fa-users" /> <strong>Team:</strong> {p.team}
                    </span>
                  </p>
                  {p.architecture && (
                    <p className="pf-project__architecture">
                      <i className="fas fa-network-wired" /> {p.architecture}
                    </p>
                  )}
                  <p className="pf-text">{p.summary}</p>
                  <ul className="pf-list">
                    {p.points.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                  <div className="pf-tags">
                    {p.stack.map((s) => (
                      <span className="pf-tag pf-tag--mono" key={s}>
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="pf-links">
                    {p.links.map((l) => (
                      <a href={l.url} {...ext} key={l.url}>
                        <i className={l.icon} /> {l.label}
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </Section>

        {/* ------------------------------------------------ Education */}
        <Section id="education" title="Education">
          {profile.education.map((e) => (
            <article className="pf-entry" key={e.school}>
              <div className="pf-entry__head">
                <div>
                  <h3>{e.degree}</h3>
                  <p className="pf-entry__org">{e.school}</p>
                </div>
                <span className="pf-entry__date">{e.period}</span>
              </div>
              <ul className="pf-list pf-list--edu">
                {e.points.map((p) => (
                  <li key={p}>
                    {p.startsWith('Academic scholarship') && <i className="fas fa-award" />} {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </Section>

        {/* ------------------------------------------------ Contact */}
        <Section id="contact" title="Get in Touch">
          <div className="pf-contact">
            <div>
              <p className="pf-text">
                I am currently <strong>available for work</strong> and open to internship and junior software engineering
                opportunities. The fastest way to reach me is by email.
              </p>
              <div className="pf-hero__actions">
                {profile.emails.map((e, i) => (
                  <a className={`pf-btn${i === 0 ? ' pf-btn--primary' : ''}`} href={`mailto:${e}`} key={e}>
                    <i className="fas fa-envelope" /> {e}
                  </a>
                ))}
                <a className="pf-btn" href={profile.phoneHref}>
                  <i className="fas fa-phone" /> {profile.phone}
                </a>
              </div>
            </div>
            <ul className="pf-socials">
              {profile.socials.map((s) => (
                <li key={s.name}>
                  <a href={s.url} {...ext}>
                    <i className={s.icon} />
                    <span>
                      <strong>{s.name}</strong>
                      <small>{s.handle}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      </main>

      <footer className="pf-footer">
        <div className="pf-container pf-footer__inner">
          <p>
            © {YEAR} {profile.name}
          </p>
          <p>
            <a href={profile.sites.home}>
              <i className="fas fa-meteor" /> Visit my interactive 3D homepage
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
