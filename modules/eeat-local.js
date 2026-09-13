// modules/eeat-local.js — E-E-A-T & Local SEO signals
import { checkItem } from '../utils/dom-utils.js';

export function renderEeat(container, data) {
  const schemas = data.schemas || [];
  const hasLocalBusiness = schemas.some(s => s.atType === 'LocalBusiness' || s.atType === 'Organization');
  const hasArticle = schemas.some(s => ['Article','NewsArticle','BlogPosting'].includes(s.atType));
  const hasReview = schemas.some(s => s.atType === 'Review' || s.atType === 'AggregateRating');

  container.innerHTML = `
    <!-- E-E-A-T Overview -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>E-E-A-T Signals</div>
      <div style="font-size:11px;color:var(--text-2);margin-bottom:10px;line-height:1.6">
        <strong style="color:var(--green)">E-E-A-T</strong> = Experience, Expertise, Authoritativeness, Trustworthiness — Google's quality framework for assessing page quality.
      </div>

      ${checkItem('Author attribution', data.authorName ? 'pass' : 'warn',
        data.authorName ? `Author: "${data.authorName}"` : 'No author name detected',
        !data.authorName ? 'Add author byline with name and credentials — signals real human expertise' : '')}
      ${checkItem('Publication date', data.datePublished ? 'pass' : 'warn',
        data.datePublished || 'Not found',
        !data.datePublished ? 'Add datePublished to show content freshness and transparency' : '')}
      ${checkItem('Last modified date', data.dateModified ? 'pass' : 'info',
        data.dateModified || 'Not detected',
        !data.dateModified ? 'Add dateModified to signal regularly updated content' : '')}
      ${checkItem('About page link', data.hasAboutLink ? 'pass' : 'warn',
        data.hasAboutLink ? 'About page link found ✓' : 'No About page link detected',
        !data.hasAboutLink ? 'Link to an About page from every page — it establishes entity identity' : '')}
      ${checkItem('Contact page link', data.hasContactLink ? 'pass' : 'warn',
        data.hasContactLink ? 'Contact page link found ✓' : 'No Contact link detected',
        !data.hasContactLink ? 'Contact information is a key trustworthiness signal for Google' : '')}
      ${checkItem('Privacy policy link', data.hasPrivacyLink ? 'pass' : 'warn',
        data.hasPrivacyLink ? 'Privacy policy link found ✓' : 'No Privacy policy link',
        !data.hasPrivacyLink ? 'Privacy policy is required for GDPR compliance and builds user trust' : '')}
    </div>

    <!-- Local SEO Signals -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Local SEO Signals</div>
      ${checkItem('LocalBusiness schema', hasLocalBusiness ? 'pass' : 'info',
        hasLocalBusiness ? 'LocalBusiness or Organization schema found ✓' : 'No LocalBusiness schema',
        !hasLocalBusiness ? 'Add LocalBusiness schema with name, address, phone, and opening hours for local SEO' : '')}
      ${checkItem('Phone number (NAP)', data.hasPhone ? 'pass' : 'info',
        data.hasPhone ? 'Phone number detected on page' : 'No phone number found',
        !data.hasPhone ? 'If local business, add your phone number — NAP (Name/Address/Phone) consistency is critical for local ranking' : '')}
      ${checkItem('Email address', data.hasEmail ? 'pass' : 'info',
        data.hasEmail ? 'Email address detected' : 'No email found')}
    </div>

    <!-- Cookie & Compliance -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--purple)"></span>Compliance Signals</div>
      ${checkItem('Cookie/GDPR banner', data.hasCookieBanner ? 'pass' : 'info',
        data.hasCookieBanner ? 'Cookie consent banner detected ✓' : 'No cookie consent banner detected',
        !data.hasCookieBanner ? 'Required for EU users (GDPR) if using cookies/tracking — improves trust signals' : '')}
      ${checkItem('HTTPS security', data.isHttps ? 'pass' : 'fail',
        data.isHttps ? 'Secure HTTPS ✓' : 'Not served over HTTPS',
        !data.isHttps ? 'HTTPS is a basic trust signal — switch immediately' : '')}
    </div>

    <!-- E-E-A-T Improvement Guide -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>How to Improve E-E-A-T</div>
      ${[
        { icon: '👤', tip: 'Build detailed author profiles with credentials, social profiles, and bio pages' },
        { icon: '🏆', tip: 'Earn mentions and citations from authoritative sites in your industry' },
        { icon: '⭐', tip: 'Collect and display genuine customer reviews (use Review schema)' },
        { icon: '📞', tip: 'Display full NAP (Name, Address, Phone) consistently across all pages' },
        { icon: '🔒', tip: 'Show trust signals: security badges, certifications, awards, press mentions' },
        { icon: '📰', tip: 'Publish original research, case studies, or expert interviews' },
        { icon: '🔗', tip: 'Get mentioned and linked from Wikipedia, news sites, and industry directories' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;
}
