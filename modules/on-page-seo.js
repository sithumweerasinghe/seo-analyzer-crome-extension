// modules/on-page-seo.js
import { checkItem, progressBar, scoreRing } from '../utils/dom-utils.js';

export function renderOnPage(container, data) {
  const title = data.title || '';
  const desc = data.metaDescription || '';
  const h1s = data.h1s || [];
  const h2s = data.h2s || [];

  const titleStatus = !title ? 'fail' : (title.length >= 50 && title.length <= 60) ? 'pass' : 'warn';
  const descStatus  = !desc ? 'fail' : (desc.length >= 140 && desc.length <= 160) ? 'pass' : 'warn';
  const h1Status    = h1s.length === 1 ? 'pass' : h1s.length === 0 ? 'fail' : 'warn';
  const canonStatus = data.canonical ? 'pass' : 'warn';
  const langStatus  = data.lang ? 'pass' : 'warn';
  const robotsStatus = data.metaRobots?.includes('noindex') ? 'fail' : 'pass';

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Page Title</div>
      ${checkItem('Title tag', titleStatus,
        title ? `"${title}" (${title.length} chars)` : 'No title tag found',
        titleStatus !== 'pass' ? 'Keep title between 50–60 characters for best results' : ''
      )}
      ${progressBar(Math.min(title.length, 70), 70, titleStatus === 'pass' ? 'var(--green)' : titleStatus === 'warn' ? 'var(--yellow)' : 'var(--red)')}
      <div style="font-size:10px;color:var(--text-3);text-align:right">${title.length}/60 chars</div>
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Meta Description</div>
      ${checkItem('Meta description', descStatus,
        desc ? `"${desc.slice(0,100)}…" (${desc.length} chars)` : 'No meta description found',
        descStatus !== 'pass' ? 'Aim for 140–160 characters for full Google display' : ''
      )}
      ${progressBar(Math.min(desc.length, 165), 165, descStatus === 'pass' ? 'var(--green)' : 'var(--yellow)')}
      <div style="font-size:10px;color:var(--text-3);text-align:right">${desc.length}/160 chars</div>
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Headings Structure</div>
      ${checkItem(`H1 Tag (${h1s.length} found)`, h1Status,
        h1s.length ? `"${h1s[0]?.slice(0,80)}"` : 'No H1 found',
        h1s.length !== 1 ? 'Use exactly one H1 per page — it\'s your main topic signal' : ''
      )}
      ${checkItem(`H2 Tags (${h2s.length} found)`, h2s.length > 0 ? 'pass' : 'info',
        h2s.length ? `First: "${h2s[0]?.slice(0,60)}"` : 'No H2 tags found',
        h2s.length === 0 ? 'Add H2 headings to structure content and help Google understand topics' : ''
      )}
      ${['h3s','h4s','h5s','h6s'].map(hx => {
        const count = (data[hx] || []).length;
        return count > 0 ? `<div class="check-item check-info"><span class="check-icon">ℹ️</span><div class="check-body"><span class="check-label">${hx.replace('s','').toUpperCase()}: ${count} tag${count>1?'s':''}</span></div></div>` : '';
      }).join('')}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Page Signals</div>
      ${checkItem('Canonical URL', canonStatus,
        data.canonical || 'Not set',
        !data.canonical ? 'Add <link rel="canonical"> to prevent duplicate content penalties' : ''
      )}
      ${checkItem('Language attribute', langStatus,
        data.lang ? `lang="${data.lang}"` : 'Missing lang attribute on <html>',
        !data.lang ? 'Add lang attribute to <html> for better international SEO' : ''
      )}
      ${checkItem('Meta robots', robotsStatus,
        data.metaRobots || 'Not set (defaults to index, follow)',
        data.metaRobots?.includes('noindex') ? '⚠️ Page is set to NOINDEX — Google will not index this page!' : ''
      )}
      ${checkItem('HTTPS', data.isHttps ? 'pass' : 'fail',
        data.isHttps ? 'Secure HTTPS connection ✓' : 'Page is served over HTTP',
        !data.isHttps ? 'Switch to HTTPS — it\'s a confirmed Google ranking factor' : ''
      )}
      ${checkItem('Favicon', data.hasFavicon ? 'pass' : 'warn',
        data.hasFavicon ? data.favicon : 'No favicon found',
        !data.hasFavicon ? 'Add a favicon.ico for better click-through rates in browser tabs' : ''
      )}
      ${checkItem('Viewport meta tag', data.hasViewport ? 'pass' : 'fail',
        data.hasViewport ? data.viewport : 'Missing viewport tag',
        !data.hasViewport ? 'Required for mobile friendliness and Google mobile-first indexing' : ''
      )}
      ${checkItem('HTML lang attribute', data.lang ? 'pass' : 'warn',
        data.lang || 'Not set',
        !data.lang ? 'Add lang="en" (or your language) to the <html> tag' : ''
      )}
      ${checkItem('Character encoding', data.charset ? 'pass' : 'warn',
        data.charset || 'Not detected',
        !data.charset ? 'Declare charset="UTF-8" in <meta> for proper character handling' : ''
      )}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Heading Hierarchy</div>
      <div style="font-size:11px;color:var(--text-2);line-height:2">
        ${['h1s','h2s','h3s','h4s','h5s','h6s'].map((hx, i) => {
          const items = data[hx] || [];
          const tag = hx.replace('s','').toUpperCase();
          const indent = '&nbsp;'.repeat(i * 4);
          return items.map(t => `<div>${indent}<span style="color:var(--green);font-weight:700">&lt;${tag}&gt;</span> <span style="color:var(--text)">${t.slice(0,60)}</span></div>`).join('');
        }).join('')}
      </div>
    </div>
  `;
}
