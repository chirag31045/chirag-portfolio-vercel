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
  BriefcaseBusiness, Command, Search,
} from "lucide-react";

import { content as defaults } from "./data/defaults.js";
import { api } from "./api.js";
import { ShowcaseCard } from "./components/ShowcaseCard.jsx";
import DocumentViewer, { fileUrl } from "./components/DocumentViewer.jsx";
import {Popup,PopupHeader} from "./components/Popup.jsx";
import {PublicStudio,ChatAssistant,Articles,ContactInquiry} from './studio/PublicStudio.jsx';
import {styleVars,scopeCss,visibleSections,themeClasses} from './studio/appearance.js';
import {track} from './studio/engine.js';
import PublicNext,{Banner,WelcomePopup,CommandPalette,CustomPage,NextMetrics,useHeroTilt} from './next/PublicNext.jsx';
function PageSections({sections,children}) {
 const items=React.Children.toArray(children);
 return <main>{sections.map(s=>items.find(c=>c.props.id===s.id))}</main>;
}
function Brand({a,profile,onClick}){return <button className="brand" onClick={onClick} aria-label="Home"><span className="brand-mark">{a.logo?<img src={a.logo} alt=""/>:a.logoText||'CK'}</span><span className="brand-name">{a.brand||profile.name}<span>.</span></span></button>;}


function SectionTitle({ number, eyebrow, title }) {
  return (
    <div className="section-title">
      <span>
        {eyebrow}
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
    () => localStorage.getItem("chirag-public-theme") !== "light",
  );
  const [menu, setMenu] = useState(false);
  const [commandOpen,setCommandOpen]=useState(false);
  useEffect(()=>{if(!menu)return;const resize=()=>{if(window.innerWidth>1024)setMenu(false)};window.addEventListener("resize",resize);return()=>window.removeEventListener("resize",resize)},[menu]);
  const [viewer, setViewer] = useState(null);
  const closeViewer = useCallback(() => setViewer(null), []);
  const [data, setData] = useState(defaults);
  const [offline, setOffline] = useState(false);
  const [loaded,setLoaded]=useState(false);
  const preview=new URLSearchParams(location.search).has('studioPreview')&&window.parent!==window;
  useEffect(()=>{
    if(!preview)return;
    const handler=e=>{if(e.origin===location.origin&&e.source===window.parent&&e.data?.type==='PORTFOLIO_PREVIEW'){setData({...defaults,...e.data.data});setOffline(false);setLoaded(true)}};
    window.addEventListener('message',handler);
    window.parent.postMessage({type:'PORTFOLIO_READY'},location.origin);
    return()=>window.removeEventListener('message',handler);
  },[preview]);
  useEffect(() => {
    if(preview)return;
    let alive = true;
    api("/portfolio")
      .then((value) => {
        if (alive) {
          setData({ ...defaults, ...value });
          setOffline(false);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (alive) {setOffline(true);setLoaded(true);}
      });
    return () => {
      alive = false;
    };
  }, [preview]);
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
    contact, appearance: a, seo,
  } = data;
  const sections=visibleSections(data);
  const hasSection=id=>sections.some(s=>s.id===id);
  const advanced=data.advanced;
  useHeroTilt(!!(loaded&&advanced.features.hero3d&&a.animation),advanced.animation);
  useEffect(()=>{
    const mode=a.mode, preference=preview?null:localStorage.getItem('chirag-public-theme-'+a.theme+'-'+a.mode);
    setDark(preference&&a.themeToggle?preference==='dark':mode==='system'?window.matchMedia('(prefers-color-scheme: dark)').matches:mode==='dark');
  },[a.mode,a.theme,a.themeToggle,preview]);
  useEffect(()=>{
    if(loaded&&!offline&&!preview&&!sessionStorage.getItem('chirag-visit')){track(data,'visit');sessionStorage.setItem('chirag-visit','1')}
  },[loaded,offline,preview]);
  useEffect(()=>{
    document.title=seo.title||profile.name+' | '+profile.role;
    function meta(key,value,property=false){let el=document.head.querySelector('meta['+(property?'property':'name')+'="'+key+'"]');if(!el){el=document.createElement('meta');el.setAttribute(property?'property':'name',key);document.head.appendChild(el)}el.content=value||''}
    meta('description',seo.description||hero.copy);meta('keywords',seo.keywords);meta('og:title',seo.title||profile.name,true);meta('og:description',seo.description||hero.copy,true);meta('og:image',seo.image||a.photo,true);
    let icon=document.querySelector('link[rel="icon"]');if(!icon){icon=document.createElement('link');icon.rel='icon';document.head.appendChild(icon)}icon.href=a.favicon||a.logo||'/favicon.svg';
  },[seo,a.favicon,a.logo,a.photo,profile.name,profile.role,hero.copy]);
  const changeMode=()=>{setDark(!dark);if(!preview)localStorage.setItem('chirag-public-theme-'+a.theme+'-'+a.mode,!dark?'dark':'light')};
  const phoneDigits = profile.phone.replace(/[^0-9]/g, "");
  const resumeLink = offline ? null : resume?.file;
  const showResume = (event) => {
    event?.preventDefault();
    track(data,'resume');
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
  };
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
    document.documentElement.classList.toggle("dark", dark);

  }, [dark]);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenu(false);
  };

  const siteClass=`site ${themeClasses(a)} layout-${a.layout} ${dark?"studio-dark":"studio-light"} ${a.animation&&advanced.animation!=='none'?"":"no-motion"} next-header-${advanced.header.style} next-footer-${advanced.footer.style} next-motion-${advanced.animation}`;
  if(loaded&&!preview&&advanced.maintenance.enabled)return <div className={siteClass+' next-maintenance'} style={styleVars(a,dark)}><div><span className="brand-mark">{a.logoText||'CK'}</span><h1>{advanced.maintenance.title}</h1><p>{advanced.maintenance.message}</p><a className="next-button next-primary" href={`mailto:${profile.email}`}>Contact owner</a></div></div>;
  if(location.pathname.startsWith('/page/')&&!preview){const slug=location.pathname.split('/')[2];if(!loaded)return <div className={siteClass} style={styleVars(a,dark)}>Loading page…</div>;return <CustomPage page={advanced.pages.find(p=>p.slug===slug&&p.published)} data={data} siteClass={siteClass} style={styleVars(a,dark)}/>}
  return (
    <div className={siteClass} style={styleVars(a,dark)}>
      <NextMetrics data={data} loaded={loaded}/>
      <Banner data={data}/>
      <style>{scopeCss(a.customCss)}</style>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="nav">
        <Brand a={a} profile={profile} onClick={()=>scrollTo(sections[0]?.id)}/>
        {a.menu&&<nav className="nav-links">{sections.filter(s=>s.nav).map(s=><button key={s.id} onClick={()=>scrollTo(s.id)}><span>{s.label}</span></button>)}{advanced.header.customLinks.map((l,i)=><a className="next-nav-link" key={i} href={l.url}>{l.label}</a>)}</nav>}

        <div className="nav-actions">
          {a.themeToggle&&<button
            className="theme-toggle"
            onClick={changeMode}
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>}
          {advanced.header.showGithub&&<a
            className="nav-github"
            href={profile.github}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={18} />
          </a>}
          {hasSection("contact")&&<a
            className="hire-button"
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("contact");
            }}
          >
            {a.navButton}
            <ArrowUpRight size={14} />
          </a>}
          {advanced.header.showHR&&data.extras.hr&&hasSection("studio")&&<button className="nav-hr" onClick={()=>{scrollTo("studio");window.dispatchEvent(new Event("studio-recruiter"))}}>HR mode</button>}
          {advanced.features.command&&<button className="nav-hr next-command-button" aria-label="Open command palette" onClick={()=>setCommandOpen(true)}><Search size={16}/><span>⌘ K</span></button>}{a.menu&&<button className="mobile-menu" aria-label={menu?"Close navigation":"Open navigation"} aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>}
        </div>
      </header>
      {menu&&a.menu&&<Popup title="Portfolio navigation" variant="menu" onClose={()=>setMenu(false)}><PopupHeader title={a.brand||profile.name} subtitle="Navigate the portfolio" icon={Menu} onClose={()=>setMenu(false)}/><div className="popup-body popup-menu-links">{sections.filter(s=>s.nav).map(s=><button key={s.id} type="button" onClick={()=>{setMenu(false);requestAnimationFrame(()=>scrollTo(s.id))}}>{s.label}<ArrowUpRight size={17}/></button>)}{advanced.header.customLinks.map((l,i)=><a key={"custom-"+i} href={l.url} onClick={()=>setMenu(false)}>{l.label}<ArrowUpRight size={17}/></a>)}{advanced.header.showGithub&&profile.github&&<a href={profile.github} target="_blank" rel="noreferrer">GitHub<ArrowUpRight size={17}/></a>}{advanced.header.showHR&&data.extras.hr&&hasSection("studio")&&<button type="button" onClick={()=>{setMenu(false);requestAnimationFrame(()=>{scrollTo("studio");window.dispatchEvent(new Event("studio-recruiter"))})}}>HR mode<ArrowUpRight size={17}/></button>}{hasSection("contact")&&<button type="button" className="popup-menu-cta" onClick={()=>{setMenu(false);requestAnimationFrame(()=>scrollTo("contact"))}}>{a.navButton}<ArrowUpRight size={17}/></button>}</div></Popup>}

      <CommandPalette data={data} sections={sections} open={commandOpen} setOpen={setCommandOpen}/>
      <WelcomePopup data={data} loaded={loaded}/>
      <PageSections sections={sections}>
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
                {hasSection("contact")&&<button className="primary" onClick={() => scrollTo("contact")}>{a.heroButton} <ArrowUpRight size={18} /></button>}
                {resumeLink ? (
                  <a
                    className="secondary"
                    href={fileUrl(resumeLink, "preview")}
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
              {a.photo&&<img className="studio-hero-photo" src={a.photo} alt={profile.name}/>}
              <div className="studio-visual-label"><span className="studio-visual-dot"/> FULL STACK ENGINEERING</div>
              <div className="code-card">
                <div className="window-bar">
                  <span />
                  <span />
                  <span />
                  <label>{a.brand||profile.name}.dev</label>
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
              <ShowcaseCard key={p.id || p.title} item={p} onEngage={()=>track(data,"project")} />
            ))}
          </div>
          {!projects.length && (
            <p className="muted-copy">Projects coming soon.</p>
          )}
        </section>
        {templates.length > 0 && data.extras.marketplace && (
          <section id="templates" className="section container">
            <SectionTitle
              number="04"
              eyebrow="Ready to use"
              title="Website Templates"
            />
            <div className="project-grid">
              {templates.map((p) => (
                <ShowcaseCard key={p.id} item={p} template onEngage={()=>track(data,"template")} />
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

        <PublicStudio id="studio" data={data}/>
        <Articles id="blog" data={data}/>
        <section id="contact" className="contact container">
          <div className="contact-box">
            <div>
              <span className="kicker">
                LET'S CONNECT
              </span>
              <h2>
                {contact.title}
                <br />
                <em>{contact.emphasis}</em>
              </h2>
              <p>{contact.description}</p>
            </div>
            <div className="contact-links" onClick={()=>track(data,"contact")}>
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
                  href={fileUrl(resumeLink, "preview")}
                  onClick={showResume}
                >
                  <Download />
                  <span>Resume</span>
                  <b>View & Download PDF</b>
                </a>
              )}
            </div>
          </div>
          <ContactInquiry data={data}/>
        </section>
      </PageSections>
      <PublicNext data={data} loaded={loaded}/>

      {a.footer&&<footer className="footer">
        <div className="container footer-inner">
          <div>
            <Brand a={a} profile={profile} onClick={()=>scrollTo(sections[0]?.id)}/>
            <p>
              {profile.role} · {profile.location}
            </p>
          </div>
          <div className="footer-center">
            <span>
              {advanced.footer.text||a.footerText||("© "+new Date().getFullYear()+" "+profile.name)}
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
          <div className="next-footer-links">{advanced.footer.links.map((l,i)=><a key={i} href={l.url}>{l.label}</a>)}{advanced.features.clientPortal&&<a href="/client">Client portal</a>}<a href="/rss.xml">RSS</a></div>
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
      </footer>}
      <ChatAssistant data={data}/>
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
