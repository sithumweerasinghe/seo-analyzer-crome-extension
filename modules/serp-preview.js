// modules/serp-preview.js — Live editable SERP preview
export function renderSerpPreview(container, data) {
  const url = data.url || '';
  const parsed = new URL(url);
  const domain = parsed.hostname;
  const path = parsed.pathname;

  container.innerHTML = `
    <!-- Edit Controls -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Edit & Preview</div>

      <div class="serp-editor">
        <label>Title Tag <span id="title-count" class="char-count">${(data.title||'').length}/60</span></label>
        <input type="text" class="seo-input" id="serp-title-input" value="${escHtml(data.title||'')}" maxlength="100" placeholder="Enter page title...">
      </div>

      <div class="serp-editor" style="margin-top:8px">
        <label>Meta Description <span id="desc-count" class="char-count">${(data.metaDescription||'').length}/160</span></label>
        <textarea class="seo-input" id="serp-desc-input" rows="3" maxlength="250" placeholder="Enter meta description...">${escHtml(data.metaDescription||'')}</textarea>
      </div>

      <div class="serp-editor" style="margin-top:8px">
        <label>URL</label>
        <input type="text" class="seo-input" id="serp-url-input" value="${escHtml(url)}" placeholder="Page URL">
      </div>
    </div>

    <!-- Desktop Preview -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>🖥️ Desktop Preview</div>
      <div class="serp-preview" id="serp-desktop"></div>
    </div>

    <!-- Mobile Preview -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>📱 Mobile Preview</div>
      <div class="serp-preview serp-mobile" id="serp-mobile" style="max-width:380px"></div>
    </div>

    <!-- Tips -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Optimization Tips</div>
      ${serpTips(data.title, data.metaDescription)}
    </div>
  `;

  const titleInput = container.querySelector('#serp-title-input');
  const descInput  = container.querySelector('#serp-desc-input');
  const urlInput   = container.querySelector('#serp-url-input');

  function update() {
    const t = titleInput.value;
    const d = descInput.value;
    const u = urlInput.value;
    updateCounters(container, t, d);
    renderSerpCard('serp-desktop', t, d, u, false);
    renderSerpCard('serp-mobile', t, d, u, true);
  }

  titleInput.addEventListener('input', update);
  descInput.addEventListener('input', update);
  urlInput.addEventListener('input', update);
  update();
}

function updateCounters(container, title, desc) {
  const tc = container.querySelector('#title-count');
  const dc = container.querySelector('#desc-count');
  if (tc) {
    tc.textContent = `${title.length}/60`;
    tc.className = 'char-count' + (title.length > 70 ? ' over' : title.length > 60 ? ' warn' : '');
  }
  if (dc) {
    dc.textContent = `${desc.length}/160`;
    dc.className = 'char-count' + (desc.length > 165 ? ' over' : desc.length > 155 ? ' warn' : '');
  }
}

function renderSerpCard(id, title, desc, url, mobile) {
  const el = document.getElementById(id);
  if (!el) return;
  let parsed;
  try { parsed = new URL(url); } catch { parsed = { hostname: url, pathname: '' }; }

  const displayTitle = truncate(title, mobile ? 55 : 65) || 'No title';
  const displayDesc  = truncate(desc, mobile ? 100 : 140) || 'No description';
  const breadcrumb   = `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`;

  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
      <span class="serp-favicon">🌐</span>
      <div>
        <div class="serp-domain">${parsed.hostname}</div>
        <div class="serp-breadcrumb">${breadcrumb.slice(0,50)}</div>
      </div>
    </div>
    <div class="serp-title" style="font-size:${mobile?'16':'18'}px">${escHtml(displayTitle)}</div>
    <div class="serp-desc"><span class="serp-date"></span>${escHtml(displayDesc)}</div>
  `;
}

function serpTips(title, desc) {
  const tips = [];
  title = title || '';
  desc = desc || '';

  if (title.length < 40) tips.push({ icon: '📏', text: 'Title is too short. Aim for 50–60 characters to maximize SERP display space.' });
  if (title.length > 60) tips.push({ icon: '✂️', text: 'Title exceeds 60 chars and may be truncated in Google results.' });
  if (desc.length < 100) tips.push({ icon: '📝', text: 'Meta description is too short. Aim for 140–160 chars for full display.' });
  if (desc.length > 160) tips.push({ icon: '✂️', text: 'Meta description is too long and will be truncated by Google.' });
  if (!title.match(/[|–-]/)) tips.push({ icon: '💡', text: 'Consider adding your brand name at the end: "Page Title | Brand Name"' });
  if (title === desc) tips.push({ icon: '⚠️', text: 'Title and description are identical. They should be unique.' });

  if (tips.length === 0) return '<div style="color:var(--green);font-size:12px;text-align:center;padding:8px">✅ Title and description look great!</div>';
  return tips.map(t => `
    <div class="check-item check-info" style="margin-bottom:4px">
      <span class="check-icon">${t.icon}</span>
      <div class="check-body"><span class="check-label" style="font-weight:400">${t.text}</span></div>
    </div>
  `).join('');
}

function truncate(str, len) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '…' : str;
}

function escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
