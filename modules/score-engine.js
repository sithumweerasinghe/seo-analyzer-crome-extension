// modules/score-engine.js — Calculates SEO scores per category and overall

export function calculateScore(data) {
  const onPage = scoreOnPage(data);
  const technical = scoreTechnical(data);
  const content = scoreContent(data);
  const performance = 50; // Default until PageSpeed loaded
  const links = scoreLinks(data);
  const social = scoreSocial(data);

  const overall = Math.round(
    onPage * 0.30 + technical * 0.25 + content * 0.20 +
    performance * 0.10 + links * 0.10 + social * 0.05
  );

  return { overall, onPage, technical, content, performance, links, social };
}

function scoreOnPage(d) {
  let score = 100;
  // Title
  if (!d.title) score -= 40;
  else if (d.title.length < 30 || d.title.length > 70) score -= 20;
  else if (d.title.length < 50 || d.title.length > 60) score -= 10;
  // Meta description
  if (!d.metaDescription) score -= 30;
  else if (d.metaDescription.length < 70 || d.metaDescription.length > 165) score -= 20;
  // H1
  if (!d.h1s?.length) score -= 30;
  else if (d.h1s.length > 1) score -= 20;
  // Canonical
  if (!d.canonical) score -= 15;
  // Lang
  if (!d.lang) score -= 10;
  // Robots noindex
  if (d.metaRobots?.includes('noindex')) score -= 100;
  return Math.max(0, score);
}

function scoreTechnical(d) {
  let score = 100;
  if (!d.isHttps) score -= 40;
  if (!d.hasViewport) score -= 30;
  if (!d.doctype) score -= 15;
  if (!d.charset) score -= 10;
  if (!d.hasFavicon) score -= 10;
  if (d.hasMetaRefresh) score -= 20;
  if (d.renderBlockingScripts > 5) score -= 30;
  else if (d.renderBlockingScripts > 2) score -= 15;
  if (d.domNodeCount > 3000) score -= 25;
  else if (d.domNodeCount > 1500) score -= 15;
  if (d.domDepth > 32) score -= 20;
  return Math.max(0, score);
}

function scoreContent(d) {
  let score = 100;
  if (d.wordCount < 100) score -= 50;
  else if (d.wordCount < 300) score -= 30;
  else if (d.wordCount < 500) score -= 15;
  // Images alt text
  const imgs = d.images || [];
  if (imgs.length > 0) {
    const missingAlt = imgs.filter(i => !i.hasAlt || i.altIsEmpty).length;
    const missingPct = missingAlt / imgs.length;
    if (missingPct > 0.5) score -= 30;
    else if (missingPct > 0) score -= 15;
  }
  // Text to HTML ratio
  if (d.textToHtmlRatio < 10) score -= 25;
  else if (d.textToHtmlRatio < 20) score -= 10;
  return Math.max(0, score);
}

function scoreLinks(d) {
  let score = 100;
  const links = d.links || [];
  const internal = links.filter(l => l.isInternal);
  const external = links.filter(l => !l.isInternal && !l.isMailto && !l.isTel);
  // Generic link text
  const genericTexts = ['click here', 'read more', 'here', 'learn more', 'this'];
  const generic = links.filter(l => genericTexts.includes((l.text||'').toLowerCase().trim()));
  
  if (links.length > 0 && generic.length > links.length * 0.2) score -= 25;
  if (internal.length === 0) score -= 30;
  if (external.length === 0) score -= 20;
  if (links.length === 0) score -= 40;
  
  return Math.max(0, score);
}

function scoreSocial(d) {
  let score = 100;
  const og = d.ogTags || {};
  if (!og.title) score -= 25;
  if (!og.description) score -= 25;
  if (!og.image) score -= 25;
  if (!og.url) score -= 15;
  const tw = d.twitterTags || {};
  if (!tw.card) score -= 20;
  if (!tw.title) score -= 15;
  return Math.max(0, score);
}
