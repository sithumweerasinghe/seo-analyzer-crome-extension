// modules/js-seo-diff.js — JS SEO Diff (raw HTML vs rendered DOM)
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem } from '../utils/dom-utils.js';

export async function renderJsDiff(container, data) {
  showLoading(container, 'Fetching raw HTML source for JS SEO diff…');

  const res = await sendToBackground('fetchPageSource', { url: data.url });
  const rawHtml = res?.html || '';

  // Extract <head> from raw HTML
  const rawHeadMatch = rawHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  const rawHead = rawHeadMatch ? rawHeadMatch[1] : rawHtml.slice(0, 5000);

  // Extract key tags from raw HTML
  const rawTitle = extractTag(rawHead, 'title');
  const rawDesc = extractMeta(rawHead, 'description');
  const rawCanonical = extractLinkHref(rawHead, 'canonical');
  const rawH1 = extractTag(rawHtml, 'h1');
  const rawRobots = extractMeta(rawHead, 'robots');
  const rawSchemas = (rawHtml.match(/type="application\/ld\+json"/g) || []).length;

  // Compare with rendered
  const renderedTitle = data.title;
  const renderedDesc = data.metaDescription;
  const renderedCanonical = data.canonical;
  const renderedH1 = data.h1s?.[0] || '';
  const renderedRobots = data.metaRobots;
  const renderedSchemas = data.schemas?.length || 0;

  const diffs = [
    { label: 'Title tag', raw: rawTitle, rendered: renderedTitle },
    { label: 'Meta description', raw: rawDesc, rendered: renderedDesc },
    { label: 'Canonical URL', raw: rawCanonical, rendered: renderedCanonical },
    { label: 'H1 heading', raw: rawH1, rendered: renderedH1 },
    { label: 'Meta robots', raw: rawRobots, rendered: renderedRobots },
    { label: 'Schema count', raw: String(rawSchemas), rendered: String(renderedSchemas) },
  ];

  const hasDiffs = diffs.some(d => d.raw !== d.rendered && d.rendered);
  const jsInjected = diffs.filter(d => !d.raw && d.rendered);

  container.innerHTML = `
    <!-- Alert -->
    <div class="card" style="${hasDiffs ? 'border-color:rgba(255,204,0,0.3)' : ''}">
      <div class="card-title"><span class="dot" style="background:${hasDiffs?'var(--yellow)':'var(--green)'}"></span>JS SEO Analysis</div>
      ${hasDiffs ?
        checkItem(`${jsInjected.length} JavaScript-injected element${jsInjected.length!==1?'s':''}`, 'warn',
          'These tags are added by JavaScript — Googlebot may miss them without rendering',
          'Use server-side rendering (SSR) or static HTML for critical SEO tags') :
        checkItem('No JS-injected SEO tags detected', 'pass', 'All key tags present in raw HTML ✓')
      }
    </div>

    <!-- Comparison Table -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Raw HTML vs Rendered DOM</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:8px">
        <div style="font-size:10px;font-weight:700;color:var(--text-3);text-align:center">RAW HTML (Googlebot sees)</div>
        <div style="font-size:10px;font-weight:700;color:var(--text-3);text-align:center">RENDERED DOM (Browser sees)</div>
      </div>
      ${diffs.map(d => {
        const isDiff = d.raw !== d.rendered;
        const isJsInjected = !d.raw && d.rendered;
        return `
          <div style="margin-bottom:8px">
            <div style="font-size:10px;color:var(--text-3);margin-bottom:4px;font-weight:600">${d.label}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
              <div class="diff-code ${isDiff?'diff-remove':''}" style="max-height:60px;overflow:hidden">${escHtml(d.raw || '(empty)')}</div>
              <div class="diff-code ${isDiff?'diff-add':''}" style="max-height:60px;overflow:hidden">${escHtml(d.rendered || '(empty)')}</div>
            </div>
            ${isJsInjected ? `<div style="font-size:10px;color:var(--yellow);margin-top:2px">⚠️ Added by JavaScript — Googlebot may not see this</div>` : ''}
            ${isDiff && d.raw && d.rendered ? `<div style="font-size:10px;color:var(--blue);margin-top:2px">ℹ️ Values differ between raw and rendered</div>` : ''}
          </div>
        `;
      }).join('')}
    </div>

    <!-- Explanation -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>What is JS SEO Diff?</div>
      <div style="font-size:12px;color:var(--text-2);line-height:1.7">
        <p>Googlebot fetches your raw HTML first (like a curl request). JavaScript-rendered content requires a second crawl pass — which may be delayed by days or weeks.</p>
        <br>
        <p><strong style="color:var(--green)">Best practice:</strong> Put all critical SEO tags (title, description, canonical, H1, schema) in the raw HTML, not injected by JavaScript.</p>
      </div>
    </div>
  `;
}

function extractTag(html, tag) {
  const m = html.match(new RegExp(`<${tag}[^>]*>([^<]*)<\/${tag}>`, 'i'));
  return m ? m[1].trim() : '';
}

function extractMeta(html, name) {
  const m = html.match(new RegExp(`<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']*)["']`, 'i'))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${name}["']`, 'i'));
  return m ? m[1].trim() : '';
}

function extractLinkHref(html, rel) {
  const m = html.match(new RegExp(`<link[^>]+rel=["']${rel}["'][^>]+href=["']([^"']*)["']`, 'i'))
    || html.match(new RegExp(`<link[^>]+href=["']([^"']*)["'][^>]+rel=["']${rel}["']`, 'i'));
  return m ? m[1].trim() : '';
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
