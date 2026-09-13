// modules/resource-analyzer.js — Resource & performance analyzer
import { checkItem, formatBytes, progressBar } from '../utils/dom-utils.js';

export function renderResources(container, data) {
  const scripts = data.scriptCount || 0;
  const styles = data.stylesheetCount || 0;
  const images = data.images || [];
  const totalImages = images.length;
  const rbScripts = data.renderBlockingScripts || 0;
  const rbStyles = data.renderBlockingStyles || 0;
  const inlineStyles = data.inlineStyleCount || 0;

  // Third-party scripts detection (common analytics/marketing domains)
  const thirdPartyDomains = ['google-analytics','googletagmanager','facebook','hotjar','hubspot','intercom','zendesk','drift','segment','amplitude','mixpanel','clarity','heap'];
  const links = data.links || [];

  container.innerHTML = `
    <!-- Resource Summary -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:${scripts>20?'var(--yellow)':'var(--green)'}">${scripts}</span>
        <div class="stat-label">JS Files</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:${styles>10?'var(--yellow)':'var(--green)'}">${styles}</span>
        <div class="stat-label">CSS Files</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:var(--blue)">${totalImages}</span>
        <div class="stat-label">Images</div>
      </div>
    </div>

    <!-- Performance Impact -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Performance Impact</div>
      ${checkItem('JavaScript files', scripts > 25 ? 'fail' : scripts > 15 ? 'warn' : 'pass',
        `${scripts} external JavaScript files`,
        scripts > 15 ? 'Bundle and minify JavaScript files. Consider code splitting and tree shaking.' : '')}
      ${checkItem('CSS files', styles > 10 ? 'warn' : 'pass',
        `${styles} external stylesheets`,
        styles > 10 ? 'Combine CSS files and remove unused styles. Consider Critical CSS inlining.' : '')}
      ${checkItem('Render-blocking scripts', rbScripts > 3 ? 'fail' : rbScripts > 0 ? 'warn' : 'pass',
        `${rbScripts} scripts blocking initial render`,
        rbScripts > 0 ? 'Add defer or async to all non-critical scripts' : '')}
      ${checkItem('Render-blocking styles', rbStyles > 5 ? 'warn' : 'pass',
        `${rbStyles} stylesheets blocking render`,
        rbStyles > 5 ? 'Use CSS media attributes or JavaScript to load non-critical styles async' : '')}
      ${checkItem('Inline styles', inlineStyles > 30 ? 'warn' : 'pass',
        `${inlineStyles} elements with inline styles`,
        inlineStyles > 30 ? 'Use CSS classes instead of inline styles for better caching and maintainability' : '')}
    </div>

    <!-- Image Optimization -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Image Optimization</div>
      ${(() => {
        const webp = images.filter(i => ['webp','avif'].includes(i.format)).length;
        const lazy = images.filter(i => i.isLazy).length;
        const srcset = images.filter(i => i.hasSrcset).length;
        const oversized = images.filter(i => i.isOversized).length;
        return `
          ${checkItem('WebP/AVIF format', webp >= totalImages * 0.8 ? 'pass' : 'warn',
            `${webp}/${totalImages} images in modern format`,
            webp < totalImages ? 'Convert images to WebP format — saves 25–50% file size' : '')}
          ${checkItem('Lazy loading', lazy >= totalImages * 0.7 ? 'pass' : 'warn',
            `${lazy}/${totalImages} images lazy loaded`,
            lazy < totalImages ? 'Add loading="lazy" to below-the-fold images' : '')}
          ${checkItem('Responsive srcset', srcset > 0 ? 'pass' : 'warn',
            `${srcset}/${totalImages} images with srcset attribute`,
            srcset === 0 && totalImages > 0 ? 'Add srcset for responsive images to avoid serving full-size images on mobile' : '')}
          ${checkItem('Oversized images', oversized === 0 ? 'pass' : 'warn',
            `${oversized} images served larger than displayed size`,
            oversized > 0 ? 'Resize images to their display dimensions to reduce bandwidth waste' : '')}
        `;
      })()}
    </div>

    <!-- Optimization Tips -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Resource Optimization Tips</div>
      ${[
        { icon: '📦', tip: 'Use a CDN (Content Delivery Network) to serve assets from servers near your users' },
        { icon: '🗜️', tip: 'Enable Gzip or Brotli compression on your web server' },
        { icon: '♻️', tip: 'Set long cache expiry headers for static assets (CSS, JS, images)' },
        { icon: '✂️', tip: 'Remove unused CSS with tools like PurgeCSS or UnCSS' },
        { icon: '⚡', tip: 'Use HTTP/2 or HTTP/3 to parallelize resource loading' },
        { icon: '🔤', tip: 'Preload critical fonts using <link rel="preload" as="font">' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
