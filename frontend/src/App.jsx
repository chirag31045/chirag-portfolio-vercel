import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowUpRight,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Download,
  Eye,
  Code2,
  Database,
  Server,
  Layers3,
  GitBranch,
  ExternalLink,
  Moon,
  Sun,
  Menu,
  X,
  MessageCircle,
  Sparkles,
  BriefcaseBusiness,
} from "lucide-react";

import { content as defaults } from "./data/defaults.js";
import { api } from "./api.js";
import { ShowcaseCard } from "./components/ShowcaseCard.jsx";
import DocumentViewer, { fileUrl } from "./components/DocumentViewer.jsx";

function SectionTitle({ number, eyebrow, title }) {
  return (
    <div className="section-title">
      <span>
        {number} — {eyebrow}
      </span>
      <h2>{title}</h2>
    </div>
  );
}

function LogoBadge({ logo, badge }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);
  return (
    <div className="edu-logo">
      {!failed && logo ? (
        <img src={logo} alt={`${badge} logo`} onError={() => setFailed(true)} />
      ) : null}
      <span>{badge}</span>
    </div>
  );
}

export default function App() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("chirag-theme") === "dark",
  );
  const [menu, setMenu] = useState(false);
  const [viewer, setViewer] = useState(null);
  const closeViewer = useCallback(() => setViewer(null), []);
  const [data, setData] = useState(defaults);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let alive = true;
    api("/portfolio")
      .then((value) => {
        if (alive) {
          setData({ ...defaults, ...value });
          setOffline(false);
        }
      })
      .catch(() => {
        if (alive) setOffline(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const {
    profile,
    skills,
    projects,
    education,
    templates,
    resume,
    certificate,
    hero,
    about,
    experience,
    contact,
  } = data;
  const phoneDigits = profile.phone.replace(/[^0-9]/g, "");
  const resumeLink = offline ? null : resume?.file;
  const showResume = () =>
    setViewer({
      title: "Resume · " + profile.name,
      documents: [
        {
          title: resume?.name || "Resume",
          file: resumeLink,
          mime: "application/pdf",
        },
      ],
    });
  const showCertificate = () =>
    setViewer({
      title: certificate.title,
      documents: [
        {
          title: certificate.title,
          file: certificate.file,
          mime: certificate.mime || "application/pdf",
        },
      ],
    });
  const showEducation = (e) =>
    setViewer({
      title: e.degree,
      documents: (e.documents || []).filter((d) => d.published === true),
    });
  useEffect(() => {
    document.title = profile.name + " | " + profile.role;
  }, [profile.name, profile.role]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("chirag-theme", dark ? "dark" : "light");
  }, [dark]);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenu(false);
  };

  return (
    <div className="site">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="nav">
        <button
          className="brand"
          onClick={() => scrollTo("home")}
          aria-label="Home"
        >
          <span className="brand-mark">&lt;/&gt;</span>
          <span className="brand-name">
            {profile.name.split(" ")[0]}
            <span>.</span>
          </span>
        </button>

        <nav className={menu ? "nav-links open" : "nav-links"}>
          {[
            ["about", "About"],
            ["skills", "Skills"],
            ["experience", "Projects"],
            ...(templates.length ? [["templates", "Templates"]] : []),
            ["education", "Education"],
            ["contact", "Contact"],
          ].map(([id, label], i) => (
            <button key={id} onClick={() => scrollTo(id)}>
              <small>0{i + 1}</small>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={() => setDark(!dark)}
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <a
            className="nav-github"
            href={profile.github}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={18} />
          </a>
          <a
            className="hire-button"
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("contact");
            }}
          >
            Let's Talk
            <ArrowUpRight size={14} />
          </a>
          <button className="mobile-menu" onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        <section id="home" className="hero container">
          <div className="availability">
            <i /> {hero.availability}
          </div>

          <div className="hero-grid">
            <div className="hero-content">
              <p className="kicker">{hero.kicker}</p>
              <h1>
                {hero.title}
                <br />
                <em>{hero.emphasis}</em> {hero.ending}
              </h1>
              <p className="hero-copy">{hero.copy}</p>

              <div className="hero-actions">
                <button className="primary" onClick={() => scrollTo("contact")}>
                  Let's connect <ArrowUpRight size={18} />
                </button>
                {resumeLink ? (
                  <a
                    className="secondary"
                    href={fileUrl(resumeLink, "download")}
                    download
                    onClick={showResume}
                  >
                    <Download size={18} /> Resume
                  </a>
                ) : (
                  <button
                    className="secondary"
                    disabled
                    title="Resume will be available after upload"
                  >
                    <Download size={18} /> Resume unavailable
                  </button>
                )}
              </div>

              <div className="location">
                <MapPin size={16} /> {profile.location}
                <span className="dot-sep">•</span>
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
              </div>
            </div>

            <div className="hero-visual">
              <div className="code-card">
                <div className="window-bar">
                  <span />
                  <span />
                  <span />
                  <label>chirag.dev</label>
                </div>
                <div className="code-body">
                  <div>
                    <b>const</b> developer = &#123;
                  </div>
                  <div>
                    &nbsp;&nbsp;name:{" "}
                    <strong>{JSON.stringify(profile.name)}</strong>,
                  </div>
                  <div>
                    &nbsp;&nbsp;role:{" "}
                    <strong>{JSON.stringify(profile.role)}</strong>,
                  </div>
                  <div>&nbsp;&nbsp;stack: [</div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&nbsp;
                    <strong>
                      {JSON.stringify(skills.backend[0] || "")}
                    </strong>,{" "}
                    <strong>{JSON.stringify(skills.frontend[0] || "")}</strong>,
                  </div>
                  <div>
                    &nbsp;&nbsp;&nbsp;&nbsp;
                    <strong>
                      {JSON.stringify(skills.programming[0] || "")}
                    </strong>
                    ,{" "}
                    <strong>{JSON.stringify(skills.databases[0] || "")}</strong>
                  </div>
                  <div>&nbsp;&nbsp;]</div>
                  <div>&#125;;</div>
                  <div className="code-cursor">▋</div>
                </div>
              </div>
              <div className="float-card float-top">
                <Sparkles size={16} />
                <span>
                  Clean UI
                  <br />
                  <b>Responsive</b>
                </span>
              </div>
              <div className="float-card float-bottom">
                <BriefcaseBusiness size={16} />
                <span>
                  Featured work
                  <br />
                  <b>{projects[0]?.title || profile.role}</b>
                </span>
              </div>
            </div>
          </div>

          <div className="stats">
            <div>
              <b>{hero.months}</b>
              <span>Months Experience</span>
            </div>
            <div>
              <b>{projects.length}</b>
              <span>Projects</span>
            </div>
            <div>
              <b>{skills.databases.length}</b>
              <span>Database Systems</span>
            </div>
            <div>
              <b>{hero.graduate}</b>
              <span>{hero.graduateYear}</span>
            </div>
          </div>
        </section>

        <section id="about" className="section container">
          <SectionTitle number="01" eyebrow="Who I am" title="About Me" />
          <div className="about-grid">
            <div className="big-statement">{about.statement}</div>
            <div className="about-text">
              <p>{about.first}</p>
              <p>{about.second}</p>
              <div className="mini-pills">
                {about.pills.map((pill, i) => (
                  <span key={i}>{pill}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="focus-grid">
            <article>
              <Code2 />
              <span>01</span>
              <h3>Frontend</h3>
              <p>{about.frontend}</p>
            </article>
            <article>
              <Server />
              <span>02</span>
              <h3>Backend</h3>
              <p>{about.backend}</p>
            </article>
            <article>
              <Database />
              <span>03</span>
              <h3>Database</h3>
              <p>{about.database}</p>
            </article>
          </div>
        </section>

        <section id="skills" className="section section-alt">
          <div className="container">
            <SectionTitle
              number="02"
              eyebrow="My toolkit"
              title="Technical Skills"
            />
            <div className="skill-grid">
              {[
                ["Frontend", skills.frontend, Code2],
                ["Backend", skills.backend, Server],
                ["Databases", skills.databases, Database],
                ["Frameworks", skills.frameworks, Layers3],
                ["Programming", skills.programming, Code2],
                ["Tools & Version Control", skills.tools, GitBranch],
              ].map(([name, list, Icon]) => (
                <article className="skill-card" key={name}>
                  <div className="skill-icon">
                    <Icon size={22} />
                  </div>
                  <div className="skill-title">
                    <h3>{name}</h3>
                    <span>→</span>
                  </div>
                  <div className="chips">
                    {list.map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="experience" className="section container">
          <SectionTitle
            number="03"
            eyebrow="What I've built"
            title="Experience & Projects"
          />

          <div className="experience-banner">
            <div className="experience-marker">
              <BriefcaseBusiness />
            </div>
            <div>
              <span className="eyebrow">PROFESSIONAL EXPERIENCE</span>
              <h3>{experience.title}</h3>
              <p>{experience.description}</p>
            </div>
            <div className="experience-stack">{experience.stack}</div>
          </div>

          <div className="project-grid">
            {projects.map((p) => (
              <ShowcaseCard key={p.id || p.title} item={p} />
            ))}
          </div>
          {!projects.length && (
            <p className="muted-copy">Projects coming soon.</p>
          )}
        </section>
        {templates.length > 0 && (
          <section id="templates" className="section container">
            <SectionTitle
              number="04"
              eyebrow="Ready to use"
              title="Website Templates"
            />
            <div className="project-grid">
              {templates.map((p) => (
                <ShowcaseCard key={p.id} item={p} template />
              ))}
            </div>
          </section>
        )}

        <section id="education" className="section section-alt">
          <div className="container">
            <SectionTitle
              number={templates.length ? "05" : "04"}
              eyebrow="My background"
              title="Education"
            />
            <div className="education-list">
              {education.map((e) => (
                <article
                  className="education-row"
                  key={e.id || e.year + e.degree}
                >
                  <div className="edu-year">{e.year}</div>
                  <LogoBadge logo={e.logo} badge={e.badge} />
                  <div className="edu-info">
                    <h3>{e.degree}</h3>
                    <p>{e.school}</p>
                  </div>
                  <button
                    type="button"
                    className="edu-arrow-button"
                    title="View degree and marksheets"
                    aria-label={"View documents for " + e.degree}
                    onClick={() => showEducation(e)}
                  >
                    <ArrowUpRight className="edu-arrow" size={20} />
                  </button>
                </article>
              ))}
            </div>
            <div className="cert">
              <div className="cert-icon">
                <img
                  src="https://media.licdn.com/dms/image/v2/C560BAQGADfLJX3Fd7Q/company-logo_200_200/company-logo_200_200/0/1631302415770?e=2147483647&v=beta&t=vS4d1fjCK9svvq9ZZY_pwh7AGno3z90Sag_va6BTJy4"
                  alt="Ducat Logo"
                  className="ducat-logo"
                />
              </div>

              <div className="cert-content">
                <span>CERTIFICATION</span>

                <h3>{certificate.title}</h3>

                <p>{certificate.description}</p>

                {certificate.file && (
                  <div className="certificate-actions">
                    <button
                      type="button"
                      onClick={showCertificate}
                      className="certificate-view"
                    >
                      <Eye size={15} /> View Certificate
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="contact container">
          <div className="contact-box">
            <div>
              <span className="kicker">
                {templates.length ? "06" : "05"} — LET'S CONNECT
              </span>
              <h2>
                {contact.title}
                <br />
                <em>{contact.emphasis}</em>
              </h2>
              <p>{contact.description}</p>
            </div>
            <div className="contact-links">
              <a href={`mailto:${profile.email}`}>
                <Mail /> <span>Email</span>
                <b>{profile.email}</b>
              </a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                <Linkedin /> <span>LinkedIn</span>
                <b>Connect with me</b>
              </a>
              <a href={profile.github} target="_blank" rel="noreferrer">
                <Github /> <span>GitHub</span>
                <b>View my code</b>
              </a>
              <a
                href={`https://wa.me/${phoneDigits}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle /> <span>WhatsApp</span>
                <b>{profile.phone}</b>
              </a>
              <a href={`tel:${profile.phone}`}>
                <Phone /> <span>Phone</span>
                <b>{profile.phone}</b>
              </a>
              {resumeLink && (
                <a
                  className="resume-contact"
                  href={fileUrl(resumeLink, "download")}
                  download
                  onClick={showResume}
                >
                  <Download />
                  <span>Resume</span>
                  <b>View & Download PDF</b>
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <button
              className="brand footer-brand"
              onClick={() => scrollTo("home")}
            >
              <span className="brand-mark">&lt;/&gt;</span>
              <span className="brand-name">
                {profile.name.split(" ")[0]}
                <span>.</span>
              </span>
            </button>
            <p>
              {profile.role} · {profile.location}
            </p>
          </div>
          <div className="footer-center">
            <span>
              © {new Date().getFullYear()} {profile.name}
            </span>
            {/* <a className="admin-footer-link" href="/admin">
              Admin login
            </a> */}
            {offline && (
              <small className="muted-copy">
                Showing original portfolio; database unavailable.
              </small>
            )}
          </div>
          <div className="footer-social">
            <a href={profile.github} target="_blank" rel="noreferrer">
              <Github />
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              <Linkedin />
            </a>
            <a
              href={`https://wa.me/${phoneDigits}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle />
            </a>
          </div>
        </div>
      </footer>
      {viewer && (
        <DocumentViewer
          title={viewer.title}
          documents={viewer.documents}
          onClose={closeViewer}
        />
      )}
    </div>
  );
}
