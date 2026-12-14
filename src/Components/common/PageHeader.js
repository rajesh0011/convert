import React from 'react';
import { ShieldIcon } from './Icons';

const PageHeader = ({ title, subtitle, icon, privacy = true }) => (
  <div className="page-header text-center">
    {icon && <img src={icon} alt="" className="page-header-icon" />}
    <h1 className="page-title">
      {title} <span className="brand-text">by convert</span>
    </h1>
    {subtitle && <p className="page-subtitle">{subtitle}</p>}
    {privacy && (
      <span className="privacy-pill">
        <ShieldIcon size={14} /> 100% private – files never leave your device
      </span>
    )}
  </div>
);

export default PageHeader;
