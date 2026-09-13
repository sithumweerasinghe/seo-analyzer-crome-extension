// modules/amp-validator.js — AMP validator
import { checkItem } from '../utils/dom-utils.js';

export function renderAmp(container, data) {
  const isAmp = data.isAmp;
  const ampUrl = data.ampUrl;

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>AMP Status</div>
      ${checkItem('AMP version link', ampUrl ? 'pass' : 'info',
        ampUrl || 'No AMP version linked (hreflang="amphtml" not found)',
        !ampUrl && !isAmp ? 'AMP is optional — mainly useful for news/blog articles in Google\'s Top Stories carousel' : '')}
      ${checkItem('Is this an AMP page?', 'info',
        isAmp ? '⚡ Yes — this is an AMP page' : 'No — this is a standard HTML page')}
    </div>

    ${ampUrl ? `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>AMP Page Info</div>
      <div class="check-item check-pass">
        <span class="check-icon">✅</span>
        <div class="check-body">
          <span class="check-label">AMP URL found</span>
          <span class="check-detail url-tag">${ampUrl}</span>
        </div>
      </div>
      <div style="margin-top:8px;display:flex;gap:6px">
        <a href="https://search.google.com/test/amp?url=${encodeURIComponent(ampUrl)}" target="_blank"
           class="seo-btn" style="text-decoration:none;font-size:11px">🧪 Google AMP Test</a>
        <button class="seo-btn seo-btn-secondary" id="amp-open-btn" data-amp-url="${ampUrl}">📄 Open AMP Page</button>
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title"><span class="dot"></span>AMP Basics Checklist</div>
      ${[
        { check: 'Use <!doctype html>', tip: 'Required for valid AMP HTML' },
        { check: 'Add <html ⚡> or <html amp>', tip: 'Marks the page as AMP' },
        { check: 'Include AMP boilerplate CSS', tip: 'Required AMP style in <head>' },
        { check: 'Load AMP JS library', tip: '<script async src="https://cdn.ampproject.org/v0.js">' },
        { check: 'Use <amp-img> instead of <img>', tip: 'AMP requires amp-img with width/height' },
        { check: 'No custom JavaScript', tip: 'AMP restricts custom JS for performance' },
        { check: 'Self-canonical link to non-AMP page', tip: 'The AMP page should point back to the canonical non-AMP version' },
      ].map(item => `
        <div class="check-item check-info">
          <span class="check-icon">📋</span>
          <div class="check-body">
            <span class="check-label">${item.check}</span>
            <span class="check-detail">${item.tip}</span>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Is AMP Right for You?</div>
      <div style="font-size:12px;color:var(--text-2);line-height:1.7">
        <p><strong style="color:var(--green)">Good for AMP:</strong> News articles, blog posts targeting Google Top Stories, content-heavy pages</p>
        <br>
        <p><strong style="color:var(--yellow)">Not ideal for AMP:</strong> E-commerce, interactive apps, pages with complex JavaScript features</p>
        <br>
        <p><strong style="color:var(--blue)">Alternative:</strong> Focus on Core Web Vitals (LCP, INP, CLS) — Google has deprioritized AMP requirements for Top Stories</p>
      </div>
    </div>
  `;

  // Wire up the AMP open button — no inline onclick (CSP)
  if (ampUrl) {
    container.querySelector('#amp-open-btn')?.addEventListener('click', () => {
      chrome.tabs.create({ url: ampUrl });
    });
  }
}
