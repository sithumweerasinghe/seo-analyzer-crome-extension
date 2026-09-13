// modules/redirect-checker.js — Redirect chain checker
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem } from '../utils/dom-utils.js';

export async function renderRedirects(container, data) {
  showLoading(container, 'Following redirect chain…');

  const res = await sendToBackground('checkRedirectChain', { url: data.url });
  const chain = res?.chain || [];

  const hopCount = chain.length;
  const hasHttpToHttps = chain.some((h, i) =>
    i < chain.length - 1 &&
    h.url?.startsWith('http://') &&
    chain[i+1]?.url?.startsWith('https://')
  );
  const hasLongChain = hopCount > 3;
  const finalStep = chain[chain.length - 1] || {};

  container.innerHTML = `
    <!-- Summary -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Redirect Chain Summary</div>
      ${checkItem('Total hops', hopCount <= 2 ? 'pass' : hopCount <= 3 ? 'warn' : 'fail',
        `${hopCount} hop${hopCount !== 1 ? 's' : ''} in redirect chain`,
        hopCount > 2 ? 'Long redirect chains slow page loading and dilute PageRank — aim for 1 direct redirect max' : '')}
      ${checkItem('HTTP→HTTPS redirect', hasHttpToHttps ? 'info' : 'pass',
        hasHttpToHttps ? 'HTTP to HTTPS redirect detected (good if only 1 hop)' : 'No HTTP→HTTPS issue detected')}
      ${checkItem('Final destination status', finalStep.status === 200 ? 'pass' : 'fail',
        finalStep.url ? `${finalStep.status} — ${finalStep.url?.slice(0,60)}` : 'Unknown',
        finalStep.status !== 200 ? 'Final destination returned a non-200 status — check if the page exists' : '')}
      ${hasLongChain ? `<div class="check-item check-fail">
        <span class="check-icon">❌</span>
        <div class="check-body">
          <span class="check-label">Redirect chain is too long (${hopCount} hops)</span>
          <span class="check-fix">💡 Consolidate redirects to go directly from source to destination in 1 hop</span>
        </div>
      </div>` : ''}
    </div>

    <!-- Chain Visualization -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Redirect Chain (${hopCount} step${hopCount !== 1 ? 's' : ''})</div>
      ${chain.map((step, i) => `
        <div class="redirect-step">
          <span style="font-size:10px;color:var(--text-3);min-width:20px">#${i+1}</span>
          <span class="redirect-status status-${step.status}">${step.status || '?'}</span>
          <span class="redirect-url" title="${step.url}">${step.url?.slice(0,55) || 'Unknown URL'}</span>
          <span class="badge badge-neutral">${step.type || ''}</span>
        </div>
        ${i < chain.length - 1 ? '<div class="redirect-arrow" style="text-align:center;padding:2px 0;color:var(--text-3)">↓</div>' : ''}
      `).join('')}
    </div>

    <!-- Tips -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Redirect Best Practices</div>
      ${[
        { icon: '✅', tip: 'Use 301 (Permanent) redirects for moved pages — passes 90%+ of link equity' },
        { icon: '⚠️', tip: 'Avoid 302 (Temporary) redirects for permanent moves — they don\'t pass full PageRank' },
        { icon: '🔗', tip: 'Keep redirect chains to 1 hop maximum' },
        { icon: '🔒', tip: 'Always redirect HTTP → HTTPS (and www → non-www or vice versa)' },
        { icon: '❌', tip: 'Avoid redirect loops at all costs — they block search engine crawling' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
