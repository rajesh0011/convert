import React, { useEffect, useRef, useState } from 'react';
import Spinner from 'react-bootstrap/Spinner';
import FileDropzone from './common/FileDropzone';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, XIcon } from './common/Icons';
import usePageTitle from '../hooks/usePageTitle';
import { baseName, downloadBlob, formatBytes } from '../utils/fileUtils';
import { buildDocx, extractText, loadPdf } from '../utils/pdfToWord';
import Icon from '../images/JPG_to_PDF_icon.png';

const ACCEPT = { 'application/pdf': ['.pdf'] };
const MAX_SIZE = 50 * 1024 * 1024;

const MODES = [
  {
    id: 'text',
    title: 'Editable text',
    text: 'Headings & paragraphs you can edit in Word. Layout is simplified.',
  },
  {
    id: 'images',
    title: 'Exact look',
    text: 'Each page placed as a picture. Looks identical, but text is not editable. Best for scanned PDFs.',
  },
];

const PdfToDoc = () => {
  usePageTitle('PDF to Word Converter');
  const notify = useToast();
  const [file, setFile] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [textPages, setTextPages] = useState([]);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('text');
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const thumbRef = useRef(null);

  const wordCount = textPages.flat().reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0);
  const scanned = pdf && wordCount < pdf.numPages * 5;

  useEffect(() => () => pdf && pdf.destroy(), [pdf]);

  const open = async (f, pwd) => {
    setLoading(true);
    try {
      const doc = await loadPdf(f, pwd);
      setNeedsPassword(false);
      setPdf(doc);
      const pages = await extractText(doc);
      setTextPages(pages);
      const words = pages.flat().reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0);
      if (words < doc.numPages * 5) {
        setMode('images');
        notify('Little or no text found – looks like a scanned PDF, switched to “Exact look”.', 'info');
      } else {
        notify(`Loaded ${doc.numPages} page(s).`);
      }
    } catch (err) {
      if (err?.name === 'PasswordException') {
        setNeedsPassword(true);
        if (pwd) notify('Incorrect password, try again.', 'danger');
      } else {
        setFile(null);
        notify('This file could not be opened as a PDF.', 'danger');
      }
    } finally {
      setLoading(false);
    }
  };

  // Draw a thumbnail of page 1.
  useEffect(() => {
    if (!pdf || !thumbRef.current) return undefined;
    let task;
    let cancelled = false;
    pdf.getPage(1).then((page) => {
      if (cancelled || !thumbRef.current) return;
      const viewport = page.getViewport({ scale: 1 });
      const scale = 160 / viewport.width;
      const vp = page.getViewport({ scale });
      const canvas = thumbRef.current;
      canvas.width = vp.width;
      canvas.height = vp.height;
      task = page.render({ canvasContext: canvas.getContext('2d'), viewport: vp });
      task.promise.catch(() => {});
    });
    return () => {
      cancelled = true;
      if (task) task.cancel();
    };
  }, [pdf]);

  const handleFiles = (files) => {
    const f = files[0];
    if (!f) return;
    if (files.length > 1) notify('One PDF at a time – using the first file.', 'info');
    reset();
    setFile(f);
    open(f);
  };

  const reset = () => {
    setFile(null);
    setPdf(null);
    setTextPages([]);
    setResult(null);
    setNeedsPassword(false);
    setPassword('');
    setMode('text');
  };

  const convert = async () => {
    setProgress(0);
    setResult(null);
    try {
      const blob = await buildDocx(pdf, { mode, textPages, onProgress: (p) => setProgress(Math.round(p * 100)) });
      const name = `${baseName(file.name)}.docx`;
      setResult({ blob, name });
      downloadBlob(blob, name);
      notify('Word document downloaded!');
    } catch (err) {
      notify(err.message || 'Conversion failed.', 'danger');
    } finally {
      setProgress(null);
    }
  };

  const downloadTxt = () => {
    const text = textPages.map((blocks) => blocks.map((b) => b.text).join('\n\n')).join('\n\n\f\n\n');
    downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${baseName(file.name)}.txt`);
  };

  const busy = progress !== null;
  const previewText = textPages
    .slice(0, 3)
    .map((blocks) => blocks.map((b) => b.text).join('\n\n'))
    .join('\n\n— page break —\n\n')
    .slice(0, 3000);

  return (
    <div className="container py-5 tool-page">
      <PageHeader title="PDF to Word" icon={Icon} subtitle="Convert PDF files into editable Word documents (.docx) – fully in your browser." />

      <div className="tool-card">
        {!file && (
          <FileDropzone
            onFiles={handleFiles}
            accept={ACCEPT}
            maxSize={MAX_SIZE}
            enablePaste={false}
            label="Drag & drop a PDF file"
            hint={`.pdf · max ${formatBytes(MAX_SIZE)}`}
          />
        )}

        {loading && (
          <div className="py-5">
            <Spinner animation="border" variant="warning" />
            <p className="mt-3 text-body-secondary">Reading PDF…</p>
          </div>
        )}

        {file && needsPassword && !loading && (
          <form
            className="password-box"
            onSubmit={(e) => {
              e.preventDefault();
              open(file, password);
            }}
          >
            <p className="fw-medium mb-2">🔒 This PDF is password protected</p>
            <div className="input-group">
              <input type="password" className="form-control" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
              <button type="submit" className="btn btn-warning" disabled={!password}>Unlock</button>
            </div>
            <button type="button" className="btn btn-link mt-2" onClick={reset}>Choose another file</button>
          </form>
        )}

        {file && pdf && !loading && (
          <>
            <div className="file-banner">
              <canvas ref={thumbRef} className="pdf-thumb" aria-label="First page preview" />
              <div className="flex-grow-1 min-w-0 text-start">
                <div className="fw-medium text-truncate">{file.name}</div>
                <div className="small text-body-secondary">
                  {formatBytes(file.size)} · {pdf.numPages} page(s) · {wordCount.toLocaleString()} words found
                </div>
                {scanned && <span className="badge text-bg-info mt-2">Scanned / image-only PDF</span>}
              </div>
              <button type="button" className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 align-self-start" onClick={reset} disabled={busy}>
                <XIcon size={14} /> Change file
              </button>
            </div>

            <div className="mode-cards" role="radiogroup" aria-label="Conversion mode">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  className={`mode-card ${mode === m.id ? 'active' : ''}`}
                  onClick={() => setMode(m.id)}
                  disabled={busy || (m.id === 'text' && scanned)}
                >
                  <span className="mode-radio" />
                  <span>
                    <strong className="d-block">{m.title}</strong>
                    <span className="small text-body-secondary">{m.text}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="tool-toolbar">
              <button type="button" className="btn btn-outline-secondary" onClick={downloadTxt} disabled={busy || scanned}>
                Download as .txt
              </button>
              <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={convert} disabled={busy}>
                {busy ? `Converting… ${progress}%` : (<><DownloadIcon size={16} /> Convert to Word</>)}
              </button>
            </div>
            {busy && (
              <div className="progress mb-3" style={{ height: 6 }}>
                <div className="progress-bar progress-bar-striped progress-bar-animated bg-warning" style={{ width: `${progress}%` }} />
              </div>
            )}

            {mode === 'text' && previewText && (
              <details className="text-preview" open>
                <summary>Text preview (first pages)</summary>
                <pre>{previewText}</pre>
              </details>
            )}
          </>
        )}
      </div>

      {result && (
        <div className="result-banner">
          <div>
            <div className="result-big">Word file ready</div>
            <div className="small">{result.name} · {formatBytes(result.blob.size)}</div>
          </div>
          <button type="button" className="btn btn-dark btn-lg d-inline-flex align-items-center gap-2" onClick={() => downloadBlob(result.blob, result.name)}>
            <DownloadIcon /> Download again
          </button>
        </div>
      )}

      <p className="small text-body-secondary mt-4">
        Text extraction works best with PDFs created from Word or other editors. Scanned documents don't contain real text, so use “Exact look” (OCR is not included).
      </p>
    </div>
  );
};

export default PdfToDoc;
