import ImageCompressorIcon from '../images/images-compression.png';
import ImageToWebpIcon from '../images/imgtowebp.png';
import TextConverterIcon from '../images/text-convert.png';
import ImgToPdfIcon from '../images/JPG_to_PDF_icon.png';
import ImgToGifIcon from '../images/Image-to-GIF.webp';

// Single source of truth for navigation, footer and home page cards.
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
];

export default tools;
