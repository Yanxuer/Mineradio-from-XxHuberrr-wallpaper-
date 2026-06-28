const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const TARGETS = [
  'server.js',
  'dj-analyzer.js',
  'public/index.html',
  'desktop/main.js',
  'desktop/preload.js',
  'desktop/overlay-preload.js',
  'build/after-pack.js',
];

function stripCommentsWithBabel(code) {
  const ast = parser.parse(code, {
    sourceType: 'script',
    errorRecovery: true,
    tokens: true,
    plugins: ['dynamicImport'],
  });

  const commentTokens = ast.tokens ? ast.tokens.filter(
    t => t.type === 'CommentBlock' || t.type === 'CommentLine'
  ) : [];

  if (commentTokens.length === 0) return code;

  let result = code;
  for (let i = commentTokens.length - 1; i >= 0; i--) {
    const comment = commentTokens[i];
    const before = result.slice(0, comment.start);
    const after = result.slice(comment.end);
    let replacement = '';

    if (comment.type === 'CommentLine') {
      replacement = '\n';
    } else {
      const commentText = result.slice(comment.start, comment.end);
      replacement = commentText.replace(/[^\n]/g, ' ');
    }

    result = before + replacement + after;
  }

  return result;
}

function stripComments(code) {
  try {
    return stripCommentsWithBabel(code);
  } catch (e) {
    return code;
  }
}

function processJS(code) {
  return stripComments(code);
}

function processHTML(code) {
  const re = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi;
  let out = '';
  let last = 0;
  let match;
  while ((match = re.exec(code)) !== null) {
    const tagOpen = match[1];
    const scriptBody = match[2];
    const tagClose = match[3];

    const isJS = !/type\s*=/i.test(tagOpen) ||
      /type\s*=\s*["'](?:module|text\/javascript)["']/i.test(tagOpen);

    out += code.slice(last, match.index + tagOpen.length);
    out += isJS ? stripComments(scriptBody) : scriptBody;
    out += tagClose;
    last = match.index + match[0].length;
  }
  out += code.slice(last);
  return out;
}

for (const file of TARGETS) {
  const filePath = path.join(__dirname, '..', file);
  if (!fs.existsSync(filePath)) {
    console.log(`[SKIP] ${file} (not found)`);
    continue;
  }

  const original = fs.readFileSync(filePath, 'utf8');
  const isHTML = file.endsWith('.html');
  const stripped = isHTML ? processHTML(original) : processJS(original);

  fs.writeFileSync(filePath, stripped, 'utf8');
  console.log(`[OK] ${file}: ${original.length} -> ${stripped.length} (${original.length - stripped.length} chars removed)`);
}

console.log('\nDone. Run "node --check server.js" to verify syntax.');