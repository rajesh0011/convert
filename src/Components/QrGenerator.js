import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { CopyIcon, DownloadIcon, XIcon } from './common/Icons';
import usePageTitle from '../hooks/usePageTitle';
import { canvasToBlob, downloadBlob, loadImage } from '../utils/fileUtils';

const TYPES = [
  { id: 'url', label: 'Link' },
  { id: 'text', label: 'Text' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' },
];

const ECC = [
  { id: 'L', label: 'Low (7%)' },
  { id: 'M', label: 'Medium (15%)' },
  { id: 'Q', label: 'Quartile (25%)' },
  { id: 'H', label: 'High (30%)' },
];

const escapeWifi = (s) => s.replace(/([\\;,:"])/g, '\\$1');

/** Turns the form values into the string encoded in the QR code. */
export const buildPayload = (type, v) => {
  switch (type) {
    case 'url': {
      const url = v.url.trim();
      if (!url) return '';
      return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
    }
    case 'text':
      return v.text;
    case 'wifi':
      if (!v.ssid.trim()) return '';
      return `WIFI:T:${v.encryption};S:${escapeWifi(v.ssid)};${
        v.encryption !== 'nopass' ? `P:${escapeWifi(v.password)};` : ''
      }${v.hidden ? 'H:true;' : ''};`;
    case 'email': {
      if (!v.email.trim()) return '';
      const params = new URLSearchParams();
      if (v.subject) params.set('subject', v.subject);
      if (v.body) params.set('body', v.body);
      const q = params.toString().replace(/\+/g, '%20');
      return `mailto:${v.email.trim()}${q ? `?${q}` : ''}`;
    }
    case 'phone':
      return v.phone.trim() ? `tel:${v.phone.replace(/[^\d+]/g, '')}` : '';
    default:
      return '';
  }
};

const isValidUrl = (s) => {
  try {
    const u = new URL(s);
    return Boolean(u.hostname && u.hostname.includes('.'));
  } catch {
    return false;
  }
};

const QrGenerator = () => {
  usePageTitle('QR Code Generator');
  const notify = useToast();
  const canvasRef = useRef(null);
  const [type, setType] = useState('url');
  const [values, setValues] = useState({
    url: '',
    text: '',
    ssid: '',
    password: '',
    encryption: 'WPA',
    hidden: false,
    email: '',
    subject: '',
    body: '',
    phone: '',
  });
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(2);
  const [dark, setDark] = useState('#111111');
  const [light, setLight] = useState('#ffffff');
  const [ecc, setEcc] = useState('M');
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState('');

  const payload = useMemo(() => buildPayload(type, values), [type, values]);
  const urlInvalid = type === 'url' && payload && !isValidUrl(payload);

  const set = (key) => (e) =>
    setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  // Re-draw the QR code live whenever anything changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return undefined;
    let cancelled = false;
    const id = setTimeout(async () => {
      try {
        await QRCode.toCanvas(canvas, payload, {
          width: size,
          margin,
          errorCorrectionLevel: logo ? 'H' : ecc,
          color: { dark, light },
        });
        if (logo && !cancelled) {
          const img = await loadImage(logo);
          const ctx = canvas.getContext('2d');
          const box = canvas.width * 0.22;
          const x = (canvas.width - box) / 2;
          const pad = box * 0.12;
          ctx.fillStyle = light;
          ctx.fillRect(x - pad, x - pad, box + pad * 2, box + pad * 2);
          const ratio = Math.min(box / img.naturalWidth, box / img.naturalHeight);
          const w = img.naturalWidth * ratio;
          const h = img.naturalHeight * ratio;
          ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        }
        if (!cancelled) setError('');
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not create QR code – the content may be too long.');
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [payload, size, margin, dark, light, ecc, logo]);

  useEffect(() => () => logo && URL.revokeObjectURL(logo), [logo]);

  const handleLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file for the logo.', 'warning');
      return;
    }
    setLogo(URL.createObjectURL(file));
    notify('Logo added – error correction set to High so the code stays scannable.', 'info');
    e.target.value = '';
  };

  const downloadPng = async () => {
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, 'qr-code.png');
  };

  const downloadSvg = async () => {
    const svg = await QRCode.toString(payload, {
      type: 'svg',
      margin,
      errorCorrectionLevel: logo ? 'H' : ecc,
      color: { dark, light },
      width: size,
    });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
    if (logo) notify('SVG export does not include the logo – use PNG for that.', 'info');
  };

  const copyImage = async () => {
    try {
      const blob = await canvasToBlob(canvasRef.current, 'image/png');
      // eslint-disable-next-line no-undef
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      notify('QR code copied – paste it anywhere!');
    } catch {
      notify('Your browser does not allow copying images. Use Download instead.', 'warning');
    }
  };

  const contrastLow = dark.toLowerCase() === light.toLowerCase();

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="QR Code Generator"
        subtitle="Turn any link, text, Wi-Fi login, email or phone number into a QR code – live preview, custom colors and logo."
      />

      <div className="row g-4 text-start">
        <div className="col-lg-7">
          <div className="tool-card h-100">
            <div className="segmented mb-4" role="tablist" aria-label="QR content type">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={type === t.id}
                  className={`segmented-btn ${type === t.id ? 'active' : ''}`}
                  onClick={() => setType(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {type === 'url' && (
              <div className="mb-3">
                <label htmlFor="qr-url" className="form-label fw-medium">Website link</label>
                <input
                  id="qr-url"
                  type="url"
                  className={`form-control form-control-lg ${urlInvalid ? 'is-invalid' : ''}`}
                  placeholder="https://example.com"
                  value={values.url}
                  onChange={set('url')}
                  autoFocus
                />
                {urlInvalid && <div className="invalid-feedback">This doesn't look like a valid link.</div>}
              </div>
            )}
            {type === 'text' && (
              <div className="mb-3">
                <label htmlFor="qr-text" className="form-label fw-medium">Text</label>
                <textarea id="qr-text" className="form-control" rows="4" maxLength={1500} value={values.text} onChange={set('text')} placeholder="Any text…" />
                <div className="form-text text-end">{values.text.length}/1500</div>
              </div>
            )}
            {type === 'wifi' && (
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label htmlFor="qr-ssid" className="form-label fw-medium">Network name (SSID)</label>
                  <input id="qr-ssid" className="form-control" value={values.ssid} onChange={set('ssid')} />
                </div>
                <div className="col-md-6">
                  <label htmlFor="qr-enc" className="form-label fw-medium">Security</label>
                  <select id="qr-enc" className="form-select" value={values.encryption} onChange={set('encryption')}>
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None (open)</option>
                  </select>
                </div>
                {values.encryption !== 'nopass' && (
                  <div className="col-md-6">
                    <label htmlFor="qr-pass" className="form-label fw-medium">Password</label>
                    <input id="qr-pass" className="form-control" value={values.password} onChange={set('password')} />
                  </div>
                )}
                <div className="col-md-6 d-flex align-items-end">
                  <div className="form-check">
                    <input id="qr-hidden" type="checkbox" className="form-check-input" checked={values.hidden} onChange={set('hidden')} />
                    <label htmlFor="qr-hidden" className="form-check-label">Hidden network</label>
                  </div>
                </div>
              </div>
            )}
            {type === 'email' && (
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label htmlFor="qr-email" className="form-label fw-medium">Email address</label>
                  <input id="qr-email" type="email" className="form-control" value={values.email} onChange={set('email')} />
                </div>
                <div className="col-md-6">
                  <label htmlFor="qr-subject" className="form-label fw-medium">Subject</label>
                  <input id="qr-subject" className="form-control" value={values.subject} onChange={set('subject')} />
                </div>
                <div className="col-12">
                  <label htmlFor="qr-body" className="form-label fw-medium">Message</label>
                  <textarea id="qr-body" className="form-control" rows="3" value={values.body} onChange={set('body')} />
                </div>
              </div>
            )}
            {type === 'phone' && (
              <div className="mb-3">
                <label htmlFor="qr-phone" className="form-label fw-medium">Phone number</label>
                <input id="qr-phone" type="tel" className="form-control form-control-lg" placeholder="+91 98765 43210" value={values.phone} onChange={set('phone')} />
              </div>
            )}

            <div className="tool-options mt-4">
              <div className="option">
                <label htmlFor="qr-size" className="form-label d-flex justify-content-between">
                  <span>Size</span><strong>{size}px</strong>
                </label>
                <input id="qr-size" type="range" className="form-range" min="128" max="1024" step="32" value={size} onChange={(e) => setSize(Number(e.target.value))} />
              </div>
              <div className="option">
                <label htmlFor="qr-margin" className="form-label d-flex justify-content-between">
                  <span>Quiet zone</span><strong>{margin}</strong>
                </label>
                <input id="qr-margin" type="range" className="form-range" min="0" max="8" value={margin} onChange={(e) => setMargin(Number(e.target.value))} />
              </div>
              <div className="option">
                <span className="form-label d-block">Colors</span>
                <div className="d-flex gap-2">
                  <input type="color" className="form-control form-control-color flex-fill" value={dark} onChange={(e) => setDark(e.target.value)} aria-label="Foreground color" title="Foreground" />
                  <input type="color" className="form-control form-control-color flex-fill" value={light} onChange={(e) => setLight(e.target.value)} aria-label="Background color" title="Background" />
                </div>
              </div>
              <div className="option">
                <label htmlFor="qr-ecc" className="form-label">Error correction</label>
                <select id="qr-ecc" className="form-select" value={logo ? 'H' : ecc} onChange={(e) => setEcc(e.target.value)} disabled={Boolean(logo)}>
                  {ECC.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <span className="form-label d-block">Center logo (optional)</span>
                {logo ? (
                  <div className="d-flex align-items-center gap-2">
                    <img src={logo} alt="Logo" className="qr-logo-thumb" />
                    <button type="button" className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1" onClick={() => setLogo(null)}>
                      <XIcon size={14} /> Remove
                    </button>
                  </div>
                ) : (
                  <input type="file" accept="image/*" className="form-control" onChange={handleLogo} aria-label="Upload logo" />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="tool-card qr-preview-card h-100 text-center">
            <h2 className="h6 text-uppercase text-body-secondary mb-3">Live preview</h2>
            <div className={`qr-preview ${payload ? 'has-code' : ''}`}>
              <canvas ref={canvasRef} className={payload && !error ? '' : 'd-none'} aria-label="QR code preview" />
              {!payload && <p className="text-body-secondary px-4">Start typing and your QR code will appear here instantly.</p>}
              {payload && error && <p className="text-danger px-4">{error}</p>}
            </div>
            {contrastLow && <p className="small text-danger mt-2">Foreground and background are the same – the code won't scan.</p>}
            <div className="d-grid gap-2 mt-4">
              <button type="button" className="btn btn-warning btn-lg fw-semibold d-inline-flex align-items-center justify-content-center gap-2" onClick={downloadPng} disabled={!payload || !!error}>
                <DownloadIcon /> Download PNG
              </button>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-secondary flex-fill" onClick={downloadSvg} disabled={!payload || !!error}>
                  SVG
                </button>
                <button type="button" className="btn btn-outline-secondary flex-fill d-inline-flex align-items-center justify-content-center gap-1" onClick={copyImage} disabled={!payload || !!error}>
                  <CopyIcon size={15} /> Copy
                </button>
              </div>
            </div>
            {payload && (
              <p className="small text-body-secondary mt-3 mb-0 text-break qr-payload" title={payload}>
                Encodes: <code>{payload.length > 90 ? `${payload.slice(0, 90)}…` : payload}</code>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QrGenerator;
