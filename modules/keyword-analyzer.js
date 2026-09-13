// modules/keyword-analyzer.js — TF-IDF keyword analysis
import { progressBar } from '../utils/dom-utils.js';
import { STOP_WORDS } from '../assets/stop-words.js';

export function renderKeywords(container, data) {
  const text = (data.bodyText || '').toLowerCase();
  const words = text.match(/\b[a-zA-Z]{3,}\b/g) || [];
  const wordCount = words.length;

  // Frequency map (excluding stop words)
  const freq = {};
  words.forEach(w => {
    if (!STOP_WORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
  });

  // Sort by frequency
  const sorted = Object.entries(freq)
    .sort(([,a],[,b]) => b - a)
    .slice(0, 30);

  const maxFreq = sorted[0]?.[1] || 1;

  // Check keyword in key locations
  const title = (data.title || '').toLowerCase();
  const h1 = ((data.h1s || [])[0] || '').toLowerCase();
  const metaDesc = (data.metaDescription || '').toLowerCase();
  const url = (data.url || '').toLowerCase();
  const firstPara = text.slice(0, 500);

  const top5 = sorted.slice(0, 5);

  container.innerHTML = `
    <!-- Top Keyword Analysis -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Primary Keyword Signals</div>
      <div style="font-size:11px;color:var(--text-3);margin-bottom:10px">
        Analysis based on your top 5 keywords. Best keyword: <strong style="color:var(--green)">${top5[0]?.[0] || 'N/A'}</strong>
      </div>
      ${top5.map(([word, count]) => {
        const density = ((count / wordCount) * 100).toFixed(2);
        const inTitle = title.includes(word);
        const inH1 = h1.includes(word);
        const inMeta = metaDesc.includes(word);
        const inUrl = url.includes(word);
        const inFirst = firstPara.includes(word);
        const signals = [inTitle, inH1, inMeta, inUrl, inFirst];
        const strength = signals.filter(Boolean).length;

        return `
          <div class="card" style="margin-bottom:8px;padding:10px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
              <span style="font-size:13px;font-weight:700;color:var(--text)">${word}</span>
              <span class="badge badge-neutral">${count}× / ${density}%</span>
              <span class="badge ${strength>=4?'badge-pass':strength>=2?'badge-warn':'badge-fail'}" style="margin-left:auto">Strength: ${strength}/5</span>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap">
              ${[['Title',inTitle],['H1',inH1],['Meta',inMeta],['URL',inUrl],['Intro',inFirst]].map(([loc,present]) =>
                `<span class="badge ${present?'badge-pass':'badge-fail'}">${present?'✓':'✗'} ${loc}</span>`
              ).join('')}
            </div>
          </div>`;
      }).join('')}
    </div>

    <!-- Top 30 Keywords -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Top 30 Keywords by Frequency</div>
      ${sorted.map(([word, count], i) => {
        const density = ((count / wordCount) * 100).toFixed(1);
        return `
          <div class="keyword-row">
            <span style="font-size:10px;color:var(--text-3);min-width:16px">${i+1}</span>
            <span class="keyword-word">${word}</span>
            <span class="keyword-bar-wrap">${progressBar(count, maxFreq)}</span>
            <span class="keyword-count">${count}</span>
            <span class="badge badge-neutral" style="min-width:36px">${density}%</span>
          </div>`;
      }).join('')}
    </div>

    <!-- Keyword Density Guide -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Keyword Density Guide</div>
      <div class="check-item check-info">
        <span class="check-icon">ℹ️</span>
        <div class="check-body">
          <span class="check-label">Ideal keyword density: 1–2%</span>
          <span class="check-detail">Anything above 3% may be seen as keyword stuffing by Google</span>
        </div>
      </div>
      <div class="check-item check-info">
        <span class="check-icon">💡</span>
        <div class="check-body">
          <span class="check-label">Use your main keyword in: Title, H1, first paragraph, meta description, and URL</span>
        </div>
      </div>
      <div class="check-item check-info">
        <span class="check-icon">🔗</span>
        <div class="check-body">
          <span class="check-label">Use LSI keywords (related terms) to signal topic depth to Google</span>
        </div>
      </div>
    </div>
  `;
}
