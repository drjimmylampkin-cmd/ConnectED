/**
 * HTML sanitizer for teacher-authored course content.
 *
 * Uses a strict allowlist of tags and attributes. Anything not on the list
 * is stripped at the tag level (attributes are always stripped if not allowed).
 *
 * This is intentionally a zero-dependency implementation so it works in both
 * Node.js and the Edge Runtime. For richer sanitization (e.g. Markdown→HTML),
 * swap the `sanitize` call for DOMPurify (client) or sanitize-html (Node).
 */

// ─── Allowlists ──────────────────────────────────────────────────────────────

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark',
  'blockquote', 'pre', 'code', 'kbd', 'samp',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  'figure', 'figcaption', 'img',
  'a',
  'span', 'div', 'section', 'article', 'aside', 'header', 'footer', 'main',
  'details', 'summary',
  'sub', 'sup',
]);

/** Attributes allowed on ANY tag */
const ALLOWED_GLOBAL_ATTRS = new Set([
  'id', 'class', 'title', 'aria-label', 'aria-describedby', 'role',
  'lang', 'dir',
]);

/** Per-tag extra attributes */
const ALLOWED_TAG_ATTRS: Record<string, Set<string>> = {
  a:   new Set(['href', 'target', 'rel']),
  img: new Set(['src', 'alt', 'width', 'height', 'loading']),
  td:  new Set(['colspan', 'rowspan', 'scope']),
  th:  new Set(['colspan', 'rowspan', 'scope']),
  ol:  new Set(['start', 'type']),
  li:  new Set(['value']),
};

/** Dangerous URL schemes to strip from href/src */
const DANGEROUS_SCHEMES = /^(javascript|vbscript|data):/i;

// ─── Core sanitizer ──────────────────────────────────────────────────────────

/**
 * Strip unsafe HTML while preserving allowed tags and attributes.
 * Safe to call server-side (no DOM required).
 *
 * @param html  Raw HTML string from the database / API
 * @returns     Sanitized HTML string
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';

  return html
    // 1. Remove script / style / iframe and similar dangerous blocks entirely
    .replace(/<(script|style|iframe|object|embed|form|input|button|select|textarea|link|meta|base)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|input|button|select|textarea|link|meta|base)[^>]*\/?>/gi, '')
    // 2. Remove HTML comments (may hide injected content)
    .replace(/<!--[\s\S]*?-->/g, '')
    // 3. Process remaining tags
    .replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^>]*)?)\/?>/g, (match, tag, attrs) => {
      const lcTag = tag.toLowerCase();

      if (!ALLOWED_TAGS.has(lcTag)) return ''; // strip disallowed tag entirely

      // Closing tag — allow as-is (no attrs on closing tags)
      if (match.startsWith('</')) return `</${lcTag}>`;

      const sanitizedAttrs = sanitizeAttrs(lcTag, attrs ?? '');
      const selfClose = match.endsWith('/>') && !['div','p','span','section','article'].includes(lcTag) ? ' /' : '';
      return `<${lcTag}${sanitizedAttrs}${selfClose}>`;
    });
}

function sanitizeAttrs(tag: string, attrString: string): string {
  const allowed = new Set([
    ...ALLOWED_GLOBAL_ATTRS,
    ...(ALLOWED_TAG_ATTRS[tag] ?? []),
  ]);

  const result: string[] = [];
  // Match key="value", key='value', or key=value
  const re = /(\w[\w-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(attrString)) !== null) {
    const [, name, dq, sq, nq] = m;
    const lcName = name.toLowerCase();
    if (!allowed.has(lcName)) continue;

    const value = dq ?? sq ?? nq ?? '';

    // Strip dangerous URL schemes from link/image attributes
    if ((lcName === 'href' || lcName === 'src') && DANGEROUS_SCHEMES.test(value.trim())) {
      continue;
    }

    // Force rel="noopener noreferrer" on external links
    if (tag === 'a' && lcName === 'href' && /^https?:\/\//i.test(value)) {
      result.push(`href="${escapeAttr(value)}" rel="noopener noreferrer" target="_blank"`);
      continue;
    }

    result.push(`${lcName}="${escapeAttr(value)}"`);
  }

  return result.length ? ' ' + result.join(' ') : '';
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
