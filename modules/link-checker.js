// modules/link-checker.js — Advanced link checker
import { checkItem, badge, progressBar } from '../utils/dom-utils.js';

export function renderLinks(container, data) {
  const links = data.links || [];
  const internal = links.filter(l => l.isInternal && !l.isMailto && !l.isTel);
  const external = links.filter(l => !l.isInternal && !l.isMailto && !l.isTel);
  const mailto = links.filter(l => l.isMailto);
  const tel = links.filter(l => l.isTel);
  const nofollow = links.filter(l => l.isNofollow);
  const sponsored = links.filter(l => l.isSponsored);
  const ugc = links.filter(l => l.isUgc);
  const newTab = links.filter(l => l.openInNewTab);

  const GENERIC_TEXTS = ['click here','here','read more','learn more','this','more','link','website','page'];
  const genericLinks = links.filter(l => GENERIC_TEXTS.includes(l.text.toLowerCase().trim()));

  // Unique external domains
  const externalDomains = new Set(external.map(l => {
    try { return new URL(l.href).hostname; } catch { return l.href; }
  }));

  container.innerHTML = `
    <!-- Summary -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:var(--green)">${internal.length}</span>
        <div class="stat-label">Internal</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${external.length}</span>
        <div class="stat-label">External</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--purple)">${nofollow.length}</span>
        <div class="stat-label">Nofollow</div>
      </div>
    </div>

    <!-- Link Health -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Link Audit</div>
      ${checkItem('Internal links', internal.length > 0 ? 'pass' : 'warn',
        `${internal.length} internal links`,
        internal.length === 0 ? 'Add internal links to help Google discover other pages on your site' : '')}
      ${checkItem('External links', external.length > 0 ? 'pass' : 'info',
        `${external.length} external links to ${externalDomains.size} unique domain${externalDomains.size !== 1 ? 's' : ''}`,
        '')}
      ${checkItem('Generic anchor text', genericLinks.length > 3 ? 'warn' : genericLinks.length > 0 ? 'info' : 'pass',
        `${genericLinks.length} links with generic text ("click here", "read more", etc.)`,
        genericLinks.length > 3 ? 'Use descriptive anchor text — it helps Google understand what the linked page is about' : '')}
      ${checkItem('Nofollow links', 'info',
        `${nofollow.length} nofollow, ${sponsored.length} sponsored, ${ugc.length} UGC`)}
      ${checkItem('Links opening in new tab', newTab.length > 0 ? 'info' : 'pass',
        `${newTab.length} links with target="_blank"`,
        newTab.length > 0 ? 'Ensure target="_blank" links also have rel="noopener noreferrer" for security' : '')}
    </div>

    <!-- Internal Links Table -->
    ${internal.length ? `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Internal Links (${internal.length})</div>
      <table class="data-table">
        <thead><tr><th>Anchor Text</th><th>URL</th><th>Rel</th></tr></thead>
        <tbody>
          ${internal.slice(0,20).map(l => `
            <tr>
              <td style="color:var(--text)">${escHtml(l.text.slice(0,40) || '(no text)')}</td>
              <td class="url-tag" style="display:table-cell;font-size:10px">${escHtml(l.href.replace(data.origin,'').slice(0,40) || '/')}</td>
              <td>${l.isNofollow ? `<span class="badge badge-warn">nofollow</span>` : '<span class="badge badge-pass">follow</span>'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${internal.length > 20 ? `<div style="font-size:11px;color:var(--text-3);text-align:center;padding:8px">+${internal.length-20} more links</div>` : ''}
    </div>` : ''}

    <!-- External Links Table -->
    ${external.length ? `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>External Links (${external.length})</div>
      <table class="data-table">
        <thead><tr><th>Anchor Text</th><th>Domain</th><th>Rel</th></tr></thead>
        <tbody>
          ${external.slice(0,15).map(l => {
            let domain = l.href;
            try { domain = new URL(l.href).hostname; } catch {}
            return `
              <tr>
                <td style="color:var(--text)">${escHtml(l.text.slice(0,35) || '(no text)')}</td>
                <td style="color:var(--blue);font-size:11px">${domain.slice(0,35)}</td>
                <td>${l.isNofollow ? `<span class="badge badge-warn">nofollow</span>` : `<span class="badge badge-neutral">follow</span>`}</td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>` : ''}

    <!-- Generic Anchor Text -->
    ${genericLinks.length > 0 ? `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--yellow)"></span>Generic Anchor Text Issues (${genericLinks.length})</div>
      ${genericLinks.slice(0,8).map(l => `
        <div class="check-item check-warn">
          <span class="check-icon">⚠️</span>
          <div class="check-body">
            <span class="check-label">"${escHtml(l.text)}"</span>
            <span class="check-detail">→ ${escHtml(l.href.slice(0,60))}</span>
            <span class="check-fix">💡 Replace with descriptive text like "Learn about [topic]"</span>
          </div>
        </div>
      `).join('')}
    </div>` : ''}
  `;
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
