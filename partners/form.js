import {
  STEPS, FIELDS, isVisible, validate, normalize, previewModel, renderOfferCard, escapeHtml as esc, FILE_FIELDS,
  COMMERCIAL, REPORTING, benefitSummary,
} from './offer-schema.js?v=2';

// Paste the Google Apps Script web app URL (ends in /exec) here.
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbwTdhcYFRIeyVelmyVA7K9aSt5LHLDB0xiPWp50VH8eiNOmAXM6dRywWZx35KO6Cpk-/exec';
const CONTACT_EMAIL = 'info@countyourcountry.com';
const MAX_MB = 8;
const STORE_KEY = 'country-partner-draft-v1';

const FILE_IDS = { logo: 1, brand_guide: 2, campaign: 3 };
const root = document.getElementById('app');
const DEPENDENCIES = new Set(FIELDS.filter((f) => f.when).map((f) => f.when.field));
const COUNTED = new Set(['appDescription', 'title', 'description']);
const brandHint = (new URLSearchParams(location.search).get('brand') || '').trim().slice(0, 80);

let data = {};
let files = {}; // id -> { id, purpose, mime, name, size, width, height, base64, url }
let submissionId = '';
let view = 'intro';
let errors = {};
let notice = null;
let submitting = false;
let uploadState = {};
let lastReceipt = null;
let saveTimer = null;

// ---------- Draft saved in this browser ----------

function newId() {
  try { return crypto.randomUUID().replace(/-/g, ''); } catch { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
}

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      data = saved.data || {};
      submissionId = saved.submissionId || '';
    }
  } catch { /* storage unavailable */ }
  // Files are not kept between visits, so clear any file fields left in the draft.
  for (const f of FILE_FIELDS) delete data[f.name];
  if (!submissionId) submissionId = newId();
  if (brandHint && !data.brandName) data.brandName = brandHint;
}

function saveDraft() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ data, submissionId })); } catch { /* ignore */ }
  }, 400);
}

function clearDraft() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
}

// ---------- Rendering helpers ----------

function fieldHtml(f) {
  const v = data[f.name];
  const err = errors[f.name];
  const id = `f-${f.name}`;
  const hint = f.hint ? `<span class="hint" id="${id}-hint">${esc(f.hint)}</span>` : '';
  const aria = `${f.hint ? `aria-describedby="${id}-hint"` : ''} ${err ? 'aria-invalid="true"' : ''}`;
  const counter = COUNTED.has(f.name) && f.max ? `<span class="counter" data-counter="${f.name}">${(v || '').length}/${f.max}</span>` : '';
  let control = '';
  switch (f.type) {
    case 'textarea':
      control = `<textarea id="${id}" data-field="${f.name}" maxlength="${f.max || 2000}" ${aria}>${esc(v || '')}</textarea>`;
      break;
    case 'list':
      control = `<textarea id="${id}" data-field="${f.name}" rows="${Math.min(f.maxItems || 4, 5)}" ${aria}>${esc(Array.isArray(v) ? v.join('\n') : v || '')}</textarea>`;
      break;
    case 'select':
      control = `<select id="${id}" data-field="${f.name}" ${aria}><option value="">Choose…</option>${f.options.map((o) => `<option value="${esc(o.value)}" ${o.value === v ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
      break;
    case 'radio':
      return `<fieldset class="field ${err ? 'has-error' : ''}" style="border:0;padding:0;margin:18px 0"><legend class="label" style="font-weight:600;margin-bottom:6px;padding:0">${esc(f.label)}</legend>${hint}
        <div class="choices ${f.options.length <= 3 && f.options.every((o) => o.label.length < 30) ? 'choices--inline' : ''}">${f.options.map((o) => `<label class="choice"><input type="radio" name="${f.name}" data-field="${f.name}" value="${esc(o.value)}" ${o.value === v ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}</div>
        ${err ? `<div class="error" role="alert">${esc(err)}</div>` : ''}</fieldset>`;
    case 'checkbox':
      return `<div class="field ${err ? 'has-error' : ''}"><label class="checkline"><input type="checkbox" data-field="${f.name}" ${v ? 'checked' : ''}><span>${esc(f.label)}</span></label>${err ? `<div class="error" role="alert">${esc(err)}</div>` : ''}</div>`;
    case 'file': {
      const meta = v ? files[v] : null;
      const st = uploadState[f.name] || {};
      const thumb = meta && meta.mime.startsWith('image/') ? `<img src="${meta.url}" alt="">` : meta ? '<span class="mono small">PDF</span>' : '<span class="muted small">None</span>';
      return `<div class="field ${err || st.error ? 'has-error' : ''}"><span class="label" style="display:block;font-weight:600;margin-bottom:6px">${esc(f.label)}</span>${hint}
        <div class="upload"><div class="upload__thumb">${thumb}</div>
          <div class="upload__meta">${st.busy ? 'Reading file…' : meta ? `${esc(meta.name)}<br><span class="muted">${meta.width ? `${meta.width} × ${meta.height} px · ` : ''}${Math.round(meta.size / 1024)} KB</span>` : '<span class="muted">No file chosen</span>'}
            ${(st.warnings || []).map((w) => `<div class="upload__warn">${esc(w)}</div>`).join('')}</div>
          <label class="btn btn--small btn--ghost" for="${id}">${meta ? 'Replace' : 'Choose file'}</label>
          <input type="file" id="${id}" data-upload="${f.name}" data-purpose="${f.purpose}" accept="${f.purpose === 'logo' ? 'image/png,image/jpeg,image/webp,image/svg+xml' : f.purpose === 'brand_guide' ? 'application/pdf,image/png,image/jpeg' : 'image/png,image/jpeg,image/webp'}">
          ${meta && !f.required ? `<button type="button" class="link-btn small" data-remove="${f.name}">Remove</button>` : ''}
        </div>${st.error || err ? `<div class="error" role="alert">${esc(st.error || err)}</div>` : ''}</div>`;
    }
    default:
      control = `<input id="${id}" type="${f.type === 'number' ? 'number' : f.type}" ${f.type === 'number' ? 'step="any" min="0" inputmode="decimal"' : ''} data-field="${f.name}" value="${esc(v || '')}" ${f.max ? `maxlength="${f.max}"` : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} ${f.mono ? 'class="mono"' : ''} ${f.type === 'email' ? 'autocomplete="email"' : ''} ${aria}>`;
  }
  return `<div class="field ${err ? 'has-error' : ''}"><label for="${id}">${esc(f.label)}${counter}</label>${hint}${control}${err ? `<div class="error" role="alert">${esc(err)}</div>` : ''}</div>`;
}

function progressHtml(current) {
  return `<ol class="progress" aria-label="Progress">${STEPS.map((s, i) => `<li class="${i < current ? 'done' : i === current ? 'current' : ''}">
    <button type="button" data-goto="${i}" ${i > current ? 'disabled' : ''} ${i === current ? 'aria-current="step"' : ''}><span class="bar"></span><span class="label">${i + 1}. ${esc(s.title)}</span></button></li>`).join('')}</ol>`;
}

function noticeHtml() {
  if (!notice) return '';
  return `<div class="notice ${notice.type === 'warn' ? 'notice--warn' : notice.type === 'bad' ? 'notice--bad' : ''}" role="status">${esc(notice.text)}</div>`;
}

function cardPreview(d) {
  const logo = d.logoFileId && files[d.logoFileId];
  return renderOfferCard(previewModel(normalize(d)), { logoUrl: logo ? logo.url : '' });
}

// ---------- Views ----------

function renderIntro() {
  root.innerHTML = `
  <section class="hero">
    <div class="hero__main">
      <div class="hero__eyebrow">${brandHint ? `Welcome, ${esc(brandHint)}` : 'Partner programme'}</div>
      <h1>Partner with Count Your Country</h1>
      <p>Count Your Country helps people who live, work and travel across borders keep track of their days in different countries. We’re building a collection of benefits from brands that make life on the move easier.</p>
      <p>Tell us about your brand and what you’d like to offer Country users. We’ll review the details with you before anything goes live.</p>
      <button class="btn" type="button" data-start>Submit your offer</button>
      <p class="small" style="margin-top:14px">It takes about 10 minutes. Your answers are kept in this browser until you submit, so you can come back to finish.</p>
      <div class="hero__ring" aria-hidden="true"></div>
    </div>
    <div class="steps-card">
      <h2>How it works</h2>
      <ol>
        <li><div><strong>Share your offer</strong><span>Tell us about your brand and the benefit for Country users.</span></div></li>
        <li><div><strong>Review the details with Country</strong><span>We check the offer, test how it is redeemed and suggest changes if needed.</span></div></li>
        <li><div><strong>Sign the agreement</strong><span>A short agreement confirms exactly what will appear in the app.</span></div></li>
        <li><div><strong>Prepare to go live</strong><span>We get the offer ready and let you know when it is live.</span></div></li>
      </ol>
    </div>
  </section>`;
}

function renderStep(i) {
  const step = STEPS[i];
  if (step.id === 'review') return renderReview(i);
  const fields = FIELDS.filter((f) => f.step === step.id && isVisible(f, data));
  let body = '';
  let lastSection = null;
  for (const f of fields) {
    if (f.section && f.section !== lastSection) {
      body += `<div class="section-head"><h3>${esc(f.section)}</h3>${f.sectionNote ? `<span class="badge-private">🔒 ${esc(f.sectionNote)}</span>` : ''}</div>`;
      lastSection = f.section;
    }
    body += fieldHtml(f);
  }
  root.innerHTML = `<div class="narrow" style="margin:0 auto">
    ${progressHtml(i)}${noticeHtml()}
    <div class="card"><h2>${esc(step.title)}</h2><p class="muted">${esc(step.intro)}</p>${body}</div>
    <div class="actions">
      ${i > 0 ? '<button class="btn btn--ghost" type="button" data-back>Back</button>' : '<span></span>'}
      <span class="save-state">Saved in this browser</span>
      <button class="btn" type="button" data-next>Continue</button>
    </div></div>`;
}

function privateSummary(d) {
  const rows = [
    ['Contact', [d.contactName, d.contactRole, d.contactEmail].filter(Boolean).join(', ')],
    ['Operational contact', d.opsSame === 'no' ? [d.opsName, d.opsEmail].filter(Boolean).join(', ') : d.opsSame === 'yes' ? 'Same as above' : ''],
    ['Commercial arrangement', d.commercialType ? COMMERCIAL[d.commercialType] + (d.commercialNote ? `: ${d.commercialNote}` : '') : 'Nothing to discuss'],
    ['Promo code', d.method === 'code' ? `${d.code || ''}${d.codeStatus === 'pending' ? ' (kept private until launch)' : ''}` : ''],
    ['Redemption numbers', REPORTING[d.reporting] || ''],
    ['Testing notes', d.testNotes || ''],
  ].filter(([, v]) => v);
  return `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

function renderReview(i) {
  const reviewFields = FIELDS.filter((f) => f.step === 'review');
  root.innerHTML = `<div>
    ${progressHtml(i)}${noticeHtml()}
    <div class="review-grid">
      <div>
        <div class="card"><h2>Review and submit</h2><p class="muted">This is how your offer would appear to a Country user. Check the restrictions and the button carefully. You can go back and edit any step.</p>
          <div class="section-head"><h3>Private details</h3><span class="badge-private">🔒 Only the Country team sees these</span></div>
          ${privateSummary(normalize(data))}
        </div>
        <div class="card">
          ${reviewFields.map(fieldHtml).join('')}
          <p class="small muted">We use these details to review your proposal, contact you about it and, if we go ahead, prepare the agreement and the listing. Contact details, commercial information and codes awaiting launch stay private to the Country team.</p>
        </div>
        <div class="actions">
          <button class="btn btn--ghost" type="button" data-back>Back</button>
          <span></span>
          <button class="btn" type="button" data-submit ${submitting ? 'disabled' : ''}>${submitting ? 'Sending…' : 'Submit your offer'}</button>
        </div>
      </div>
      <div class="phone" aria-label="App preview"><div class="phone__screen">${cardPreview(data)}</div></div>
    </div></div>`;
}

function renderDone() {
  const r = lastReceipt || {};
  const email = r.email || '';
  const text = r.confirmed
    ? `We’ve emailed a receipt to ${esc(email)}. If it doesn’t arrive in a few minutes, check your spam folder.`
    : `Your offer has been sent. You should get a receipt at ${esc(email)} shortly. If it doesn’t arrive within an hour, email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`;
  root.innerHTML = `<div class="narrow" style="margin:0 auto">
    <div class="card" style="text-align:center;padding:40px 24px">
      <div class="status-pill" style="margin-bottom:16px">Offer received</div>
      <h1 style="font-size:2.2rem">Thank you</h1>
      <p>${text}</p>
    </div>
    <div class="card"><h2>What happens next</h2>
      <ol class="timeline" style="list-style:decimal;padding-left:20px">
        <li>We review the details and test how a Country user would redeem the offer.</li>
        <li>If anything needs changing, we’ll tell you what and why.</li>
        <li>If it’s a fit, we’ll send a short agreement for both sides to sign.</li>
        <li>Once it’s signed, we prepare the offer and let you know when it’s live.</li>
      </ol>
    </div></div>`;
}

function render() {
  if (view === 'intro') renderIntro();
  else if (view === 'done') renderDone();
  else renderStep(view);
}

// ---------- Building the submission ----------

function displayValue(f, v) {
  if (f.type === 'checkbox') return v ? 'Yes' : '';
  if (f.type === 'list') return Array.isArray(v) ? v.join('\n') : String(v);
  if (f.type === 'select' || f.type === 'radio') {
    const o = f.options.find((x) => x.value === v);
    return o ? o.label : String(v);
  }
  return String(v);
}

function buildPayload() {
  const clean = normalize(data);
  const answers = [];
  for (const f of FIELDS) {
    if (f.type === 'file' || !isVisible(f, clean)) continue;
    const v = clean[f.name];
    if (v === undefined || v === '' || v === false) continue;
    answers.push({ section: STEPS.find((s) => s.id === f.step).title, label: f.label, value: displayValue(f, v), private: Boolean(f.private) });
  }
  const outFiles = FILE_FIELDS.map((f) => files[clean[f.name]]).filter(Boolean)
    .map((m) => ({ purpose: m.purpose, name: m.name, base64: m.base64 }));
  return {
    submissionId,
    companyWebsite: document.getElementById('hp-website')?.value || '',
    summary: {
      brandName: clean.brandName || '',
      contactName: clean.contactName || '',
      contactEmail: clean.contactEmail || '',
      title: clean.title || '',
      benefit: benefitSummary(clean),
      markets: clean.markets || '',
      commercial: clean.commercialType && clean.commercialType !== 'none' ? COMMERCIAL[clean.commercialType] : '',
    },
    answers,
    files: outFiles,
  };
}

async function send(payload) {
  const body = JSON.stringify(payload);
  try {
    // text/plain avoids a CORS preflight, which Apps Script does not answer.
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' });
    const out = await res.json();
    return { ...out, confirmed: true };
  } catch {
    // If the response could not be read (network or CORS), send once more without reading it.
    // The script ignores repeats of the same submissionId, so this cannot create a duplicate.
    await fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body });
    return { ok: true, confirmed: false };
  }
}

// ---------- Actions ----------

function stepErrors(i) {
  const clean = normalize(data);
  const errs = validate(clean, { submit: true, steps: [STEPS[i].id] });
  for (const f of FILE_FIELDS) if (f.step === STEPS[i].id && f.required && !clean[f.name]) errs[f.name] = 'Please upload a file.';
  return errs;
}

function focusFirstError() {
  const el = root.querySelector('.has-error input, .has-error select, .has-error textarea');
  if (el) el.focus();
  const box = root.querySelector('.has-error');
  if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function goTo(i) {
  view = i;
  notice = null;
  render();
  window.scrollTo({ top: 0 });
}

function next() {
  errors = stepErrors(view);
  if (Object.keys(errors).length) { render(); focusFirstError(); return; }
  goTo(view + 1);
}

async function submit() {
  if (submitting) return;
  for (let i = 0; i < STEPS.length; i++) {
    errors = stepErrors(i);
    if (Object.keys(errors).length) {
      view = i;
      notice = { type: 'bad', text: i === STEPS.length - 1 ? 'Please confirm the boxes below before submitting.' : 'A few details need attention before you can submit.' };
      render(); focusFirstError(); return;
    }
  }
  if (!ENDPOINT) {
    notice = { type: 'bad', text: `The form isn't connected yet. Please email your details to ${CONTACT_EMAIL}.` };
    render(); return;
  }
  submitting = true;
  notice = null;
  render();
  try {
    const out = await send(buildPayload());
    if (!out.ok) throw new Error(out.error || 'Something went wrong.');
    lastReceipt = { confirmed: out.confirmed, email: normalize(data).contactEmail };
    clearDraft();
    view = 'done';
  } catch (e) {
    notice = { type: 'bad', text: `${e.message || 'We could not send your offer.'} Your answers are still here, so you can try again.` };
  } finally {
    submitting = false;
    render();
    window.scrollTo({ top: 0 });
  }
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('We could not read this file.'));
    fr.readAsDataURL(file);
  });
}

function imageSize(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({});
    img.src = url;
  });
}

async function chooseFile(input) {
  const name = input.dataset.upload;
  const purpose = input.dataset.purpose;
  const file = input.files[0];
  if (!file) return;
  if (file.size > MAX_MB * 1024 * 1024) { uploadState[name] = { error: `This file is larger than ${MAX_MB} MB.` }; render(); return; }
  const accepted = input.accept.split(',');
  if (!accepted.includes(file.type)) { uploadState[name] = { error: 'This file type is not accepted here.' }; render(); return; }
  uploadState[name] = { busy: true };
  render();
  try {
    const url = await readFile(file);
    const size = file.type.startsWith('image/') ? await imageSize(url) : {};
    const warnings = [];
    if (purpose === 'logo' && size.width && Math.min(size.width, size.height) < 400) warnings.push('This logo is smaller than 400 × 400 px and may look blurry.');
    if (purpose === 'campaign' && size.width && size.width < 1200) warnings.push('This image is narrower than 1200 px and may look blurry.');
    const id = FILE_IDS[purpose];
    files[id] = { id, purpose, mime: file.type, name: file.name, size: file.size, ...size, url, base64: url.split(',')[1] || '' };
    data[name] = id;
    delete errors[name];
    uploadState[name] = { warnings };
  } catch (e) {
    uploadState[name] = { error: e.message };
  }
  render();
}

root.addEventListener('input', (e) => {
  const el = e.target;
  const name = el.dataset.field;
  if (!name || el.type === 'radio' || el.type === 'checkbox') return;
  data[name] = el.value;
  const c = root.querySelector(`[data-counter="${name}"]`);
  if (c) c.textContent = `${el.value.length}/${c.textContent.split('/')[1]}`;
  if (errors[name]) { delete errors[name]; el.closest('.field')?.classList.remove('has-error'); el.closest('.field')?.querySelector('.error')?.remove(); }
  saveDraft();
  if (view === STEPS.length - 1) refreshPreview();
});

root.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.upload) { chooseFile(el); return; }
  const name = el.dataset.field;
  if (!name) return;
  if (el.type === 'checkbox') data[name] = el.checked;
  else data[name] = el.value;
  delete errors[name];
  saveDraft();
  if (DEPENDENCIES.has(name) || el.type === 'radio' || el.type === 'checkbox') {
    render();
    const again = root.querySelector(`[data-field="${name}"]${el.type === 'radio' ? `[value="${CSS.escape(el.value)}"]` : ''}`);
    if (again) again.focus();
  }
});

function refreshPreview() {
  const screen = root.querySelector('.phone__screen');
  if (screen) screen.innerHTML = cardPreview(data);
}

root.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.hasAttribute('data-start')) goTo(0);
  else if (t.hasAttribute('data-next')) next();
  else if (t.hasAttribute('data-back')) goTo(view - 1);
  else if (t.hasAttribute('data-goto')) goTo(Number(t.dataset.goto));
  else if (t.hasAttribute('data-submit')) submit();
  else if (t.dataset.remove) { data[t.dataset.remove] = null; uploadState[t.dataset.remove] = {}; saveDraft(); render(); }
});

// Hidden field that only bots fill in.
document.body.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website <input id="hp-website" tabindex="-1" autocomplete="off"></label></div>');

loadDraft();
render();
