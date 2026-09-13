// modules/hreflang.js — Hreflang checker & validator
import { checkItem, badge } from '../utils/dom-utils.js';

// Valid ISO 639-1 language codes (subset)
const VALID_LANG_CODES = new Set([
  'af','sq','am','ar','hy','az','eu','be','bn','bs','bg','ca','zh','hr','cs','da',
  'nl','en','et','fi','fr','gl','ka','de','el','gu','ht','ha','he','hi','hu','is',
  'ig','id','ga','it','ja','jv','kn','kk','km','ko','ku','ky','lo','la','lv','lt',
  'lb','mk','mg','ms','ml','mt','mi','mr','mn','my','ne','no','ny','or','ps','fa',
  'pl','pt','pa','ro','ru','sm','gd','sr','sn','sd','si','sk','sl','so','st','es',
  'su','sw','sv','tl','tg','ta','tt','te','th','tr','tk','uk','ur','ug','uz','vi',
  'cy','xh','yi','yo','zu','x-default'
]);

export function renderHreflang(container, data) {
  const tags = data.hreflang || [];
  const hasXDefault = tags.some(t => t.hreflang === 'x-default');

  // Validate each tag
  const validated = tags.map(t => {
    const lang = t.hreflang?.toLowerCase().split('-')[0];
    const isValid = VALID_LANG_CODES.has(lang) || t.hreflang === 'x-default';
    const isAbsolute = t.href?.startsWith('http');
    return { ...t, isValid, isAbsolute, issues: [
      !isValid && `Unknown language code: ${t.hreflang}`,
      !isAbsolute && 'URL should be absolute (start with https://)',
    ].filter(Boolean) };
  });

  const hasErrors = validated.some(t => t.issues.length > 0);

  container.innerHTML = `
    <!-- Summary -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Hreflang Summary</div>
      ${tags.length === 0 ?
        checkItem('Hreflang tags', 'info', 'No hreflang tags found on this page',
          'Add hreflang tags only if you have the same content in multiple languages/regions') :
        checkItem(`${tags.length} hreflang tag${tags.length>1?'s':''} found`, hasErrors?'warn':'pass',
          `${validated.filter(t=>t.isValid).length} valid, ${validated.filter(t=>!t.isValid).length} issues`
        )
      }
      ${tags.length > 0 ? checkItem('x-default tag', hasXDefault ? 'pass' : 'warn',
        hasXDefault ? 'x-default tag present ✓' : 'Missing x-default tag',
        !hasXDefault ? 'Add hreflang="x-default" to specify the fallback page for users not matching any language' : '') : ''}
    </div>

    <!-- All Hreflang Tags -->
    ${tags.length > 0 ? `
    <div class="card">
      <div class="card-title"><span class="dot"></span>All Hreflang Tags (${tags.length})</div>
      <table class="data-table">
        <thead><tr><th>hreflang</th><th>Status</th><th>URL</th></tr></thead>
        <tbody>
          ${validated.map(t => `
            <tr>
              <td style="font-family:monospace;color:var(--purple)">${t.hreflang}</td>
              <td>${t.issues.length ? `<span class="badge badge-warn">⚠️ Issues</span>` : `<span class="badge badge-pass">✓ Valid</span>`}</td>
              <td style="font-size:10px;word-break:break-all">${t.href?.slice(0,60) || '—'}</td>
            </tr>
            ${t.issues.map(issue => `
              <tr><td colspan="3" style="font-size:10px;color:var(--yellow);padding:2px 8px">⚠️ ${issue}</td></tr>
            `).join('')}
          `).join('')}
        </tbody>
      </table>
    </div>` : ''}

    <!-- Best Practices -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Hreflang Best Practices</div>
      ${[
        { icon: '✅', tip: 'All hreflang URLs must be absolute (https://example.com/page)' },
        { icon: '✅', tip: 'Each hreflang page must link back to all other language versions (reciprocal tags)' },
        { icon: '✅', tip: 'Always include x-default for the generic/fallback version' },
        { icon: '⚠️', tip: 'Hreflang URLs must return 200 OK status — not 404 or redirects' },
        { icon: '⚠️', tip: 'Use correct ISO 639-1 codes: en, fr, de, es (not english, french...)' },
        { icon: '💡', tip: 'Format for country + language targeting: en-GB, fr-CA, zh-TW' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
