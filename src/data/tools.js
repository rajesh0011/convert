import ImageCompressorIcon from '../images/images-compression.png';
import ImageToWebpIcon from '../images/imgtowebp.png';
import TextConverterIcon from '../images/text-convert.png';
import ImgToPdfIcon from '../images/JPG_to_PDF_icon.png';
import ImgToGifIcon from '../images/Image-to-GIF.webp';
import { FilePdfIcon, FileWordIcon, LinkIcon, QrIcon } from '../Components/common/Icons';

// Single source of truth for navigation, footer and home page cards.
// `group: 'others'` tools are listed under the "Others" menu in the header.
// Tools use either an image `icon` or an SVG `Icon` component.
const tools = [
  {
    path: '/imagescompressor',
    name: 'Images Compressor',
    category: 'Image',
    icon: ImageCompressorIcon,
    description:
      'Shrink JPG, PNG, WebP and BMP files with a quality slider, optional resizing and a before / after size report.',
  },
  {
    path: '/jpgtowebp',
    name: 'Jpg to Webp',
    category: 'Image',
    icon: ImageToWebpIcon,
    description:
      'Convert JPG, PNG, GIF and BMP to modern WebP for faster websites – or turn WebP back into JPG / PNG.',
  },
  {
    path: '/converttext',
    name: 'Text Converter',
    category: 'Text',
    icon: TextConverterIcon,
    description:
      'UPPER, lower, Title, Sentence, camelCase, snake_case and more – with live word count, undo and find & replace.',
  },
  {
    path: '/imgtopdf',
    name: 'Img to Pdf',
    category: 'PDF',
    icon: ImgToPdfIcon,
    description:
      'Merge multiple images into one PDF. Reorder pages by dragging, pick page size, orientation and margins.',
  },
  {
    path: '/imagetogif',
    name: 'Images to Gif',
    category: 'Image',
    icon: ImgToGifIcon,
    description:
      'Create an animated GIF from your photos. Control speed, size and aspect ratio, then preview before downloading.',
  },
  {
    path: '/qrgenerator',
    name: 'QR Code Generator',
    category: 'Others',
    group: 'others',
    Icon: QrIcon,
    description:
      'Create QR codes from links, text, Wi-Fi logins, emails or phone numbers. Live preview, colors, logo, PNG & SVG.',
  },
  {
    path: '/urlshortener',
    name: 'URL Shortener',
    category: 'Others',
    group: 'others',
    Icon: LinkIcon,
    description:
      'Turn long links into short, shareable ones with optional custom alias, instant copy, QR code and history.',
  },
  {
    path: '/doctopdf',
    name: 'Word to PDF',
    category: 'Others',
    group: 'others',
    Icon: FileWordIcon,
    description:
      'Convert .docx documents to PDF in your browser. Preview the document, choose page size and margins.',
  },
  {
    path: '/pdftodoc',
    name: 'PDF to Word',
    category: 'Others',
    group: 'others',
    Icon: FilePdfIcon,
    description:
      'Turn PDFs into editable Word (.docx) files – or keep the exact look of every page. Supports protected PDFs.',
  },
];

export const mainTools = tools.filter((t) => t.group !== 'others');
export const otherTools = tools.filter((t) => t.group === 'others');

export default tools;
