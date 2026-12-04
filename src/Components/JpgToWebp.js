import React, { useState } from 'react';
import FileDropzone from './common/FileDropzone';
import FileGrid from './common/FileGrid';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, TrashIcon } from './common/Icons';
import useFileList from '../hooks/useFileList';
import usePageTitle from '../hooks/usePageTitle';
import {
  baseName,
  convertImage,
  downloadBlob,
  downloadMany,
  extensionFor,
  formatBytes,
  savingsPercent,
} from '../utils/fileUtils';
import Icon from '../images/imgtowebp.png';

const ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg', '.jfif'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/bmp': ['.bmp'],
};
const MAX_FILES = 30;
const MAX_SIZE = 20 * 1024 * 1024;

const FORMATS = [
  { label: 'WebP', value: 'image/webp', lossy: true },
  { label: 'JPG', value: 'image/jpeg', lossy: true },
  { label: 'PNG', value: 'image/png', lossy: false },
];

const JpgToWebp = () => {
  usePageTitle('JPG / PNG to WebP Converter');
  const notify = useToast();
  const { items, add, remove, clear, update } = useFileList({ maxFiles: MAX_FILES });
  const [format, setFormat] = useState('image/webp');
  const [quality, setQuality] = useState(85);
  const [busy, setBusy] = useState(false);

  const current = FORMATS.find((f) => f.value === format);

  const handleFiles = (files) => {
    const { added, duplicates, overLimit } = add(files);
    if (duplicates) notify(`${duplicates} duplicate file(s) ignored.`, 'info');
    if (overLimit) notify(`Only ${MAX_FILES} images allowed at once.`, 'warning');
    if (added) notify(`${added} image(s) added.`);
  };

  const handleConvert = async () => {
    setBusy(true);
    let ok = 0;
    for (const item of items) {
      update(item.id, { status: 'processing', progress: null, result: null, error: null });
      try {
        // eslint-disable-next-line no-await-in-loop
        const { blob } = await convertImage(item.preview, { type: format, quality: quality / 100 });
        update(item.id, { status: 'done', result: { blob, type: format } });
        ok += 1;
      } catch (err) {
        update(item.id, { status: 'error', error: err.message });
      }
    }
    setBusy(false);
    if (ok) notify(`Converted ${ok} image(s) to ${current.label}.`);
    else notify('Nothing could be converted.', 'danger');
  };

  const fileNameFor = (item) => `${baseName(item.file.name)}.${extensionFor(item.result.type)}`;
  const handleDownload = (item) => downloadBlob(item.result.blob, fileNameFor(item));

  const done = items.filter((i) => i.result);
  const totalOriginal = done.reduce((s, i) => s + i.file.size, 0);
  const totalNew = done.reduce((s, i) => s + i.result.blob.size, 0);
  const saved = savingsPercent(totalOriginal, totalNew);

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="Image Format Converter"
        icon={Icon}
        subtitle="Convert JPG, PNG, GIF and BMP to WebP – or WebP back to JPG / PNG."
      />

      <div className="tool-card">
        <FileDropzone
          onFiles={handleFiles}
          accept={ACCEPT}
          maxSize={MAX_SIZE}
          compact={items.length > 0}
          label={items.length ? 'Add more images' : 'Drag & drop images to convert'}
          hint={`JPG, PNG, WebP, GIF, BMP, JFIF · up to ${MAX_FILES} images · max ${formatBytes(MAX_SIZE)} each`}
        />

        {items.length > 0 && (
          <>
            <div className="tool-options">
              <div className="option">
                <span className="form-label d-block">Convert to</span>
                <div className="btn-group w-100" role="group" aria-label="Output format">
                  {FORMATS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      className={`btn ${format === f.value ? 'btn-dark' : 'btn-outline-secondary'}`}
                      onClick={() => setFormat(f.value)}
                      disabled={busy}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="option">
                <label htmlFor="quality" className="form-label d-flex justify-content-between">
                  <span>Quality</span>
                  <strong>{current.lossy ? `${quality}%` : 'Lossless'}</strong>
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
                  disabled={busy || !current.lossy}
                />
                {format === 'image/jpeg' && (
                  <div className="form-text">Transparent areas become white in JPG.</div>
                )}
              </div>
            </div>

            <div className="tool-toolbar">
              <span className="text-body-secondary small">{items.length} image(s) selected</span>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={clear} disabled={busy}>
                  <TrashIcon size={16} /> Clear all
                </button>
                <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={handleConvert} disabled={busy}>
                  {busy ? 'Converting…' : `Convert to ${current.label}`}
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
            <div className="result-big">{saved > 0 ? `-${saved}%` : `${done.length} ready`}</div>
            <div className="small">
              {formatBytes(totalOriginal)} → {formatBytes(totalNew)}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-dark btn-lg d-inline-flex align-items-center gap-2"
            onClick={() => downloadMany(done.map((i) => ({ blob: i.result.blob, filename: fileNameFor(i) })))}
          >
            <DownloadIcon /> Download all ({done.length})
          </button>
        </div>
      )}
    </div>
  );
};

export default JpgToWebp;
