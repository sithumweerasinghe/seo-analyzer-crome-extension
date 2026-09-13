// modules/schema-checker.js — JSON-LD, Microdata, RDFa validator
import { checkItem, badge, initCollapseHandlers } from '../utils/dom-utils.js';
import { SCHEMA_REQUIRED_FIELDS } from '../assets/schema-types.js';

export function renderSchema(container, data) {
  const schemas = data.schemas || [];
  const jsonld = schemas.filter(s => s.type === 'json-ld');
  const microdata = schemas.filter(s => s.type === 'microdata');

  if (schemas.length === 0) {
    container.innerHTML = `
      <div class="card">
        <div class="check-item check-fail">
          <span class="check-icon">❌</span>
          <div class="check-body">
            <span class="check-label">No structured data found on this page</span>
            <span class="check-fix">💡 Add Schema.org JSON-LD markup to qualify for Google Rich Results (stars, FAQs, breadcrumbs, etc.)</span>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><span class="dot"></span>Popular Schema Types to Add</div>
        ${['Article','Product','FAQPage','BreadcrumbList','LocalBusiness','Review','Event','HowTo','Recipe','VideoObject'].map(t => `
          <div class="check-item check-info">
            <span class="check-icon">📋</span>
            <div class="check-body">
              <span class="check-label">${t}</span>
              <span class="check-detail">schema.org/${t}</span>
            </div>
          </div>
        `).join('')}
      </div>`;
    return;
  }

  container.innerHTML = `
    <!-- Summary -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:var(--green)">${schemas.length}</span>
        <div class="stat-label">Total Schemas</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${jsonld.length}</span>
        <div class="stat-label">JSON-LD</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--purple)">${microdata.length}</span>
        <div class="stat-label">Microdata</div>
      </div>
    </div>

    ${jsonld.map((s, i) => renderSchemaCard(s, i)).join('')}
    ${microdata.length ? `
      <div class="card">
        <div class="card-title"><span class="dot" style="background:var(--purple)"></span>Microdata Schemas (${microdata.length})</div>
        ${microdata.map(s => `
          <div class="check-item check-info">
            <span class="check-icon">📋</span>
            <div class="check-body">
              <span class="check-label">${s.atType}</span>
            </div>
            <span class="badge badge-purple">Microdata</span>
          </div>
        `).join('')}
      </div>` : ''}
  `;

  // Wire up collapse headers — CSP-safe (no inline onclick)
  initCollapseHandlers(container);
}

function renderSchemaCard(schema, index) {
  if (schema.error) {
    return `<div class="card">
      <div class="card-title"><span class="dot" style="background:var(--red)"></span>Schema #${index+1} — Invalid JSON</div>
      <div class="check-item check-fail"><span class="check-icon">❌</span><div class="check-body"><span class="check-label">JSON Parse Error: ${schema.error}</span></div></div>
    </div>`;
  }

  const type = schema.atType || 'Unknown';
  const required = SCHEMA_REQUIRED_FIELDS[type] || [];
  const parsed = schema.parsed || {};
  const missingFields = required.filter(f => !parsed[f] && !parsed['@' + f]);
  const hasError = missingFields.length > 0;

  return `
    <div class="card">
      <div class="card-title">
        <span class="dot" style="background:${hasError?'var(--yellow)':'var(--green)'}"></span>
        ${type} Schema
        <span class="badge ${hasError?'badge-warn':'badge-pass'}" style="margin-left:auto">${hasError?`${missingFields.length} issues`:'Valid'}</span>
      </div>
      ${checkItem(`@type: ${type}`, 'pass', `schema.org/${type}`)}
      ${required.map(field => {
        const present = !!(parsed[field] || parsed['@'+field]);
        return checkItem(field, present?'pass':'warn',
          present ? `✓ Present` : `Missing required field`,
          !present ? `Add "${field}" property to your ${type} schema` : ''
        );
      }).join('')}
      <div class="collapse-header" data-collapse>
        <span class="collapse-title">View Raw JSON-LD</span>
        <span class="collapse-arrow">▼</span>
      </div>
      <div class="collapse-body">
        <div class="diff-code">${escHtml(formatJson(schema.raw))}</div>
      </div>
    </div>`;
}

function formatJson(str) {
  try { return JSON.stringify(JSON.parse(str), null, 2); } catch { return str; }
}
function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
