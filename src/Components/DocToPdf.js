import React, { useEffect, useRef, useState } from 'react';
import mammoth from 'mammoth';
import { jsPDF } from 'jspdf';
import Spinner from 'react-bootstrap/Spinner';
import FileDropzone from './common/FileDropzone';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, XIcon } from './common/Icons';
import usePageTitle from '../hooks/usePageTitle';
import { baseName, downloadBlob, formatBytes } from '../utils/fileUtils';
import Icon from '../images/JPG_to_PDF_icon.png';

const ACCEPT = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};
const MAX_SIZE = 25 * 1024 * 1024;

const PAGE = {
  a4: { label: 'A4', css: 'A4', widthPx: 794 },
  letter: { label: 'US Letter', css: 'letter', widthPx: 816 },
};
const MARGIN_PT = { small: 28, normal: 50, wide: 72 };

// Styles applied both to the preview and to the exported document.
const DOC_CSS = `
  .doc-render { font-family: Calibri, Carlito, "Segoe UI", Arial, sans-serif; font-size: 11pt; line-height: 1.45; color: #111; background: #fff; text-align: left; }
  .doc-render h1 { font-size: 20pt; margin: 0 0 10pt; }
  .doc-render h2 { font-size: 16pt; margin: 14pt 0 8pt; }
  .doc-render h3 { font-size: 13pt; margin: 12pt 0 6pt; }
  .doc-render p { margin: 0 0 8pt; }
  .doc-render img { max-width: 100%; height: auto; }
  .doc-render table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
  .doc-render td, .doc-render th { border: 1px solid #999; padding: 4pt 6pt; vertical-align: top; }
  .doc-render ul, .doc-render ol { margin: 0 0 8pt 18pt; padding: 0; }
  .doc-render a { color: #0b57d0; }
`;

const DocToPdf = () => {
  usePageTitle('Word to PDF Converter');
  const notify = useToast();
  const [file, setFile] = useState(null);
  const [html, setHtml] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pageSize, setPageSize] = useState('a4');
  const [margin, setMargin] = useState('normal');
  const [pdf, setPdf] = useState(null);
  const styleRef = useRef(null);

  // Inject document styles once.
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = DOC_CSS;
    document.head.appendChild(style);
    styleRef.current = style;
    return () => style.remove();
  }, []);

  const handleFiles = async (files) => {
    const f = files[0];
    if (!f) return;
    if (files.length > 1) notify('One document at a time – using the first file.', 'info');
    setFile(f);
    setHtml('');
    setPdf(null);
    setWarnings([]);
    setLoading(true);
    try {
      const arrayBuffer = await f.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      if (!result.value.trim()) throw new Error('This document appears to be empty.');
      setHtml(result.value);
      setWarnings(result.messages.filter((m) => m.type === 'warning').map((m) => m.message));
      notify('Document loaded – check the preview, then download your PDF.');
    } catch (err) {
      setFile(null);
      notify(
        err.message?.includes('zip') || err.message?.includes('central directory')
          ? 'This file is not a valid .docx document. Old .doc files must be saved as .docx first.'
          : err.message || 'Could not read this document.',
        'danger'
      );
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setHtml('');
    setPdf(null);
    setWarnings([]);
  };

  const exportPdf = async () => {
    setExporting(true);
    setPdf(null);
    const { css, widthPx } = PAGE[pageSize];
    const m = MARGIN_PT[margin];
    // Render an off-screen, always-light copy at real page width.
    const host = document.createElement('div');
    host.setAttribute('data-bs-theme', 'light');
    host.className = 'doc-render';
    const contentWidthPx = widthPx - Math.round((m * 2 * 96) / 72);
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${contentWidthPx}px;padding:0;`;
    host.innerHTML = html;
    document.body.appendChild(host);
    try {
      const doc = new jsPDF({ unit: 'pt', format: css === 'A4' ? 'a4' : 'letter', orientation: 'p', compress: true });
      const pageW = doc.internal.pageSize.getWidth();
      await new Promise((resolve, reject) => {
        try {
          doc.html(host, {
            callback: resolve,
            margin: [m, m, m, m],
            autoPaging: 'text',
            width: pageW - m * 2,
            windowWidth: contentWidthPx,
            html2canvas: { useCORS: true, backgroundColor: '#ffffff' },
          });
        } catch (e) {
          reject(e);
        }
      });
      const blob = doc.output('blob');
      const name = `${baseName(file.name)}.pdf`;
      setPdf({ blob, name, pages: doc.getNumberOfPages() });
      downloadBlob(blob, name);
      notify('PDF downloaded!');
    } catch (err) {
      notify(err.message || 'PDF export failed.', 'danger');
    } finally {
      host.remove();
      setExporting(false);
    }
  };

  // Browser print gives real, selectable text – a great alternative.
  const printPdf = () => {
    const win = window.open('', '_blank');
    if (!win) {
      notify('Pop-up blocked – allow pop-ups to use print.', 'warning');
      return;
    }
    const m = MARGIN_PT[margin];
    win.document.write(`<!doctype html><html><head><title>${baseName(file.name)}</title>
      <style>@page { size: ${PAGE[pageSize].css}; margin: ${m}pt; } body { margin: 0; } ${DOC_CSS}</style>
      </head><body><div class="doc-render">${html}</div></body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  };

  return (
    <div className="container py-5 tool-page">
      <PageHeader title="Word to PDF" icon={Icon} subtitle="Convert Word documents (.docx) to PDF right in your browser – preview before you download." />

      <div className="tool-card">
        {!file && (
          <FileDropzone
            onFiles={handleFiles}
            accept={ACCEPT}
            maxSize={MAX_SIZE}
            enablePaste={false}
            label="Drag & drop a Word document (.docx)"
            hint={`.docx only · max ${formatBytes(MAX_SIZE)} · old .doc files: open in Word and “Save as .docx” first`}
          />
        )}

        {loading && (
          <div className="py-5">
            <Spinner animation="border" variant="warning" />
            <p className="mt-3 text-body-secondary">Reading document…</p>
          </div>
        )}

        {file && html && (
          <>
            <div className="file-banner">
              <div className="file-banner-icon">DOCX</div>
              <div className="flex-grow-1 min-w-0 text-start">
                <div className="fw-medium text-truncate">{file.name}</div>
                <div className="small text-body-secondary">{formatBytes(file.size)}</div>
              </div>
              <button type="button" className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" onClick={reset} disabled={exporting}>
                <XIcon size={14} /> Change file
              </button>
            </div>

            <div className="tool-options">
              <div className="option">
                <label htmlFor="d2p-size" className="form-label">Page size</label>
                <select id="d2p-size" className="form-select" value={pageSize} onChange={(e) => setPageSize(e.target.value)} disabled={exporting}>
                  {Object.entries(PAGE).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <label htmlFor="d2p-margin" className="form-label">Margins</label>
                <select id="d2p-margin" className="form-select" value={margin} onChange={(e) => setMargin(e.target.value)} disabled={exporting}>
                  <option value="small">Narrow</option>
                  <option value="normal">Normal</option>
                  <option value="wide">Wide</option>
                </select>
              </div>
            </div>

            <div className="tool-toolbar">
              <span className="small text-body-secondary text-start">
                Tip: “Print → Save as PDF” keeps text selectable &amp; searchable.
              </span>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={printPdf} disabled={exporting}>
                  Print / Save as PDF
                </button>
                <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={exportPdf} disabled={exporting}>
                  {exporting ? (
                    <>
                      <Spinner animation="border" size="sm" /> Creating PDF…
                    </>
                  ) : (
                    <>
                      <DownloadIcon size={16} /> Download PDF
                    </>
                  )}
                </button>
              </div>
            </div>

            {warnings.length > 0 && (
              <details className="alert alert-warning text-start small py-2">
                <summary>{warnings.length} formatting item(s) could not be converted exactly</summary>
                <ul className="mb-0 mt-2">
                  {warnings.slice(0, 8).map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </details>
            )}

            <div className="doc-preview-wrap">
              <div className={`doc-page doc-page-${pageSize}`} style={{ padding: `${MARGIN_PT[margin] * (96 / 72)}px` }}>
                {/* mammoth generates its own clean HTML from the docx structure */}
                <div className="doc-render" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            </div>
          </>
        )}
      </div>

      {pdf && (
        <div className="result-banner">
          <div>
            <div className="result-big">PDF ready</div>
            <div className="small">
              {pdf.name} · {pdf.pages} page(s) · {formatBytes(pdf.blob.size)}
            </div>
          </div>
          <button type="button" className="btn btn-dark btn-lg d-inline-flex align-items-center gap-2" onClick={() => downloadBlob(pdf.blob, pdf.name)}>
            <DownloadIcon /> Download again
          </button>
        </div>
      )}

      <p className="small text-body-secondary mt-4">
        Conversion keeps headings, paragraphs, bold/italic, lists, tables, links and images. Complex layouts (text boxes, columns, headers/footers) may differ from Word.
      </p>
    </div>
  );
};

export default DocToPdf;
