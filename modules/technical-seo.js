// modules/technical-seo.js — Technical SEO inspector
import { checkItem } from '../utils/dom-utils.js';

export function renderTechnical(container, data) {
  container.innerHTML = `
    <!-- Critical Technical Checks -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Critical Technical Checks</div>
      ${checkItem('HTTPS / SSL', data.isHttps ? 'pass' : 'fail',
        data.isHttps ? 'Page served securely over HTTPS ✓' : '⚠️ Page served over HTTP — Not secure',
        !data.isHttps ? 'Install SSL certificate and redirect all HTTP to HTTPS' : '')}
      ${checkItem('Viewport meta tag', data.hasViewport ? 'pass' : 'fail',
        data.viewport || 'Missing',
        !data.hasViewport ? 'Required for mobile-first indexing: <meta name="viewport" content="width=device-width, initial-scale=1">' : '')}
      ${checkItem('DOCTYPE declaration', data.doctype ? 'pass' : 'warn',
        data.doctype ? `<!DOCTYPE ${data.doctype}>` : 'No DOCTYPE found',
        !data.doctype ? 'Add <!DOCTYPE html> as the first line of your HTML' : '')}
      ${checkItem('Character encoding', data.charset ? 'pass' : 'warn',
        data.charset || 'Not declared',
        !data.charset ? 'Add <meta charset="UTF-8"> in <head>' : '')}
      ${checkItem('Favicon', data.hasFavicon ? 'pass' : 'warn',
        data.favicon || 'Not found',
        !data.hasFavicon ? 'Add a favicon.ico or <link rel="icon"> for better brand presence' : '')}
    </div>

    <!-- Meta Robot Directives -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Meta Robot Directives</div>
      ${checkItem('Meta robots', data.metaRobots?.includes('noindex') ? 'fail' : 'pass',
        data.metaRobots || 'Not set (defaults to: index, follow)',
        data.metaRobots?.includes('noindex') ? '🚨 CRITICAL: This page is set to NOINDEX — Google will remove it from search results!' : '')}
      ${checkItem('Meta refresh redirect', data.hasMetaRefresh ? 'warn' : 'pass',
        data.hasMetaRefresh ? 'Meta refresh detected' : 'No meta refresh ✓',
        data.hasMetaRefresh ? 'Meta refresh redirects can cause SEO issues — use 301 server redirects instead' : '')}
      ${checkItem('X-UA-Compatible', data.hasXUACompatible ? 'info' : 'pass',
        data.hasXUACompatible ? 'X-UA-Compatible tag found (legacy)' : 'Not present ✓',
        data.hasXUACompatible ? 'X-UA-Compatible is legacy — only needed for old IE browsers' : '')}
    </div>

    <!-- Page Rendering Health -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Page Rendering Health</div>
      ${checkItem('Render-blocking scripts', data.renderBlockingScripts > 3 ? 'warn' : data.renderBlockingScripts > 0 ? 'info' : 'pass',
        `${data.renderBlockingScripts} scripts without defer/async`,
        data.renderBlockingScripts > 3 ? 'Add defer or async attribute to non-critical scripts to improve page speed' : '')}
      ${checkItem('Render-blocking stylesheets', data.renderBlockingStyles > 5 ? 'warn' : 'pass',
        `${data.renderBlockingStyles} stylesheets`,
        data.renderBlockingStyles > 5 ? 'Consider loading non-critical CSS asynchronously or using CSS media queries' : '')}
      ${checkItem('Inline styles', data.inlineStyleCount > 20 ? 'warn' : 'pass',
        `${data.inlineStyleCount} elements with inline styles`,
        data.inlineStyleCount > 20 ? 'Move inline styles to CSS classes for better maintainability and performance' : '')}
      ${checkItem('DOM node count', data.domNodeCount > 1500 ? 'warn' : 'pass',
        `${data.domNodeCount} DOM nodes`,
        data.domNodeCount > 1500 ? 'Large DOM can slow rendering. Google recommends under 1500 nodes' : '')}
      ${checkItem('DOM depth', data.domDepth > 32 ? 'warn' : 'pass',
        `Maximum depth: ${data.domDepth} levels`,
        data.domDepth > 32 ? 'Deep DOM tree can impact rendering. Google recommends under 32 levels' : '')}
    </div>

    <!-- Script & Style Count -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Resource Summary</div>
      ${checkItem('JavaScript files', data.scriptCount > 20 ? 'warn' : 'info',
        `${data.scriptCount} external scripts loaded`,
        data.scriptCount > 20 ? 'Consider bundling scripts to reduce HTTP requests' : '')}
      ${checkItem('Stylesheet files', data.stylesheetCount > 10 ? 'warn' : 'info',
        `${data.stylesheetCount} stylesheets loaded`,
        data.stylesheetCount > 10 ? 'Combine CSS files to reduce HTTP requests' : '')}
    </div>

    <!-- AMP Detection -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>AMP & Mobile</div>
      ${checkItem('AMP version', data.ampUrl ? 'pass' : 'info',
        data.ampUrl || 'No AMP version detected',
        !data.ampUrl ? 'AMP is optional but can improve mobile loading speed for news articles' : '')}
      ${checkItem('Is AMP page', data.isAmp ? 'info' : 'pass',
        data.isAmp ? 'This IS an AMP page' : 'Standard HTML page')}
    </div>
  `;
}
