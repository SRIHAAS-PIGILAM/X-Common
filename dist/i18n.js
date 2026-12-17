import { semanticMessages, semanticAliases } from './locale-v10-core.js';

export const languages = Object.freeze([
  { id: 'en', label: 'English', native: 'English', short: 'EN', htmlLang: 'en-IN', example: 'Your tools. Your space.' },
  { id: 'te', label: 'Telugu', native: 'తెలుగు', short: 'తె', htmlLang: 'te', example: 'మీ పనులు, మీకు నచ్చినట్టు.' },
  { id: 'te-en', label: 'Telugu + English', native: 'తెలుగు + English', short: 'తె + EN', htmlLang: 'te', example: 'మీ tools, మీ space.' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी', short: 'हि', htmlLang: 'hi', example: 'आपके काम, आपके तरीके से।' },
  { id: 'hi-en', label: 'Hindi + English', native: 'हिन्दी + English', short: 'हि + EN', htmlLang: 'hi', example: 'आपके tools, आपका space.' },
  { id: 'te-Latn', label: 'Telugu — chat style', native: 'Telugu — chat style', short: 'Chat', htmlLang: 'te-Latn', example: 'Mee tools, mee space. Em kavali?' }
]);

const languageIds = new Set(languages.map(language => language.id));
const translatedLanguages = ['te', 'te-en', 'hi', 'hi-en', 'te-Latn'];
const messages = new Map(Object.entries(semanticMessages));
const aliases = new Map(Object.entries(semanticAliases));
const dictionaries = new Map();
const modulePromises = new Map();
const registeredModules = new Set();
const originalText = new WeakMap();
const originalAttributes = new WeakMap();
let reverse = new Map();
let reverseDirty = true;
let currentLanguage = 'en';
let localeRequest = 0;

export const validLanguage = id => languageIds.has(id) ? id : 'en';
export const getLanguage = () => currentLanguage;
function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
function contextName(context) { return typeof context === 'string' ? context : context?.context || ''; }
function dictionaryKey(source, context = '') { return `${context}\u0000${source}`; }

/** Legacy phrase registration. New components use semantic message IDs. */
export function addTranslations(rows, options = {}) {
  if (!rows || typeof rows !== 'object') return;
  const context = contextName(options), normalized = new Map();
  const isLocaleMap = translatedLanguages.some(language => rows[language] && !Array.isArray(rows[language]) && typeof rows[language] === 'object');
  if (isLocaleMap) {
    for (const language of translatedLanguages) for (const [source, value] of Object.entries(rows[language] || {})) {
      if (typeof value !== 'string' || !value.trim()) continue;
      if (!normalized.has(source)) normalized.set(source, Object.create(null));
      normalized.get(source)[language] = value;
    }
  } else {
    for (const [source, values] of Object.entries(rows)) {
      if (!Array.isArray(values) || (values.length !== 3 && values.length !== 5)) continue;
      const translated = Object.create(null);
      translatedLanguages.forEach((language, index) => { if (typeof values[index] === 'string' && values[index].trim()) translated[language] = values[index]; });
      normalized.set(source, translated);
    }
  }
  for (const [source, values] of normalized) {
    const key = dictionaryKey(source, context), previous = dictionaries.get(key) || { en: source };
    // A later page module must not silently change shared interface terminology.
    dictionaries.set(key, options.replace ? { ...previous, ...values } : { ...values, ...previous });
  }
  reverseDirty = true;
}

export function addMessages(entries) {
  for (const [id, variants] of Object.entries(entries || {})) {
    if (!variants || typeof variants.en !== 'string') continue;
    const row = Object.create(null);
    for (const language of ['en', ...translatedLanguages]) if (typeof variants[language] === 'string') row[language] = variants[language];
    messages.set(id, row);
  }
  reverseDirty = true;
}

const sectionLoaders = {
  core: () => import('./locale-core.js').then(module => module.coreTranslations),
  shell: () => import('./locale-shell.js').then(module => module.shellTranslations),
  features: () => import('./locale-features.js').then(module => module.featureTranslations),
  discovery: () => import('./discover-l10n.js').then(module => module.discoveryTranslations),
  community: () => import('./community-l10n.js').then(module => module.communityTranslations)
};

/** Common copy plus requested page catalogs; English needs no legacy catalog. */
export async function prepareLocale(language = currentLanguage, sections = ['shell']) {
  const selected = validLanguage(language);
  const request = ++localeRequest;
  if (selected === 'en') { currentLanguage = selected; return selected; }
  const requested = Array.isArray(sections) ? sections : sections?.sections || ['shell'];
  const names = [...new Set(['core', 'shell', ...requested])].filter(name => own(sectionLoaders, name));
  // Register common terminology before page catalogs, independent of network order.
  const loaded = await Promise.all(names.map(async name => {
    if (registeredModules.has(name)) return null;
    if (!modulePromises.has(name)) modulePromises.set(name, sectionLoaders[name]().catch(error => { modulePromises.delete(name); throw error; }));
    return [name, await modulePromises.get(name)];
  }));
  for (const item of loaded) if (item && !registeredModules.has(item[0])) { addTranslations(item[1]); registeredModules.add(item[0]); }
  // A slow language pack must never win a race with a newer selection.
  if (request === localeRequest) currentLanguage = selected;
  return selected;
}

function interpolate(template, params) {
  return template.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (token, name) => {
    if (!params || !own(params, name)) return token;
    return params[name] == null ? '' : String(params[name]);
  });
}

/** Plain text. Use textContent, or th() for insertion into trusted HTML. */
export function t(id, params = {}, language = currentLanguage) {
  const row = messages.get(id), selected = validLanguage(language);
  return interpolate(row?.[selected] ?? row?.en ?? String(id), params);
}
export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}
export const th = (id, params = {}, language = currentLanguage) => escapeHTML(t(id, params, language));

/** Update a dynamic message while retaining its identity for later language switches. */
export function setMessage(element, id, params = {}, language = currentLanguage) {
  if (!element) return;
  element.removeAttribute('data-i18n-originals');
  element.setAttribute('data-i18n', id);
  element.setAttribute('data-i18n-params', JSON.stringify(params));
  element.textContent = t(id, params, language);
}

/** Replace an authored status without leaving stale semantic state behind. */
export function setText(element, source, context = '') {
  if (!element) return;
  element.removeAttribute('data-i18n');
  element.removeAttribute('data-i18n-params');
  element.removeAttribute('data-i18n-originals');
  const original = String(source ?? ''), next = translate(original, currentLanguage, context);
  element.textContent = next;
  if (element.firstChild?.nodeType === 3) originalText.set(element.firstChild, { source: original.trim(), original, last: next });
}

function indexReverse() {
  if (!reverseDirty) return;
  reverse = new Map();
  const add = (value, source) => {
    if (!value || value === source) return;
    if (!reverse.has(value)) reverse.set(value, source);
    else if (reverse.get(value) !== source) reverse.set(value, null);
  };
  for (const [key, row] of dictionaries) {
    const source = key.slice(key.indexOf('\u0000') + 1);
    for (const language of translatedLanguages) add(row[language], source);
  }
  for (const [source, id] of aliases) {
    if (source.includes('::')) continue;
    const row = messages.get(id);
    if (row) for (const language of translatedLanguages) add(row[language], source);
  }
  reverseDirty = false;
}
function sourcePhrase(value) {
  if (aliases.has(value) || dictionaries.has(dictionaryKey(value))) return value;
  indexReverse();
  return reverse.get(value) || value;
}

/** Exact-phrase compatibility only: never substring replacement or transliteration. */
export function translate(value, language = currentLanguage, context = '') {
  const text = String(value ?? ''), trimmed = text.trim();
  if (!trimmed) return text;
  const selected = validLanguage(language), scope = contextName(context);
  const source = aliases.has(`${scope}::${trimmed}`) ? trimmed : sourcePhrase(trimmed);
  const messageId = aliases.get(`${scope}::${source}`) || aliases.get(source);
  const row = dictionaries.get(dictionaryKey(source, scope)) || dictionaries.get(dictionaryKey(source));
  const translated = messageId ? t(messageId, {}, selected) : selected === 'en' ? source : row?.[selected] || source;
  const offset = text.indexOf(trimmed);
  return text.slice(0, offset) + translated + text.slice(offset + trimmed.length);
}
export const tr = (value, context = '') => translate(value, currentLanguage, context);

const ignored = 'script,style,svg,code,pre,textarea,input,[translate="no"],[data-no-translate],.user-content,.ad-user-copy,[contenteditable]:not([contenteditable="false"])';
const semanticAttributes = { 'data-i18n-placeholder': 'placeholder', 'data-i18n-title': 'title', 'data-i18n-aria-label': 'aria-label' };
function isIgnored(element) { return !!element?.closest?.(ignored); }
function paramsFor(element) {
  try {
    const value = JSON.parse(element.getAttribute('data-i18n-params') || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function rememberOptionValue(element) {
  if (element.tagName === 'OPTION' && !element.hasAttribute('value')) element.setAttribute('value', element.value);
}
function elementsIncludingRoot(root, selector) {
  return [...(root.nodeType === 1 && root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
}
function parseOriginals(element, attribute) {
  try {
    const value = JSON.parse(element.getAttribute(attribute) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : Object.create(null);
  } catch { return Object.create(null); }
}

export function applyLanguageMetadata(language = currentLanguage, documentObject = globalThis.document) {
  const selected = validLanguage(language);
  currentLanguage = selected;
  if (documentObject?.documentElement) {
    documentObject.documentElement.lang = languages.find(item => item.id === selected).htmlLang;
    documentObject.documentElement.dataset.language = selected;
  }
  return selected;
}

/** Explicit subtree pass after rendering/language change. No observer or timer. */
export function translateDOM(root, language = currentLanguage, context = '') {
  const selected = validLanguage(language);
  currentLanguage = selected;
  if (typeof root === 'string') root = globalThis.document?.querySelector(root);
  if (!root?.querySelectorAll) return root;
  const documentObject = root.ownerDocument || (root.nodeType === 9 ? root : globalThis.document);
  const scope = contextName(context) || root.getAttribute?.('data-i18n-context') || '';
  const persist = !!(context && typeof context === 'object' && context.persist);
  const textMarkers = new Map();
  const semanticSelector = '[data-i18n],[data-i18n-placeholder],[data-i18n-title],[data-i18n-aria-label]';
  for (const element of elementsIncludingRoot(root, semanticSelector)) {
    const inputAttributeOnly = (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') && !element.closest('[translate="no"],[data-no-translate],.user-content,.ad-user-copy');
    if (isIgnored(element) && !inputAttributeOnly) continue;
    const params = paramsFor(element), id = element.getAttribute('data-i18n');
    if (id && messages.has(id) && !inputAttributeOnly) {
      rememberOptionValue(element);
      const next = t(id, params, selected);
      if (element.textContent !== next) element.textContent = next;
    }
    for (const [marker, attribute] of Object.entries(semanticAttributes)) {
      const attributeId = element.getAttribute(marker);
      if (attributeId && messages.has(attributeId)) element.setAttribute(attribute, t(attributeId, params, selected));
    }
  }
  const walker = documentObject.createTreeWalker(root, 4);
  let node;
  while ((node = walker.nextNode())) {
    const element = node.parentElement;
    if (!element || !node.nodeValue.trim() || element.closest(ignored + ',[data-i18n]')) continue;
    rememberOptionValue(element);
    const live = node.nodeValue;
    let marker, position;
    if (persist || element.hasAttribute('data-i18n-originals')) {
      if (!textMarkers.has(element)) textMarkers.set(element, parseOriginals(element, 'data-i18n-originals'));
      marker = textMarkers.get(element);
      position = Array.prototype.indexOf.call(element.childNodes, node);
    }
    const previous = originalText.get(node) || marker?.[position];
    const source = previous && live === previous.last ? previous.source : sourcePhrase(live.trim());
    const original = previous && live === previous.last ? previous.original : live.replace(live.trim(), source);
    const localContext = element.closest('[data-i18n-context]')?.getAttribute('data-i18n-context') || scope;
    const next = translate(original, selected, localContext);
    const record = { source, original, last: next };
    originalText.set(node, record);
    if (marker && (next !== original || marker[position])) marker[position] = record;
    if (live !== next) node.nodeValue = next;
  }
  for (const [element, marker] of textMarkers) if (Object.keys(marker).length) element.setAttribute('data-i18n-originals', JSON.stringify(marker));
  for (const element of elementsIncludingRoot(root, '[aria-label],[placeholder],[title]')) {
    if (isIgnored(element) && element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') continue;
    if (element.closest('[translate="no"],[data-no-translate],.user-content,.ad-user-copy,[contenteditable]')) continue;
    const originals = originalAttributes.get(element) || parseOriginals(element, 'data-i18n-attrs');
    const localContext = element.closest('[data-i18n-context]')?.getAttribute('data-i18n-context') || scope;
    for (const name of ['aria-label', 'placeholder', 'title']) {
      if (!element.hasAttribute(name) || element.hasAttribute(`data-i18n-${name}`)) continue;
      const live = element.getAttribute(name), previous = originals[name];
      const original = previous && live === previous.last ? previous.original : sourcePhrase(live);
      const next = translate(original, selected, localContext);
      if (original !== next || previous) originals[name] = { original, last: next };
      if (live !== next) element.setAttribute(name, next);
    }
    originalAttributes.set(element, originals);
    if ((persist || element.hasAttribute('data-i18n-attrs')) && Object.keys(originals).length) element.setAttribute('data-i18n-attrs', JSON.stringify(originals));
  }
  applyLanguageMetadata(selected, documentObject);
  return root;
}

/** Application-authored HTML only. This function is not an HTML sanitizer. */
export function localizeHTML(value, language = currentLanguage, context = '') {
  // Fresh English fragments are already authored in their final language. Avoid
  // parsing, walking and serializing them again on each keystroke or game move.
  // On a language switch translateDOM still restores existing live originals.
  const markup = String(value ?? '');
  if (language === 'en' && !markup.includes('data-i18n')) return markup;
  if (!globalThis.document?.createElement) throw new Error('localizeHTML requires a DOM. Use t() or th() for text.');
  const template = document.createElement('template');
  template.innerHTML = markup;
  translateDOM(template.content, language, {context:contextName(context),persist:true});
  return template.innerHTML;
}
export const html = (value, context = '') => localizeHTML(value, currentLanguage, context);

/** Startup compatibility only; root explicitly localizes rendered subtrees. */
export function watchTranslations(getSelectedLanguage) {
  currentLanguage = validLanguage(typeof getSelectedLanguage === 'function' ? getSelectedLanguage() : getSelectedLanguage);
  return () => {};
}
