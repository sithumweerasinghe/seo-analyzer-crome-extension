// modules/featured-snippet.js — Featured snippet & rich result optimizer
import { checkItem } from '../utils/dom-utils.js';

export function renderSnippets(container, data) {
  const bodyText = data.bodyText || '';
  const schemas = data.schemas || [];

  // Detect content patterns
  const hasFaq = schemas.some(s => s.atType === 'FAQPage') ||
    bodyText.match(/(?:FAQ|Frequently Asked Questions|Q:|A:)/i);
  const hasHowTo = schemas.some(s => s.atType === 'HowTo') ||
    bodyText.match(/(?:Step \d+:|How to |steps:)/i);
  const hasTable = document.querySelector && document.querySelector('table') !== null;
  const hasList = bodyText.match(/(?:\d+\. |\n- |\n• )/g)?.length > 3;
  const hasDefinition = bodyText.match(/(?:is defined as|is a type of|refers to|means that)/i);
  const hasRecipe = schemas.some(s => s.atType === 'Recipe');
  const hasReview = schemas.some(s => ['Review','AggregateRating'].includes(s.atType));
  const hasBreadcrumb = schemas.some(s => s.atType === 'BreadcrumbList');
  const hasVideo = schemas.some(s => s.atType === 'VideoObject');
  const hasEvent = schemas.some(s => s.atType === 'Event');

  const snippetTypes = [
    { name: 'FAQ / PAA Box', detected: !!hasFaq, schema: 'FAQPage', icon: '❓',
      tip: 'Add <details>/<summary> FAQ sections and wrap with FAQPage schema to appear in "People Also Ask" boxes' },
    { name: 'How-To Steps', detected: !!hasHowTo, schema: 'HowTo', icon: '📋',
      tip: 'Format step-by-step instructions with numbered steps and HowTo schema for rich results' },
    { name: 'Table / Comparison', detected: hasTable, schema: null, icon: '📊',
      tip: 'Tables are frequently pulled as featured snippets — use clear headers and structured data' },
    { name: 'Numbered List', detected: !!hasList, schema: null, icon: '🔢',
      tip: 'Numbered lists often appear as "Top X" featured snippets — format clearly with 8–10 items' },
    { name: 'Definition', detected: !!hasDefinition, schema: null, icon: '📖',
      tip: 'Start with a clear 40–60 word definition in the first paragraph to target definition snippets' },
    { name: 'Recipe', detected: hasRecipe, schema: 'Recipe', icon: '🍳',
      tip: 'Add Recipe schema with ingredients, steps, and photos to appear in recipe rich results' },
    { name: 'Review / Rating Stars', detected: hasReview, schema: 'AggregateRating', icon: '⭐',
      tip: 'Add AggregateRating schema to display star ratings in search results' },
    { name: 'Breadcrumb Trail', detected: hasBreadcrumb, schema: 'BreadcrumbList', icon: '🧭',
      tip: 'Add BreadcrumbList schema so Google shows your site hierarchy in search results' },
    { name: 'Video Carousel', detected: hasVideo, schema: 'VideoObject', icon: '🎬',
      tip: 'Add VideoObject schema with thumbnail, duration, and upload date for video rich results' },
    { name: 'Event Cards', detected: hasEvent, schema: 'Event', icon: '📅',
      tip: 'Add Event schema with date, location, and ticket URL for event rich result cards' },
  ];

  const detected = snippetTypes.filter(s => s.detected);
  const missing = snippetTypes.filter(s => !s.detected);

  container.innerHTML = `
    <!-- Detected Rich Result Opportunities -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Detected Opportunities (${detected.length} found)</div>
      ${detected.length ?
        detected.map(s => checkItem(`${s.icon} ${s.name}`, 'pass',
          s.schema ? `Schema: ${s.schema}` : 'Content pattern detected ✓'
        )).join('') :
        '<div style="font-size:12px;color:var(--text-3);text-align:center;padding:12px">No rich result content patterns detected yet</div>'
      }
    </div>

    <!-- Missing Opportunities -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--yellow)"></span>Missing Opportunities (${missing.length})</div>
      ${missing.map(s => `
        <div class="check-item check-warn">
          <span class="check-icon">${s.icon}</span>
          <div class="check-body">
            <span class="check-label">${s.name}</span>
            ${s.schema ? `<span class="check-detail">Add ${s.schema} schema</span>` : ''}
            <span class="check-fix">💡 ${s.tip}</span>
          </div>
        </div>
      `).join('')}
    </div>

    <!-- Google Rich Results Test -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Test Your Rich Results</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="https://search.google.com/test/rich-results?url=${encodeURIComponent(data.url)}" target="_blank"
           class="seo-btn" style="text-decoration:none;font-size:11px">🧪 Google Rich Results Test</a>
        <a href="https://developers.google.com/search/docs/appearance/structured-data/search-gallery" target="_blank"
           class="seo-btn seo-btn-secondary" style="text-decoration:none;font-size:11px">📚 Schema Gallery</a>
      </div>
    </div>
  `;
}
