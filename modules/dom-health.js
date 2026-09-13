// modules/dom-health.js — DOM health checker
import { checkItem, progressBar } from '../utils/dom-utils.js';

export function renderDomHealth(container, data) {
  const nodes = data.domNodeCount || 0;
  const depth = data.domDepth || 0;
  const scripts = data.scriptCount || 0;
  const styles = data.stylesheetCount || 0;
  const renderBlockScripts = data.renderBlockingScripts || 0;
  const renderBlockStyles = data.renderBlockingStyles || 0;
  const inlineStyles = data.inlineStyleCount || 0;
  const lazyImages = data.lazyLoadedImages || 0;
  const totalImages = data.totalImages || 0;

  const nodeStatus = nodes > 3000 ? 'fail' : nodes > 1500 ? 'warn' : 'pass';
  const depthStatus = depth > 32 ? 'warn' : 'pass';
  const rbStatus = renderBlockScripts > 5 ? 'fail' : renderBlockScripts > 2 ? 'warn' : 'pass';
  const lazyPct = totalImages > 0 ? Math.round((lazyImages / totalImages) * 100) : 100;

  container.innerHTML = `
    <!-- DOM Size -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>DOM Size & Complexity</div>
      ${checkItem('DOM node count', nodeStatus,
        `${nodes.toLocaleString()} nodes ${nodes > 1500 ? '(Google recommends < 1,500)' : '✓'}`,
        nodes > 1500 ? 'Large DOM impacts rendering, memory usage, and style recalculations. Simplify HTML structure.' : '')}
      ${progressBar(Math.min(nodes, 3000), 3000, nodes > 1500 ? 'var(--yellow)' : 'var(--green)')}
      <div style="font-size:10px;color:var(--text-3);text-align:right;margin-top:2px">${nodes} / 1500 recommended max</div>

      ${checkItem('DOM nesting depth', depthStatus,
        `Maximum depth: ${depth} levels`,
        depth > 32 ? 'Deep DOM nesting increases layout complexity — Google recommends max 32 levels deep' : '')}
    </div>

    <!-- Render-Blocking Resources -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:${rbStatus==='fail'?'var(--red)':rbStatus==='warn'?'var(--yellow)':'var(--green)'}"></span>Render-Blocking Resources</div>
      ${checkItem('Render-blocking scripts', rbStatus,
        `${renderBlockScripts} scripts without defer/async (out of ${scripts} total)`,
        renderBlockScripts > 0 ? 'Add defer or async to non-critical scripts to prevent blocking page render' : '')}
      ${checkItem('Render-blocking stylesheets', renderBlockStyles > 8 ? 'warn' : 'pass',
        `${renderBlockStyles} stylesheets (out of ${styles} total)`,
        renderBlockStyles > 8 ? 'Load non-critical CSS asynchronously using media attribute or JS' : '')}
    </div>

    <!-- Lazy Loading -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Lazy Loading Coverage</div>
      ${checkItem('Image lazy loading', lazyPct === 100 ? 'pass' : lazyPct > 50 ? 'warn' : 'fail',
        `${lazyImages}/${totalImages} images (${lazyPct}%) use loading="lazy"`,
        lazyPct < 80 ? 'Add loading="lazy" to below-fold images to improve LCP and initial page load' : '')}
      ${progressBar(lazyPct)}
    </div>

    <!-- Inline Styles -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Code Quality Signals</div>
      ${checkItem('Inline styles', inlineStyles > 50 ? 'warn' : 'pass',
        `${inlineStyles} elements use inline style attribute`,
        inlineStyles > 50 ? 'Excessive inline styles bloat HTML and make pages harder to maintain and cache' : '')}
      ${checkItem('External scripts', scripts > 25 ? 'warn' : 'info',
        `${scripts} external JavaScript files`,
        scripts > 25 ? 'Bundle JavaScript files to reduce HTTP requests and parsing overhead' : '')}
      ${checkItem('External stylesheets', styles > 10 ? 'warn' : 'info',
        `${styles} external CSS files`,
        styles > 10 ? 'Combine CSS files — too many stylesheets increase connection overhead' : '')}
    </div>

    <!-- DOM Health Score Guide -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Why DOM Health Matters for SEO</div>
      <div style="font-size:12px;color:var(--text-2);line-height:1.7">
        <p>Google's Lighthouse and Core Web Vitals measurements are affected by DOM complexity:</p>
        <ul style="margin-top:6px;padding-left:16px;color:var(--text-3)">
          <li>Large DOM → slower LCP (Largest Contentful Paint)</li>
          <li>Render-blocking scripts → delayed FCP (First Contentful Paint)</li>
          <li>Too many resources → increased INP (Interaction to Next Paint)</li>
          <li>Non-lazy images → wasted bandwidth on mobile</li>
        </ul>
      </div>
    </div>
  `;
}
