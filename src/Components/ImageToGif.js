import React, { useState } from 'react';
import gifshot from 'gifshot';
import FileDropzone from './common/FileDropzone';
import FileGrid from './common/FileGrid';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { DownloadIcon, TrashIcon } from './common/Icons';
import useFileList from '../hooks/useFileList';
import usePageTitle from '../hooks/usePageTitle';
import { downloadBlob, formatBytes, loadImage } from '../utils/fileUtils';
import Icon from '../images/Image-to-GIF.webp';

const ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg', '.jfif'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/bmp': ['.bmp'],
};
const MAX_FILES = 30;
const MAX_SIZE = 10 * 1024 * 1024;
const WIDTHS = [240, 360, 480, 640, 800];
const QUALITY = { high: 2, medium: 10, low: 20 }; // gifshot sampleInterval (lower = better)

/** Letterboxes an image onto a canvas so frames are not stretched. */
const fitFrame = async (src, width, height, background) => {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  const ratio = Math.min(width / img.naturalWidth, height / img.naturalHeight);
  const w = img.naturalWidth * ratio;
  const h = img.naturalHeight * ratio;
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
  return canvas.toDataURL('image/png');
};

const ImageToGif = () => {
  usePageTitle('Images to GIF Maker');
  const notify = useToast();
  const { items, add, remove, clear, move } = useFileList({ maxFiles: MAX_FILES });
  const [delay, setDelay] = useState(0.8);
  const [width, setWidth] = useState(480);
  const [shape, setShape] = useState('first');
  const [quality, setQuality] = useState('medium');
  const [background, setBackground] = useState('#ffffff');
  const [progress, setProgress] = useState(null);
  const [gif, setGif] = useState(null);

  const busy = progress !== null;

  const handleFiles = (files) => {
    const { added, duplicates, overLimit } = add(files);
    if (duplicates) notify(`${duplicates} duplicate file(s) ignored.`, 'info');
    if (overLimit) notify(`Only ${MAX_FILES} frames allowed.`, 'warning');
    if (added) notify(`${added} frame(s) added – drag the cards to change order.`);
  };

  const createGif = async () => {
    if (items.length < 2) {
      notify('Add at least 2 images to make an animation.', 'warning');
      return;
    }
    setProgress(0);
    setGif(null);
    try {
      let height = width;
      if (shape === 'first') {
        const first = await loadImage(items[0].preview);
        height = Math.round((width * first.naturalHeight) / first.naturalWidth);
      } else if (shape === 'wide') {
        height = Math.round((width * 9) / 16);
      }
      const frames = await Promise.all(items.map((i) => fitFrame(i.preview, width, height, background)));

      const obj = await new Promise((resolve) =>
        gifshot.createGIF(
          {
            images: frames,
            gifWidth: width,
            gifHeight: height,
            numFrames: frames.length,
            interval: delay,
            frameDuration: Math.max(1, Math.round(delay * 10)),
            sampleInterval: QUALITY[quality],
            numWorkers: 2,
            progressCallback: (p) => setProgress(Math.round(p * 100)),
          },
          resolve
        )
      );
      if (obj.error) throw new Error(obj.errorMsg || 'GIF creation failed');

      const blob = await (await fetch(obj.image)).blob();
      setGif({ url: obj.image, blob, width, height, frames: frames.length });
      notify('Your GIF is ready!');
    } catch (err) {
      notify(err.message || 'GIF creation failed', 'danger');
    } finally {
      setProgress(null);
    }
  };

  const handleClear = () => {
    clear();
    setGif(null);
  };

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="Images to GIF"
        icon={Icon}
        subtitle="Turn a series of JPG, PNG, WebP or BMP images into an animated GIF."
      />

      <div className="tool-card">
        <FileDropzone
          onFiles={handleFiles}
          accept={ACCEPT}
          maxSize={MAX_SIZE}
          compact={items.length > 0}
          label={items.length ? 'Add more frames' : 'Drag & drop images to animate'}
          hint={`Up to ${MAX_FILES} images · max ${formatBytes(MAX_SIZE)} each`}
        />

        {items.length > 0 && (
          <>
            <div className="tool-options">
              <div className="option">
                <label htmlFor="delay" className="form-label d-flex justify-content-between">
                  <span>Frame delay</span>
                  <strong>{delay.toFixed(1)}s</strong>
                </label>
                <input
                  id="delay"
                  type="range"
                  className="form-range"
                  min="0.1"
                  max="3"
                  step="0.1"
                  value={delay}
                  onChange={(e) => setDelay(Number(e.target.value))}
                  disabled={busy}
                />
                <div className="d-flex justify-content-between small text-body-secondary">
                  <span>Faster</span>
                  <span>Slower</span>
                </div>
              </div>
              <div className="option">
                <label htmlFor="width" className="form-label">Width</label>
                <select id="width" className="form-select" value={width} onChange={(e) => setWidth(Number(e.target.value))} disabled={busy}>
                  {WIDTHS.map((w) => (
                    <option key={w} value={w}>{w}px</option>
                  ))}
                </select>
              </div>
              <div className="option">
                <label htmlFor="shape" className="form-label">Aspect ratio</label>
                <select id="shape" className="form-select" value={shape} onChange={(e) => setShape(e.target.value)} disabled={busy}>
                  <option value="first">Match first image</option>
                  <option value="square">Square 1:1</option>
                  <option value="wide">Widescreen 16:9</option>
                </select>
              </div>
              <div className="option">
                <label htmlFor="gifQuality" className="form-label">Quality</label>
                <select id="gifQuality" className="form-select" value={quality} onChange={(e) => setQuality(e.target.value)} disabled={busy}>
                  <option value="high">High (slower)</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low (fastest)</option>
                </select>
              </div>
              <div className="option">
                <label htmlFor="bg" className="form-label">Background</label>
                <input id="bg" type="color" className="form-control form-control-color w-100" value={background} onChange={(e) => setBackground(e.target.value)} disabled={busy} />
              </div>
            </div>

            <div className="tool-toolbar">
              <span className="text-body-secondary small">{items.length} frame(s) · drag to reorder</span>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={handleClear} disabled={busy}>
                  <TrashIcon size={16} /> Clear all
                </button>
                <button type="button" className="btn btn-warning px-4 fw-semibold" onClick={createGif} disabled={busy}>
                  {busy ? `Creating GIF… ${progress}%` : 'Create GIF'}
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

      {gif && (
        <div className="tool-card mt-4 text-center gif-result">
          <h2 className="h4 mb-3">Your animated GIF</h2>
          <img src={gif.url} alt="Generated GIF" className="generated-gif" />
          <p className="small text-body-secondary mt-3 mb-3">
            {gif.width}×{gif.height}px · {gif.frames} frames · {formatBytes(gif.blob.size)}
          </p>
          <button type="button" className="btn btn-warning btn-lg d-inline-flex align-items-center gap-2" onClick={() => downloadBlob(gif.blob, 'animation.gif')}>
            <DownloadIcon /> Download GIF
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageToGif;
