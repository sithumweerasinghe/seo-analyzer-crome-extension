// modules/backlink.js — Domain Authority & Backlink overview
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem, progressBar } from '../utils/dom-utils.js';

export async function renderBacklinks(container, data) {
  const domain = new URL(data.url).hostname;
  const { settings = {} } = await chrome.storage.local.get('settings');
  const apiKey = settings.openPageRankKey;

  if (!apiKey) {
    container.innerHTML = `
      <div class="card">
        <div class="card-title"><span class="dot"></span>Backlink & Domain Authority</div>
        <div class="check-item check-warn">
          <span class="check-icon">⚠️</span>
          <div class="check-body">
            <span class="check-label">OpenPageRank API key not configured</span>
            <span class="check-detail">Free key available at openpagerank.com</span>
            <span class="check-fix">💡 Go to Settings and add your free OpenPageRank API key</span>
          </div>
        </div>
      </div>
      ${renderDomainInfo(domain)}
      ${renderBacklinkTips()}
    `;
    return;
  }

  showLoading(container, `Fetching domain authority for ${domain}…`);
  const res = await sendToBackground('fetchOpenPageRank', { domain, apiKey });
  const result = res?.data?.response?.[0] || {};

  const pageRank = parseFloat(result.page_rank_decimal) || 0;
  const rank = result.rank || 'N/A';
  const rankColor = pageRank >= 7 ? 'var(--green)' : pageRank >= 4 ? 'var(--yellow)' : 'var(--red)';

  container.innerHTML = `
    <!-- Domain Rating -->
    <div class="card" style="text-align:center">
      <div class="card-title"><span class="dot"></span>Domain Authority — ${domain}</div>
      <div style="margin:12px 0">
        <div style="font-size:48px;font-weight:800;color:${rankColor}">${pageRank.toFixed(1)}</div>
        <div style="font-size:12px;color:var(--text-3)">PageRank Score / 10</div>
      </div>
      ${progressBar(pageRank * 10, 100, rankColor)}
      <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-3);margin-top:4px">
        <span style="color:var(--red)">0–3: Low</span>
        <span style="color:var(--yellow)">4–6: Medium</span>
        <span style="color:var(--green)">7–10: High</span>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:${rankColor}">${pageRank.toFixed(1)}</span>
        <div class="stat-label">PageRank</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${rank}</span>
        <div class="stat-label">Global Rank</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--purple)">${result.external_backlinks || 'N/A'}</span>
        <div class="stat-label">Backlinks</div>
      </div>
    </div>

    ${renderDomainInfo(domain)}
    ${renderBacklinkTips()}
  `;
}

function renderDomainInfo(domain) {
  return `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Domain Profile</div>
      <div class="check-item check-info">
        <span class="check-icon">🌐</span>
        <div class="check-body">
          <span class="check-label">Domain: ${domain}</span>
          <span class="check-fix">💡 View full backlink profile on: ahrefs.com, moz.com, or semrush.com</span>
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <a href="https://moz.com/domain-analysis?site=${encodeURIComponent(domain)}" target="_blank" class="seo-btn seo-btn-secondary" style="text-decoration:none;font-size:10px">📊 Moz</a>
        <a href="https://ahrefs.com/website-authority-checker/?target=${encodeURIComponent(domain)}" target="_blank" class="seo-btn seo-btn-secondary" style="text-decoration:none;font-size:10px">📈 Ahrefs</a>
        <a href="https://www.semrush.com/analytics/overview/?q=${encodeURIComponent(domain)}" target="_blank" class="seo-btn seo-btn-secondary" style="text-decoration:none;font-size:10px">🔍 SEMrush</a>
      </div>
    </div>`;
}

function renderBacklinkTips() {
  return `
    <div class="card">
      <div class="card-title"><span class="dot"></span>How to Build Backlinks</div>
      ${[
        { icon: '✍️', tip: 'Create high-quality, shareable content (guides, original research, infographics)' },
        { icon: '📰', tip: 'Guest post on relevant industry blogs and websites' },
        { icon: '🔗', tip: 'Find broken links on other sites and offer your content as a replacement' },
        { icon: '📣', tip: 'Submit your site to quality directories and local business listings' },
        { icon: '🤝', tip: 'Build relationships with journalists and bloggers in your niche (HARO)' },
        { icon: '📱', tip: 'Share content on social media to attract natural links' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>`;
}
