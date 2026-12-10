// Shared by the browser form and the server. No Node-only APIs in this file.
// The server always re-validates with this same schema; the browser copy is for convenience only.

export const CATEGORIES = [
  'Connectivity and eSIM', 'Travel and health insurance', 'Money and payments', 'Visas and residency',
  'Tax and compliance', 'Stays and housing', 'Workspaces', 'Airport and transport', 'Digital security',
  'Wellbeing and fitness', 'Languages and community', 'Other',
];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'CHF', 'SGD', 'THB', 'JPY'];

const opt = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));

export const BENEFIT_TYPES = { percent: 'Percentage discount', fixed: 'Fixed discount', trial: 'Free trial', credit: 'Credit', upgrade: 'Complimentary upgrade', other: 'Other' };
export const REDEMPTION_METHODS = { code: 'Promo code', link: 'Tracked link', landing: 'Partner landing page', in_person: 'In-person redemption', other: 'Other' };
export const AVAILABILITY = { public: 'The same as our public offer', better: 'A better version of a public offer', exclusive: 'Exclusive to Country users' };
export const COMMERCIAL = { none: 'Nothing to discuss', affiliate: 'Affiliate commission', fixed_fee: 'Fixed fee', paid_placement: 'Paid placement', other: 'Something else' };
export const ELIGIBILITY = { new: 'New customers only', existing: 'Existing customers only', both: 'New and existing customers' };
export const REPORTING = { monthly: 'Yes, monthly', quarterly: 'Yes, quarterly', request: 'On request', none: 'Not at the moment' };

export const STEPS = [
  { id: 'brand', title: 'Your brand', intro: 'The basics about your brand and who we should talk to.' },
  { id: 'offer', title: 'Your offer', intro: 'What Country users get, who can use it and when.' },
  { id: 'redemption', title: 'Redemption', intro: 'How a Country user claims the offer, step by step.' },
  { id: 'review', title: 'Review and submit', intro: 'Check how your offer would look in the app, then send it to us.' },
];

const anyOf = (field, values) => ({ field, in: values });

// private: true means the field never appears in the user-facing preview or the app export.
export const FIELDS = [
  // Brand
  { name: 'brandName', step: 'brand', label: 'Brand name', type: 'text', required: true, max: 80 },
  { name: 'website', step: 'brand', label: 'Website', type: 'url', required: true, max: 300, placeholder: 'https://' },
  { name: 'category', step: 'brand', label: 'Category', type: 'select', required: true, options: CATEGORIES.map((c) => ({ value: c, label: c })) },
  { name: 'appDescription', step: 'brand', label: 'Short description for the app', type: 'textarea', required: true, max: 160, hint: 'One or two sentences a Country user will read. Plain language works best.' },
  { name: 'logoFileId', step: 'brand', label: 'Logo', type: 'file', purpose: 'logo', required: true, hint: 'PNG, JPG, WebP or SVG, up to 8 MB. Square works best, at least 400 × 400 px.' },
  { name: 'brandGuideFileId', step: 'brand', label: 'Brand guide (optional)', type: 'file', purpose: 'brand_guide', hint: 'PDF, PNG or JPG, up to 8 MB.' },
  { name: 'campaignImageFileId', step: 'brand', label: 'Approved campaign image (optional)', type: 'file', purpose: 'campaign', hint: 'PNG, JPG or WebP, up to 8 MB. Landscape, ideally 1600 × 900 px or larger.' },
  { name: 'socialOrSupport', step: 'brand', label: 'Public social handle or support link (optional)', type: 'text', max: 200 },
  { name: 'contactName', step: 'brand', section: 'Your contact details', sectionNote: 'Private. Only the Country team sees this.', label: 'Your name', type: 'text', required: true, max: 100, private: true },
  { name: 'contactRole', step: 'brand', label: 'Your role', type: 'text', required: true, max: 100, private: true },
  { name: 'contactEmail', step: 'brand', label: 'Work email', type: 'email', required: true, max: 200, private: true },
  { name: 'opsSame', step: 'brand', label: 'Are you also the person to contact about day-to-day offer changes?', type: 'radio', required: true, options: opt({ yes: 'Yes', no: 'No, someone else' }), private: true },
  { name: 'opsName', step: 'brand', label: 'Operational contact name', type: 'text', required: true, max: 100, private: true, when: anyOf('opsSame', ['no']) },
  { name: 'opsEmail', step: 'brand', label: 'Operational contact email', type: 'email', required: true, max: 200, private: true, when: anyOf('opsSame', ['no']) },

  // Offer
  { name: 'title', step: 'offer', label: 'Offer title', type: 'text', required: true, max: 60, hint: 'How the offer reads in the app, for example “15% off any eSIM”.' },
  { name: 'description', step: 'offer', label: 'Short description', type: 'textarea', required: true, max: 280, hint: 'What the user gets, in the words they will see.' },
  { name: 'highlights', step: 'offer', label: 'What users get (optional)', type: 'list', maxItems: 4, max: 200, hint: 'Up to 4 short points, one per line.' },
  { name: 'benefitType', step: 'offer', label: 'Type of benefit', type: 'radio', required: true, options: opt(BENEFIT_TYPES) },
  { name: 'benefitValue', step: 'offer', label: 'Value', type: 'number', required: true, when: anyOf('benefitType', ['percent', 'fixed', 'credit']), hint: 'For a percentage, enter the number only, for example 15.' },
  { name: 'currency', step: 'offer', label: 'Currency', type: 'select', required: true, options: CURRENCIES.map((c) => ({ value: c, label: c })), when: anyOf('benefitType', ['fixed', 'credit']) },
  { name: 'trialLength', step: 'offer', label: 'Trial length', type: 'text', required: true, max: 60, when: anyOf('benefitType', ['trial']), placeholder: 'e.g. 30 days' },
  { name: 'benefitOther', step: 'offer', label: 'Describe the benefit', type: 'text', required: true, max: 120, when: anyOf('benefitType', ['upgrade', 'other']) },
  { name: 'minSpend', step: 'offer', label: 'Minimum spend (leave blank if none)', type: 'number', when: anyOf('benefitType', ['percent', 'fixed', 'credit']) },
  { name: 'minSpendCurrency', step: 'offer', label: 'Minimum spend currency', type: 'select', options: CURRENCIES.map((c) => ({ value: c, label: c })), when: anyOf('benefitType', ['percent']) },
  { name: 'markets', step: 'offer', label: 'Eligible countries or markets', type: 'text', required: true, max: 200, placeholder: 'e.g. Worldwide, or EU and UK only' },
  { name: 'products', step: 'offer', label: 'Eligible products or plans', type: 'text', required: true, max: 200, placeholder: 'e.g. All plans, or annual plans only' },
  { name: 'customerEligibility', step: 'offer', label: 'Who can use it?', type: 'radio', required: true, options: opt(ELIGIBILITY) },
  { name: 'startDate', step: 'offer', label: 'Start date', type: 'date', required: true },
  { name: 'endType', step: 'offer', label: 'How long does it run?', type: 'radio', required: true, options: opt({ date: 'Until a set date', ongoing: 'Ongoing until either side ends it' }) },
  { name: 'endDate', step: 'offer', label: 'Expiry date', type: 'date', required: true, when: anyOf('endType', ['date']) },
  { name: 'timezone', step: 'offer', label: 'Time zone for the start and expiry', type: 'text', required: true, max: 60, placeholder: 'e.g. UTC or Europe/Madrid', when: anyOf('endType', ['date']) },
  { name: 'usageLimits', step: 'offer', label: 'Usage limits (optional)', type: 'text', max: 200, placeholder: 'e.g. One use per customer, first 500 redemptions' },
  { name: 'exclusions', step: 'offer', label: 'Excluded products or dates (optional)', type: 'textarea', max: 400 },
  { name: 'stacking', step: 'offer', label: 'Can it be combined with other offers?', type: 'radio', required: true, options: opt({ no: 'No', yes: 'Yes' }) },
  { name: 'otherTerms', step: 'offer', label: 'Other material terms (optional)', type: 'textarea', max: 600 },
  { name: 'availability', step: 'offer', label: 'How does this compare with your public offers?', type: 'radio', required: true, options: opt(AVAILABILITY) },
  { name: 'publicOfferNote', step: 'offer', label: 'What is the public offer today?', type: 'text', required: true, max: 200, when: anyOf('availability', ['better']) },
  { name: 'commercialType', step: 'offer', section: 'Commercial arrangement (optional)', sectionNote: 'Private. Flag anything you would like to discuss. Nothing here is agreed until it is in a signed agreement.', label: 'Is there anything commercial you would like to discuss?', type: 'select', options: opt(COMMERCIAL), private: true },
  { name: 'commercialNote', step: 'offer', label: 'Tell us a little more', type: 'textarea', max: 600, private: true, when: anyOf('commercialType', ['affiliate', 'fixed_fee', 'paid_placement', 'other']) },

  // Redemption
  { name: 'method', step: 'redemption', label: 'How do users redeem the offer?', type: 'radio', required: true, options: opt(REDEMPTION_METHODS) },
  { name: 'code', step: 'redemption', label: 'Promo code', type: 'text', required: true, max: 60, when: anyOf('method', ['code']), mono: true },
  { name: 'codeStatus', step: 'redemption', label: 'Does the code work today?', type: 'radio', required: true, options: opt({ live: 'Yes, it works now', pending: 'No, it will be switched on at launch' }), when: anyOf('method', ['code']), hint: 'Codes awaiting launch stay private and are never shown to users early.' },
  { name: 'destinationUrl', step: 'redemption', label: 'Exact destination URL', type: 'url', required: true, max: 500, placeholder: 'https://', when: anyOf('method', ['code', 'link', 'other']), hint: 'Where the button in the app should send the user.' },
  { name: 'landingUrl', step: 'redemption', label: 'Landing page URL', type: 'url', required: true, max: 500, placeholder: 'https://', when: anyOf('method', ['landing']) },
  { name: 'locations', step: 'redemption', label: 'Where can users redeem it in person?', type: 'textarea', required: true, max: 600, when: anyOf('method', ['in_person']) },
  { name: 'otherMethod', step: 'redemption', label: 'Describe how redemption works', type: 'textarea', required: true, max: 600, when: anyOf('method', ['other']) },
  { name: 'steps', step: 'redemption', label: 'Steps the user follows', type: 'list', required: true, maxItems: 5, max: 160, hint: 'One step per line, up to 5. For example: “Copy your code”, “Choose your plan”.' },
  { name: 'helpContact', step: 'redemption', label: 'Where should users go for help?', type: 'text', required: true, max: 200, hint: 'A support page or email address users can contact.' },
  { name: 'countrySpecific', step: 'redemption', section: 'For the Country team', sectionNote: 'Private. This helps us measure whether the offer is useful.', label: 'Is the code or link unique to Country?', type: 'radio', required: true, private: true, options: opt({ yes: 'Yes', can: 'Not yet, but we can create one', no: 'No, it is shared with other channels' }), when: anyOf('method', ['code', 'link', 'landing']) },
  { name: 'reporting', step: 'redemption', label: 'Could you share redemption numbers with us?', type: 'radio', required: true, private: true, options: opt(REPORTING) },
  { name: 'testNotes', step: 'redemption', label: 'How can we test the redemption before launch? (optional)', type: 'textarea', max: 600, private: true, hint: 'For example a test code, a test account or a sandbox link.' },

  // Review
  { name: 'confirmAuthorised', step: 'review', label: 'I am authorised to submit these details on behalf of the brand.', type: 'checkbox', required: true, private: true },
  { name: 'confirmAssets', step: 'review', label: 'Country may use the logo and images I uploaded to review this proposal. Publication rights are agreed separately in the signed agreement.', type: 'checkbox', required: true, private: true },
  { name: 'submissionNote', step: 'review', label: 'Anything you would like to tell the Country team? (optional)', type: 'textarea', max: 1000, private: true },
];

export const FIELD_MAP = Object.fromEntries(FIELDS.map((f) => [f.name, f]));
export const FILE_FIELDS = FIELDS.filter((f) => f.type === 'file');

// Fields whose change after signing needs a new signed agreement or amendment.
export const MATERIAL_FIELDS = [
  'title', 'benefitType', 'benefitValue', 'currency', 'trialLength', 'benefitOther', 'minSpend', 'minSpendCurrency',
  'markets', 'products', 'customerEligibility', 'startDate', 'endType', 'endDate', 'timezone', 'usageLimits',
  'exclusions', 'stacking', 'otherTerms', 'availability', 'commercialType', 'commercialNote',
];
// Fields whose change needs a fresh redemption test.
export const REDEMPTION_FIELDS = ['method', 'code', 'codeStatus', 'destinationUrl', 'landingUrl', 'locations', 'otherMethod', 'steps'];

export function isVisible(field, data) {
  if (!field.when) return true;
  const v = data[field.when.field];
  return field.when.in.includes(v);
}

const isEmpty = (v) => v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && v.length === 0);
const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

// Turns arbitrary input into the clean shape we store. Unknown keys are dropped.
export function normalize(input) {
  const out = {};
  const src = input && typeof input === 'object' ? input : {};
  for (const f of FIELDS) {
    let v = src[f.name];
    if (v === undefined || v === null) continue;
    if (f.type === 'checkbox') v = v === true || v === 'true' || v === 'on';
    else if (f.type === 'list') {
      const arr = Array.isArray(v) ? v : String(v).split('\n');
      v = arr.map((s) => String(s).trim().slice(0, f.max || 200)).filter(Boolean).slice(0, f.maxItems || 10);
    } else if (f.type === 'file') v = Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null;
    else if (f.type === 'number') v = v === '' ? '' : String(v).trim().slice(0, 20);
    else v = String(v).trim().slice(0, f.max || 200);
    if (isEmpty(v)) continue;
    out[f.name] = v;
  }
  return out;
}

// Returns { fieldName: message }. With submit=false only format errors are reported.
export function validate(data, { submit = false, steps = null } = {}) {
  const errors = {};
  for (const f of FIELDS) {
    if (steps && !steps.includes(f.step)) continue;
    if (!isVisible(f, data)) continue;
    const v = data[f.name];
    if (isEmpty(v)) {
      if (submit && f.required) errors[f.name] = f.type === 'checkbox' ? 'Please confirm to continue.' : 'This is required.';
      continue;
    }
    if (f.type === 'url' && !validUrl(v)) errors[f.name] = 'Enter a full web address starting with https://';
    if (f.type === 'email' && !EMAIL_RE.test(v)) errors[f.name] = 'Enter a valid email address.';
    if (f.type === 'date' && !DATE_RE.test(v)) errors[f.name] = 'Enter a date.';
    if (f.type === 'number') {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) errors[f.name] = 'Enter a number greater than zero.';
      else if (f.name === 'benefitValue' && data.benefitType === 'percent' && n > 100) errors[f.name] = 'A percentage cannot be more than 100.';
    }
    if (f.options && f.type !== 'list' && !f.options.some((o) => o.value === v)) errors[f.name] = 'Choose one of the options.';
    if (typeof v === 'string' && f.max && v.length > f.max) errors[f.name] = `Keep this under ${f.max} characters.`;
  }
  if (data.endType === 'date' && DATE_RE.test(data.startDate || '') && DATE_RE.test(data.endDate || '') && data.endDate < data.startDate) {
    errors.endDate = 'The expiry date must be after the start date.';
  }
  return errors;
}

export function changedFields(a = {}, b = {}) {
  const names = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...names].filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null)).sort();
}

const money = (amount, cur) => (cur ? `${cur} ${amount}` : `${amount}`);

export function benefitSummary(d) {
  switch (d.benefitType) {
    case 'percent': return d.benefitValue ? `${d.benefitValue}% off` : 'Percentage discount';
    case 'fixed': return d.benefitValue ? `${money(d.benefitValue, d.currency)} off` : 'Fixed discount';
    case 'credit': return d.benefitValue ? `${money(d.benefitValue, d.currency)} credit` : 'Credit';
    case 'trial': return d.trialLength ? `${d.trialLength} free trial` : 'Free trial';
    case 'upgrade': return d.benefitOther || 'Complimentary upgrade';
    case 'other': return d.benefitOther || 'Special offer';
    default: return '';
  }
}

export function formatDate(iso) {
  if (!DATE_RE.test(iso || '')) return '';
  const [y, m, day] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[m - 1]} ${y}`;
}

export function validityText(d) {
  if (d.endType === 'ongoing') return d.startDate ? `From ${formatDate(d.startDate)}, ongoing` : 'Ongoing';
  if (d.endType === 'date' && d.endDate) return `${d.startDate ? formatDate(d.startDate) + ' to ' : 'Until '}${formatDate(d.endDate)}${d.timezone ? ` (${d.timezone})` : ''}`;
  return '';
}

export function restrictionsList(d) {
  const r = [];
  if (d.minSpend) r.push(`Minimum spend ${money(d.minSpend, d.minSpendCurrency || d.currency)}`);
  if (d.customerEligibility && d.customerEligibility !== 'both') r.push(ELIGIBILITY[d.customerEligibility]);
  if (d.products) r.push(`Eligible: ${d.products}`);
  if (d.usageLimits) r.push(d.usageLimits);
  if (d.exclusions) r.push(`Excludes: ${d.exclusions}`);
  if (d.stacking === 'no') r.push('Cannot be combined with other offers');
  if (d.otherTerms) r.push(d.otherTerms);
  return r;
}

// The public, user-facing view of an offer. Never includes private fields.
export function previewModel(d, { showPendingCode = false } = {}) {
  const ctaUrl = d.method === 'landing' ? d.landingUrl : d.destinationUrl || '';
  let code = null;
  let codeNote = null;
  if (d.method === 'code') {
    if (d.codeStatus === 'live' || showPendingCode) code = d.code || null;
    else codeNote = 'Your code will appear here when the offer goes live.';
  }
  return {
    brandName: d.brandName || 'Your brand',
    category: d.category || '',
    brandDescription: d.appDescription || '',
    benefit: benefitSummary(d),
    title: d.title || 'Your offer title',
    description: d.description || '',
    highlights: d.highlights || [],
    markets: d.markets || '',
    validity: validityText(d),
    restrictions: restrictionsList(d),
    steps: d.steps || [],
    code,
    codeNote,
    inPerson: d.method === 'in_person' ? d.locations || '' : '',
    ctaLabel: d.method === 'in_person' ? 'See where to redeem' : `Open ${d.brandName || 'partner'}`,
    ctaUrl,
    help: d.helpContact || '',
    disclosure: ['affiliate', 'fixed_fee', 'paid_placement', 'other'].includes(d.commercialType),
  };
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Renders the offer the way a Country user would see it in the app.
export function renderOfferCard(m, { logoUrl = '' } = {}) {
  const e = escapeHtml;
  const initials = e((m.brandName || '?').trim().slice(0, 2).toUpperCase());
  const li = (arr) => arr.map((x) => `<li>${e(x)}</li>`).join('');
  return `
<article class="offer-card" aria-label="Offer preview">
  <div class="offer-card__head">
    <div class="offer-card__logo">${logoUrl ? `<img src="${e(logoUrl)}" alt="">` : `<span>${initials}</span>`}</div>
    <div><div class="offer-card__brand">${e(m.brandName)}</div>${m.category ? `<div class="offer-card__kind">${e(m.category)}</div>` : ''}</div>
  </div>
  ${m.markets || m.validity ? `<div class="offer-card__chips">${m.markets ? `<span class="chip">${e(m.markets)}</span>` : ''}${m.validity ? `<span class="chip">${e(m.validity)}</span>` : ''}</div>` : ''}
  <div class="offer-card__benefit">${e(m.benefit || '')}</div>
  <h3 class="offer-card__title">${e(m.title)}</h3>
  ${m.description ? `<p class="offer-card__desc">${e(m.description)}</p>` : ''}
  ${m.code ? `<div class="offer-card__code"><span class="mono">${e(m.code)}</span><span class="offer-card__copy">Copy</span></div>` : ''}
  ${m.codeNote ? `<div class="offer-card__code offer-card__code--pending">${e(m.codeNote)}</div>` : ''}
  ${m.highlights.length ? `<h4>What you get</h4><ul class="offer-card__list">${li(m.highlights)}</ul>` : ''}
  ${m.steps.length ? `<h4>How it works</h4><ol class="offer-card__steps">${li(m.steps)}</ol>` : ''}
  ${m.inPerson ? `<h4>Where to redeem</h4><p class="offer-card__desc">${e(m.inPerson)}</p>` : ''}
  ${m.restrictions.length ? `<h4>Good to know</h4><ul class="offer-card__terms">${li(m.restrictions)}</ul>` : ''}
  <div class="offer-card__cta" role="presentation">${e(m.ctaLabel)}</div>
  <p class="offer-card__fine">${m.help ? `Help with this offer: ${e(m.help)}. ` : ''}${m.disclosure ? 'Country may earn a commission. ' : ''}We never share your days or location with ${e(m.brandName)}.</p>
</article>`;
}
