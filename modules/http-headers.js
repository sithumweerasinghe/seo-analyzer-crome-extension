// modules/http-headers.js — HTTP Headers inspector
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem } from '../utils/dom-utils.js';

export async function renderHeaders(container, data) {
  showLoading(container, 'Fetching HTTP headers…');

  const res = await sendToBackground('fetchHeaders', { url: data.url });
  const headers = res?.headers || {};
  const status = res?.status || 0;

  // Key SEO-relevant headers
  const xRobots = headers['x-robots-tag'] || null;
  const cacheControl = headers['cache-control'] || null;
  const contentType = headers['content-type'] || null;
  const hsts = headers['strict-transport-security'] || null;
  const xFrame = headers['x-frame-options'] || null;
  const csp = headers['content-security-policy'] || null;
  const server = headers['server'] || null;
  const vary = headers['vary'] || null;
  const etag = headers['etag'] || null;
  const lastModified = headers['last-modified'] || null;
  const link = headers['link'] || null;

  container.innerHTML = `
    <!-- Status -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>HTTP Response</div>
      ${checkItem('HTTP Status Code', status === 200 ? 'pass' : status >= 300 && status < 400 ? 'warn' : 'fail',
        `${status} ${getStatusText(status)}`,
        status === 404 ? 'Page returns 404 — Google will drop it from index' :
        status >= 500 ? 'Server error (5xx) — fix server issues urgently' : '')}
      ${xRobots ? checkItem('X-Robots-Tag header', xRobots.includes('noindex') ? 'fail' : 'info',
        xRobots,
        xRobots.includes('noindex') ? '🚨 X-Robots-Tag: noindex is blocking this page from Google!' : '') : ''}
    </div>

    <!-- SEO Headers -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>SEO-Relevant Headers</div>
      ${checkItem('Cache-Control', cacheControl ? 'pass' : 'warn',
        cacheControl || 'Not set',
        !cacheControl ? 'Set Cache-Control headers to enable browser/CDN caching and improve page speed' : '')}
      ${checkItem('Last-Modified', lastModified ? 'pass' : 'info',
        lastModified || 'Not set',
        !lastModified ? 'Setting Last-Modified helps Google determine content freshness' : '')}
      ${checkItem('ETag', etag ? 'pass' : 'info',
        etag || 'Not set',
        !etag ? 'ETags enable efficient caching validation' : '')}
      ${link ? checkItem('Link header', 'info', link.slice(0,80)) : ''}
      ${vary ? checkItem('Vary header', 'info', vary,
        vary.includes('User-Agent') ? 'Vary: User-Agent can cause caching issues — prefer responsive design' : '') : ''}
    </div>

    <!-- Security Headers -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Security Headers</div>
      ${checkItem('HSTS (Force HTTPS)', hsts ? 'pass' : 'warn',
        hsts || 'Not set',
        !hsts ? 'Add Strict-Transport-Security header to enforce HTTPS and prevent downgrade attacks' : '')}
      ${checkItem('X-Frame-Options', xFrame ? 'pass' : 'info',
        xFrame || 'Not set',
        !xFrame ? 'Consider X-Frame-Options: SAMEORIGIN to prevent clickjacking' : '')}
      ${checkItem('Content-Security-Policy', csp ? 'pass' : 'info',
        csp ? 'CSP header present' : 'Not set',
        !csp ? 'A CSP header protects against XSS attacks (doesn\'t affect SEO directly)' : '')}
    </div>

    <!-- All Headers Table -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>All Response Headers (${Object.keys(headers).length})</div>
      <table class="data-table">
        <thead><tr><th>Header</th><th>Value</th></tr></thead>
        <tbody>
          ${Object.entries(headers).map(([k, v]) => `
            <tr>
              <td style="color:var(--blue);font-family:monospace;font-size:10px;white-space:nowrap">${escHtml(k)}</td>
              <td style="font-size:11px;word-break:break-all">${escHtml(v?.slice(0,120))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function getStatusText(status) {
  const texts = { 200:'OK',201:'Created',301:'Moved Permanently',302:'Found',
    304:'Not Modified',400:'Bad Request',401:'Unauthorized',403:'Forbidden',
    404:'Not Found',500:'Internal Server Error',503:'Service Unavailable' };
  return texts[status] || '';
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
