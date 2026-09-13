// modules/canonical-validator.js
import { checkItem } from '../utils/dom-utils.js';

export function renderCanonical(container, data) {
  const canonical = data.canonical;
  const currentUrl = data.url;

  let canonicalType = 'none';
  let isSelfReferencing = false;
  let isCrossDomain = false;

  if (canonical) {
    try {
      const canonUrl = new URL(canonical);
      const curUrl = new URL(currentUrl);
      isSelfReferencing = canonUrl.pathname === curUrl.pathname && canonUrl.hostname === curUrl.hostname;
      isCrossDomain = canonUrl.hostname !== curUrl.hostname;
      canonicalType = isSelfReferencing ? 'self' : isCrossDomain ? 'cross-domain' : 'relative';
    } catch {}
  }

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Canonical Tag Check</div>
      ${checkItem('Canonical tag present', canonical ? 'pass' : 'warn',
        canonical || 'No canonical tag found',
        !canonical ? 'Add <link rel="canonical" href="https://yourdomain.com/this-page/"> to prevent duplicate content' : '')}
      ${canonical ? checkItem('Canonical type', isCrossDomain ? 'info' : 'pass',
        isSelfReferencing ? 'Self-referencing (best practice ✓)' : isCrossDomain ? `Cross-domain canonical → ${canonical}` : 'Points to different path',
        isCrossDomain ? 'Cross-domain canonical transfers all link equity to the canonical URL — ensure this is intentional' : '') : ''}
      ${canonical ? checkItem('Canonical URL format', canonical.startsWith('https://') ? 'pass' : 'warn',
        canonical.slice(0, 80),
        !canonical.startsWith('https://') ? 'Use absolute HTTPS URL in canonical tag (not relative path)' : '') : ''}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Current Page Info</div>
      <div style="font-size:11px;color:var(--text-2);padding:4px 0">
        <div style="margin-bottom:4px"><span style="color:var(--text-3)">Current URL: </span><span class="url-tag">${currentUrl.slice(0,70)}</span></div>
        <div><span style="color:var(--text-3)">Canonical: </span><span class="url-tag">${canonical || 'Not set'}</span></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Canonical Best Practices</div>
      ${[
        { icon: '✅', tip: 'Always use absolute URLs (https://example.com/page), not relative (/page)' },
        { icon: '✅', tip: 'Self-referencing canonicals are recommended on all unique pages' },
        { icon: '⚠️', tip: 'Don\'t set canonical to a noindex page — this creates a conflict' },
        { icon: '⚠️', tip: 'Canonical and hreflang work together — keep them consistent' },
        { icon: '❌', tip: 'Never set canonical to a 404 or redirect URL' },
        { icon: '❌', tip: 'Don\'t use canonical as a substitute for proper 301 redirects' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
