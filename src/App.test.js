import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

const renderAt = (path) =>
  render(<App router={MemoryRouter} routerProps={{ initialEntries: [path] }} />);

test('home page lists every tool', () => {
  renderAt('/');
  expect(screen.getByRole('heading', { name: /^tools$/i, level: 2 })).toBeInTheDocument();
  [
    'Images Compressor',
    'Jpg to Webp',
    'Text Converter',
    'Img to Pdf',
    'Images to Gif',
    'QR Code Generator',
    'URL Shortener',
    'Word to PDF',
    'PDF to Word',
  ].forEach((name) => {
    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
  });
});

test('tool search filters the cards', () => {
  renderAt('/');
  fireEvent.change(screen.getByLabelText(/search tools/i), { target: { value: 'pdf' } });
  expect(screen.getByRole('heading', { name: 'Img to Pdf' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Images to Gif' })).not.toBeInTheDocument();
});

test('unknown routes show the 404 page', () => {
  renderAt('/does-not-exist');
  expect(screen.getByText('404')).toBeInTheDocument();
});

test('text converter transforms text and supports undo', async () => {
  renderAt('/converttext');
  const textarea = await screen.findByLabelText(/text to convert/i);
  fireEvent.change(textarea, { target: { value: 'hello world' } });
  fireEvent.click(screen.getByRole('button', { name: 'UPPERCASE' }));
  expect(textarea).toHaveValue('HELLO WORLD');
  fireEvent.click(screen.getByRole('button', { name: /undo/i }));
  expect(textarea).toHaveValue('hello world');
});
