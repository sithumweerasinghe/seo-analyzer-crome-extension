// modules/social-preview.js — Facebook, Twitter/X, LinkedIn previews
export function renderSocialPreview(container, data) {
  const og = data.ogTags || {};
  const tw = data.twitterTags || {};
  const domain = new URL(data.url).hostname;

  const ogTitle = og.title || data.title || 'No title';
  const ogDesc  = og.description || data.metaDescription || 'No description';
  const ogImg   = og.image || '';
  const twTitle = tw.title || og.title || data.title || 'No title';
  const twDesc  = tw.description || og.description || data.metaDescription || '';
  const twImg   = tw.image || og.image || '';

  container.innerHTML = `
    <!-- Missing Tags Alert -->
    ${buildMissingAlert(og, tw)}

    <!-- Facebook Preview -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:#1877f2"></span>Facebook Preview</div>
      <div class="social-card" style="border-color:rgba(24,119,242,0.3)">
        <div class="social-card-header fb-header">📘 Facebook</div>
        ${ogImg ? `<img class="social-card-img" src="${ogImg}" alt="OG Image" onerror="this.style.display='none'">` :
          '<div class="social-card-img-placeholder">🖼️ No og:image found</div>'}
        <div class="social-card-body">
          <div class="social-card-domain">${domain.toUpperCase()}</div>
          <div class="social-card-title">${escHtml(ogTitle).slice(0,88)}</div>
          <div class="social-card-desc">${escHtml(ogDesc).slice(0,100)}</div>
        </div>
      </div>
    </div>

    <!-- Twitter/X Preview -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:#000"></span>Twitter / X Preview</div>
      <div class="social-card" style="border-color:rgba(255,255,255,0.2)">
        <div class="social-card-header tw-header">𝕏 Twitter / X</div>
        ${twImg ? `<img class="social-card-img" src="${twImg}" alt="Twitter Image" style="height:${tw.card==='summary'?'60px':'90px'}" onerror="this.style.display='none'">` :
          '<div class="social-card-img-placeholder">🖼️ No twitter:image found</div>'}
        <div class="social-card-body">
          <div class="social-card-title">${escHtml(twTitle).slice(0,70)}</div>
          <div class="social-card-desc">${escHtml(twDesc).slice(0,125)}</div>
          <div class="social-card-domain" style="margin-top:4px">🔗 ${domain}</div>
        </div>
      </div>
    </div>

    <!-- LinkedIn Preview -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:#0a66c2"></span>LinkedIn Preview</div>
      <div class="social-card" style="border-color:rgba(10,102,194,0.3)">
        <div class="social-card-header li-header">💼 LinkedIn</div>
        ${ogImg ? `<img class="social-card-img" src="${ogImg}" alt="LinkedIn Image" style="height:130px;object-fit:cover" onerror="this.style.display='none'">` :
          '<div class="social-card-img-placeholder" style="height:130px">🖼️ No og:image found</div>'}
        <div class="social-card-body">
          <div class="social-card-title">${escHtml(ogTitle).slice(0,150)}</div>
          <div class="social-card-domain">${domain} • Now</div>
        </div>
      </div>
    </div>

    <!-- All OG Tags -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>All Open Graph Tags</div>
      ${Object.entries(og).length ? buildTagsTable('og', og) : '<div style="color:var(--red);font-size:12px">❌ No Open Graph tags found on this page</div>'}
    </div>

    <!-- Twitter Tags -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>All Twitter Card Tags</div>
      ${Object.entries(tw).length ? buildTagsTable('twitter', tw) : '<div style="color:var(--yellow);font-size:12px">⚠️ No Twitter Card tags found</div>'}
    </div>
  `;
}

function buildMissingAlert(og, tw) {
  const missing = [];
  if (!og.title) missing.push('og:title');
  if (!og.description) missing.push('og:description');
  if (!og.image) missing.push('og:image');
  if (!og.url) missing.push('og:url');
  if (!tw.card) missing.push('twitter:card');
  if (missing.length === 0) return '<div class="check-item check-pass" style="margin-bottom:12px"><span class="check-icon">✅</span><div class="check-body"><span class="check-label">All essential social tags are present</span></div></div>';
  return `<div class="check-item check-fail" style="margin-bottom:12px"><span class="check-icon">❌</span><div class="check-body"><span class="check-label">Missing tags: ${missing.join(', ')}</span><span class="check-fix">💡 Add these meta tags to control how your page looks when shared on social media</span></div></div>`;
}

function buildTagsTable(prefix, tags) {
  const rows = Object.entries(tags).map(([k, v]) =>
    `<tr><td style="color:var(--green);font-family:monospace;font-size:10px">${prefix}:${k}</td><td style="color:var(--text-2);font-size:11px;word-break:break-all">${escHtml(v?.slice(0,100))}</td></tr>`
  ).join('');
  return `<table class="data-table"><thead><tr><th>Property</th><th>Content</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
