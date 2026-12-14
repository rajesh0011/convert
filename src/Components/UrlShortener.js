import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Spinner from 'react-bootstrap/Spinner';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { CopyIcon, DownloadIcon, TrashIcon } from './common/Icons';
import usePageTitle from '../hooks/usePageTitle';
import { downloadBlob } from '../utils/fileUtils';
import { ALIAS_PATTERN, PROVIDERS, isValidHttpUrl, normalizeUrl, shortenUrl } from '../utils/shortener';

const HISTORY_KEY = 'convert:short-links';

const readHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
};

const UrlShortener = () => {
  usePageTitle('URL Shortener');
  const notify = useToast();
  const [input, setInput] = useState('');
  const [alias, setAlias] = useState('');
  const [provider, setProvider] = useState('is.gd');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [qr, setQr] = useState('');
  const [history, setHistory] = useState(readHistory);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {
      /* ignore */
    }
  }, [history]);

  useEffect(() => {
    if (!result) {
      setQr('');
      return;
    }
    QRCode.toDataURL(result.short, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [result]);

  const normalized = normalizeUrl(input);
  const inputInvalid = input.trim() !== '' && !isValidHttpUrl(normalized);
  const aliasInvalid = alias !== '' && !ALIAS_PATTERN.test(alias);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidHttpUrl(normalized)) {
      setError('Please enter a valid link, e.g. https://example.com/page');
      return;
    }
    if (aliasInvalid) return;
    setLoading(true);
    try {
      const short = await shortenUrl(normalized, { provider, alias });
      const entry = { id: Date.now(), long: normalized, short, created: new Date().toISOString() };
      setResult(entry);
      setHistory((h) => [entry, ...h.filter((x) => x.short !== short)].slice(0, 20));
      notify('Short link created!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copy = async (entry) => {
    try {
      await navigator.clipboard.writeText(entry.short);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1500);
      notify('Copied to clipboard!');
    } catch {
      notify('Copy failed – select the link and press Ctrl+C.', 'warning');
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ url: result.short, title: 'Short link' });
      } catch {
        /* user cancelled */
      }
    } else {
      copy(result);
    }
  };

  const downloadQr = async () => {
    const blob = await (await fetch(qr)).blob();
    downloadBlob(blob, 'short-link-qr.png');
  };

  return (
    <div className="container py-5 tool-page">
      <PageHeader title="URL Shortener" subtitle="Turn long, messy links into short ones that are easy to share – with a QR code for every link." privacy={false} />

      <div className="tool-card text-start">
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="long-url" className="form-label fw-medium">Paste a long link</label>
          <div className="shorten-row">
            <input
              id="long-url"
              type="url"
              className={`form-control form-control-lg ${inputInvalid ? 'is-invalid' : ''}`}
              placeholder="https://www.example.com/a/very/long/link?with=parameters"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError('');
              }}
              autoFocus
            />
            <button type="submit" className="btn btn-warning btn-lg fw-semibold px-4" disabled={loading || !input.trim() || aliasInvalid}>
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" /> Shortening…
                </>
              ) : (
                'Shorten'
              )}
            </button>
          </div>
          {inputInvalid && <div className="small text-danger mt-1">This doesn't look like a valid web link.</div>}

          <button type="button" className="btn btn-link px-0 mt-2 text-decoration-none" onClick={() => setShowAdvanced((s) => !s)} aria-expanded={showAdvanced}>
            {showAdvanced ? '− Hide' : '+ Show'} options
          </button>
          {showAdvanced && (
            <div className="tool-options mt-2">
              <div className="option">
                <label htmlFor="alias" className="form-label">Custom alias (optional)</label>
                <div className="input-group">
                  <span className="input-group-text">{provider}/</span>
                  <input id="alias" className={`form-control ${aliasInvalid ? 'is-invalid' : ''}`} value={alias} onChange={(e) => setAlias(e.target.value.trim())} placeholder="my_link" />
                </div>
                <div className={`form-text ${aliasInvalid ? 'text-danger' : ''}`}>5–30 letters, numbers or underscores.</div>
              </div>
              <div className="option">
                <label htmlFor="provider" className="form-label">Service</label>
                <select id="provider" className="form-select" value={provider} onChange={(e) => setProvider(e.target.value)}>
                  {Object.keys(PROVIDERS).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <div className="form-text">v.gd shows a preview page before redirecting.</div>
              </div>
            </div>
          )}
        </form>

        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}

        {result && (
          <div className="short-result mt-4">
            <div className="flex-grow-1 min-w-0">
              <div className="small text-body-secondary">Your short link</div>
              <a href={result.short} target="_blank" rel="noopener noreferrer" className="short-link">
                {result.short}
              </a>
              <div className="small text-body-secondary text-truncate" title={result.long}>→ {result.long}</div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="btn btn-dark d-inline-flex align-items-center gap-1" onClick={() => copy(result)}>
                  <CopyIcon size={15} /> {copiedId === result.id ? 'Copied!' : 'Copy'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={share}>Share</button>
                {qr && (
                  <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center gap-1" onClick={downloadQr}>
                    <DownloadIcon size={15} /> QR code
                  </button>
                )}
              </div>
            </div>
            {qr && <img src={qr} alt="QR code for short link" className="short-qr" />}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="tool-card mt-4 text-start">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 mb-0">Recent links</h2>
            <button type="button" className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1" onClick={() => setHistory([])}>
              <TrashIcon size={14} /> Clear history
            </button>
          </div>
          <ul className="history-list">
            {history.map((h) => (
              <li key={h.id}>
                <div className="min-w-0 flex-grow-1">
                  <a href={h.short} target="_blank" rel="noopener noreferrer" className="fw-medium">{h.short}</a>
                  <div className="small text-body-secondary text-truncate" title={h.long}>{h.long}</div>
                </div>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => copy(h)}>
                  {copiedId === h.id ? 'Copied!' : 'Copy'}
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setHistory((list) => list.filter((x) => x.id !== h.id))} aria-label="Remove from history">
                  ×
                </button>
              </li>
            ))}
          </ul>
          <p className="small text-body-secondary mb-0 mt-2">History is stored only in this browser.</p>
        </div>
      )}

      <p className="small text-body-secondary mt-4">
        Links are shortened by the free <a href="https://is.gd" target="_blank" rel="noopener noreferrer">is.gd</a> service. Short links are public and permanent – don't shorten private URLs.
      </p>
    </div>
  );
};

export default UrlShortener;
