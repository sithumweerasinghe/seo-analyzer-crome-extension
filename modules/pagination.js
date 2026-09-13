// modules/pagination.js — Pagination checker
import { checkItem } from '../utils/dom-utils.js';

export function renderPagination(container, data) {
  const prev = data.prev;
  const next = data.next;
  const hasEither = prev || next;

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Pagination Tags</div>
      ${checkItem('rel="prev" tag', prev ? 'pass' : 'info',
        prev || 'Not found',
        !prev && next ? 'On paginated pages (except the first), add <link rel="prev"> pointing to the previous page' : '')}
      ${checkItem('rel="next" tag', next ? 'pass' : 'info',
        next || 'Not found',
        !next && prev ? 'On paginated pages (except the last), add <link rel="next"> pointing to the next page' : '')}
      ${!hasEither ? `<div class="check-item check-info"><span class="check-icon">ℹ️</span><div class="check-body"><span class="check-label">No pagination tags found — this appears to be a non-paginated page</span></div></div>` : ''}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Pagination Best Practices</div>
      ${[
        { icon: '📄', tip: 'Google no longer uses rel="prev/next" as a ranking signal, but it still helps crawl efficiency' },
        { icon: '🔗', tip: 'Always include a canonical tag on paginated pages — self-referencing is fine' },
        { icon: '🗺️', tip: 'Include all paginated URLs in your sitemap.xml' },
        { icon: '💡', tip: 'Consider "View All" pages as an alternative to pagination for better indexing' },
        { icon: '⚠️', tip: 'Avoid noindex on paginated pages unless you want to de-index them entirely' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
