// sidepanel/sidepanel.js — Main router and panel controller
import { scoreRing, showLoading, showError, checkItem, progressBar, badge, formatBytes, truncate, createTable } from '../utils/dom-utils.js';
import { sendToBackground, getActiveTab, sendToContentScript } from '../utils/messaging.js';

// ─── Module imports ───────────────────────────────────────────────────────────
import { renderOnPage } from '../modules/on-page-seo.js';
import { renderSerpPreview } from '../modules/serp-preview.js';
import { renderSocialPreview } from '../modules/social-preview.js';
import { renderImageSeo } from '../modules/image-seo.js';
import { renderSchema } from '../modules/schema-checker.js';
import { renderKeywords } from '../modules/keyword-analyzer.js';
import { renderReadability } from '../modules/readability.js';
import { renderContentQuality } from '../modules/content-quality.js';
import { renderTechnical } from '../modules/technical-seo.js';
import { renderRobots } from '../modules/robots-analyzer.js';
import { renderRedirects } from '../modules/redirect-checker.js';
import { renderHeaders } from '../modules/http-headers.js';
import { renderCanonical } from '../modules/canonical-validator.js';
import { renderHreflang } from '../modules/hreflang.js';
import { renderJsDiff } from '../modules/js-seo-diff.js';
import { renderDomHealth } from '../modules/dom-health.js';
import { renderPageSpeed } from '../modules/pagespeed.js';
import { renderResources } from '../modules/resource-analyzer.js';
import { renderLinks } from '../modules/link-checker.js';
import { renderBacklinks } from '../modules/backlink.js';
import { renderLinkGraph } from '../modules/internal-link-graph.js';
import { renderLocation } from '../modules/location-sim.js';
import { renderEeat } from '../modules/eeat-local.js';
import { renderCompetitor } from '../modules/competitor.js';
import { renderSnippets } from '../modules/featured-snippet.js';
import { renderAmp } from '../modules/amp-validator.js';
import { renderExport } from '../modules/export.js';
import { calculateScore } from '../modules/score-engine.js';

// ─── State ────────────────────────────────────────────────────────────────────
let pageData = null;
let currentTab = null;
let currentPanel = 'dashboard';
let isScanning = false;

// ─── Panel map ────────────────────────────────────────────────────────────────
const PANELS = {
  dashboard: { title: '🏠 Dashboard', icon: '🏠', render: renderDashboard },
  onpage:    { title: '📄 On-Page SEO', render: renderOnPage },
  keywords:  { title: '🔑 Keywords', render: renderKeywords },
  readability: { title: '📖 Readability', render: renderReadability },
  content:   { title: '📝 Content Quality', render: renderContentQuality },
  images:    { title: '🖼️ Image SEO', render: renderImageSeo },
  schema:    { title: '📊 Schema / Structured Data', render: renderSchema },
  serp:      { title: '👁️ SERP Preview', render: renderSerpPreview },
  social:    { title: '📱 Social Preview', render: renderSocialPreview },
  technical: { title: '⚙️ Technical SEO', render: renderTechnical },
  robots:    { title: '🤖 Robots & Sitemap', render: renderRobots },
  redirects: { title: '↩️ Redirect Chain', render: renderRedirects },
  headers:   { title: '📡 HTTP Headers', render: renderHeaders },
  canonical: { title: '🔗 Canonical Checker', render: renderCanonical },
  hreflang:  { title: '🌐 Hreflang', render: renderHreflang },
  jsdiff:    { title: '🔍 JS SEO Diff', render: renderJsDiff },
  domhealth: { title: '🏗️ DOM Health', render: renderDomHealth },
  pagespeed: { title: '⚡ PageSpeed / Core Web Vitals', render: renderPageSpeed },
  resources: { title: '📦 Resource Analyzer', render: renderResources },
  links:     { title: '🔗 Link Checker', render: renderLinks },
  backlinks: { title: '🏅 Backlinks & Domain Authority', render: renderBacklinks },
  linkgraph: { title: '🕸️ Internal Link Graph', render: renderLinkGraph },
  location:  { title: '📍 Location Simulator', render: renderLocation },
  eeat:      { title: '🏆 E-E-A-T & Local SEO', render: renderEeat },
  competitor: { title: '🆚 Competitor Compare', render: renderCompetitor },
  snippets:  { title: '⭐ Featured Snippets', render: renderSnippets },
  amp:       { title: '⚡ AMP Validator', render: renderAmp },
  export:    { title: '📤 Export Report', render: renderExport },
  history:   { title: '🕐 Scan History', render: renderHistory },
  settings:  { title: '⚙️ Settings', render: renderSettings },
};

// ─── Startup ──────────────────────────────────────────────────────────────────
async function init() {
  setupNavigation();
  currentTab = await getActiveTab();
  await scanPage();
}

// ─── Navigation ───────────────────────────────────────────────────────────────
function setupNavigation() {
  document.querySelectorAll('.nav-btn[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => {
      const panel = btn.dataset.panel;
      switchPanel(panel);
    });
  });
}

function switchPanel(panelId) {
  currentPanel = panelId;
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.panel === panelId);
  });
  if (pageData) renderPanel(panelId);
}

// ─── Scanning ─────────────────────────────────────────────────────────────────
async function scanPage() {
  if (isScanning) return;
  isScanning = true;

  const container = document.getElementById('panel-container');
  showLoading(container, 'Analyzing page SEO…');

  try {
    currentTab = await getActiveTab();
    if (!currentTab?.id) throw new Error('No active tab found');

    // Inject content script if not already there
    try {
      await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        files: ['content/content.js']
      });
    } catch (_) { /* Already injected */ }

    // Get page data from content script
    const response = await sendToContentScript(currentTab.id, { action: 'scrapePageData' });
    if (!response?.ok) throw new Error(response?.error || 'Failed to scrape page');

    pageData = response.data;

    // Calculate and set badge score
    const score = calculateScore(pageData);
    pageData._score = score;
    await sendToBackground('setBadge', { score: score.overall });

    // Save to history
    await sendToBackground('saveHistory', {
      entry: {
        url: pageData.url,
        title: pageData.title,
        score: score.overall,
        favicon: pageData.favicon
      }
    });

    renderPanel(currentPanel);
  } catch (err) {
    showError(container, `Failed to analyze page: ${err.message}`);
  } finally {
    isScanning = false;
  }
}

// ─── Panel Renderer ───────────────────────────────────────────────────────────
function renderPanel(panelId) {
  const container = document.getElementById('panel-container');
  const panel = PANELS[panelId];
  if (!panel) return;

  container.innerHTML = `
    <div class="panel-header">
      <h2>${panel.title}</h2>
      <button class="scan-btn" id="rescan-btn">↻ Re-scan</button>
    </div>
    <div class="panel-body fade-in" id="panel-body"></div>
  `;

  document.getElementById('rescan-btn')?.addEventListener('click', scanPage);

  const body = document.getElementById('panel-body');
  try {
    panel.render(body, pageData, { currentTab, scanPage, switchPanel });
  } catch (err) {
    showError(body, `Error rendering panel: ${err.message}`);
    console.error(err);
  }
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function renderDashboard(container, data) {
  const score = data._score;
  const grade = getGrade(score.overall);

  const categories = [
    { key: 'onPage', label: 'On-Page', icon: '📄', panel: 'onpage' },
    { key: 'technical', label: 'Technical', icon: '⚙️', panel: 'technical' },
    { key: 'content', label: 'Content', icon: '📝', panel: 'content' },
    { key: 'performance', label: 'Performance', icon: '⚡', panel: 'pagespeed' },
    { key: 'links', label: 'Links', icon: '🔗', panel: 'links' },
    { key: 'social', label: 'Social', icon: '📱', panel: 'social' },
  ];

  const url = new URL(data.url);

  container.innerHTML = `
    <!-- URL Banner -->
    <div class="card" style="margin-bottom:10px;padding:10px 14px;">
      <div style="font-size:10px;color:var(--text-3);margin-bottom:2px">Analyzing</div>
      <div class="url-tag">${truncate(data.url, 55)}</div>
    </div>

    <!-- Score Ring -->
    <div class="card" style="text-align:center;">
      <div class="card-title"><span class="dot"></span>Overall SEO Score</div>
      <div class="score-ring-wrap">
        ${scoreRing(score.overall, 100)}
        <span class="score-grade grade-${grade}">${grade} Grade</span>
        <span class="score-label">${getScoreLabel(score.overall)}</span>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:var(--green)">${data.wordCount}</span>
        <div class="stat-label">Words</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${data.links?.length || 0}</span>
        <div class="stat-label">Links</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--purple)">${data.images?.length || 0}</span>
        <div class="stat-label">Images</div>
      </div>
    </div>

    <!-- Category Scores -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Category Breakdown</div>
      ${categories.map(cat => `
        <div class="keyword-row" style="cursor:pointer" data-panel="${cat.panel}">
          <span style="font-size:13px">${cat.icon}</span>
          <span class="keyword-word">${cat.label}</span>
          <span class="keyword-bar-wrap">${progressBar(score[cat.key] || 0)}</span>
          <span class="keyword-count" style="color:${getScoreColor(score[cat.key] || 0)};font-weight:700">${score[cat.key] || 0}</span>
        </div>
      `).join('')}
    </div>

    <!-- Issues Summary -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--red)"></span>Top Issues to Fix</div>
      ${getTopIssues(data, score).map(issue =>
        checkItem(issue.label, issue.status, issue.detail, issue.fix)
      ).join('') || '<div style="color:var(--text-3);font-size:12px;text-align:center;padding:12px">🎉 No critical issues found!</div>'}
    </div>

    <!-- Quick Actions -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Quick Actions</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="seo-btn" data-panel="serp">👁️ SERP Preview</button>
        <button class="seo-btn seo-btn-secondary" data-panel="pagespeed">⚡ PageSpeed</button>
        <button class="seo-btn seo-btn-secondary" data-panel="export">📤 Export</button>
      </div>
    </div>
  `;

  // Wire up all [data-panel] elements via event delegation — NO inline onclick (CSP)
  container.querySelectorAll('[data-panel]').forEach(el => {
    el.addEventListener('click', () => switchPanel(el.dataset.panel));
  });
}

// ─── History Panel ────────────────────────────────────────────────────────────
async function renderHistory(container) {
  showLoading(container, 'Loading history…');
  const { scanHistory = [] } = await sendToBackground('getHistory');
  if (!scanHistory.length) {
    showError(container, 'No scan history yet. Scan some pages first!');
    return;
  }
  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Last ${scanHistory.length} Scans</div>
      ${scanHistory.map(h => `
        <div class="check-item">
          <span style="font-size:20px">${scoreRing(h.score || 0, 36)}</span>
          <div class="check-body">
            <span class="check-label">${truncate(h.title || 'Untitled', 45)}</span>
            <span class="check-detail">${truncate(h.url, 50)}</span>
            <span class="check-detail" style="color:var(--text-3)">${new Date(h.timestamp).toLocaleString()}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// ─── Settings Panel ───────────────────────────────────────────────────────────
async function renderSettings(container) {
  const settings = await sendToBackground('getSettings');
  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>API Keys</div>

      <div class="serp-editor">
        <label>Google API Key (PageSpeed Insights)</label>
        <input type="password" class="seo-input" id="s-google-key" value="${settings.googleApiKey || ''}" placeholder="AIza...">
        <div class="char-count">Free tier works without a key (rate limited)</div>
      </div>

      <div class="serp-editor" style="margin-top:10px">
        <label>OpenPageRank API Key (free at openpagerank.com)</label>
        <input type="password" class="seo-input" id="s-opr-key" value="${settings.openPageRankKey || ''}" placeholder="Your key">
      </div>
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Preferences</div>

      <div class="check-item">
        <div class="check-body">
          <span class="check-label">Scan on Page Load</span>
          <span class="check-detail">Auto-analyze when opening extension</span>
        </div>
        <input type="checkbox" id="s-scanload" ${settings.scanOnLoad ? 'checked' : ''}>
      </div>

      <div class="check-item">
        <div class="check-body">
          <span class="check-label">Badge: Show SEO Score</span>
          <span class="check-detail">Display score number on extension icon</span>
        </div>
        <input type="checkbox" id="s-badge" ${settings.badgeMode === 'score' ? 'checked' : ''}>
      </div>
    </div>

    <button class="seo-btn" id="save-settings-btn" style="width:100%">💾 Save Settings</button>
    <div id="save-msg" style="text-align:center;font-size:11px;color:var(--green);margin-top:8px;display:none">
      ✅ Settings saved!
    </div>
  `;

  document.getElementById('save-settings-btn').addEventListener('click', async () => {
    const newSettings = {
      googleApiKey: document.getElementById('s-google-key').value.trim(),
      openPageRankKey: document.getElementById('s-opr-key').value.trim(),
      scanOnLoad: document.getElementById('s-scanload').checked,
      badgeMode: document.getElementById('s-badge').checked ? 'score' : 'icon',
    };
    await sendToBackground('saveSettings', { settings: newSettings });
    const msg = document.getElementById('save-msg');
    msg.style.display = 'block';
    setTimeout(() => msg.style.display = 'none', 2000);
  });
}

// ─── Score Helpers ────────────────────────────────────────────────────────────
function getGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function getScoreLabel(score) {
  if (score >= 90) return '🎉 Excellent — Top-tier SEO health';
  if (score >= 80) return '✅ Good — Minor improvements possible';
  if (score >= 70) return '⚠️ Fair — Several issues to address';
  if (score >= 50) return '⚠️ Poor — Significant improvements needed';
  return '❌ Critical — Major SEO issues found';
}

function getScoreColor(score) {
  if (score >= 80) return 'var(--green)';
  if (score >= 50) return 'var(--yellow)';
  return 'var(--red)';
}

// ─── Top Issues Extractor ─────────────────────────────────────────────────────
function getTopIssues(data, score) {
  const issues = [];

  if (!data.title) {
    issues.push({ label: 'Missing page title', status: 'fail', fix: 'Add a <title> tag to your page' });
  } else if (data.title.length > 70) {
    issues.push({ label: 'Title too long', status: 'warn', detail: `${data.title.length} chars`, fix: 'Keep title under 60 characters' });
  } else if (data.title.length < 30) {
    issues.push({ label: 'Title too short', status: 'warn', detail: `${data.title.length} chars`, fix: 'Expand title to 50–60 characters' });
  }

  if (!data.metaDescription) {
    issues.push({ label: 'Missing meta description', status: 'fail', fix: 'Add a meta description (140–160 chars)' });
  } else if (data.metaDescription.length > 160) {
    issues.push({ label: 'Meta description too long', status: 'warn', detail: `${data.metaDescription.length} chars`, fix: 'Shorten to under 160 characters' });
  }

  if (!data.h1s?.length) {
    issues.push({ label: 'No H1 heading found', status: 'fail', fix: 'Add exactly one H1 heading on the page' });
  } else if (data.h1s.length > 1) {
    issues.push({ label: `Multiple H1 tags (${data.h1s.length})`, status: 'warn', fix: 'Use only one H1 per page' });
  }

  if (!data.canonical) {
    issues.push({ label: 'No canonical tag', status: 'warn', fix: 'Add <link rel="canonical" href="..."> to prevent duplicate content' });
  }

  if (!data.hasViewport) {
    issues.push({ label: 'Missing viewport meta tag', status: 'fail', fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">' });
  }

  if (!data.isHttps) {
    issues.push({ label: 'Page not served over HTTPS', status: 'fail', fix: 'Install an SSL certificate and enforce HTTPS' });
  }

  if (data.wordCount < 300) {
    issues.push({ label: 'Thin content', status: 'warn', detail: `${data.wordCount} words`, fix: 'Aim for at least 300–500 words of quality content' });
  }

  const imgsMissingAlt = data.images?.filter(i => !i.hasAlt || i.altIsEmpty) || [];
  if (imgsMissingAlt.length > 0) {
    issues.push({ label: `${imgsMissingAlt.length} images missing alt text`, status: 'warn', fix: 'Add descriptive alt attributes to all images' });
  }

  if (data.renderBlockingScripts > 3) {
    issues.push({ label: `${data.renderBlockingScripts} render-blocking scripts`, status: 'warn', fix: 'Add defer or async to non-critical scripts' });
  }

  if (data.domNodeCount > 1500) {
    issues.push({ label: `Large DOM (${data.domNodeCount} nodes)`, status: 'warn', fix: 'Reduce DOM complexity for better performance' });
  }

  return issues.slice(0, 6); // Max 6 top issues
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
init().catch(err => {
  const container = document.getElementById('panel-container');
  showError(container, `Failed to initialize: ${err.message}`);
});
