// Original, dependency-free numerical engine. Expressions never execute JavaScript.
const MAX_TEXT = 1200, MAX_TOKENS = 512, MAX_DEPTH = 48;
const fail = message => { throw new Error(message); };
const finite = value => Number.isFinite(value) ? (Object.is(value, -0) ? 0 : value) : fail('The result is outside the finite real-number range.');
const integer = (n, name = 'Value') => Number.isSafeInteger(n) ? n : fail(`${name} must be a safe whole number.`);
const requireArgs = (name, args, min, max = min) => {
  if (args.length < min || args.length > max) fail(`${name} needs ${min === max ? min : `${min}–${max}`} argument${max === 1 ? '' : 's'}.`);
};
const gcd = (a, b) => { a = Math.abs(integer(a)); b = Math.abs(integer(b)); while (b) [a, b] = [b, a % b]; return a; };
export function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) fail('Factorial supports whole numbers from 0 to 170.');
  let answer = 1; for (let i = 2; i <= n; i++) answer *= i; return answer;
}
export function combinations(n, r, permutations = false) {
  integer(n, 'n'); integer(r, 'r');
  if (n < 0 || r < 0 || r > n || n > 10000) fail('Use whole numbers with 0 ≤ r ≤ n ≤ 10,000.');
  const count = permutations ? r : Math.min(r, n - r);
  if (count > 1000) fail('Choose r closer to 0 or n; this operation supports up to 1,000 steps.');
  let answer = 1;
  for (let i = 1; i <= count; i++) answer = finite(answer * ((n - i + 1) / (permutations ? 1 : i)));
  return answer < Number.MAX_SAFE_INTEGER ? Math.round(answer) : answer;
}
export function parseNumberList(source, limit = 10000) {
  const pieces = String(source).trim().split(/[\s,;]+/).filter(Boolean);
  if (!pieces.length || pieces.length > limit) fail(`Enter between 1 and ${limit.toLocaleString('en')} numbers.`);
  if (pieces.some(value => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value))) fail('Separate numbers with commas, spaces or new lines.');
  return pieces.map(value => finite(Number(value)));
}
export function summarizeStatistics(values) {
  if (!Array.isArray(values) || !values.length || values.length > 10000 || values.some(x => !Number.isFinite(x))) fail('Use 1–10,000 finite numbers.');
  let mean = 0, m2 = 0, sum = 0;
  values.forEach((value, index) => { const delta = value - mean; mean += delta / (index + 1); m2 += delta * (value - mean); sum += value; });
  const sorted = [...values].sort((a, b) => a - b);
  const quantile = p => { const at = (sorted.length - 1) * p, low = Math.floor(at), part = at - low; return sorted[low] + part * ((sorted[low + 1] ?? sorted[low]) - sorted[low]); };
  const result = { count: values.length, sum, mean, median: quantile(.5), min: sorted[0], max: sorted.at(-1), range: sorted.at(-1) - sorted[0], q1: quantile(.25), q3: quantile(.75), populationVariance: Math.max(0, m2 / values.length), sampleVariance: values.length > 1 ? Math.max(0, m2 / (values.length - 1)) : null };
  result.populationSD = Math.sqrt(result.populationVariance);
  result.sampleSD = result.sampleVariance === null ? null : Math.sqrt(result.sampleVariance);
  Object.values(result).forEach(value => value === null || finite(value));
  return result;
}

const constants = Object.freeze({ pi: Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2 });
const functionNames = new Set(('sin cos tan asin acos atan atan2 sinh cosh tanh asinh acosh atanh sqrt cbrt root ln log log10 log2 exp pow abs floor ceil trunc round sign fact factorial ncr npr gcd lcm mod min max sum mean median stdev stdevp hypot').split(' '));

function tokenize(source) {
  const text = String(source).toLowerCase().replace(/π/g, ' pi ').replace(/τ/g, ' tau ').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/√/g, 'sqrt').replace(/²/g, '^2').replace(/³/g, '^3');
  if (!text.trim() || text.length > MAX_TEXT) fail(`Enter an expression of up to ${MAX_TEXT} characters.`);
  const tokens = []; let at = 0;
  while (at < text.length) {
    const tail = text.slice(at), spaces = /^\s+/.exec(tail); if (spaces) { at += spaces[0].length; continue; }
    const numeric = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/.exec(tail);
    const word = /^[a-z][a-z0-9]*/.exec(tail);
    if (numeric) { tokens.push({ type: 'number', value: numeric[0] }); at += numeric[0].length; }
    else if (word) { tokens.push({ type: 'name', value: word[0] }); at += word[0].length; }
    else if ('+-*/^()%!,'.includes(text[at])) tokens.push({ type: 'operator', value: text[at++] });
    else fail(`Unsupported character at position ${at + 1}. Use numbers and calculator functions.`);
    if (tokens.length > MAX_TOKENS) fail('This expression is too long. Split it into smaller calculations.');
  }
  for (let i = 1; i < tokens.length; i++) if (tokens[i].type === 'number' && tokens[i - 1].type === 'number') fail('Put an operator between adjacent numbers.');
  return tokens;
}

/** Real arithmetic; powers are right-associative and bind before a leading sign.
 * Implicit multiplication has the same precedence as explicit multiplication.
 * Percent is the unambiguous postfix /100 operation, never a contextual discount.
 */
export function evaluateExpression(source, angle = 'deg', scope = {}) {
  if (!['deg', 'rad', 'grad'].includes(angle)) fail('Choose DEG, RAD or GRAD.');
  const tokens = tokenize(source); let at = 0, depth = 0;
  const peek = () => tokens[at]?.value;
  const toAngle = x => x * (angle === 'deg' ? Math.PI / 180 : angle === 'grad' ? Math.PI / 200 : 1);
  const fromAngle = x => x * (angle === 'deg' ? 180 / Math.PI : angle === 'grad' ? 200 / Math.PI : 1);
  const quarterTurn = x => { const quarter = x / (angle === 'deg' ? 90 : angle === 'grad' ? 100 : Math.PI / 2); return Number.isSafeInteger(quarter) ? (quarter % 4 + 4) % 4 : null; };
  const positive = (x, name) => x > 0 ? x : fail(`${name} needs a value greater than zero.`);
  const domain = (ok, message) => { if (!ok) fail(message); };
  function call(name, args) {
    if (['min', 'max', 'sum', 'mean', 'median', 'stdev', 'stdevp', 'hypot'].includes(name)) requireArgs(name, args, name === 'stdev' ? 2 : 1, 100);
    else if (['root', 'pow', 'ncr', 'npr', 'gcd', 'lcm', 'mod', 'atan2'].includes(name)) requireArgs(name, args, 2);
    else if (name === 'round' || name === 'log') requireArgs(name, args, 1, 2);
    else requireArgs(name, args, 1);
    const [x, y] = args;
    switch (name) {
      case 'sin': { const q = quarterTurn(x); return q === null ? Math.sin(toAngle(x)) : [0, 1, 0, -1][q]; }
      case 'cos': { const q = quarterTurn(x); return q === null ? Math.cos(toAngle(x)) : [1, 0, -1, 0][q]; }
      case 'tan': { const q = quarterTurn(x); domain(q !== 1 && q !== 3 && Math.abs(Math.cos(toAngle(x))) > 1e-14, 'Tangent is undefined at this angle.'); return q === 0 || q === 2 ? 0 : Math.tan(toAngle(x)); }
      case 'asin': case 'acos': domain(Math.abs(x) <= 1, `${name} needs a value from −1 to 1.`); return fromAngle(Math[name](x));
      case 'atan': return fromAngle(Math.atan(x));
      case 'atan2': domain(x !== 0 || y !== 0, 'atan2(0, 0) has no defined direction.'); return fromAngle(Math.atan2(x, y));
      case 'sinh': case 'cosh': case 'tanh': case 'asinh': return Math[name](x);
      case 'acosh': domain(x >= 1, 'acosh needs a value of at least 1.'); return Math.acosh(x);
      case 'atanh': domain(Math.abs(x) < 1, 'atanh needs a value strictly between −1 and 1.'); return Math.atanh(x);
      case 'sqrt': domain(x >= 0, 'A negative number has no real square root.'); return Math.sqrt(x);
      case 'cbrt': return Math.cbrt(x);
      case 'root': domain(y !== 0, 'The root index cannot be zero.'); domain(x >= 0 || Number.isInteger(y) && Math.abs(y % 2) === 1, 'A negative input needs an odd whole-number root index.'); return x < 0 ? -((-x) ** (1 / y)) : x ** (1 / y);
      case 'ln': return Math.log(positive(x, 'ln'));
      case 'log': positive(x, 'log'); if (y === undefined) return Math.log10(x); domain(y > 0 && y !== 1, 'A logarithm base must be positive and different from 1.'); return Math.log(x) / Math.log(y);
      case 'log10': case 'log2': return Math[name](positive(x, name));
      case 'exp': return Math.exp(x); case 'pow': return x ** y;
      case 'abs': case 'floor': case 'ceil': case 'trunc': case 'sign': return Math[name](x);
      case 'round': { const places = y ?? 0; domain(Number.isInteger(places) && Math.abs(places) <= 12, 'Rounding places must be a whole number from −12 to 12.'); const factor = 10 ** places; return Math.round(x * factor) / factor; }
      case 'fact': case 'factorial': return factorial(x);
      case 'ncr': return combinations(x, y); case 'npr': return combinations(x, y, true);
      case 'gcd': return gcd(x, y);
      case 'lcm': { integer(x); integer(y); return !x || !y ? 0 : Math.abs(x / gcd(x, y) * y); }
      case 'mod': domain(y !== 0, 'The modulus cannot be zero.'); return ((x % y) + y) % y;
      case 'min': return Math.min(...args); case 'max': return Math.max(...args); case 'sum': return args.reduce((a, b) => a + b, 0);
      case 'hypot': return Math.hypot(...args);
      case 'mean': return summarizeStatistics(args).mean; case 'median': return summarizeStatistics(args).median;
      case 'stdev': return summarizeStatistics(args).sampleSD; case 'stdevp': return summarizeStatistics(args).populationSD;
      default: fail('That function is not supported.');
    }
  }
  function primary() {
    const token = tokens[at++]; if (!token) fail('Finish the expression after the operator.');
    if (token.value === '(') { const value = sum(); if (peek() !== ')') fail('Close the parentheses.'); at++; return value; }
    if (token.type === 'number') return finite(Number(token.value));
    if (token.type === 'name') {
      const name = token.value;
      if (Object.hasOwn(constants, name)) return constants[name];
      if (['ans', 'mem', 'x'].includes(name)) {
        if (!Object.hasOwn(scope, name) || !Number.isFinite(scope[name])) fail(name === 'x' ? 'Use x in Table mode, or enter a number here.' : `${name === 'ans' ? 'Answer' : 'Memory'} is empty.`);
        return scope[name];
      }
      if (!functionNames.has(name)) fail(`Unknown name “${name}”. Open the function guide for supported names.`);
      if (peek() !== '(') fail(`Use ${name}(value).`); at++;
      const args = []; if (peek() !== ')') { do { if (args.length) at++; args.push(sum()); } while (peek() === ',' && args.length <= 100); }
      if (peek() !== ')') fail('Close the function parentheses and check its arguments.'); at++;
      return finite(call(name, args));
    }
    fail('Check the expression and its operators.');
  }
  function postfix() { let value = primary(); while (peek() === '!' || peek() === '%') { const op = tokens[at++].value; value = op === '!' ? factorial(value) : value / 100; } return value; }
  function power() { const value = postfix(); if (peek() === '^') { at++; return finite(value ** unary()); } return value; }
  function unary() {
    if (++depth > MAX_DEPTH) fail('There are too many nested operations. Split this calculation into steps.');
    let result; if (peek() === '+') { at++; result = unary(); } else if (peek() === '-') { at++; result = -unary(); } else result = power(); depth--; return result;
  }
  function product() {
    let value = unary();
    while (true) {
      const op = peek(), token = tokens[at], implicit = token && (token.type === 'name' || token.type === 'number' || op === '(');
      if (op !== '*' && op !== '/' && !implicit) break;
      if (!implicit) at++; const right = unary();
      if (op === '/' && right === 0) fail('Division by zero is undefined.');
      value = finite(op === '/' ? value / right : value * right);
    }
    return value;
  }
  function sum() { let value = product(); while (peek() === '+' || peek() === '-') { const op = tokens[at++].value, right = product(); value = finite(op === '+' ? value + right : value - right); } return value; }
  const result = sum(); if (at !== tokens.length) fail('Check unmatched parentheses or extra separators.'); return finite(result);
}

export function formatScientific(value, format = 'auto', precision = 12) {
  finite(value); precision = Math.min(14, Math.max(3, Number(precision) || 12));
  if (value === 0) return format === 'fixed' ? '0.000000' : '0';
  if (format === 'scientific') return value.toExponential(precision - 1).replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  if (format === 'engineering') { const [coefficient, scientificExponent] = value.toExponential(14).split('e'), exponent = Math.floor(Number(scientificExponent) / 3) * 3; const mantissa = Number(coefficient) * 10 ** (Number(scientificExponent) - exponent); return `${Number(mantissa.toPrecision(precision))}e${exponent >= 0 ? '+' : ''}${exponent}`; }
  if (format === 'fixed') return Math.abs(value) < 1e21 ? value.toFixed(6) : formatScientific(value, 'scientific', precision);
  return String(Number(value.toPrecision(precision)));
}
export function approximateFraction(value, maxDenominator = 1000000) {
  if (!Number.isFinite(value) || Math.abs(value) > 1e9) return null;
  if (Number.isInteger(value)) return { numerator: value, denominator: 1, exact: true };
  let x = Math.abs(value), h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  for (let i = 0; i < 32; i++) {
    const a = Math.floor(x), h = a * h1 + h0, k = a * k1 + k0;
    if (k > maxDenominator || !Number.isSafeInteger(h)) break;
    [h0, h1, k0, k1] = [h1, h, k1, k];
    if (Math.abs(h / k - Math.abs(value)) < 1e-12) break;
    const remainder = x - a; if (!remainder) break; x = 1 / remainder;
  }
  return k1 ? { numerator: (value < 0 ? -1 : 1) * h1, denominator: k1, exact: false } : null;
}
export function solveQuadratic(a, b, c) {
  [a, b, c].forEach(finite);
  if (!a) { if (!b) fail(c ? 'This equation has no solution.' : 'Every real value satisfies this equation.'); return { kind: 'linear', roots: [finite(-c / b)], discriminant: null }; }
  // Scale first to reduce overflow without changing roots.
  const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)); a /= scale; b /= scale; c /= scale;
  const d = finite(b * b - 4 * a * c);
  if (d < 0) return { kind: 'complex', real: finite(-b / (2 * a)), imaginary: finite(Math.sqrt(-d) / Math.abs(2 * a)), discriminant: d * scale * scale };
  const q = -.5 * (b + (b >= 0 ? 1 : -1) * Math.sqrt(d));
  const roots = q === 0 ? [-b / (2 * a)] : [q / a, c / q]; roots.forEach(finite);
  return { kind: d === 0 ? 'repeated' : 'real', roots: d === 0 ? [roots[0]] : roots, discriminant: d * scale * scale };
}
export function makeValueTable(source, start, end, step, angle = 'deg', scope = {}) {
  [start, end, step].forEach(finite);
  if (!step || start !== end && Math.sign(end - start) !== Math.sign(step)) fail('Use a nonzero step pointing from Start towards End.');
  const length = Math.floor((end - start) / step + 1e-10) + 1;
  if (length < 1 || length > 101) fail('Choose a range with at most 101 rows.');
  return Array.from({ length }, (_, index) => {
    const x = finite(start + index * step);
    try { return { x, value: evaluateExpression(source, angle, { ...scope, x }), error: null }; } catch (error) { return { x, value: null, error: error.message }; }
  });
}

export function analyzeMatrix(matrix) {
  const n = matrix?.length;
  if (![2, 3].includes(n) || matrix.some(row => !Array.isArray(row) || row.length !== n || row.some(x => !Number.isFinite(x)))) fail('Enter a square 2 × 2 or 3 × 3 matrix.');
  const scale = Math.max(...matrix.flat().map(Math.abs));
  const a = matrix.map((row, i) => [...row.map(x => scale ? x / scale : 0), ...Array.from({ length: n }, (_, j) => i === j ? 1 : 0)]);
  let det = 1, rank = 0, sign = 1;
  for (let column = 0; column < n && rank < n; column++) {
    let pivot = rank; for (let i = rank + 1; i < n; i++) if (Math.abs(a[i][column]) > Math.abs(a[pivot][column])) pivot = i;
    if (Math.abs(a[pivot][column]) < 1e-12) { det = 0; continue; }
    if (pivot !== rank) { [a[rank], a[pivot]] = [a[pivot], a[rank]]; sign *= -1; }
    const value = a[rank][column]; det *= value;
    for (let j = 0; j < 2 * n; j++) a[rank][j] /= value;
    for (let i = 0; i < n; i++) if (i !== rank) { const factor = a[i][column]; for (let j = 0; j < 2 * n; j++) a[i][j] -= factor * a[rank][j]; }
    rank++;
  }
  const determinant = finite(rank === n ? sign * det * scale ** n : 0);
  const inverse = rank === n ? a.map(row => row.slice(n).map(x => finite(x / scale))) : null;
  return { determinant, rank, inverse, transpose: matrix[0].map((_, column) => matrix.map(row => row[column])), trace: finite(matrix.reduce((sum, row, index) => sum + row[index], 0)) };
}
export function splitExpense(bill, tip, weights) {
  if (!Number.isFinite(bill) || bill < 0 || bill > 1e9 || !Number.isFinite(tip) || tip < 0 || tip > 100) fail('Use a bill from 0 to 1 billion and a tip from 0 to 100%.');
  if (!Array.isArray(weights) || !weights.length || weights.length > 100 || weights.some(x => !Number.isFinite(x) || x < 0 || x > 1000000)) fail('Use up to 100 people with nonnegative shares.');
  const sum = weights.reduce((a, b) => a + b, 0); if (!sum) fail('At least one person needs a share greater than zero.');
  const [coefficient, exponent = '0'] = String(bill).split('e');
  const billCents = Math.round(Number(`${coefficient}e${Number(exponent) + 2}`)), tipCents = Math.round(billCents * tip / 100), totalCents = billCents + tipCents;
  const raw = weights.map(x => totalCents * (x / sum)), cents = raw.map(Math.floor);
  const order = raw.map((x, index) => ({ index, remainder: x - cents[index] })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  const remaining = totalCents - cents.reduce((a, b) => a + b, 0);
  for (let i = 0; i < remaining; i++) cents[order[i].index]++;
  return { billCents, tipCents, totalCents, cents };
}
