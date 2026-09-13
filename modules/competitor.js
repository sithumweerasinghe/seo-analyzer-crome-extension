// modules/competitor.js — Competitor meta tag comparator
import { sendToBackground } from '../utils/messaging.js';
import { showLoading } from '../utils/dom-utils.js';

export function renderCompetitor(container, data) {
  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Competitor Meta Comparator</div>
      <div style="font-size:11px;color:var(--text-2);margin-bottom:12px">
        Enter a competitor URL to compare their on-page SEO vs your current page.
      </div>

      <div class="serp-editor">
        <label>Competitor URL 1</label>
        <input type="url" class="seo-input" id="comp-url-1" placeholder="https://competitor.com/page">
      </div>
      <div class="serp-editor" style="margin-top:8px">
        <label>Competitor URL 2 (optional)</label>
        <input type="url" class="seo-input" id="comp-url-2" placeholder="https://competitor2.com/page">
      </div>
      <button class="seo-btn" id="comp-analyze-btn" style="margin-top:12px;width:100%">🔍 Compare Now</button>
    </div>

    <div id="comp-results"></div>
  `;

  document.getElementById('comp-analyze-btn')?.addEventListener('click', async () => {
    const url1 = document.getElementById('comp-url-1')?.value?.trim();
    const url2 = document.getElementById('comp-url-2')?.value?.trim();
    const results = document.getElementById('comp-results');
    if (!url1) return;

    results.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Fetching competitor pages…</p></div>';

    const competitors = [url1, url2].filter(Boolean);
    const fetched = await Promise.all(competitors.map(url => fetchAndParse(url)));

    const pages = [
      { label: 'Your Page', url: data.url, meta: extractMeta(data) },
      ...fetched.map((f, i) => ({ label: `Competitor ${i+1}`, url: competitors[i], meta: f }))
    ];

    renderComparison(results, pages);
  });
}

async function fetchAndParse(url) {
  const res = await sendToBackground('fetchCompetitor', { url });
  if (!res?.html) return null;
  return parseMetaFromHtml(res.html, url);
}

function parseMetaFromHtml(html, url) {
  const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || [])[1] || '';
  const h1 = (html.match(/<h1[^>]*>([^<]*)<\/h1>/i) || [])[1]?.trim() || '';
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i) || [])[1] || '';
  const words = (html.replace(/<[^>]+>/g, ' ').match(/\b\w+\b/g) || []).length;
  const schemas = (html.match(/type="application\/ld\+json"/g) || []).length;
  const ogImage = (html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) || [])[1] || '';
  return { title, desc, h1, canonical, words, schemas, ogImage };
}

function extractMeta(data) {
  return {
    title: data.title || '',
    desc: data.metaDescription || '',
    h1: data.h1s?.[0] || '',
    canonical: data.canonical || '',
    words: data.wordCount || 0,
    schemas: data.schemas?.length || 0,
    ogImage: data.ogTags?.image || ''
  };
}

function renderComparison(container, pages) {
  const fields = [
    { key: 'title', label: 'Title', compare: (a, b) => a.length > b.length },
    { key: 'desc', label: 'Meta Description', compare: (a, b) => a.length > b.length },
    { key: 'h1', label: 'H1 Heading', compare: () => null },
    { key: 'canonical', label: 'Canonical', compare: () => null },
    { key: 'words', label: 'Word Count', compare: (a, b) => parseInt(a) > parseInt(b), isNumber: true },
    { key: 'schemas', label: 'Schema Types', compare: (a, b) => parseInt(a) > parseInt(b), isNumber: true },
  ];

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Side-by-Side Comparison</div>
      ${fields.map(field => `
        <div style="margin-bottom:12px">
          <div style="font-size:10px;font-weight:700;color:var(--text-3);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px">${field.label}</div>
          <div class="compare-grid" style="grid-template-columns:repeat(${pages.length},1fr)">
            ${pages.map((page, pi) => {
              const val = page.meta ? page.meta[field.key] : 'Failed to load';
              const isYours = pi === 0;
              return `
                <div class="compare-col">
                  <div class="compare-col-title">
                    ${isYours ? '🏠 ' : `${pi}. `}${page.label.slice(0,20)}
                  </div>
                  <div style="font-size:11px;color:var(--text-2);word-break:break-all">
                    ${field.isNumber ? `<strong style="color:var(--green);font-size:16px">${val}</strong>` :
                      `${String(val).slice(0,80) || '—'}`}
                  </div>
                  ${!field.isNumber && val ? `<div style="font-size:10px;color:var(--text-3)">${String(val).length} chars</div>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
