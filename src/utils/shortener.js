// URL shortening via the free is.gd / v.gd public API.
// The site is static (GitHub Pages), so there is no backend of our own.
// is.gd supports JSONP, which avoids browser CORS restrictions.

export const PROVIDERS = {
  'is.gd': 'https://is.gd/create.php',
  'v.gd': 'https://v.gd/create.php',
};

let counter = 0;

const jsonp = (url, timeout = 10000) =>
  new Promise((resolve, reject) => {
    counter += 1;
    const cb = `__convertShort${Date.now()}${counter}`;
    const script = document.createElement('script');
    let timer;

    const cleanup = () => {
      clearTimeout(timer);
      delete window[cb];
      script.remove();
    };

    window[cb] = (data) => {
      cleanup();
      resolve(data);
    };
    script.onerror = () => {
      cleanup();
      reject(new Error('Could not reach the shortening service. Check your connection or ad-blocker.'));
    };
    timer = setTimeout(() => {
      cleanup();
      reject(new Error('The shortening service took too long to respond.'));
    }, timeout);

    script.src = `${url}&callback=${cb}`;
    document.body.appendChild(script);
  });

export const normalizeUrl = (input) => {
  const trimmed = input.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export const isValidHttpUrl = (value) => {
  try {
    const u = new URL(value);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.');
  } catch {
    return false;
  }
};

export const ALIAS_PATTERN = /^[A-Za-z0-9_]{5,30}$/;

export async function shortenUrl(longUrl, { provider = 'is.gd', alias = '' } = {}) {
  const base = PROVIDERS[provider] || PROVIDERS['is.gd'];
  const params = new URLSearchParams({ format: 'json', url: longUrl });
  if (alias) params.set('shorturl', alias);
  const data = await jsonp(`${base}?${params.toString()}`);
  if (data && data.shorturl) return data.shorturl;
  throw new Error((data && data.errormessage) || 'The service could not shorten this link.');
}
