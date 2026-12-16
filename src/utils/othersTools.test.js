import { buildPayload } from '../Components/QrGenerator';
import { ALIAS_PATTERN, isValidHttpUrl, normalizeUrl } from './shortener';

const base = { url: '', text: '', ssid: '', password: '', encryption: 'WPA', hidden: false, email: '', subject: '', body: '', phone: '' };

test('QR payloads', () => {
  expect(buildPayload('url', { ...base, url: 'example.com' })).toBe('https://example.com');
  expect(buildPayload('url', { ...base, url: 'http://a.io/x' })).toBe('http://a.io/x');
  expect(buildPayload('wifi', { ...base, ssid: 'Home;Net', password: 'p@ss' })).toBe('WIFI:T:WPA;S:Home\\;Net;P:p@ss;;');
  expect(buildPayload('wifi', { ...base, ssid: 'Open', encryption: 'nopass' })).toBe('WIFI:T:nopass;S:Open;;');
  expect(buildPayload('email', { ...base, email: 'a@b.com', subject: 'Hi there' })).toBe('mailto:a@b.com?subject=Hi%20there');
  expect(buildPayload('phone', { ...base, phone: '+91 98765-43210' })).toBe('tel:+919876543210');
  expect(buildPayload('url', base)).toBe('');
});

test('URL shortener helpers', () => {
  expect(normalizeUrl(' google.com ')).toBe('https://google.com');
  expect(isValidHttpUrl('https://google.com/a?b=1')).toBe(true);
  expect(isValidHttpUrl('https://localhost')).toBe(false);
  expect(isValidHttpUrl('ftp://x.com')).toBe(false);
  expect(ALIAS_PATTERN.test('my_link')).toBe(true);
  expect(ALIAS_PATTERN.test('abc')).toBe(false);
});
