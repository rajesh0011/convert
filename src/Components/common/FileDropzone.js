import React, { useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useToast } from './Toast';
import { UploadIcon } from './Icons';
import { formatBytes } from '../../utils/fileUtils';

/**
 * Reusable drag & drop area.
 * - animated drag-over / reject states
 * - friendly toast messages for rejected files
 * - optional Ctrl+V paste support for images
 */
const FileDropzone = ({
  onFiles,
  accept,
  maxSize,
  label = 'Drag & drop images here',
  hint,
  compact = false,
  enablePaste = true,
}) => {
  const notify = useToast();

  const onDrop = useCallback(
    (accepted, rejections) => {
      if (accepted.length) onFiles(accepted);
      if (rejections.length) {
        const tooBig = rejections.filter((r) => r.errors.some((e) => e.code === 'file-too-large'));
        const wrongType = rejections.filter((r) => r.errors.some((e) => e.code === 'file-invalid-type'));
        if (tooBig.length) {
          notify(`${tooBig.length} file(s) skipped – larger than ${formatBytes(maxSize)}.`, 'warning');
        }
        if (wrongType.length) {
          notify(`${wrongType.length} file(s) skipped – unsupported format.`, 'warning');
        }
      }
    },
    [onFiles, notify, maxSize]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: true,
  });

  // Paste images straight from the clipboard (screenshots etc.).
  useEffect(() => {
    if (!enablePaste) return undefined;
    const handlePaste = (e) => {
      const target = e.target;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
      const files = Array.from(e.clipboardData?.files || []).filter((f) => {
        if (!accept) return true;
        return Object.keys(accept).includes(f.type);
      });
      if (files.length) {
        onFiles(files);
        notify(`Pasted ${files.length} image(s) from clipboard.`, 'info');
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [enablePaste, accept, onFiles, notify]);

  const stateClass = isDragReject ? 'is-reject' : isDragActive ? 'is-active' : '';

  return (
    <div
      {...getRootProps({
        className: `dropzone-area ${stateClass} ${compact ? 'is-compact' : ''}`,
      })}
    >
      <input {...getInputProps()} />
      <div className="dropzone-icon">
        <UploadIcon size={compact ? 22 : 34} />
      </div>
      <p className="dropzone-title">
        {isDragReject
          ? 'Some of these files are not supported'
          : isDragActive
          ? 'Drop them here!'
          : label}
      </p>
      {!compact && (
        <p className="dropzone-sub">
          or <span className="dropzone-browse">browse files</span>
          {enablePaste && <> · paste with <kbd>Ctrl</kbd>+<kbd>V</kbd></>}
        </p>
      )}
      {hint && <p className="dropzone-hint">{hint}</p>}
    </div>
  );
};

export default FileDropzone;
