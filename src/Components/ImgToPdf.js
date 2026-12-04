import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import FileDropzone from './common/FileDropzone';
import FileGrid from './common/FileGrid';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, TrashIcon } from './common/Icons';
import useFileList from '../hooks/useFileList';
import usePageTitle from '../hooks/usePageTitle';
import { downloadBlob, formatBytes, loadImage } from '../utils/fileUtils';
import Icon from '../images/JPG_to_PDF_icon.png';

const ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg', '.jfif'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/bmp': ['.bmp'],
};
const MAX_FILES = 50;
const MAX_SIZE = 20 * 1024 * 1024;

// Sizes in PostScript points (1/72 inch).
const PAGE_SIZES = {
  a4: { label: 'A4', w: 595.28, h: 841.89 },
  letter: { label: 'US Letter', w: 612, h: 792 },
  fit: { label: 'Same as image', w: null, h: null },
};
const MARGINS = { none: 0, small: 18, large: 40 };
const QUALITY = {
  high: { label: 'High', q: 0.92, max: 3000 },
  medium: { label: 'Medium', q: 0.8, max: 2000 },
  small: { label: 'Small file', q: 0.6, max: 1400 },
};

/** Re-encodes any image as JPEG (white background) and limits its resolution. */
const prepareImage = async (src, { q, max }) => {
  const img = await loadImage(src);
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    data: canvas.toDataURL('image/jpeg', q),
    width: img.naturalWidth,
    height: img.naturalHeight,
  };
};

const ImgToPdf = () => {
  usePageTitle('Image to PDF Converter');
  const notify = useToast();
  const { items, add, remove, clear, move } = useFileList({ maxFiles: MAX_FILES });
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('auto');
  const [margin, setMargin] = useState('small');
  const [quality, setQuality] = useState('high');
  const [fileName, setFileName] = useState('converted');
  const [progress, setProgress] = useState(null);
  const [pdf, setPdf] = useState(null);

  const busy = progress !== null;

  const handleFiles = (files) => {
    const { added, duplicates, overLimit } = add(files);
    if (duplicates) notify(`${duplicates} duplicate file(s) ignored.`, 'info');
    if (overLimit) notify(`Only ${MAX_FILES} images allowed at once.`, 'warning');
    if (added) {
      notify(`${added} image(s) added – drag the cards to change page order.`);
      setPdf(null);
    }
  };

  const handleConvert = async () => {
    if (!items.length) return;
    setProgress(0);
    setPdf(null);
    try {
      let doc = null;
      for (let i = 0; i < items.length; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const img = await prepareImage(items[i].preview, QUALITY[quality]);
        const landscapeImg = img.width > img.height;

        let pageW;
        let pageH;
        if (pageSize === 'fit') {
          pageW = img.width * 0.75; // px → pt
          pageH = img.height * 0.75;
        } else {
          const { w, h } = PAGE_SIZES[pageSize];
          const landscape = orientation === 'landscape' || (orientation === 'auto' && landscapeImg);
          pageW = landscape ? h : w;
          pageH = landscape ? w : h;
        }
        const pageOrientation = pageW > pageH ? 'l' : 'p';

        if (!doc) {
          doc = new jsPDF({ unit: 'pt', format: [pageW, pageH], orientation: pageOrientation, compress: true });
        } else {
          doc.addPage([pageW, pageH], pageOrientation);
        }

        // Fit the image inside the printable area, keep aspect ratio and center it.
        const m = pageSize === 'fit' ? 0 : MARGINS[margin];
        const boxW = pageW - m * 2;
        const boxH = pageH - m * 2;
        const ratio = Math.min(boxW / img.width, boxH / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        doc.addImage(img.data, 'JPEG', (pageW - drawW) / 2, (pageH - drawH) / 2, drawW, drawH, undefined, 'FAST');

        setProgress(Math.round(((i + 1) / items.length) * 100));
      }
      const blob = doc.output('blob');
      const name = `${(fileName || 'converted').replace(/[\\/:*?"<>|]+/g, '').trim() || 'converted'}.pdf`;
      setPdf({ blob, name, pages: items.length });
      downloadBlob(blob, name);
      notify(`PDF created with ${items.length} page(s).`);
    } catch (err) {
      notify(err.message || 'Could not create the PDF.', 'danger');
    } finally {
      setProgress(null);
    }
  };

  const handleClear = () => {
    clear();
    setPdf(null);
  };

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="Image to PDF"
        icon={Icon}
        subtitle="Combine JPG, PNG, WebP, GIF and BMP images into a single PDF document."
      />

      <div className="tool-card">
        <FileDropzone
          onFiles={handleFiles}
          accept={ACCEPT}
          maxSize={MAX_SIZE}
          compact={items.length > 0}
          label={items.length ? 'Add more pages' : 'Drag & drop images to make a PDF'}
          hint={`JPG, PNG, WebP, GIF, BMP · up to ${MAX_FILES} images · max ${formatBytes(MAX_SIZE)} each`}
        />

        {items.length > 0 && (
          <>
            <div className="tool-options">
              <div className="option">
                <label htmlFor="pageSize" className="form-label">Page size</label>
                <select id="pageSize" className="form-select" value={pageSize} onChange={(e) => setPageSize(e.target.value)} disabled={busy}>
                  {Object.entries(PAGE_SIZES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <span className="form-label d-block">Orientation</span>
                <div className="btn-group w-100" role="group" aria-label="Orientation">
                  {['auto', 'portrait', 'landscape'].map((o) => (
                    <button
                      key={o}
                      type="button"
                      className={`btn text-capitalize ${orientation === o ? 'btn-dark' : 'btn-outline-secondary'}`}
                      onClick={() => setOrientation(o)}
                      disabled={busy || pageSize === 'fit'}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </div>
              <div className="option">
                <label htmlFor="margin" className="form-label">Margin</label>
                <select id="margin" className="form-select" value={margin} onChange={(e) => setMargin(e.target.value)} disabled={busy || pageSize === 'fit'}>
                  <option value="none">No margin</option>
                  <option value="small">Small</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <div className="option">
                <label htmlFor="quality" className="form-label">Image quality</label>
                <select id="quality" className="form-select" value={quality} onChange={(e) => setQuality(e.target.value)} disabled={busy}>
                  {Object.entries(QUALITY).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <label htmlFor="fileName" className="form-label">File name</label>
                <div className="input-group">
                  <input id="fileName" className="form-control" value={fileName} onChange={(e) => setFileName(e.target.value)} disabled={busy} />
                  <span className="input-group-text">.pdf</span>
                </div>
              </div>
            </div>

            <div className="tool-toolbar">
              <span className="text-body-secondary small">
                {items.length} page(s) · drag cards or use arrows to reorder
              </span>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={handleClear} disabled={busy}>
                  <TrashIcon size={16} /> Clear all
                </button>
                <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={handleConvert} disabled={busy}>
                  {busy ? `Creating PDF… ${progress}%` : 'Convert to PDF'}
                </button>
              </div>
            </div>
            {busy && (
              <div className="progress mb-3" style={{ height: 6 }}>
                <div className="progress-bar progress-bar-striped progress-bar-animated bg-warning" style={{ width: `${progress}%` }} />
              </div>
            )}

            <FileGrid items={items} sortable onMove={move} onRemove={remove} disabled={busy} />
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
    </div>
  );
};

export default ImgToPdf;
