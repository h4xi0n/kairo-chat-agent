const DANGEROUS_PAIRED_TAGS =
  /<(script|iframe|object|embed|style|svg|noscript|template|form|meta|link)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;

const DANGEROUS_VOID_OR_UNCLOSED_TAGS =
  /<\/?(script|iframe|object|embed|style|svg|noscript|template|form|meta|link|base)\b[^>]*\/?>/gi;

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'code',
  'pre',
  'ul',
  'ol',
  'li',
  'a',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'span',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'hr',
  'del',
]);

const SAFE_URI_PROTOCOL = /^(https?:|mailto:|\/|#)/i;

const NAMED_HTML_ENTITIES: Record<string, string> = {
  colon: ':',
  tab: '\t',
  newline: '\n',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeHtmlEntities(value: string): string {
  let decoded = value;
  for (let i = 0; i < 2; i++) {
    const next = decoded
      .replace(/&#x([0-9a-fA-F]+);?/g, (_, hex: string) => {
        const code = Number.parseInt(hex, 16);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      })
      .replace(/&#([0-9]+);?/g, (_, dec: string) => {
        const code = Number.parseInt(dec, 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      })
      .replace(/&([a-zA-Z]+);/g, (full, name: string) => {
        const mapped = NAMED_HTML_ENTITIES[name.toLowerCase()];
        return mapped ?? full;
      });
    if (next === decoded) break;
    decoded = next;
  }
  return decoded;
}

export function isSafeUri(uri: string): boolean {
  const decoded = decodeHtmlEntities(uri);
  const normalized = decoded.replace(/[\u0000-\u0020\u007f-\u009f]+/g, '').trim();
  if (!normalized) return false;
  if (/^(javascript|vbscript|data\s*:\s*text\/html)/i.test(normalized)) {
    return false;
  }
  // Allow relative paths, anchors, http(s), mailto
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalized)) {
    return SAFE_URI_PROTOCOL.test(normalized);
  }
  return true;
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  if (!rawAttrs.trim()) return '';

  // Strip all on* event handlers first
  const withoutEvents = rawAttrs.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  const kept: string[] = [];
  const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(withoutEvents)) !== null) {
    const attrName = match[1].toLowerCase();
    const attrVal = match[2] ?? match[3] ?? match[4] ?? '';

    if (attrName.startsWith('on') || attrName === 'style') {
      continue;
    }

    if (tag === 'a' && attrName === 'href') {
      if (isSafeUri(attrVal)) {
        kept.push(`href="${attrVal.replace(/"/g, '&quot;')}"`);
      }
      continue;
    }

    if (attrName === 'src') {
      if (isSafeUri(attrVal)) {
        kept.push(`src="${attrVal.replace(/"/g, '&quot;')}"`);
      }
      continue;
    }

    if (
      attrName === 'class' ||
      attrName === 'id' ||
      attrName === 'title' ||
      attrName === 'target' ||
      attrName === 'rel' ||
      attrName.startsWith('aria-') ||
      attrName.startsWith('data-')
    ) {
      kept.push(attrVal ? `${attrName}="${attrVal.replace(/"/g, '&quot;')}"` : attrName);
    }
  }

  return kept.length > 0 ? ' ' + kept.join(' ') : '';
}

/**
 * Sanitizes streamed LLM Markdown/HTML output and document excerpts using a strict
 * tag and attribute allowlist. Strips dangerous tags (<script>, <iframe>, <object>),
 * inline on* event handlers, and javascript: / data:text/html URIs.
 */
export function sanitizeMarkdownHtml(input: string): string {
  if (!input) return input;

  // 1. Remove dangerous paired tags with their bodies
  let sanitized = input.replace(DANGEROUS_PAIRED_TAGS, '');

  // 2. Remove any remaining dangerous self-closing / unclosed tags
  sanitized = sanitized.replace(DANGEROUS_VOID_OR_UNCLOSED_TAGS, '');

  // 3. Neutralize dangerous Markdown link/image URIs: [label](javascript:...) -> label
  sanitized = sanitized.replace(
    /!?\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/gi,
    (full, label: string, url: string) => {
      if (!isSafeUri(url)) {
        return label;
      }
      return full;
    }
  );

  // 4. Filter remaining HTML tags against strict allowlist
  sanitized = sanitized.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g,
    (full, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return '';
      }
      if (slash === '/') {
        return `</${tag}>`;
      }
      const cleanAttrs = sanitizeAttributes(tag, rawAttrs);
      const isSelfClosing = rawAttrs.trim().endsWith('/') || tag === 'br' || tag === 'hr';
      return isSelfClosing && (tag === 'br' || tag === 'hr')
        ? `<${tag}>`
        : `<${tag}${cleanAttrs}>`;
    }
  );

  return sanitized;
}
