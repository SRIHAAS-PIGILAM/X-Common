import {tr as localText,t as messageText} from './i18n.js';
import { evaluateExpression, formatScientific, approximateFraction, parseNumberList, summarizeStatistics, solveQuadratic, makeValueTable } from './scientific-engine.js';

const groups = {
  Trigonometry: [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['sin⁻¹', 'asin('], ['cos⁻¹', 'acos('], ['tan⁻¹', 'atan('], ['sinh', 'sinh('], ['cosh', 'cosh('], ['tanh', 'tanh('], ['asinh', 'asinh('], ['acosh', 'acosh('], ['atanh', 'atanh(']],
  Powers: [['√', 'sqrt('], ['∛', 'cbrt('], ['ⁿ√x', 'root('], ['x²', '^2'], ['xʸ', '^'], ['10ˣ', '10^('], ['eˣ', 'exp('], ['ln', 'ln('], ['log₁₀', 'log('], ['log₂', 'log2('], ['logₐx', 'log('], ['|x|', 'abs(']],
  Functions: [['nCr', 'ncr('], ['nPr', 'npr('], ['n!', 'fact('], ['GCD', 'gcd('], ['LCM', 'lcm('], ['mod', 'mod('], ['min', 'min('], ['max', 'max('], ['mean', 'mean('], ['s', 'stdev('], ['σ', 'stdevp('], ['round', 'round(']]
};
const keys = [['(', '('], [')', ')'], ['%', '%'], ['⌫', 'backspace'], ['AC', 'clear'], ['7', '7'], ['8', '8'], ['9', '9'], ['÷', '/'], ['x²', '^2'], ['4', '4'], ['5', '5'], ['6', '6'], ['×', '*'], ['√', 'sqrt('], ['1', '1'], ['2', '2'], ['3', '3'], ['−', '-'], ['π', 'pi'], ['0', '0'], ['.', '.'], [',', ','], ['+', '+'], ['=', 'equals']];
const formulaAttrs = 'translate="no" data-no-translate="true"';
const tr = (ctx, message) => localText(message,'scientific');

export function renderScientific(ctx) {
  const t = s => ctx.esc(tr(ctx, s));
  const tabNames = [['calculate', 'Calculate'], ['equations', 'Equations'], ['statistics', 'Statistics'], ['table', 'Table']];
  return `<section class="sc-shell" aria-label="${t('Scientific calculator')}">
    <div class="sc-mode-tabs" role="tablist" aria-label="${t('Calculator modes')}">${tabNames.map(([key, label], i) => `<button type="button" role="tab" id="sc-tab-${key}" data-sc-mode="${key}" aria-controls="sc-panel-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t(label)}</button>`).join('')}</div>
    <div class="sc-workbench" id="sc-panel-calculate" role="tabpanel" aria-labelledby="sc-tab-calculate">
      <form id="sc-form" class="sc-calculator">
        <div class="sc-toolbar"><label for="sc-angle">${t('Angle')}<select id="sc-angle" ${formulaAttrs}><option value="deg">DEG</option><option value="rad">RAD</option><option value="grad">GRAD</option></select></label><label for="sc-format">${t('Display')}<select id="sc-format"><option value="auto">${t('Auto')}</option><option value="scientific">${t('Scientific')}</option><option value="engineering">${t('Engineering')}</option><option value="fixed">${t('6 decimals')}</option></select></label><span id="sc-memory-state" class="sc-memory-state" ${formulaAttrs} aria-label="${t('Memory is empty')}">M</span></div>
        <div class="sc-screen"><label for="sc-expression">${t('Expression')}</label><input id="sc-expression" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1200" placeholder="sin(30) + 2^3" ${formulaAttrs} aria-describedby="sc-error"><div class="sc-answer-row"><output id="sc-answer" for="sc-expression" ${formulaAttrs}>0</output><button type="button" class="sc-copy" id="sc-copy" aria-label="${t('Copy result')}">${ctx.icon('copy')}</button></div><div class="sc-answer-details"><span id="sc-fraction" ${formulaAttrs}></span><span id="sc-answer-hint">${t('Enter to calculate')}</span></div></div>
        <p id="sc-error" class="t-error" role="alert"></p>
        <div class="sc-memory-keys" aria-label="${t('Answer and memory')}"><button type="button" data-sc-insert="ans" ${formulaAttrs}>Ans</button><button type="button" data-sc-memory="store" title="${t('Store result in memory')}" ${formulaAttrs}>MS</button><button type="button" data-sc-memory="recall" title="${t('Insert memory value')}" ${formulaAttrs}>MR</button><button type="button" data-sc-memory="add" title="${t('Add result to memory')}" ${formulaAttrs}>M+</button><button type="button" data-sc-memory="subtract" title="${t('Subtract result from memory')}" ${formulaAttrs}>M−</button><button type="button" data-sc-memory="clear" title="${t('Clear memory')}" ${formulaAttrs}>MC</button></div>
        <div class="sc-function-tabs" role="group" aria-label="${t('Function groups')}">${Object.keys(groups).map((group, i) => `<button type="button" data-sc-group="${group}" aria-pressed="${i === 0}">${t(group)}</button>`).join('')}</div>
        <div id="sc-functions" class="sc-functions" aria-label="${t('Scientific functions')}"></div>
        <div class="sc-keypad" aria-label="${t('Calculator keypad')}">${keys.map(([label, key]) => `<button type="button" data-sc-key="${key}" class="${key === 'equals' ? 'sc-equals' : ['clear', 'backspace'].includes(key) ? 'sc-edit' : ['+', '-', '*', '/'].includes(key) ? 'sc-operator' : ''}" ${formulaAttrs} ${key === 'backspace' ? `aria-label="${t('Delete previous character')}"` : key === 'clear' ? `aria-label="${t('Clear expression')}"` : key === 'equals' ? `aria-label="${t('Calculate')}"` : ''}>${label}</button>`).join('')}</div>
        <div class="sc-constants"><span>${t('Insert')}</span>${[['e', 'e'], ['τ', 'tau'], ['φ', 'phi'], ['EXP', 'e'], ['!', '!']].map(([label, value]) => `<button type="button" data-sc-insert="${value}" ${formulaAttrs} ${label === 'EXP' ? `title="${t('Scientific notation, for example 6.02e23')}"` : ''}>${label}</button>`).join('')}</div>
        <button type="submit" class="sc-submit-visually-hidden" tabindex="-1" aria-hidden="true">${t('Calculate')}</button>
      </form>
      <aside class="sc-side"><div class="sc-history-heading"><h2>${t('Your calculations')}</h2><button type="button" id="sc-clear-history" class="button ghost small">${t('Clear')}</button></div><div id="sc-history" class="sc-history" aria-live="polite"></div><div class="sc-try"><p>${t('Try an expression')}</p>${[['2(3 + 4)', '2(3+4)'], ['nCr(10, 3)', 'ncr(10,3)'], ['log(81, 3)', 'log(81,3)']].map(([label, value]) => `<button type="button" data-sc-example="${value}" ${formulaAttrs}>${label}<span aria-hidden="true">↗</span></button>`).join('')}</div><p class="sc-local-note">${t('History and memory stay on this device.')}</p></aside>
    </div>
    <div id="sc-panel-equations" class="sc-panel" role="tabpanel" aria-labelledby="sc-tab-equations" hidden><form id="sc-equation-form" class="t-work-card"><p class="eyebrow">${t('QUADRATIC & LINEAR')}</p><h2 ${formulaAttrs}>ax² + bx + c = 0</h2><div class="sc-coefficients">${[['a', 1], ['b', -5], ['c', 6]].map(([name, value]) => `<label class="t-field"><span ${formulaAttrs}>${name}</span><input name="${name}" type="number" step="any" value="${value}" required></label>`).join('')}</div><button class="button" type="submit">${t('Solve equation')}</button><p class="t-helper">${t('Set a to 0 for a linear equation. Complex roots are shown when needed.')}</p><p id="sc-equation-error" class="t-error" role="alert"></p></form><section id="sc-equation-result" class="sc-detail-result" aria-live="polite"></section></div>
    <div id="sc-panel-statistics" class="sc-panel" role="tabpanel" aria-labelledby="sc-tab-statistics" hidden><form id="sc-stats-form" class="t-work-card"><h2>${t('See the whole dataset.')}</h2><label class="t-field"><span>${t('Your numbers')}</span><textarea id="sc-stats-data" rows="6" maxlength="150000" ${formulaAttrs}>12, 18, 15, 21, 24, 18</textarea><small>${t('Separate values with commas, spaces or new lines. Up to 10,000 values.')}</small></label><button class="button" type="submit">${t('Summarise')}</button><p id="sc-stats-error" class="t-error" role="alert"></p></form><section id="sc-stats-result" class="sc-detail-result" aria-live="polite"></section></div>
    <div id="sc-panel-table" class="sc-panel" role="tabpanel" aria-labelledby="sc-tab-table" hidden><form id="sc-table-form" class="t-work-card"><h2>${t('Follow a function.')}</h2><label class="t-field"><span ${formulaAttrs}>f(x)</span><input id="sc-table-expression" value="x^2 - 2x + 1" maxlength="1200" autocomplete="off" ${formulaAttrs}></label><div class="sc-coefficients">${[['start', 'Start', -2], ['end', 'End', 4], ['step', 'Step', 1]].map(([name, label, value]) => `<label class="t-field"><span>${t(label)}</span><input name="${name}" type="number" step="any" value="${value}" required></label>`).join('')}</div><label class="t-field"><span>${t('Angle')}</span><select id="sc-table-angle" ${formulaAttrs}><option value="deg">DEG</option><option value="rad">RAD</option><option value="grad">GRAD</option></select></label><button class="button" type="submit">${t('Build table')}</button><p class="t-helper">${t('Up to 101 rows. Undefined values are marked individually.')}</p><p id="sc-table-error" class="t-error" role="alert"></p></form><section id="sc-table-result" class="sc-detail-result" aria-live="polite"></section></div>
    <details class="sc-guide"><summary>${t('Functions, notation & shortcuts')}</summary><div class="sc-guide-grid"><div><h3>${t('Write it naturally')}</h3><p><code ${formulaAttrs}>2pi</code>, <code ${formulaAttrs}>3(4 + 5)</code>, <code ${formulaAttrs}>(1 + 2)(3 + 4)</code></p><p>${t('Powers are evaluated before a leading minus. Multiplication and division run left to right. Use parentheses to make fractions unambiguous.')}</p><p><code ${formulaAttrs}>-2^2 = -4</code> · <code ${formulaAttrs}>2^-3 = 0.125</code></p></div><div><h3>${t('More than one argument')}</h3><p><code ${formulaAttrs}>root(32, 5)</code>, <code ${formulaAttrs}>log(81, 3)</code>, <code ${formulaAttrs}>ncr(10, 3)</code>, <code ${formulaAttrs}>npr(10, 3)</code>, <code ${formulaAttrs}>atan2(y, x)</code>, <code ${formulaAttrs}>round(3.14159, 3)</code></p><p>${t('Use commas between function arguments. nCr and nPr require whole numbers.')}</p></div><div><h3>${t('Statistics & numbers')}</h3><p><code ${formulaAttrs}>sum(1, 2, 3)</code>, <code ${formulaAttrs}>median(2, 7, 9)</code>, <code ${formulaAttrs}>stdev(1, 2, 3)</code>, <code ${formulaAttrs}>stdevp(1, 2, 3)</code>, <code ${formulaAttrs}>gcd(24, 36)</code>, <code ${formulaAttrs}>lcm(6, 8)</code>, <code ${formulaAttrs}>hypot(3, 4)</code></p><p>${t('s uses sample standard deviation; σ uses population standard deviation.')}</p></div><div><h3>${t('Useful to know')}</h3><p>${t('Enter calculates and saves to history. Escape clears the expression. Arrow keys and Backspace edit normally. Percent divides a value by 100.')}</p><p>${t('Calculations use floating-point numbers, displayed to 12 significant digits. Fraction suggestions are approximations. This is a numerical calculator, not a symbolic algebra system.')}</p></div></div></details>
  </section>`;
}

export function mountScientific(ctx) {
  const root = ctx.root, controller = new AbortController(), $ = selector => root.querySelector(selector), t = message => tr(ctx, message);
  const on = (node, event, fn) => node?.addEventListener(event, fn, { signal: controller.signal });
  const stored = ctx.read('scientific-v9', {}), input = $('#sc-expression'), answer = $('#sc-answer'), error = $('#sc-error');
  let ans = Number.isFinite(stored?.ans) ? stored.ans : 0, memory = Number.isFinite(stored?.memory) ? stored.memory : null, current = 0, debounce;
  let history = Array.isArray(stored?.history) ? stored.history.filter(item => item && typeof item.expression === 'string' && item.expression.length <= 1200 && Number.isFinite(item.value) && ['deg', 'rad', 'grad'].includes(item.angle)).slice(0, 25) : [];
  $('#sc-angle').value = ['deg', 'rad', 'grad'].includes(stored?.angle) ? stored.angle : 'deg';
  const fmt = value => formatScientific(value, $('#sc-format').value);
  const scope = () => ({ ans, ...(memory === null ? {} : { mem: memory }) });
  const persist = () => ctx.save('scientific-v9', { ans, memory, history, angle: $('#sc-angle').value });
  const updateMemory = () => { const badge = $('#sc-memory-state'); badge.classList.toggle('is-set', memory !== null); badge.setAttribute('aria-label', memory === null ? t('Memory is empty') : `${t('Memory')}: ${fmt(memory)}`); root.querySelectorAll('[data-sc-memory="recall"], [data-sc-memory="clear"]').forEach(button => { button.disabled = memory === null; }); };
  function showValue(value, committed = false) {
    current = value; answer.textContent = fmt(value); const fraction = approximateFraction(value);
    $('#sc-fraction').textContent = fraction && fraction.denominator > 1 ? `≈ ${fraction.numerator} / ${fraction.denominator}` : '';
    $('#sc-answer-hint').textContent = committed ? t('Saved to history') : t('Enter to calculate');
    $('#sc-copy').disabled = false;
  }
  function renderHistory() {
    $('#sc-history').innerHTML = history.length ? history.map((entry, index) => `<button type="button" class="sc-history-item" data-sc-history="${index}" aria-label="${ctx.esc(t('Reuse calculation'))}"><span class="sc-history-expression" ${formulaAttrs}>${ctx.esc(entry.expression)}</span><span class="sc-history-answer" ${formulaAttrs}>= ${ctx.esc(fmt(entry.value))}<small>${entry.angle.toUpperCase()}</small></span></button>`).join('') : `<div class="sc-history-empty">${ctx.icon('calculator')}<strong>${ctx.esc(t('Room for your next idea.'))}</strong><p>${ctx.esc(t('Your completed calculations will appear here.'))}</p></div>`;
    $('#sc-clear-history').disabled = !history.length;
  }
  function run(commit = false) {
    clearTimeout(debounce); error.textContent = '';
    if (!input.value.trim()) { showValue(0); return 0; }
    try {
      const value = evaluateExpression(input.value, $('#sc-angle').value, scope()); showValue(value, commit);
      if (commit) { history.unshift({ expression: input.value, value, angle: $('#sc-angle').value }); history = history.slice(0, 25); ans = value; persist(); renderHistory(); ctx.record('tool', 'scientific', 'Scientific calculator'); }
      return value;
    } catch (failure) { current = null; answer.textContent = '—'; $('#sc-fraction').textContent = ''; $('#sc-copy').disabled = true; $('#sc-answer-hint').textContent = t('Check the expression'); if (commit) error.textContent = t(failure.message); return null; }
  }
  function insert(text) {
    const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? start;
    if (input.value.length - (end - start) + text.length > 1200) { error.textContent = t('The expression is too long.'); return; }
    input.setRangeText(text, start, end, 'end'); input.focus({ preventScroll: true }); run();
  }
  function renderGroup(group) {
    $('#sc-functions').innerHTML = groups[group].map(([label, value]) => `<button type="button" data-sc-insert="${value}" ${formulaAttrs} aria-label="${ctx.esc(value.slice(0, -1))}">${label}</button>`).join('');
    root.querySelectorAll('[data-sc-group]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scGroup === group)));
  }
  on($('#sc-form'), 'submit', event => { event.preventDefault(); run(true); });
  on(input, 'input', () => { error.textContent = ''; clearTimeout(debounce); debounce = setTimeout(() => run(), 160); });
  on(input, 'keydown', event => { if (event.key === 'Escape') { event.preventDefault(); input.value = ''; run(); } });
  on($('#sc-angle'), 'change', () => { persist(); run(); });
  on($('#sc-format'), 'change', () => { if (current !== null) showValue(current); renderHistory(); updateMemory(); });
  on($('#sc-clear-history'), 'click', () => { history = []; persist(); renderHistory(); ctx.toast(t('Calculation history cleared.')); });
  on($('#sc-copy'), 'click', async () => { if (current === null) return; try { await navigator.clipboard.writeText(String(current)); ctx.toast(t('Result copied.')); } catch { ctx.toast(t('Select the result to copy it.')); } });
  on(root, 'pointerdown', event => { if (event.target.closest('[data-sc-insert], [data-sc-key], [data-sc-memory]')) event.preventDefault(); });
  on(root, 'click', event => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.scInsert !== undefined) insert(button.dataset.scInsert);
    if (button.dataset.scKey !== undefined) {
      const key = button.dataset.scKey;
      if (key === 'equals') { run(true); input.focus({ preventScroll: true }); }
      else if (key === 'clear') { input.value = ''; run(); input.focus({ preventScroll: true }); }
      else if (key === 'backspace') { const end = input.selectionEnd ?? input.value.length, start = input.selectionStart ?? end; input.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end'); input.focus({ preventScroll: true }); run(); }
      else insert(key);
    }
    if (button.dataset.scGroup) renderGroup(button.dataset.scGroup);
    if (button.dataset.scHistory !== undefined) { const item = history[Number(button.dataset.scHistory)]; if (item) { input.value = item.expression; $('#sc-angle').value = item.angle; run(); input.focus({ preventScroll: true }); } }
    if (button.dataset.scExample) { input.value = button.dataset.scExample; run(); input.focus({ preventScroll: true }); }
    if (button.dataset.scMemory) {
      const action = button.dataset.scMemory;
      if (action === 'clear') memory = null;
      else if (action === 'recall') { if (memory !== null) insert('mem'); return; }
      else { const value = run(); if (value === null) { run(true); return; } const next = action === 'store' ? value : (memory ?? 0) + (action === 'subtract' ? -value : value); if (!Number.isFinite(next)) { error.textContent = t('The memory value is outside the supported range.'); return; } memory = next; }
      persist(); updateMemory();
    }
    if (button.dataset.scMode) {
      const mode = button.dataset.scMode;
      root.querySelectorAll('[data-sc-mode]').forEach(tab => { const active = tab.dataset.scMode === mode; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; });
      root.querySelectorAll('[id^="sc-panel-"]').forEach(panel => { panel.hidden = panel.id !== `sc-panel-${mode}`; });
      if (mode === 'equations') equation(); if (mode === 'statistics') statistics(); if (mode === 'table') table();
    }
  });
  on(root.querySelector('.sc-mode-tabs'), 'keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...root.querySelectorAll('[data-sc-mode]')], index = tabs.indexOf(document.activeElement); if (index < 0) return;
    event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; tabs[next].click(); tabs[next].focus();
  });
  const resultRows = rows => `<dl class="sc-result-list">${rows.map(([label, value]) => `<div><dt>${ctx.esc(t(label))}</dt><dd ${formulaAttrs}>${ctx.esc(value)}</dd></div>`).join('')}</dl>`;
  const formNumber = (form, name) => { const raw = form.elements[name].value.trim(); if (!raw || !Number.isFinite(Number(raw))) throw new Error(messageText('form.invalidNumber',{field:name})); return Number(raw); };
  function equation() {
    $('#sc-equation-error').textContent = '';
    try { const form = $('#sc-equation-form'), result = solveQuadratic(formNumber(form, 'a'), formNumber(form, 'b'), formNumber(form, 'c')); const rows = result.kind === 'complex' ? [['x₁', `${fmt(result.real)} + ${fmt(result.imaginary)}i`], ['x₂', `${fmt(result.real)} − ${fmt(result.imaginary)}i`]] : result.roots.map((value, index) => [`x${result.roots.length > 1 ? index === 0 ? '₁' : '₂' : ''}`, fmt(value)]); if (result.discriminant !== null && Number.isFinite(result.discriminant)) rows.push(['Discriminant', fmt(result.discriminant)]); $('#sc-equation-result').innerHTML = `<p class="eyebrow">${ctx.esc(t(result.kind === 'complex' ? 'COMPLEX ROOTS' : result.kind === 'linear' ? 'LINEAR SOLUTION' : result.kind === 'repeated' ? 'REPEATED ROOT' : 'REAL ROOTS'))}</p>${resultRows(rows)}`; }
    catch (failure) { $('#sc-equation-error').textContent = t(failure.message); $('#sc-equation-result').textContent = ''; }
  }
  function statistics() {
    $('#sc-stats-error').textContent = '';
    try { const result = summarizeStatistics(parseNumberList($('#sc-stats-data').value)); const rows = [['Values', result.count], ['Sum', result.sum], ['Mean', result.mean], ['Median', result.median], ['Minimum', result.min], ['Maximum', result.max], ['Range', result.range], ['Q1', result.q1], ['Q3', result.q3], ['Population variance', result.populationVariance], ['Population standard deviation', result.populationSD], ['Sample variance', result.sampleVariance], ['Sample standard deviation', result.sampleSD]]; $('#sc-stats-result').innerHTML = resultRows(rows.map(([label, value]) => [label, value === null ? '—' : fmt(value)])) + `<p class="t-helper">${ctx.esc(t('Quartiles use linear interpolation between sorted values. Sample measures need at least two values.'))}</p>`; }
    catch (failure) { $('#sc-stats-error').textContent = t(failure.message); $('#sc-stats-result').textContent = ''; }
  }
  function table() {
    $('#sc-table-error').textContent = '';
    try { const form = $('#sc-table-form'), rows = makeValueTable($('#sc-table-expression').value, formNumber(form, 'start'), formNumber(form, 'end'), formNumber(form, 'step'), $('#sc-table-angle').value, scope()); if (rows.every(row => row.error)) throw new Error(rows[0].error); $('#sc-table-result').innerHTML = `<div class="sc-table-scroll"><table class="sc-values-table"><caption ${formulaAttrs}>f(x) = ${ctx.esc($('#sc-table-expression').value)}</caption><thead><tr><th scope="col" ${formulaAttrs}>x</th><th scope="col" ${formulaAttrs}>f(x)</th></tr></thead><tbody>${rows.map(row => `<tr><td ${formulaAttrs}>${fmt(row.x)}</td><td ${formulaAttrs} ${row.error ? `title="${ctx.esc(t(row.error))}"` : ''}>${row.error ? '—' : fmt(row.value)}</td></tr>`).join('')}</tbody></table></div>${rows.some(row => row.error) ? `<p class="t-helper">${ctx.esc(t('— means there is no finite real value at that point.'))}</p>` : ''}`; }
    catch (failure) { $('#sc-table-error').textContent = t(failure.message); $('#sc-table-result').textContent = ''; }
  }
  on($('#sc-equation-form'), 'submit', event => { event.preventDefault(); equation(); });
  on($('#sc-stats-form'), 'submit', event => { event.preventDefault(); statistics(); });
  on($('#sc-table-form'), 'submit', event => { event.preventDefault(); table(); });
  renderGroup('Trigonometry'); renderHistory(); updateMemory();
  return () => { clearTimeout(debounce); controller.abort(); };
}
