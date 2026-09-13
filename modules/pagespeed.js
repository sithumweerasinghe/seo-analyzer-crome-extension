// modules/pagespeed.js — PageSpeed Insights / Core Web Vitals
import { sendToBackground } from '../utils/messaging.js';
import { showLoading, checkItem, progressBar } from '../utils/dom-utils.js';

export async function renderPageSpeed(container, data) {
  container.innerHTML = `
    <div class="tabs">
      <button class="tab-btn active" id="tab-mobile" data-strategy="mobile">📱 Mobile</button>
      <button class="tab-btn" id="tab-desktop" data-strategy="desktop">🖥️ Desktop</button>
    </div>
    <div id="psi-content">
      <div class="loading-state"><div class="spinner"></div><p>Fetching PageSpeed data from Google…</p></div>
    </div>
  `;

  async function switchPsiTab(strategy) {
    container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    container.querySelector(`[data-strategy="${strategy}"]`)?.classList.add('active');
    await loadPsiData(strategy, data);
  }

  // Wire up tab buttons — NO inline onclick
  container.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchPsiTab(btn.dataset.strategy));
  });

  await loadPsiData('mobile', data);
}

async function loadPsiData(strategy, data) {
  const content = document.getElementById('psi-content');
  if (!content) return;
  content.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Analyzing with Google PageSpeed…</p></div>';

  const { settings = {} } = await chrome.storage.local.get('settings');
  const res = await sendToBackground('fetchPageSpeed', {
    url: data.url, strategy, apiKey: settings.googleApiKey
  });

  if (!res?.data || res.data.error) {
    content.innerHTML = `
      <div class="card">
        <div class="check-item check-warn">
          <span class="check-icon">⚠️</span>
          <div class="check-body">
            <span class="check-label">PageSpeed data unavailable</span>
            <span class="check-detail">${res?.data?.error || 'API request failed'}</span>
            <span class="check-fix">💡 Add a Google API key in Settings for unlimited requests</span>
          </div>
        </div>
      </div>`;
    return;
  }

  const psi = res.data;
  const cats = psi.lighthouseResult?.categories;
  const audits = psi.lighthouseResult?.audits;
  const metrics = psi.lighthouseResult?.audits;
  const cwv = psi.loadingExperience?.metrics || {};

  const perfScore = Math.round((cats?.performance?.score || 0) * 100);
  const seoScore = Math.round((cats?.seo?.score || 0) * 100);
  const a11yScore = Math.round((cats?.accessibility?.score || 0) * 100);
  const bpScore = Math.round((cats?.['best-practices']?.score || 0) * 100);

  // Core Web Vitals
  const lcp = cwv.LARGEST_CONTENTFUL_PAINT_MS;
  const fid = cwv.FIRST_INPUT_DELAY_MS;
  const cls = cwv.CUMULATIVE_LAYOUT_SHIFT_SCORE;
  const inp = cwv.EXPERIMENTAL_INTERACTION_TO_NEXT_PAINT;
  const fcp = metrics?.['first-contentful-paint'];
  const ttfb = metrics?.['server-response-time'];

  content.innerHTML = `
    <!-- Category Scores -->
    <div class="psi-scores">
      ${[['Performance', perfScore], ['SEO', seoScore], ['Accessibility', a11yScore], ['Best Practices', bpScore]].map(([label, score]) => `
        <div class="psi-score-box">
          <div class="psi-score-val ${score>=90?'psi-good':score>=50?'psi-needs':'psi-poor'}">${score}</div>
          <div class="psi-score-label">${label}</div>
        </div>
      `).join('')}
    </div>

    <!-- Core Web Vitals -->
    <div class="card" style="margin-top:10px">
      <div class="card-title"><span class="dot"></span>Core Web Vitals (Field Data)</div>
      ${lcp ? cwvRow('LCP', 'Largest Contentful Paint',
        lcp.percentile + 'ms', lcp.category, '< 2500ms = Good', cwvColor(lcp.category)) : ''}
      ${fid ? cwvRow('FID', 'First Input Delay',
        fid.percentile + 'ms', fid.category, '< 100ms = Good', cwvColor(fid.category)) : ''}
      ${cls ? cwvRow('CLS', 'Cumulative Layout Shift',
        (cls.percentile/100).toFixed(3), cls.category, '< 0.1 = Good', cwvColor(cls.category)) : ''}
      ${inp ? cwvRow('INP', 'Interaction to Next Paint',
        inp.percentile + 'ms', inp.category, '< 200ms = Good', cwvColor(inp.category)) : ''}
      ${!lcp && !fid && !cls ? '<div style="font-size:11px;color:var(--text-3);padding:8px">Field data not available for this URL (not enough real-world traffic data in Chrome UX Report)</div>' : ''}
    </div>

    <!-- Lab Metrics -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Lab Metrics (Simulated)</div>
      ${fcp ? labMetricRow('FCP', 'First Contentful Paint', fcp.displayValue, fcp.score) : ''}
      ${ttfb ? labMetricRow('TTFB', 'Server Response Time', ttfb.displayValue, ttfb.score) : ''}
      ${metrics?.['speed-index'] ? labMetricRow('SI', 'Speed Index', metrics['speed-index'].displayValue, metrics['speed-index'].score) : ''}
      ${metrics?.['interactive'] ? labMetricRow('TTI', 'Time to Interactive', metrics['interactive'].displayValue, metrics['interactive'].score) : ''}
      ${metrics?.['total-blocking-time'] ? labMetricRow('TBT', 'Total Blocking Time', metrics['total-blocking-time'].displayValue, metrics['total-blocking-time'].score) : ''}
      ${metrics?.['cumulative-layout-shift'] ? labMetricRow('CLS', 'Layout Shift', metrics['cumulative-layout-shift'].displayValue, metrics['cumulative-layout-shift'].score) : ''}
    </div>

    <!-- Opportunities -->
    ${buildOpportunities(audits)}
  `;
}

function cwvRow(short, name, value, category, guide, color) {
  return `
    <div class="check-item" style="border-color:${color}22;background:${color}08">
      <span style="font-size:10px;font-weight:800;color:${color};min-width:36px">${short}</span>
      <div class="check-body">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="check-label">${name}</span>
          <span style="font-size:14px;font-weight:800;color:${color}">${value}</span>
        </div>
        <span class="check-detail">${category?.replace(/_/g,' ')} • ${guide}</span>
      </div>
    </div>`;
}

function labMetricRow(short, name, value, score) {
  const color = score >= 0.9 ? 'var(--green)' : score >= 0.5 ? 'var(--yellow)' : 'var(--red)';
  return `
    <div class="check-item">
      <span style="font-size:10px;font-weight:800;color:${color};min-width:36px">${short}</span>
      <div class="check-body">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="check-label">${name}</span>
          <span style="font-size:13px;font-weight:700;color:${color}">${value}</span>
        </div>
      </div>
    </div>`;
}

function buildOpportunities(audits) {
  if (!audits) return '';
  const opportunities = Object.values(audits).filter(a =>
    a.details?.type === 'opportunity' && a.score !== null && a.score < 0.9
  ).slice(0, 6);
  if (!opportunities.length) return '';
  return `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--yellow)"></span>Top Optimization Opportunities</div>
      ${opportunities.map(a => `
        <div class="check-item check-warn">
          <span class="check-icon">⚡</span>
          <div class="check-body">
            <span class="check-label">${a.title}</span>
            <span class="check-detail">${a.displayValue || ''}</span>
            <span class="check-fix">💡 ${a.description?.slice(0,120) || ''}</span>
          </div>
        </div>
      `).join('')}
    </div>`;
}

function cwvColor(category) {
  if (category === 'FAST') return 'var(--green)';
  if (category === 'AVERAGE') return 'var(--yellow)';
  return 'var(--red)';
}
