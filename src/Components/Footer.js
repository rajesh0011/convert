import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../images/logo-convert.webp';
import { mainTools, otherTools } from '../data/tools';

function Footer() {
  return (
    <footer className="bg-dark footer" data-bs-theme="dark">
      <div className="footer-top py-8">
        <div className="container">
          <div className="row gy-5">
            <div className="col-lg-4">
              <div className="ab-footer">
                <img src={Logo} className="f-logo" alt="Convert" />
                <p className="ab-pro text-light mt-3 text-opacity-75">
                  Convert was born as a way to help developers, designers and students do more with
                  less, grow faster and convert better. All tools run directly in your browser – your
                  files are never uploaded.
                </p>
              </div>
            </div>
            <div className="col-lg-1" />
            <div className="col-6 col-lg-2">
              <h5 className="text-white footer-title-01">Tools</h5>
              <ul className="list-unstyled footer-link-01 m-0">
                {mainTools.map((t) => (
                  <li key={t.path}>
                    <Link className="text-white text-opacity-75" to={t.path}>
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <h5 className="text-white footer-title-01">Others</h5>
              <ul className="list-unstyled footer-link-01 m-0">
                {otherTools.map((t) => (
                  <li key={t.path}>
                    <Link className="text-white text-opacity-75" to={t.path}>
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-lg-3">
              <h5 className="text-white footer-title-01">Get in touch</h5>
              <ul className="list-unstyled footer-link-01 m-0">
                <li>
                  <a className="text-white text-opacity-75" href="tel:+917900099842">
                    Call : 7900099842
                  </a>
                </li>
                <li>
                  <a
                    className="text-white text-opacity-75"
                    href="https://wa.me/917900099842?text=Hi, I want to know more about this tool!"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Chat on WhatsApp
                  </a>
                </li>
                <li>
                  <span className="text-white text-opacity-75">Gurgaon, Haryana, India</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom small py-3 border-top border-white border-opacity-10">
        <div className="container">
          <p className="m-0 text-white text-opacity-75 text-center py-1">
            © {new Date().getFullYear()} Convert | All Rights Reserved. Developed and designed by{' '}
            <span className="text-reset fw-semibold">Rajesh Rathor</span>.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
