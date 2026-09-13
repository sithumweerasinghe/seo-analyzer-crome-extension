// popup/popup.js
import { calculateScore } from '../modules/score-engine.js';

// Pages where content scripts cannot run
const BLOCKED_SCHEMES = ['chrome:', 'chrome-extension:', 'about:', 'edge:', 'brave:'];

function isScriptable(url) {
  try {
    const u = new URL(url);
    if (BLOCKED_SCHEMES.includes(u.protocol)) return false;
    if (u.hostname === 'chrome.google.com') return false; // Web Store
    return true;
  } catch {
    return false;
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  // Show domain
  try {
    document.getElementById('popup-domain').textContent = new URL(tab.url).hostname;
  } catch {
    document.getElementById('popup-domain').textContent = 'N/A';
  }

  // Block unscriptable pages early
  if (!isScriptable(tab.url)) {
    renderUnsupported();
    setupButtons(tab);
    return;
  }

  // Try to get cached score
  try {
    const cached = await chrome.storage.session.get(`score_${tab.id}`);
    const cachedScore = cached[`score_${tab.id}`];
    if (cachedScore !== undefined) renderScore(cachedScore);
  } catch (_) {}

  loadPageData(tab);
  setupButtons(tab);
}

function setupButtons(tab) {
  // Open side panel
  document.getElementById('open-panel-btn')?.addEventListener('click', async () => {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch (_) {}
    window.close();
  });

  // Settings
  document.getElementById('settings-btn')?.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Re-scan
  document.getElementById('rescan-btn')?.addEventListener('click', () => {
    try { chrome.storage.session.remove(`score_${tab.id}`); } catch (_) {}
    loadPageData(tab);
  });
}

async function loadPageData(tab) {
  try {
    // 1. Inject the content script (silently skip if already injected or page blocks it)
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
    } catch (_) {
      // Script may already be injected — that's fine
    }

    // 2. Send message with retry logic — content script needs a moment to register listener
    const response = await sendMessageWithRetry(tab.id, { action: 'scrapePageData' }, 3, 300);

    if (!response?.ok) {
      renderError('Page analysis failed. Try refreshing the page.');
      return;
    }

    const data = response.data;
    const score = calculateScore(data);
    renderScore(score.overall);
    renderQuickStats(data);
    renderQuickChecks(data);

    // Update badge
    try {
      const color = score.overall >= 80 ? '#00c864' : score.overall >= 50 ? '#ffcc00' : '#ff4466';
      await chrome.action.setBadgeBackgroundColor({ color, tabId: tab.id });
      await chrome.action.setBadgeText({ text: String(score.overall), tabId: tab.id });
      await chrome.storage.session.set({ [`score_${tab.id}`]: score.overall });
    } catch (_) {}

  } catch (err) {
    renderError('Could not connect to this page.');
  }
}

/**
 * Send a message to a tab's content script, retrying if the receiving end
 * isn't ready yet (runtime.lastError: "Receiving end does not exist").
 */
function sendMessageWithRetry(tabId, message, maxRetries = 3, delayMs = 300) {
  return new Promise((resolve) => {
    let attempts = 0;

    function attempt() {
      attempts++;
      chrome.tabs.sendMessage(tabId, message, (response) => {
        // ALWAYS read lastError to prevent the "Unchecked runtime.lastError" warning
        const err = chrome.runtime.lastError;
        if (err) {
          if (attempts < maxRetries) {
            // Content script not ready yet — wait and retry
            setTimeout(attempt, delayMs);
          } else {
            resolve(null); // Give up after max retries
          }
          return;
        }
        resolve(response);
      });
    }

    attempt();
  });
}

function renderScore(score) {
  const wrap = document.getElementById('score-wrap');
  if (!wrap) return;
  const color = score >= 80 ? '#00ff88' : score >= 50 ? '#ffcc00' : '#ff4466';
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
  const gradeColors = {
    A: 'rgba(0,255,136,0.15)', B: 'rgba(100,200,100,0.12)',
    C: 'rgba(255,204,0,0.15)', D: 'rgba(255,150,0,0.15)', F: 'rgba(255,68,102,0.15)'
  };

  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;

  wrap.innerHTML = `
    <svg width="96" height="96" viewBox="0 0 96 96" class="score-ring">
      <circle cx="48" cy="48" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="7"/>
      <circle cx="48" cy="48" r="${r}" fill="none" stroke="${color}" stroke-width="7"
        stroke-dasharray="${circ}" stroke-dashoffset="${circ}"
        stroke-linecap="round" transform="rotate(-90 48 48)"
        class="ring-progress" style="--target-offset:${offset};--circ:${circ}"/>
      <text x="48" y="54" text-anchor="middle" fill="${color}" font-size="22" font-weight="800" font-family="Inter">${score}</text>
    </svg>
    <div class="score-info">
      <span class="score-num" style="color:${color}">${score}</span>
      <span class="score-lbl">SEO Score</span>
      <span class="score-grade" style="background:${gradeColors[grade]};color:${color}">Grade ${grade}</span>
    </div>
  `;
}

function renderQuickStats(data) {
  const el = document.getElementById('quick-stats');
  if (el) el.style.display = 'grid';
  const qs = [
    ['words', data.wordCount || 0],
    ['links', data.links?.length || 0],
    ['imgs',  data.images?.length || 0]
  ];
  qs.forEach(([id, val]) => {
    const cell = document.getElementById(`qs-${id}`)?.querySelector('.qs-val');
    if (cell) cell.textContent = val.toLocaleString();
  });
}

function renderQuickChecks(data) {
  const checks = document.getElementById('quick-checks');
  if (!checks) return;
  checks.style.display = 'block';

  const items = [
    {
      icon: '📄', text: 'Title',
      status: !data.title ? 'fail' : data.title.length >= 30 && data.title.length <= 70 ? 'pass' : 'warn',
      badge: data.title ? `${data.title.length}c` : 'Missing'
    },
    {
      icon: '📝', text: 'Meta Description',
      status: !data.metaDescription ? 'fail' : data.metaDescription.length >= 100 ? 'pass' : 'warn',
      badge: data.metaDescription ? `${data.metaDescription.length}c` : 'Missing'
    },
    {
      icon: '🔒', text: 'HTTPS',
      status: data.isHttps ? 'pass' : 'fail',
      badge: data.isHttps ? 'Yes' : 'No'
    },
    {
      icon: '📱', text: 'Viewport',
      status: data.hasViewport ? 'pass' : 'fail',
      badge: data.hasViewport ? 'Yes' : 'No'
    },
    {
      icon: 'H1', text: 'H1 Tag',
      status: data.h1s?.length === 1 ? 'pass' : data.h1s?.length === 0 ? 'fail' : 'warn',
      badge: `${data.h1s?.length || 0} found`
    },
  ];

  checks.innerHTML = items.map(item => `
    <div class="qc-item">
      <span class="qc-icon">${item.icon}</span>
      <span class="qc-text">${item.text}</span>
      <span class="qc-badge qc-${item.status}">${item.badge}</span>
    </div>
  `).join('');
}

function renderUnsupported() {
  const wrap = document.getElementById('score-wrap');
  if (wrap) wrap.innerHTML = `
    <div style="text-align:center;color:#6677aa;font-size:11px;padding:8px">
      <div style="font-size:24px;margin-bottom:8px">🚫</div>
      <div style="font-weight:600;color:#a0a0cc;margin-bottom:4px">Page not supported</div>
      <div>Open a regular website<br>to analyze its SEO</div>
    </div>`;
}

function renderError(msg = "Can't analyze this page") {
  const wrap = document.getElementById('score-wrap');
  if (wrap) wrap.innerHTML = `
    <div style="text-align:center;color:#6677aa;font-size:11px;padding:8px">
      <div style="font-size:24px;margin-bottom:8px">⚠️</div>
      <div>${msg}</div>
    </div>`;
}

init().catch(console.error);
