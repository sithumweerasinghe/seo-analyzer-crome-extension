// modules/location-sim.js — Google Search Location Simulator
import { LOCATIONS } from '../assets/locations.js';

export function renderLocation(container, data) {
  const domain = new URL(data.url).hostname;
  const title = encodeURIComponent(data.title || domain);

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Search Location Simulator</div>
      <div style="font-size:12px;color:var(--text-2);margin-bottom:12px;line-height:1.5">
        Simulate how Google displays results from different countries and languages by opening a location-specific Google search.
      </div>

      <div class="serp-editor">
        <label>Search Query / Page Title</label>
        <input type="text" class="seo-input" id="loc-query" value="${escHtml(data.title || domain)}" placeholder="Enter search term...">
      </div>

      <div class="serp-editor" style="margin-top:8px">
        <label>Country / Region</label>
        <select class="seo-input" id="loc-country" style="cursor:pointer">
          ${LOCATIONS.map(l => `<option value="${l.gl}_${l.hl}_${l.cr}">${l.flag} ${l.name} (${l.gl.toUpperCase()})</option>`).join('')}
        </select>
      </div>

      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="seo-btn" id="sim-google-btn">🔍 Open Google Search</button>
        <button class="seo-btn seo-btn-secondary" id="sim-site-btn">🌐 Site: Search</button>
        <button class="seo-btn seo-btn-secondary" id="sim-cache-btn">📦 Cached Version</button>
      </div>
    </div>

    <!-- Current Page Signals -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Current Page Language Signals</div>
      <div class="check-item ${data.lang ? 'check-pass' : 'check-warn'}">
        <span class="check-icon">${data.lang ? '✅' : '⚠️'}</span>
        <div class="check-body">
          <span class="check-label">HTML lang attribute: <strong>${data.lang || 'Not set'}</strong></span>
          ${!data.lang ? '<span class="check-fix">💡 Add lang="en" (or your language) to the <html> tag</span>' : ''}
        </div>
      </div>
      ${data.hreflang?.length ?
        `<div class="check-item check-pass"><span class="check-icon">✅</span><div class="check-body"><span class="check-label">${data.hreflang.length} hreflang tag${data.hreflang.length>1?'s':''} for international targeting</span></div></div>` :
        `<div class="check-item check-info"><span class="check-icon">ℹ️</span><div class="check-body"><span class="check-label">No hreflang tags — add them if targeting multiple countries/languages</span></div></div>`
      }
    </div>

    <!-- Reference Table -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Top Search Markets</div>
      <table class="data-table">
        <thead><tr><th>Country</th><th>Language</th><th>Market Code</th></tr></thead>
        <tbody>
          ${LOCATIONS.slice(0,12).map(l => `
            <tr>
              <td>${l.flag} ${l.name}</td>
              <td>${l.langName}</td>
              <td style="font-family:monospace;font-size:10px;color:var(--blue)">gl=${l.gl}&hl=${l.hl}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('sim-google-btn')?.addEventListener('click', () => {
    const query = document.getElementById('loc-query')?.value || '';
    const [gl, hl] = (document.getElementById('loc-country')?.value || 'us_en_countryUS').split('_');
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&gl=${gl}&hl=${hl}&num=10`;
    chrome.tabs.create({ url });
  });

  document.getElementById('sim-site-btn')?.addEventListener('click', () => {
    const [gl, hl] = (document.getElementById('loc-country')?.value || 'us_en_countryUS').split('_');
    const url = `https://www.google.com/search?q=site:${encodeURIComponent(domain)}&gl=${gl}&hl=${hl}`;
    chrome.tabs.create({ url });
  });

  document.getElementById('sim-cache-btn')?.addEventListener('click', () => {
    chrome.tabs.create({ url: `https://webcache.googleusercontent.com/search?q=cache:${encodeURIComponent(data.url)}` });
  });
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
