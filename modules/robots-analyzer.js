// modules/robots-analyzer.js — Robots.txt & Sitemap analyzer
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem, initCollapseHandlers } from '../utils/dom-utils.js';

export async function renderRobots(container, data) {
  showLoading(container, 'Fetching robots.txt & sitemap.xml…');

  const [robotsRes, sitemapRes] = await Promise.all([
    sendToBackground('fetchRobots', { url: data.url }),
    sendToBackground('fetchSitemap', { url: data.url })
  ]);

  const robotsText = robotsRes?.text || '';
  const robotsStatus = robotsRes?.status || 0;
  const sitemapText = sitemapRes?.text || '';
  const sitemapStatus = sitemapRes?.status || 0;

  // Parse robots.txt
  const robotsRules = parseRobots(robotsText);
  const currentPath = new URL(data.url).pathname;
  const isBlocked = isPathBlocked(currentPath, robotsRules);
  const hasSitemapRef = robotsText.toLowerCase().includes('sitemap:');

  // Parse sitemap
  const sitemapUrls = parseSitemap(sitemapText);
  const isInSitemap = sitemapUrls.some(u => u.includes(data.url) || data.url.includes(u.replace(/^https?:\/\/[^/]+/, '')));

  container.innerHTML = `
    <!-- Robots.txt -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>robots.txt Analysis</div>
      ${checkItem('robots.txt found', robotsStatus === 200 ? 'pass' : 'fail',
        robotsStatus === 200 ? `200 OK — ${robotsRes.url}` : `Status: ${robotsStatus}`,
        robotsStatus !== 200 ? 'Create a robots.txt file at your domain root to control search engine crawling' : '')}
      ${checkItem('Current page blocked?', isBlocked ? 'fail' : 'pass',
        isBlocked ? `⚠️ Current path "${currentPath}" is BLOCKED by robots.txt!` : `Current path is allowed for crawling ✓`,
        isBlocked ? 'Remove the Disallow rule blocking this path in robots.txt' : '')}
      ${checkItem('Sitemap referenced', hasSitemapRef ? 'pass' : 'warn',
        hasSitemapRef ? 'Sitemap URL found in robots.txt ✓' : 'No Sitemap: directive in robots.txt',
        !hasSitemapRef ? 'Add "Sitemap: https://yourdomain.com/sitemap.xml" to robots.txt' : '')}
    </div>

    <!-- robots.txt Content -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>robots.txt Rules</div>
      ${robotsRules.length ? `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>User-Agent</th><th>Rule</th><th>Path</th></tr></thead>
            <tbody>
              ${robotsRules.slice(0,20).map(r => `
                <tr>
                  <td style="color:var(--purple)">${r.agent}</td>
                  <td><span class="badge ${r.rule==='Disallow'?'badge-fail':'badge-pass'}">${r.rule}</span></td>
                  <td style="font-family:monospace;font-size:10px">${r.path || '/'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${robotsRules.length > 20 ? `<div style="font-size:11px;color:var(--text-3);text-align:center;padding:8px">+${robotsRules.length-20} more rules</div>` : ''}
      ` : '<div style="color:var(--text-3);font-size:12px">No rules found or robots.txt is empty</div>'}
    </div>

    <!-- Raw robots.txt -->
    <div class="collapse-header" data-collapse>
      <span class="collapse-title">View Raw robots.txt</span>
      <span class="collapse-arrow">▼</span>
    </div>
    <div class="collapse-body">
      <div class="diff-code">${escHtml(robotsText.slice(0, 2000) || 'Could not fetch robots.txt')}</div>
    </div>

    <!-- Sitemap.xml -->
    <div class="card" style="margin-top:12px">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>sitemap.xml Analysis</div>
      ${checkItem('sitemap.xml found', sitemapStatus === 200 ? 'pass' : 'warn',
        sitemapStatus === 200 ? `200 OK — ${sitemapUrls.length} URLs found` : `Status: ${sitemapStatus}`,
        sitemapStatus !== 200 ? 'Create a sitemap.xml and submit it to Google Search Console' : '')}
      ${sitemapStatus === 200 ? checkItem('Current page in sitemap', isInSitemap ? 'pass' : 'warn',
        isInSitemap ? 'Current URL found in sitemap ✓' : 'Current URL NOT found in sitemap',
        !isInSitemap ? 'Add this URL to your sitemap so Google can discover and index it' : '') : ''}
    </div>

    <!-- Sitemap URLs Preview -->
    ${sitemapUrls.length ? `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Sitemap URLs (${sitemapUrls.length} total, showing first 15)</div>
      ${sitemapUrls.slice(0,15).map(u => `
        <div class="check-item check-info" style="padding:4px 8px">
          <span class="check-icon" style="font-size:10px">🔗</span>
          <div class="check-body"><span class="check-detail">${u}</span></div>
        </div>
      `).join('')}
    </div>` : ''}
  `;

  // Wire up collapse headers — CSP-safe (no inline onclick)
  initCollapseHandlers(container);
}

function parseRobots(text) {
  if (!text) return [];
  const rules = [];
  let currentAgent = '*';
  text.split('\n').forEach(line => {
    line = line.trim();
    if (line.startsWith('#') || !line) return;
    const [key, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    if (key.toLowerCase() === 'user-agent') currentAgent = value;
    else if (key.toLowerCase() === 'disallow') rules.push({ agent: currentAgent, rule: 'Disallow', path: value });
    else if (key.toLowerCase() === 'allow') rules.push({ agent: currentAgent, rule: 'Allow', path: value });
  });
  return rules;
}

function isPathBlocked(path, rules) {
  const relevantRules = rules.filter(r => r.agent === '*' || r.agent === 'Googlebot');
  for (const rule of relevantRules) {
    if (rule.rule === 'Disallow' && rule.path && path.startsWith(rule.path)) return true;
  }
  return false;
}

function parseSitemap(xml) {
  if (!xml) return [];
  const matches = xml.match(/<loc>([^<]+)<\/loc>/g) || [];
  return matches.map(m => m.replace(/<\/?loc>/g, '').trim());
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
