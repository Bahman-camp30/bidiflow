import assert from 'node:assert/strict';

const LRI = '\u2066';
const PDI = '\u2069';
// Arabic-Indic and Extended Arabic-Indic digits are weak directional characters.
const STRONG_RTL_RE = /(?![\u0660-\u0669\u06F0-\u06F9])[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const STRONG_LTR_RE = /[A-Za-z\u00C0-\u024F\u0400-\u04FF]/g;
const LTR_SPAN_RE =
  /(`[^`\n]+`|https?:\/\/[^\s<>()]+|[\w.+-]+@[\w-]+\.[\w.-]+|(?:^|\s)(\/[A-Za-z0-9._\-/?=&%#]+)|\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[A-Za-z0-9._\-/?=&%#]*|\b[A-Za-z0-9_]+(?:@[A-Za-z0-9._-]+)?\/[A-Za-z0-9._-]+\b|\bv?\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9.-]+)?|\$[0-9,]+(?:\.\d{1,2})?)/g;

function detectDirection(input, fallback = 'ltr') {
  const stripped = input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const rtl = (stripped.match(STRONG_RTL_RE) ?? []).length;
  const ltr = (stripped.match(STRONG_LTR_RE) ?? []).length;
  if (rtl === 0 && ltr === 0) return fallback;
  return rtl >= ltr ? 'rtl' : 'ltr';
}

function isolateBidiSpans(input) {
  return input.replace(LTR_SPAN_RE, (match, _g, pathGroup) => {
    if (pathGroup && match.startsWith(' ')) return ` ${LRI}${pathGroup}${PDI}`;
    return `${LRI}${match}${PDI}`;
  });
}

// 1. Persian, Arabic, Hebrew, Urdu direction detection
assert.equal(detectDirection('سلام! چطور می‌تونم کمک کنم؟'), 'rtl');
assert.equal(detectDirection('مرحبا، كيف يمكنني مساعدتك؟'), 'rtl');
assert.equal(detectDirection('שלום, איך אפשר לעזור?'), 'rtl');
assert.equal(detectDirection('سلام، میں آپ کی کیا مدد کر سکتا ہوں؟'), 'rtl');
assert.equal(detectDirection('Hello, how can I help with `git status`?'), 'ltr');

// 2. Inline code & URL isolation in Persian
const mixed = 'برای نصب دستور `npm install @bidiflow/react` را در https://example.com/docs ببینید.';
const isolated = isolateBidiSpans(mixed);
assert.ok(isolated.includes(`${LRI}\`npm install @bidiflow/react\`${PDI}`), 'inline code should be isolated');
assert.ok(isolated.includes(`${LRI}https://example.com/docs${PDI}`), 'URL should be isolated');

// 3. API method + path & version isolation
const apiLine = 'درخواست GET /v1/models روی نسخه v1.2.3 ارسال شد.';
const apiIso = isolateBidiSpans(apiLine);
assert.ok(apiIso.includes(`${LRI}GET /v1/models${PDI}`), 'HTTP method + path should be isolated');
assert.ok(apiIso.includes(`${LRI}v1.2.3${PDI}`), 'semver version should be isolated');

// Parentheses and sentence punctuation belong to the surrounding RTL text.
for (const [prefix, term, suffix] of [
  ['בדקו את גרסת API', '`node -v`', 'לפני ההתקנה.'],
  ['یہ API استعمال کریں', 'GET /v1/models', 'اور جواب دیکھیں۔'],
]) {
  const input = prefix + ' (' + term + ') ' + suffix;
  assert.equal(detectDirection(input), 'rtl');
  assert.equal(isolateBidiSpans(input), prefix + ' (' + LRI + term + PDI + ') ' + suffix);
}

// Neither digit set should vote for RTL or override the fallback.
for (const digits of ['٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹']) {
  assert.equal(detectDirection('API ' + digits), 'ltr');
  assert.equal(detectDirection(digits, 'ltr'), 'ltr');
  assert.equal(detectDirection(digits, 'rtl'), 'rtl');
  assert.equal(detectDirection('نسخه ' + digits), 'rtl');
  assert.equal(detectDirection('الإصدار ' + digits), 'rtl');
}
const RLI = '\u2067';
const FSI = '\u2068';

function stripBidiIsolates(input) {
  return input.replace(/[\u2066-\u2069]/g, '');
}

// 4. Round-trip copy-safe stripping (stripBidiIsolates(isolateBidiSpans(s)) === s)
const roundTripSamples = [
  'برای نصب دستور `npm install @bidiflow/react` را در https://example.com/docs ببینید.',
  'درخواست GET /v1/models روی نسخه v1.2.3 ارسال شد.',
  'هزینه پلن ماهانه $29.99 است و ایمیل پشتیبانی support@example.com می‌باشد.',
  'مرحبا، استخدم `git status` أو زر https://example.com/ar.',
  'שלום, בדקו את POST /api/v2/health בגרסה v2.0.0.',
  'سلام، `npm test` چلائیں۔',
  '',
];

for (const sample of roundTripSamples) {
  assert.equal(
    stripBidiIsolates(isolateBidiSpans(sample)),
    sample,
    `Round-trip stripBidiIsolates failed for: ${sample}`
  );
}
assert.equal(stripBidiIsolates(`${LRI}a${PDI}${RLI}b${PDI}${FSI}c${PDI}`), 'abc');

console.log('✓ All BidiFlow core smoke tests passed (fa/ar/he/ur detection + LRI/PDI isolation).');
