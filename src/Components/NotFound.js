import React from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../hooks/usePageTitle';

const NotFound = () => {
  usePageTitle('Page not found');
  return (
    <section className="container py-5 text-center not-found">
      <div className="not-found-code">404</div>
      <h1 className="h3 mb-3">Oops! This page doesn't exist.</h1>
      <p className="text-body-secondary mb-4">
        The link may be broken or the page may have been moved.
      </p>
      <Link to="/" className="btn btn-warning btn-lg px-4">
        Back to all tools
      </Link>
    </section>
  );
};

export default NotFound;
