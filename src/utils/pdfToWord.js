import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import { Document, ImageRun, Packer, PageBreak, Paragraph, HeadingLevel, TextRun } from 'docx';

// The worker file is copied to /public by the "postinstall" script.
pdfjsLib.GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL}/pdf.worker.min.js`;

export const loadPdf = async (file, password) => {
  const data = new Uint8Array(await file.arrayBuffer());
  return pdfjsLib.getDocument({ data, password }).promise;
};

/** Groups positioned text items into lines and paragraphs. */
const pageToBlocks = (textContent) => {
  const items = textContent.items.filter((i) => 'str' in i);
  const lines = [];
  items.forEach((item) => {
    const [, , , d, x, y] = item.transform;
    const size = Math.abs(d) || item.height || 10;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) < size * 0.5) {
      const gap = x - last.endX;
      last.text += (gap > size * 0.2 && !last.text.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
      last.endX = x + item.width;
      last.size = Math.max(last.size, size);
    } else {
      lines.push({ text: item.str, y, x, endX: x + item.width, size });
    }
    if (item.hasEOL && lines.length) lines[lines.length - 1].eol = true;
  });

  const clean = lines.filter((l) => l.text.trim());
  if (!clean.length) return [];
  const sizes = clean.map((l) => l.size).sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)];

  const blocks = [];
  clean.forEach((line, i) => {
    const prev = clean[i - 1];
    const heading = line.size > body * 1.6 ? 1 : line.size > body * 1.25 ? 2 : 0;
    const bigGap = prev && prev.y - line.y > Math.max(prev.size, line.size) * 1.7;
    const last = blocks[blocks.length - 1];
    const newParagraph = Boolean(prev.text.trim().match(/[.:!?]$/)) && line.x > prev.x + 5;
    if (!last || heading || last.heading || bigGap || newParagraph) {
      blocks.push({ text: line.text.trim(), heading });
    } else {
      // Join wrapped lines, removing hyphenation.
      last.text = last.text.endsWith('-') ? last.text.slice(0, -1) + line.text.trim() : `${last.text} ${line.text.trim()}`;
    }
  });
  return blocks;
};

export const extractText = async (pdf, onProgress) => {
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    // eslint-disable-next-line no-await-in-loop
    const page = await pdf.getPage(n);
    // eslint-disable-next-line no-await-in-loop
    const content = await page.getTextContent();
    pages.push(pageToBlocks(content));
    page.cleanup();
    if (onProgress) onProgress(n / pdf.numPages);
  }
  return pages;
};

const renderPageImage = async (page, scale) => {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.88));
  return { data: new Uint8Array(await blob.arrayBuffer()), width: viewport.width, height: viewport.height };
};

/**
 * Builds a .docx file.
 * mode "text"   → editable paragraphs (layout simplified)
 * mode "images" → each page as a picture (exact look, not editable)
 */
export const buildDocx = async (pdf, { mode, textPages, onProgress }) => {
  const children = [];
  // Usable width of an A4/Letter page with 1" margins ≈ 6.3in ≈ 605px at 96dpi.
  const MAX_W = 605;

  for (let n = 1; n <= pdf.numPages; n += 1) {
    if (n > 1) children.push(new Paragraph({ children: [new PageBreak()] }));
    if (mode === 'images') {
      // eslint-disable-next-line no-await-in-loop
      const page = await pdf.getPage(n);
      // eslint-disable-next-line no-await-in-loop
      const img = await renderPageImage(page, 2);
      page.cleanup();
      const ratio = MAX_W / img.width;
      children.push(
        new Paragraph({
          children: [new ImageRun({ data: img.data, transformation: { width: MAX_W, height: Math.round(img.height * ratio) } })],
        })
      );
    } else {
      (textPages[n - 1] || []).forEach((b) =>
        children.push(
          new Paragraph({
            heading: b.heading === 1 ? HeadingLevel.HEADING_1 : b.heading === 2 ? HeadingLevel.HEADING_2 : undefined,
            spacing: { after: 160 },
            children: [new TextRun(b.text)],
          })
        )
      );
    }
    if (onProgress) onProgress(n / pdf.numPages);
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ properties: { page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } }, children }],
  });
  return Packer.toBlob(doc);
};
