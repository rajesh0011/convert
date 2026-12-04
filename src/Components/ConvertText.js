import React, { useEffect, useRef, useState } from 'react';
import PageHeader from './common/PageHeader';
import { useToast } from './common/Toast';
import { ClipboardIcon, CopyIcon, DownloadIcon, TrashIcon, UndoIcon } from './common/Icons';
import usePageTitle from '../hooks/usePageTitle';
import { downloadBlob } from '../utils/fileUtils';
import * as T from '../utils/textUtils';
import Icon from '../images/text-convert.png';

const STORAGE_KEY = 'convert:text-draft';

const GROUPS = [
  {
    title: 'Change case',
    actions: [
      { label: 'UPPERCASE', fn: T.toUpper },
      { label: 'lowercase', fn: T.toLower },
      { label: 'Title Case', fn: T.toTitle },
      { label: 'Sentence case', fn: T.toSentence },
      { label: 'iNVERSE cASE', fn: T.toInverse },
      { label: 'aLtErNaTiNg', fn: T.toAlternating },
    ],
  },
  {
    title: 'Developer',
    actions: [
      { label: 'camelCase', fn: T.toCamel },
      { label: 'PascalCase', fn: T.toPascal },
      { label: 'snake_case', fn: T.toSnake },
      { label: 'kebab-case', fn: T.toKebab },
      { label: 'CONSTANT_CASE', fn: T.toConstant },
    ],
  },
  {
    title: 'Clean up',
    actions: [
      { label: 'Remove extra spaces', fn: T.removeExtraSpaces },
      { label: 'Remove line breaks', fn: T.removeLineBreaks },
      { label: 'Sort lines A→Z', fn: T.sortLines },
      { label: 'Remove duplicate lines', fn: T.uniqueLines },
      { label: 'Reverse text', fn: T.reverseText },
    ],
  },
];

const ConvertText = () => {
  usePageTitle('Text Case Converter');
  const notify = useToast();
  const [content, setContent] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [history, setHistory] = useState([]);
  const [lastAction, setLastAction] = useState(null);
  const [flash, setFlash] = useState(false);
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const textareaRef = useRef(null);

  // Auto-save the draft so a refresh never loses work.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, content);
      } catch {
        /* storage may be disabled */
      }
    }, 300);
    return () => clearTimeout(id);
  }, [content]);

  const stats = T.textStats(content);

  const apply = (label, fn) => {
    if (!content) {
      notify('Type or paste some text first.', 'info');
      textareaRef.current?.focus();
      return;
    }
    const next = fn(content);
    if (next === content) {
      notify('Nothing to change.', 'info');
      return;
    }
    setHistory((h) => [...h.slice(-49), content]);
    setContent(next);
    setLastAction(label);
    setFlash(true);
    setTimeout(() => setFlash(false), 450);
  };

  const undo = () => {
    if (!history.length) return;
    setContent(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setLastAction(null);
  };

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      notify('Copied to clipboard!');
    } catch {
      textareaRef.current?.select();
      document.execCommand('copy');
      notify('Copied to clipboard!');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        notify('Clipboard is empty.', 'info');
        return;
      }
      setHistory((h) => [...h.slice(-49), content]);
      setContent(text);
      notify('Pasted from clipboard.');
    } catch {
      notify('Clipboard access was blocked – use Ctrl+V instead.', 'warning');
      textareaRef.current?.focus();
    }
  };

  const handleClear = () => {
    if (!content) return;
    setHistory((h) => [...h.slice(-49), content]);
    setContent('');
    setLastAction(null);
  };

  const handleDownload = () => {
    if (!content) return;
    downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), 'converted-text.txt');
  };

  const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matchCount = find ? (content.match(new RegExp(escapeRegExp(find), matchCase ? 'g' : 'gi')) || []).length : 0;

  const handleReplace = () => {
    if (!find || !matchCount) return;
    const re = new RegExp(escapeRegExp(find), matchCase ? 'g' : 'gi');
    apply('Find & replace', (s) => s.replace(re, () => replace));
    notify(`Replaced ${matchCount} match(es).`);
  };

  return (
    <div className="container py-5 tool-page">
      <PageHeader
        title="Text Case Converter"
        icon={Icon}
        subtitle="Change text case, clean up messy text and get live word & character counts."
      />

      <div className="tool-card text-tool">
        <div className="text-toolbar">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={undo} disabled={!history.length} title="Undo last change">
            <UndoIcon size={15} /> Undo
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={handlePaste}>
            <ClipboardIcon size={15} /> Paste
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={handleCopy} disabled={!content}>
            <CopyIcon size={15} /> Copy
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={handleDownload} disabled={!content}>
            <DownloadIcon size={15} /> .txt
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger ms-auto" onClick={handleClear} disabled={!content}>
            <TrashIcon size={15} /> Clear
          </button>
        </div>

        <div className="textareabox">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Type or paste your text here…"
            className={`form-control ${flash ? 'flash' : ''}`}
            rows="10"
            aria-label="Text to convert"
            spellCheck="false"
          />
          {lastAction && <span className="last-action">Applied: {lastAction}</span>}
        </div>

        <div className="text-stats">
          <div><strong>{stats.words}</strong><span>Words</span></div>
          <div><strong>{stats.characters}</strong><span>Characters</span></div>
          <div><strong>{stats.charactersNoSpaces}</strong><span>No spaces</span></div>
          <div><strong>{stats.sentences}</strong><span>Sentences</span></div>
          <div><strong>{stats.lines}</strong><span>Lines</span></div>
          <div><strong>{stats.readingTime} min</strong><span>Read time</span></div>
        </div>

        {GROUPS.map((group) => (
          <div key={group.title} className="convert-group">
            <h2 className="convert-group-title">{group.title}</h2>
            <div className="convert-btns">
              {group.actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className={`btn convert-btn ${lastAction === a.label ? 'is-last' : ''}`}
                  onClick={() => apply(a.label, a.fn)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="convert-group">
          <h2 className="convert-group-title">Find &amp; replace</h2>
          <div className="find-replace">
            <div className="position-relative flex-grow-1">
              <input className="form-control" placeholder="Find…" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Find" />
              {find && <span className="match-count">{matchCount}</span>}
            </div>
            <input className="form-control flex-grow-1" placeholder="Replace with…" value={replace} onChange={(e) => setReplace(e.target.value)} aria-label="Replace with" />
            <div className="form-check form-switch m-0 d-flex align-items-center gap-2">
              <input className="form-check-input m-0" type="checkbox" id="matchCase" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} />
              <label className="form-check-label small" htmlFor="matchCase">Match case</label>
            </div>
            <button type="button" className="btn btn-warning fw-semibold" onClick={handleReplace} disabled={!matchCount}>
              Replace all
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConvertText;
