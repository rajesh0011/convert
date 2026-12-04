import React, { useState } from 'react';
import Spinner from 'react-bootstrap/Spinner';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, DownloadIcon, XIcon } from './Icons';
import { formatBytes, savingsPercent } from '../../utils/fileUtils';

const FileCard = ({
  item,
  index,
  total,
  sortable,
  onMove,
  onRemove,
  onDownload,
  showSavings,
  dragProps,
  isDragOver,
  isDragging,
  disabled,
}) => {
  const { file, preview, status, progress, result, error } = item;
  const saved = result ? savingsPercent(file.size, result.blob.size) : 0;

  return (
    <div
      className={`file-card status-${status} ${isDragOver ? 'drag-over' : ''} ${
        isDragging ? 'dragging' : ''
      } ${sortable ? 'is-sortable' : ''}`}
      {...dragProps}
    >
      <div className="file-thumb">
        <img src={preview} alt={file.name} loading="lazy" draggable={false} />
        {sortable && <span className="file-index">{index + 1}</span>}
        {status === 'processing' && (
          <div className="file-overlay">
            <Spinner animation="border" size="sm" />
            {progress != null && <span>{progress}%</span>}
          </div>
        )}
        {status === 'done' && (
          <span className="file-done" title="Done">
            <CheckIcon size={14} />
          </span>
        )}
        <button
          type="button"
          className="file-remove"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${file.name}`}
          title="Remove"
          disabled={disabled}
        >
          <XIcon size={14} />
        </button>
      </div>

      <div className="file-meta">
        <div className="file-name" title={file.name}>
          {file.name}
        </div>
        <div className="file-size">
          {formatBytes(file.size)}
          {result && (
            <>
              {' → '}
              <strong>{formatBytes(result.blob.size)}</strong>
              {showSavings && (
                <span className={`saving-badge ${saved > 0 ? 'good' : 'neutral'}`}>
                  {saved > 0 ? `-${saved}%` : 'optimal'}
                </span>
              )}
            </>
          )}
        </div>
        {status === 'error' && <div className="file-error">{error}</div>}
        {status === 'processing' && progress != null && (
          <div className="progress mt-2" style={{ height: 4 }}>
            <div className="progress-bar bg-warning" style={{ width: `${progress}%` }} />
          </div>
        )}

        {sortable && (
          <div className="file-reorder">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onMove(index, index - 1)}
              disabled={index === 0 || disabled}
              aria-label="Move left"
            >
              <ArrowLeftIcon size={14} />
            </button>
            <span className="small text-body-secondary">drag to reorder</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onMove(index, index + 1)}
              disabled={index === total - 1 || disabled}
              aria-label="Move right"
            >
              <ArrowRightIcon size={14} />
            </button>
          </div>
        )}

        {result && onDownload && (
          <button
            type="button"
            className="btn btn-warning btn-sm w-100 mt-2 d-inline-flex align-items-center justify-content-center gap-1"
            onClick={() => onDownload(item)}
          >
            <DownloadIcon size={14} /> Download
          </button>
        )}
      </div>
    </div>
  );
};

/** Responsive grid of selected files, with optional drag-to-reorder. */
const FileGrid = ({ items, sortable = false, onMove, ...cardProps }) => {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const reset = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="file-grid">
      {items.map((item, i) => (
        <FileCard
          key={item.id}
          item={item}
          index={i}
          total={items.length}
          sortable={sortable}
          onMove={onMove}
          isDragOver={overIndex === i && dragIndex !== null && dragIndex !== i}
          isDragging={dragIndex === i}
          dragProps={
            sortable && !cardProps.disabled
              ? {
                  draggable: true,
                  onDragStart: (e) => {
                    setDragIndex(i);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(i));
                  },
                  onDragOver: (e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    if (overIndex !== i) setOverIndex(i);
                  },
                  onDrop: (e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== i) onMove(dragIndex, i);
                    reset();
                  },
                  onDragEnd: reset,
                }
              : {}
          }
          {...cardProps}
        />
      ))}
    </div>
  );
};

export default FileGrid;
