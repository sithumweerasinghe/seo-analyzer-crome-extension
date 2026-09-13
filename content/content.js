// content/content.js — Main DOM scraper injected into every page
// Collects all SEO-relevant data and responds to side panel requests

(function () {
  'use strict';

  // Prevent double-injection
  if (window.__SEO_MASTER_INJECTED__) return;
  window.__SEO_MASTER_INJECTED__ = true;

  // ─── Helper: safe text ───────────────────────────────────────────────────
  const txt = (el) => el ? (el.textContent || el.innerText || '').trim() : '';
  const attr = (el, a) => el ? (el.getAttribute(a) || '').trim() : '';
  const qsa = (sel) => [...document.querySelectorAll(sel)];
  const qs = (sel) => document.querySelector(sel);

  // ─── Count syllables (for readability) ──────────────────────────────────
  function countSyllables(word) {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 0;
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const m = word.match(/[aeiouy]{1,2}/g);
    return m ? m.length : 1;
  }

  // ─── Word count from text ────────────────────────────────────────────────
  function getBodyText() {
    const clone = document.body.cloneNode(true);
    qsa.call(null, 'script,style,noscript,nav,footer,header,[aria-hidden="true"]').forEach(el => {
      try { el.remove(); } catch (_) {}
    });
    // Remove unwanted elements from clone
    clone.querySelectorAll('script,style,noscript').forEach(e => e.remove());
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function getWordCount(text) {
    return text.split(/\s+/).filter(w => w.length > 1).length;
  }

  function getSentenceCount(text) {
    return text.split(/[.!?]+/).filter(s => s.trim().length > 10).length || 1;
  }

  // ─── Links collection ────────────────────────────────────────────────────
  function collectLinks() {
    const origin = location.origin;
    return qsa('a[href]').map(a => {
      const href = a.href;
      const rel = attr(a, 'rel') || '';
      return {
        href,
        text: txt(a).slice(0, 100),
        rel,
        isInternal: href.startsWith(origin),
        isNofollow: rel.includes('nofollow'),
        isSponsored: rel.includes('sponsored'),
        isUgc: rel.includes('ugc'),
        isMailto: href.startsWith('mailto:'),
        isTel: href.startsWith('tel:'),
        openInNewTab: attr(a, 'target') === '_blank'
      };
    });
  }

  // ─── Images collection ───────────────────────────────────────────────────
  function collectImages() {
    return qsa('img').map(img => ({
      src: img.src,
      alt: attr(img, 'alt'),
      hasAlt: img.hasAttribute('alt'),
      altIsEmpty: attr(img, 'alt') === '',
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      loading: attr(img, 'loading') || 'eager',
      isLazy: attr(img, 'loading') === 'lazy',
      hasSrcset: img.hasAttribute('srcset'),
      format: img.src.split('?')[0].split('.').pop().toLowerCase(),
      isOversized: img.naturalWidth > img.offsetWidth * 2
    }));
  }

  // ─── Schema / Structured data ────────────────────────────────────────────
  function collectSchemas() {
    const schemas = [];
    qsa('script[type="application/ld+json"]').forEach(s => {
      try {
        const parsed = JSON.parse(s.textContent);
        schemas.push({
          type: 'json-ld',
          atType: parsed['@type'] || 'Unknown',
          raw: s.textContent.slice(0, 2000),
          parsed
        });
      } catch (e) {
        schemas.push({ type: 'json-ld', atType: 'Invalid JSON', error: e.message });
      }
    });
    // Microdata
    qsa('[itemscope]').forEach(el => {
      schemas.push({
        type: 'microdata',
        atType: attr(el, 'itemtype').split('/').pop(),
        raw: el.outerHTML.slice(0, 500)
      });
    });
    return schemas;
  }

  // ─── Hreflang tags ───────────────────────────────────────────────────────
  function collectHreflang() {
    return qsa('link[rel="alternate"][hreflang]').map(l => ({
      hreflang: attr(l, 'hreflang'),
      href: attr(l, 'href')
    }));
  }

  // ─── OG / Twitter tags ──────────────────────────────────────────────────
  function collectMetaTags() {
    const og = {};
    const twitter = {};
    qsa('meta[property^="og:"]').forEach(m => {
      og[attr(m, 'property').replace('og:', '')] = attr(m, 'content');
    });
    qsa('meta[name^="twitter:"]').forEach(m => {
      twitter[attr(m, 'name').replace('twitter:', '')] = attr(m, 'content');
    });
    return { og, twitter };
  }

  // ─── Technical signals ────────────────────────────────────────────────────
  function collectTechnical() {
    const canonical = qs('link[rel="canonical"]');
    const viewport = qs('meta[name="viewport"]');
    const robots = qs('meta[name="robots"]') || qs('meta[name="googlebot"]');
    const description = qs('meta[name="description"]');
    const ampLink = qs('link[rel="amphtml"]');
    const prev = qs('link[rel="prev"]');
    const next = qs('link[rel="next"]');
    const favicon = qs('link[rel*="icon"]');

    // Scripts/styles
    const scripts = qsa('script[src]');
    const styles = qsa('link[rel="stylesheet"]');
    const inlineStyles = qsa('[style]').length;
    const renderBlockingScripts = qsa('script[src]:not([defer]):not([async])').length;
    const renderBlockingStyles = qsa('link[rel="stylesheet"]:not([media="print"])').length;

    // DOM health
    const allElements = document.querySelectorAll('*');
    const domDepth = getMaxDomDepth();

    return {
      canonical: canonical ? attr(canonical, 'href') : null,
      viewport: viewport ? attr(viewport, 'content') : null,
      hasViewport: !!viewport,
      metaRobots: robots ? attr(robots, 'content') : null,
      metaDescription: description ? attr(description, 'content') : null,
      ampUrl: ampLink ? attr(ampLink, 'href') : null,
      isAmp: document.documentElement.hasAttribute('amp') || document.documentElement.hasAttribute('⚡'),
      prev: prev ? attr(prev, 'href') : null,
      next: next ? attr(next, 'href') : null,
      favicon: favicon ? attr(favicon, 'href') : null,
      hasFavicon: !!favicon,
      isHttps: location.protocol === 'https:',
      scriptCount: scripts.length,
      stylesheetCount: styles.length,
      inlineStyleCount: inlineStyles,
      renderBlockingScripts,
      renderBlockingStyles,
      domNodeCount: allElements.length,
      domDepth,
      hasMetaRefresh: !!qs('meta[http-equiv="refresh"]'),
      hasXUACompatible: !!qs('meta[http-equiv="X-UA-Compatible"]'),
      doctype: document.doctype ? `${document.doctype.name}` : null,
      charset: document.characterSet || document.charset
    };
  }

  function getMaxDomDepth() {
    let maxDepth = 0;
    function walk(node, depth) {
      if (depth > maxDepth) maxDepth = depth;
      if (depth > 50) return; // Safety limit
      for (const child of node.children) walk(child, depth + 1);
    }
    walk(document.documentElement, 0);
    return maxDepth;
  }

  // ─── Headings ────────────────────────────────────────────────────────────
  function collectHeadings() {
    const result = {};
    ['h1','h2','h3','h4','h5','h6'].forEach(tag => {
      result[tag + 's'] = qsa(tag).map(h => txt(h).slice(0, 200));
    });
    return result;
  }

  // ─── Author / Date signals ────────────────────────────────────────────────
  function collectEEATSignals() {
    const authorEl = qs('[rel="author"],[class*="author"],[itemprop="author"]');
    const dateEl = qs('time[datetime],[itemprop="datePublished"],[class*="date"],[class*="published"]');
    const dateModEl = qs('[itemprop="dateModified"],[class*="modified"],[class*="updated"]');

    // NAP detection
    const phoneRegex = /(\+?[\d\s\-().]{7,20})/g;
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const bodyText = document.body.textContent;
    const phones = bodyText.match(phoneRegex) || [];

    return {
      authorName: authorEl ? txt(authorEl).slice(0, 100) : null,
      datePublished: dateEl ? (attr(dateEl, 'datetime') || txt(dateEl)).slice(0, 50) : null,
      dateModified: dateModEl ? (attr(dateModEl, 'datetime') || txt(dateModEl)).slice(0, 50) : null,
      hasPhone: phones.length > 0,
      hasEmail: emailRegex.test(bodyText),
      hasAboutLink: !!qs('a[href*="about"]'),
      hasPrivacyLink: !!qs('a[href*="privacy"]'),
      hasContactLink: !!qs('a[href*="contact"]'),
      hasCookieBanner: !!(qs('[class*="cookie"],[class*="gdpr"],[id*="cookie"],[id*="consent"]'))
    };
  }

  // ─── Raw <head> HTML for JS SEO diff ────────────────────────────────────
  function getRawHead() {
    return document.head ? document.head.innerHTML.slice(0, 10000) : '';
  }

  // ─── Main scraper function ────────────────────────────────────────────────
  function scrapePageData() {
    const bodyText = getBodyText();
    const wordCount = getWordCount(bodyText);
    const sentenceCount = getSentenceCount(bodyText);
    const { og, twitter } = collectMetaTags();
    const tech = collectTechnical();
    const headings = collectHeadings();
    const links = collectLinks();
    const images = collectImages();
    const schemas = collectSchemas();
    const hreflang = collectHreflang();
    const eeat = collectEEATSignals();

    // Text-to-HTML ratio
    const htmlLength = document.documentElement.outerHTML.length;
    const textToHtmlRatio = Math.round((bodyText.length / htmlLength) * 100);

    // Lazy load coverage
    const totalImgs = images.length;
    const lazyImgs = images.filter(i => i.isLazy).length;

    return {
      // URL
      url: location.href,
      origin: location.origin,
      path: location.pathname,

      // Page title
      title: document.title || '',

      // Meta
      metaDescription: tech.metaDescription,
      metaRobots: tech.metaRobots,
      canonical: tech.canonical,
      viewport: tech.viewport,
      hasViewport: tech.hasViewport,
      charset: tech.charset,
      doctype: tech.doctype,
      favicon: tech.favicon,
      hasFavicon: tech.hasFavicon,
      isHttps: tech.isHttps,

      // Language
      lang: document.documentElement.lang || null,

      // Headings
      ...headings,

      // Content
      bodyText: bodyText.slice(0, 5000),
      wordCount,
      sentenceCount,
      textToHtmlRatio,

      // Links
      links,

      // Images
      images,
      totalImages: totalImgs,
      lazyLoadedImages: lazyImgs,

      // Social
      ogTags: og,
      twitterTags: twitter,

      // Schemas
      schemas,

      // Hreflang
      hreflang,

      // Pagination
      prev: tech.prev,
      next: tech.next,

      // AMP
      ampUrl: tech.ampUrl,
      isAmp: tech.isAmp,

      // Technical
      scriptCount: tech.scriptCount,
      stylesheetCount: tech.stylesheetCount,
      inlineStyleCount: tech.inlineStyleCount,
      renderBlockingScripts: tech.renderBlockingScripts,
      renderBlockingStyles: tech.renderBlockingStyles,
      domNodeCount: tech.domNodeCount,
      domDepth: tech.domDepth,
      hasMetaRefresh: tech.hasMetaRefresh,
      hasXUACompatible: tech.hasXUACompatible,

      // E-E-A-T
      ...eeat,

      // Raw head for JS SEO diff
      renderedHead: getRawHead(),

      // Timestamp
      scrapedAt: Date.now()
    };
  }

  // ─── Message listener ─────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'scrapePageData') {
      try {
        const data = scrapePageData();
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    }
    if (message.action === 'highlightElements') {
      highlightElements(message.type);
      sendResponse({ ok: true });
    }
    if (message.action === 'removeHighlights') {
      removeHighlights();
      sendResponse({ ok: true });
    }
    return true;
  });

  // ─── Element highlighting overlay ─────────────────────────────────────────
  let highlights = [];

  function highlightElements(type) {
    removeHighlights();
    const selectors = {
      links: 'a[href]',
      images: 'img',
      headings: 'h1,h2,h3,h4,h5,h6',
      nofollow: 'a[rel*="nofollow"]'
    };
    const sel = selectors[type];
    if (!sel) return;
    document.querySelectorAll(sel).forEach(el => {
      const overlay = document.createElement('div');
      const rect = el.getBoundingClientRect();
      overlay.style.cssText = `
        position:fixed;top:${rect.top}px;left:${rect.left}px;
        width:${rect.width}px;height:${rect.height}px;
        background:rgba(0,255,136,0.2);border:2px solid #00ff88;
        pointer-events:none;z-index:2147483647;border-radius:2px;
      `;
      overlay.classList.add('__seo_highlight__');
      document.body.appendChild(overlay);
      highlights.push(overlay);
    });
  }

  function removeHighlights() {
    highlights.forEach(h => h.remove());
    highlights = [];
    document.querySelectorAll('.__seo_highlight__').forEach(h => h.remove());
  }

})();
