// modules/content-quality.js — Content quality and freshness checker
import { checkItem, progressBar } from '../utils/dom-utils.js';

export function renderContentQuality(container, data) {
  const wordCount = data.wordCount || 0;
  const textToHtmlRatio = data.textToHtmlRatio || 0;
  const datePublished = data.datePublished;
  const dateModified = data.dateModified;

  // Freshness score
  let freshScore = 'Unknown';
  let freshStatus = 'info';
  if (dateModified || datePublished) {
    const dateStr = dateModified || datePublished;
    const date = new Date(dateStr);
    const daysSince = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
    if (!isNaN(daysSince)) {
      if (daysSince < 30) { freshScore = 'Very Fresh (<30 days)'; freshStatus = 'pass'; }
      else if (daysSince < 180) { freshScore = 'Recent (<6 months)'; freshStatus = 'pass'; }
      else if (daysSince < 365) { freshScore = 'Moderate (6–12 months)'; freshStatus = 'warn'; }
      else { freshScore = `Stale (${Math.round(daysSince/365)}+ years)`; freshStatus = 'fail'; }
    }
  }

  // Content length rating
  const lengthStatus = wordCount >= 1000 ? 'pass' : wordCount >= 300 ? 'warn' : 'fail';
  const lengthLabel = wordCount >= 2000 ? '🏆 Excellent' : wordCount >= 1000 ? '✅ Good' : wordCount >= 500 ? '⚠️ Fair' : wordCount >= 300 ? '⚠️ Thin' : '❌ Very Thin';

  container.innerHTML = `
    <!-- Content Length -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Content Length</div>
      <div style="text-align:center;margin:12px 0">
        <div style="font-size:36px;font-weight:800;color:${lengthStatus==='pass'?'var(--green)':lengthStatus==='warn'?'var(--yellow)':'var(--red)'}">${wordCount.toLocaleString()}</div>
        <div style="font-size:12px;color:var(--text-3)">words — ${lengthLabel}</div>
      </div>
      ${progressBar(Math.min(wordCount, 2000), 2000)}
      <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-3);margin-top:4px">
        <span style="color:var(--red)">0–300: Very thin</span>
        <span style="color:var(--yellow)">300–1000: Fair</span>
        <span style="color:var(--green)">1000+: Good</span>
      </div>
      ${checkItem('Word count', lengthStatus,
        `${wordCount} words`,
        wordCount < 1000 ? 'Top-ranking pages average 1,000–2,500 words — longer content tends to rank better' : ''
      )}
    </div>

    <!-- Text to HTML Ratio -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Text-to-HTML Ratio</div>
      ${checkItem('Content ratio', textToHtmlRatio >= 25 ? 'pass' : textToHtmlRatio >= 10 ? 'warn' : 'fail',
        `${textToHtmlRatio}% text vs HTML markup`,
        textToHtmlRatio < 25 ? 'Low ratio suggests too much code/markup and not enough content. Clean up HTML or add more content.' : ''
      )}
      ${progressBar(textToHtmlRatio, 40)}
    </div>

    <!-- Content Freshness -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Content Freshness</div>
      ${checkItem('Content freshness', freshStatus,
        freshScore,
        freshStatus === 'fail' ? 'Update and refresh old content — Google favors fresh, recently updated pages for time-sensitive topics' : ''
      )}
      ${datePublished ? checkItem('Published date detected', 'pass', datePublished) : ''}
      ${dateModified ? checkItem('Modified date detected', 'pass', dateModified) : ''}
      ${!datePublished && !dateModified ? `
        <div class="check-item check-warn">
          <span class="check-icon">⚠️</span>
          <div class="check-body">
            <span class="check-label">No publication date found</span>
            <span class="check-fix">💡 Add datePublished and dateModified to your Article schema, or add a visible date on the page</span>
          </div>
        </div>` : ''}
    </div>

    <!-- Content Quality Signals -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Content Quality Signals</div>
      ${checkItem('Author attribution', data.authorName ? 'pass' : 'warn',
        data.authorName || 'No author name found',
        !data.authorName ? 'Add author information — it\'s an E-E-A-T signal Google considers for quality assessment' : ''
      )}
      ${checkItem('Meta robots (indexable)', !data.metaRobots?.includes('noindex') ? 'pass' : 'fail',
        data.metaRobots || 'index, follow (default)',
        data.metaRobots?.includes('noindex') ? '⚠️ This page is blocked from Google indexing!' : ''
      )}
      ${checkItem('Duplicate title check', 'info', 'Scan multiple pages with SEO Master Pro to detect cross-page duplicates')}
    </div>

    <!-- Thin Content Warning -->
    ${wordCount < 300 ? `
    <div class="card" style="border-color:rgba(255,68,102,0.3)">
      <div class="card-title"><span class="dot" style="background:var(--red)"></span>⚠️ Thin Content Warning</div>
      <div style="font-size:12px;color:var(--text-2);line-height:1.6">
        <p>This page has only <strong style="color:var(--red)">${wordCount} words</strong>. Google may classify it as "thin content" and penalize your rankings.</p>
        <br>
        <p><strong style="color:var(--green)">Recommendations:</strong></p>
        <ul style="margin-top:6px;padding-left:16px;color:var(--text-3)">
          <li>Expand content to at least 500–800 words</li>
          <li>Add FAQs, examples, or how-to guides</li>
          <li>If this is a landing page, ensure it has a clear purpose and strong CTA</li>
          <li>Consider consolidating with related thin pages (content pruning)</li>
        </ul>
      </div>
    </div>` : ''}
  `;
}
