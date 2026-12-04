import React, { useState } from 'react';
import imageCompression from 'browser-image-compression';
import FileDropzone from './common/FileDropzone';
import FileGrid from './common/FileGrid';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, TrashIcon } from './common/Icons';
import useFileList from '../hooks/useFileList';
import usePageTitle from '../hooks/usePageTitle';
import {
  baseName,
  downloadBlob,
  downloadMany,
  extensionFor,
  formatBytes,
  savingsPercent,
} from '../utils/fileUtils';
import Icon from '../images/images-compression.png';

const ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg', '.jfif'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/bmp': ['.bmp'],
};
const MAX_FILES = 50;
const MAX_SIZE = 50 * 1024 * 1024;

const RESIZE_OPTIONS = [
  { label: 'Keep original size', value: '' },
  { label: 'Max 3840px (4K)', value: '3840' },
  { label: 'Max 1920px (Full HD)', value: '1920' },
  { label: 'Max 1280px (HD)', value: '1280' },
  { label: 'Max 800px (web)', value: '800' },
];

const FORMAT_OPTIONS = [
  { label: 'Same as original', value: '' },
  { label: 'WebP (smallest)', value: 'image/webp' },
  { label: 'JPG', value: 'image/jpeg' },
];

const ImagesCompressor = () => {
  usePageTitle('Image Compressor');
  const notify = useToast();
  const { items, add, remove, clear, update } = useFileList({ maxFiles: MAX_FILES });
  const [quality, setQuality] = useState(75);
  const [maxDim, setMaxDim] = useState('');
  const [format, setFormat] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFiles = (files) => {
    const { added, duplicates, overLimit } = add(files);
    if (duplicates) notify(`${duplicates} duplicate file(s) ignored.`, 'info');
    if (overLimit) notify(`Only ${MAX_FILES} images allowed at once.`, 'warning');
    if (added) notify(`${added} image(s) added.`);
  };

  const handleCompress = async () => {
    setBusy(true);
    let ok = 0;
    for (const item of items) {
      update(item.id, { status: 'processing', progress: 0, result: null, error: null });
      try {
        // eslint-disable-next-line no-await-in-loop
        const out = await imageCompression(item.file, {
          initialQuality: quality / 100,
          maxWidthOrHeight: maxDim ? Number(maxDim) : undefined,
          fileType: format || undefined,
          useWebWorker: true,
          onProgress: (p) => update(item.id, { progress: Math.round(p) }),
        });
        // Never hand back a bigger file than the user gave us.
        const keepOriginal = out.size >= item.file.size && !format && !maxDim;
        const blob = keepOriginal ? item.file : out;
        update(item.id, { status: 'done', progress: 100, result: { blob, type: blob.type } });
        ok += 1;
      } catch (err) {
        update(item.id, { status: 'error', error: err.message || 'Compression failed' });
      }
    }
    setBusy(false);
    if (ok) notify(`Compressed ${ok} of ${items.length} image(s).`);
  };

  const fileNameFor = (item) =>
    `${baseName(item.file.name)}-compressed.${extensionFor(item.result.type || item.file.type)}`;

  const handleDownload = (item) => downloadBlob(item.result.blob, fileNameFor(item));

  const done = items.filter((i) => i.result);
  const totalOriginal = done.reduce((s, i) => s + i.file.size, 0);
  const totalCompressed = done.reduce((s, i) => s + i.result.blob.size, 0);

  const handleDownloadAll = () =>
    downloadMany(done.map((i) => ({ blob: i.result.blob, filename: fileNameFor(i) })));

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="Image Compressor"
        icon={Icon}
        subtitle="Shrink JPG, PNG, WebP and BMP images without visible quality loss."
      />

      <div className="tool-card">
        <FileDropzone
          onFiles={handleFiles}
          accept={ACCEPT}
          maxSize={MAX_SIZE}
          compact={items.length > 0}
          label={items.length ? 'Add more images' : 'Drag & drop images to compress'}
          hint={`JPG, PNG, WebP, BMP · up to ${MAX_FILES} images · max ${formatBytes(MAX_SIZE)} each`}
        />

        {items.length > 0 && (
          <>
            <div className="tool-options">
              <div className="option">
                <label htmlFor="quality" className="form-label d-flex justify-content-between">
                  <span>Quality</span>
                  <strong>{quality}%</strong>
                </label>
                <input
                  id="quality"
                  type="range"
                  className="form-range"
                  min="10"
                  max="100"
                  step="5"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  disabled={busy}
                />
                <div className="d-flex justify-content-between small text-body-secondary">
                  <span>Smaller file</span>
                  <span>Better quality</span>
                </div>
              </div>
              <div className="option">
                <label htmlFor="resize" className="form-label">Resize</label>
                <select
                  id="resize"
                  className="form-select"
                  value={maxDim}
                  onChange={(e) => setMaxDim(e.target.value)}
                  disabled={busy}
                >
                  {RESIZE_OPTIONS.map((o) => (
                    <option key={o.label} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <label htmlFor="format" className="form-label">Output format</label>
                <select
                  id="format"
                  className="form-select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  disabled={busy}
                >
                  {FORMAT_OPTIONS.map((o) => (
                    <option key={o.label} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <div className="form-text">PNG quality is lossless – pick WebP for big savings.</div>
              </div>
            </div>

            <div className="tool-toolbar">
              <span className="text-body-secondary small">
                {items.length} image(s) selected
              </span>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={clear} disabled={busy}>
                  <TrashIcon size={16} /> Clear all
                </button>
                <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={handleCompress} disabled={busy}>
                  {busy ? 'Compressing…' : `Compress ${items.length} image(s)`}
                </button>
              </div>
            </div>

            <FileGrid items={items} onRemove={remove} onDownload={handleDownload} showSavings disabled={busy} />
          </>
        )}
      </div>

      {done.length > 0 && !busy && (
        <div className="result-banner">
          <div>
            <div className="result-big">-{savingsPercent(totalOriginal, totalCompressed)}%</div>
            <div className="small">
              {formatBytes(totalOriginal)} → {formatBytes(totalCompressed)} · saved{' '}
              {formatBytes(Math.max(0, totalOriginal - totalCompressed))}
            </div>
          </div>
          <button type="button" className="btn btn-dark btn-lg d-inline-flex align-items-center gap-2" onClick={handleDownloadAll}>
            <DownloadIcon /> Download all ({done.length})
          </button>
        </div>
      )}
    </div>
  );
};

export default ImagesCompressor;
