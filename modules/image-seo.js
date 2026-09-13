// modules/image-seo.js — Image SEO auditor
import { checkItem, badge, progressBar } from '../utils/dom-utils.js';

export function renderImageSeo(container, data) {
  const images = data.images || [];
  const total = images.length;
  const withAlt   = images.filter(i => i.hasAlt && !i.altIsEmpty).length;
  const missingAlt = images.filter(i => !i.hasAlt || i.altIsEmpty);
  const lazy       = images.filter(i => i.isLazy).length;
  const nonWebP    = images.filter(i => !['webp','avif'].includes(i.format));
  const oversized  = images.filter(i => i.isOversized);
  const withSrcset = images.filter(i => i.hasSrcset).length;

  const altPct = total ? Math.round((withAlt / total) * 100) : 100;
  const lazyPct = total ? Math.round((lazy / total) * 100) : 0;

  container.innerHTML = `
    <!-- Summary -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${total}</span>
        <div class="stat-label">Total Images</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:${altPct===100?'var(--green)':altPct>50?'var(--yellow)':'var(--red)'}">${altPct}%</span>
        <div class="stat-label">Alt Coverage</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--purple)">${lazyPct}%</span>
        <div class="stat-label">Lazy Loaded</div>
      </div>
    </div>

    <!-- Checks -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Image Audit Summary</div>
      ${checkItem('Alt text coverage', altPct===100?'pass':altPct>50?'warn':'fail',
        `${withAlt}/${total} images have descriptive alt text`,
        altPct<100?'Add descriptive alt text to all images — helps visually impaired users and Google image ranking':'')
      }
      ${checkItem('Lazy loading', lazy===total&&total>0?'pass':lazy>0?'warn':'fail',
        `${lazy}/${total} images use loading="lazy"`,
        lazy<total?'Add loading="lazy" to below-fold images to improve page speed (LCP)':'')}
      ${checkItem('Modern formats (WebP/AVIF)', nonWebP.length===0?'pass':nonWebP.length<total/2?'warn':'fail',
        `${nonWebP.length} images not in WebP/AVIF format`,
        nonWebP.length>0?'Convert images to WebP or AVIF to reduce file size by 25–50%':'')}
      ${checkItem('Responsive srcset', withSrcset>0?'pass':'warn',
        `${withSrcset}/${total} images use srcset`,
        withSrcset<total?'Add srcset attribute for responsive images to avoid serving oversized images on mobile':'')}
      ${checkItem('Oversized images', oversized.length===0?'pass':'warn',
        `${oversized.length} images appear larger than displayed size`,
        oversized.length>0?'Serve images at their display size to reduce bandwidth':'')
      }
    </div>

    <!-- Missing Alt Text -->
    ${missingAlt.length ? `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--red)"></span>Images Missing Alt Text (${missingAlt.length})</div>
      ${missingAlt.slice(0,10).map(img => `
        <div class="check-item check-fail">
          <span class="check-icon">🖼️</span>
          <div class="check-body">
            <span class="check-detail" style="word-break:break-all">${img.src.split('/').pop().slice(0,60)}</span>
            <span class="check-fix">💡 Add: alt="describe what's in this image"</span>
          </div>
        </div>
      `).join('')}
      ${missingAlt.length > 10 ? `<div style="font-size:11px;color:var(--text-3);text-align:center;padding:8px">+${missingAlt.length-10} more...</div>` : ''}
    </div>` : ''}

    <!-- Non-WebP Images -->
    ${nonWebP.length ? `
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--yellow)"></span>Non-Modern Format Images (${nonWebP.length})</div>
      ${nonWebP.slice(0,8).map(img => `
        <div class="check-item check-warn">
          <span class="check-icon">📷</span>
          <div class="check-body">
            <span class="check-detail">${img.src.split('/').pop().slice(0,50)}</span>
            <span class="check-fix">Format: .${img.format || 'unknown'} → convert to .webp</span>
          </div>
        </div>
      `).join('')}
    </div>` : ''}
  `;
}
