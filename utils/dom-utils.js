// utils/dom-utils.js — Shared DOM helpers for side panel UI
export function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  });
  children.forEach(c => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return e;
}

export function badge(text, type = 'pass') {
  return el('span', { class: `badge badge-${type}`, text });
}

export function scoreRing(score, size = 80) {
  const r = (size / 2) - 8;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 80 ? '#00ff88' : score >= 50 ? '#ffcc00' : '#ff4466';
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="score-ring">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6"/>
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="6"
        stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
        stroke-linecap="round" transform="rotate(-90 ${size/2} ${size/2})"
        class="ring-progress" style="--target-offset:${offset};--circ:${circ}"/>
      <text x="${size/2}" y="${size/2 + 5}" text-anchor="middle" fill="${color}"
        font-size="${size > 60 ? 18 : 12}" font-weight="700" font-family="Inter">${score}</text>
    </svg>`;
}

export function progressBar(value, max = 100, color = null) {
  const pct = Math.min(100, (value / max) * 100);
  const c = color || (pct >= 80 ? '#00ff88' : pct >= 50 ? '#ffcc00' : '#ff4466');
  return `<div class="prog-bar"><div class="prog-fill" style="width:${pct}%;background:${c}"></div></div>`;
}

export function statusIcon(type) {
  const icons = { pass: '✅', warn: '⚠️', fail: '❌', info: 'ℹ️', loading: '⏳' };
  return icons[type] || '●';
}

export function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

export function truncate(str, len = 60) {
  return str && str.length > len ? str.slice(0, len) + '…' : (str || '');
}

export function showLoading(container, msg = 'Analyzing...') {
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>${msg}</p>
    </div>`;
}

export function showError(container, msg) {
  container.innerHTML = `
    <div class="error-state">
      <span class="error-icon">⚠️</span>
      <p>${msg}</p>
    </div>`;
}

export function createTable(headers, rows) {
  const thead = `<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${rows.map(row =>
    `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`
  ).join('')}</tbody>`;
  return `<table class="data-table">${thead}${tbody}</table>`;
}

export function checkItem(label, status, detail = '', fix = '') {
  return `
    <div class="check-item check-${status}">
      <span class="check-icon">${statusIcon(status)}</span>
      <div class="check-body">
        <span class="check-label">${label}</span>
        ${detail ? `<span class="check-detail">${detail}</span>` : ''}
        ${fix ? `<span class="check-fix">💡 ${fix}</span>` : ''}
      </div>
    </div>`;
}

/**
 * Wire up all [data-collapse] collapse headers in a container.
 * Call this after setting container.innerHTML — replaces inline onclick.
 * CSP-safe: no inline event handlers needed.
 */
export function initCollapseHandlers(container) {
  container.querySelectorAll('[data-collapse]').forEach(header => {
    // Avoid double-binding if called again
    if (header._collapseWired) return;
    header._collapseWired = true;
    header.addEventListener('click', () => {
      header.classList.toggle('open');
      header.nextElementSibling?.classList.toggle('open');
    });
  });
}
