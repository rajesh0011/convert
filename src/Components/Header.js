import React, { useEffect, useState } from 'react';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import { Link, NavLink } from 'react-router-dom';
import Logo from '../images/logo-convert.webp';
import tools from '../data/tools';
import { MoonIcon, SunIcon } from './common/Icons';

const THEME_KEY = 'convert:theme';

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved;
  } catch {
    /* ignore */
  }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <Navbar collapseOnSelect expand="lg" sticky="top" className={`app-navbar ${scrolled ? 'is-scrolled' : ''}`}>
      <Container>
        <Link to="/" className="navbar-brand">
          <img className="logo" src={Logo} alt="Convert – free online tools" />
        </Link>
        <div className="d-flex align-items-center gap-2 order-lg-last ms-2">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <Navbar.Toggle aria-controls="responsive-navbar-nav" />
        </div>
        <Navbar.Collapse id="responsive-navbar-nav">
          <Nav className="ms-auto align-items-lg-center">
            {tools.map((t) => (
              <Nav.Link as={NavLink} key={t.path} to={t.path} eventKey={t.path}>
                {t.name}
              </Nav.Link>
            ))}
          </Nav>
          <Nav className="ms-lg-3 align-items-lg-center">
            <Nav.Link
              href="https://wa.me/917900099842?text=Hi, I want to know more about this tool!"
              target="_blank"
              rel="noopener noreferrer"
            >
              Contact
            </Nav.Link>
            <Nav.Link href="tel:+917900099842" className="btn btn-warning call-btn">
              +91-7900099842
            </Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
