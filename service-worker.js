// SEO Master Pro — Service Worker (MV3)
// Handles: tab events, badge updates, redirect chain checks, robots/sitemap fetching, API caching

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// ─── Startup ────────────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({
    scanHistory: [],
    settings: {
      googleApiKey: '',
      openPageRankKey: '',
      scanOnLoad: false,
      badgeMode: 'score',
      autoHighlight: false,
      exportFormat: 'pdf'
    }
  });
  console.log('[SEO Master Pro] Installed');
});

// ─── Side Panel Setup ───────────────────────────────────────────────────────
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});

// ─── Tab Updated: clear cache + update badge ────────────────────────────────
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== 'complete') return;
  const cached = await chrome.storage.session.get(`score_${tabId}`);
  if (!cached[`score_${tabId}`]) {
    await chrome.action.setBadgeText({ text: '', tabId });
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await chrome.storage.session.remove([`score_${tabId}`, `pageData_${tabId}`]);
});

// ─── Badge helpers ───────────────────────────────────────────────────────────
async function setBadge(tabId, score) {
  const color = score >= 80 ? '#00ff88' : score >= 50 ? '#ffcc00' : '#ff4466';
  await chrome.action.setBadgeBackgroundColor({ color, tabId });
  await chrome.action.setBadgeText({ text: String(score), tabId });
  await chrome.storage.session.set({ [`score_${tabId}`]: score });
}

// ─── Message Handler ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      switch (message.action) {

        case 'openSidePanel': {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          await chrome.sidePanel.open({ windowId: tab.windowId });
          sendResponse({ ok: true });
          break;
        }

        case 'setBadge': {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          await setBadge(tab.id, message.score);
          sendResponse({ ok: true });
          break;
        }

        case 'fetchRobots': {
          const url = new URL(message.url);
          const robotsUrl = `${url.protocol}//${url.host}/robots.txt`;
          const res = await safeFetch(robotsUrl, { method: 'GET' });
          sendResponse({ text: res.text, status: res.status, url: robotsUrl });
          break;
        }

        case 'fetchSitemap': {
          const url = new URL(message.url);
          const sitemapUrl = `${url.protocol}//${url.host}/sitemap.xml`;
          const res = await safeFetch(sitemapUrl, { method: 'GET' });
          sendResponse({ text: res.text, status: res.status, url: sitemapUrl });
          break;
        }

        case 'checkRedirectChain': {
          const chain = await followRedirects(message.url);
          sendResponse({ chain });
          break;
        }

        case 'fetchHeaders': {
          const res = await safeFetch(message.url, { method: 'HEAD' });
          sendResponse({ headers: res.headers, status: res.status });
          break;
        }

        case 'fetchPageSource': {
          const res = await safeFetch(message.url, { method: 'GET' });
          sendResponse({ html: res.text, status: res.status });
          break;
        }

        case 'fetchPageSpeed': {
          const data = await fetchPageSpeed(message.url, message.strategy, message.apiKey);
          sendResponse({ data });
          break;
        }

        case 'fetchOpenPageRank': {
          const data = await fetchOpenPageRank(message.domain, message.apiKey);
          sendResponse({ data });
          break;
        }

        case 'fetchCompetitor': {
          const res = await safeFetch(message.url, { method: 'GET' });
          sendResponse({ html: res.text, status: res.status });
          break;
        }

        case 'saveHistory': {
          const { scanHistory = [] } = await chrome.storage.local.get('scanHistory');
          scanHistory.unshift({ ...message.entry, timestamp: Date.now() });
          if (scanHistory.length > 20) scanHistory.splice(20);
          await chrome.storage.local.set({ scanHistory });
          sendResponse({ ok: true });
          break;
        }

        case 'getHistory': {
          const { scanHistory = [] } = await chrome.storage.local.get('scanHistory');
          sendResponse({ scanHistory });
          break;
        }

        case 'getSettings': {
          const { settings = {} } = await chrome.storage.local.get('settings');
          sendResponse({ settings });
          break;
        }

        case 'saveSettings': {
          await chrome.storage.local.set({ settings: message.settings });
          sendResponse({ ok: true });
          break;
        }

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (err) {
      console.error('[SW Error]', err);
      sendResponse({ error: err.message });
    }
  })();
  return true; // Keep channel open for async
});

// ─── Safe Fetch ──────────────────────────────────────────────────────────────
async function safeFetch(url, options = {}) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeout);
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    const text = options.method === 'HEAD' ? '' : await res.text();
    return { status: res.status, headers, text, ok: res.ok };
  } catch (err) {
    return { status: 0, headers: {}, text: '', ok: false, error: err.message };
  }
}

// ─── Redirect Chain Follower ─────────────────────────────────────────────────
async function followRedirects(startUrl, maxHops = 10) {
  const chain = [];
  let url = startUrl;
  for (let i = 0; i < maxHops; i++) {
    try {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal
      });
      chain.push({ url, status: res.status, type: getRedirectType(res.status) });
      const location = res.headers.get('location');
      if (!location || res.status < 300 || res.status >= 400) break;
      url = location.startsWith('http') ? location : new URL(location, url).href;
    } catch (err) {
      chain.push({ url, status: 0, error: err.message });
      break;
    }
  }
  return chain;
}

function getRedirectType(status) {
  const types = { 200: 'OK', 301: 'Permanent', 302: 'Temporary', 303: 'See Other',
    307: 'Temporary', 308: 'Permanent', 404: 'Not Found', 500: 'Server Error' };
  return types[status] || `Status ${status}`;
}

// ─── PageSpeed Insights API ──────────────────────────────────────────────────
async function fetchPageSpeed(url, strategy = 'mobile', apiKey = '') {
  const cacheKey = `psi_${url}_${strategy}`;
  const cached = await chrome.storage.session.get(cacheKey);
  if (cached[cacheKey] && (Date.now() - cached[cacheKey].ts < CACHE_TTL)) {
    return cached[cacheKey].data;
  }
  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=${strategy}${apiKey ? '&key=' + apiKey : ''}`;
  const res = await safeFetch(endpoint);
  if (!res.ok) return { error: 'PSI API error', status: res.status };
  const data = JSON.parse(res.text);
  await chrome.storage.session.set({ [cacheKey]: { data, ts: Date.now() } });
  return data;
}

// ─── Open PageRank API ───────────────────────────────────────────────────────
async function fetchOpenPageRank(domain, apiKey = '') {
  const cacheKey = `opr_${domain}`;
  const cached = await chrome.storage.session.get(cacheKey);
  if (cached[cacheKey] && (Date.now() - cached[cacheKey].ts < CACHE_TTL)) {
    return cached[cacheKey].data;
  }
  if (!apiKey) return { error: 'No OpenPageRank API key configured' };
  const endpoint = `https://openpagerank.com/api/v1.0/getPageRank?domains[]=${encodeURIComponent(domain)}`;
  const res = await safeFetch(endpoint, {
    headers: { 'API-OPR': apiKey }
  });
  if (!res.ok) return { error: 'OpenPageRank API error' };
  const data = JSON.parse(res.text);
  await chrome.storage.session.set({ [cacheKey]: { data, ts: Date.now() } });
  return data;
}
