import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BannerImage from '../images/hero-img.png';
import tools from '../data/tools';
import Reveal from './common/Reveal';
import usePageTitle from '../hooks/usePageTitle';
import { ArrowRightIcon, GiftIcon, SearchIcon, ShieldIcon, ZapIcon } from './common/Icons';

const CATEGORIES = ['All', ...Array.from(new Set(tools.map((t) => t.category)))];

const FEATURES = [
  { icon: ShieldIcon, title: '100% private', text: 'Files are processed in your browser and never uploaded to any server.' },
  { icon: ZapIcon, title: 'Lightning fast', text: 'No upload or download wait – results appear in seconds, even offline.' },
  { icon: GiftIcon, title: 'Free forever', text: 'No sign-up, no watermarks, no limits on how often you use the tools.' },
];

const STEPS = [
  { n: 1, title: 'Pick a tool', text: 'Choose the converter you need from the list below.' },
  { n: 2, title: 'Drop your files', text: 'Drag & drop, browse or simply paste with Ctrl+V.' },
  { n: 3, title: 'Download', text: 'Tweak the options, convert and download instantly.' },
];

function Home() {
  usePageTitle('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter(
      (t) =>
        (category === 'All' || t.category === category) &&
        (!q || `${t.name} ${t.description} ${t.category}`.toLowerCase().includes(q))
    );
  }, [query, category]);

  const scrollToTools = (e) => {
    e.preventDefault();
    document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section id="hero" className="hero">
        <div className="container">
          <div className="row gy-4 align-items-center">
            <div className="col-lg-6 order-2 order-lg-1 text-start">
              <Reveal>
                <span className="hero-eyebrow">Free online tools · no sign-up</span>
                <h1>
                  Modern tools that <span className="text-gradient">save your time</span>
                </h1>
                <p className="hero-lead">
                  Compress images, convert formats, build PDFs & GIFs and transform text – right in your
                  browser, with complete privacy.
                </p>
                <div className="d-flex flex-wrap gap-3 mt-4">
                  <a href="#tools" onClick={scrollToTools} className="btn btn-warning btn-lg px-4 fw-semibold btn-get-started">
                    Get started <ArrowRightIcon size={18} />
                  </a>
                  <Link to="/imagescompressor" className="btn btn-outline-dark btn-lg px-4 btn-outline-theme">
                    Compress an image
                  </Link>
                </div>
                <div className="hero-stats">
                  <div><strong>{tools.length}</strong><span>free tools</span></div>
                  <div><strong>0</strong><span>uploads</span></div>
                  <div><strong>∞</strong><span>conversions</span></div>
                </div>
              </Reveal>
            </div>
            <div className="col-lg-6 order-1 order-lg-2 hero-img">
              <img src={BannerImage} className="img-fluid animated" alt="Illustration of file conversion" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-body-tertiary py-5 py-xl-8" id="tools">
        <div className="container">
          <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3 mb-4">
            <div className="text-start">
              <h2 className="display-6 fw-semibold mb-1">Tools</h2>
              <p className="text-body-secondary mb-0">Everything you need to convert files, all in one place.</p>
            </div>
            <div className="tools-filter">
              <div className="search-box">
                <SearchIcon size={16} />
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search tools…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search tools"
                />
              </div>
              <div className="chip-group" role="group" aria-label="Filter by category">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip ${category === c ? 'active' : ''}`}
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="row g-4">
            {filtered.map((t, i) => (
              <div className="col-md-6 col-lg-4" key={t.path}>
                <Reveal delay={i * 80} className="h-100">
                  <Link to={t.path} className="tool-card-link">
                    <div className="tool-tile">
                      <span className="tool-badge">{t.category}</span>
                      {t.icon ? (
                        <img src={t.icon} alt="" className="tool-icon" />
                      ) : (
                        <span className="tool-icon tool-icon-svg" aria-hidden="true">
                          <t.Icon size={44} />
                        </span>
                      )}
                      <h3 className="h5 mb-3">{t.name}</h3>
                      <p className="text-body-secondary mb-4">{t.description}</p>
                      <span className="tool-cta">
                        Open tool <ArrowRightIcon size={16} />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              </div>
            ))}
            {!filtered.length && (
              <div className="col-12 text-center py-5 text-body-secondary">
                No tools match “{query}”.{' '}
                <button
                  type="button"
                  className="btn btn-link p-0 align-baseline"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                  }}
                >
                  Show all tools
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="py-5 py-xl-8">
        <div className="container">
          <h2 className="display-6 fw-semibold mb-5">How it works</h2>
          <div className="row g-4">
            {STEPS.map((s, i) => (
              <div className="col-md-4" key={s.n}>
                <Reveal delay={i * 120} className="step">
                  <div className="step-number">{s.n}</div>
                  <h3 className="h5">{s.title}</h3>
                  <p className="text-body-secondary mb-0">{s.text}</p>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-5 py-xl-8 bg-body-tertiary">
        <div className="container">
          <h2 className="display-6 fw-semibold mb-5">Why Convert?</h2>
          <div className="row g-4">
            {FEATURES.map(({ icon: FeatureIcon, title, text }, i) => (
              <div className="col-md-4" key={title}>
                <Reveal delay={i * 120} className="feature">
                  <div className="feature-icon"><FeatureIcon size={26} /></div>
                  <h3 className="h5">{title}</h3>
                  <p className="text-body-secondary mb-0">{text}</p>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Home;
