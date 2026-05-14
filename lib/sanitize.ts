/**
 * Minimal HTML sanitiser for Quill rich-text output.
 *
 * Uses an allowlist approach: strips unknown tags, dangerous attributes
 * (event handlers, javascript: URLs) and rebuilds the HTML from scratch.
 * No external dependencies required.
 */

const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "del", "ins", "mark",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li",
  "blockquote", "pre", "code",
  "a", "img",
  "span", "div",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td",
  "hr", "sub", "sup",
])

// Allowed attributes per tag (plus the global set below)
const TAG_ATTRS: Record<string, Set<string>> = {
  a:   new Set(["href", "title", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height", "loading"]),
  td:  new Set(["colspan", "rowspan"]),
  th:  new Set(["colspan", "rowspan", "scope"]),
}

// Allowed on every element
const GLOBAL_ATTRS = new Set(["class", "id", "style", "dir", "lang"])

// Protocols allowed in href / src
const SAFE_PROTOCOLS = /^(https?|mailto|tel|#|\/)/i

function isSafeUrl(value: string): boolean {
  const trimmed = value.trim()
  // Reject javascript: and data: URIs (data: only safe in img src for small SVGs — reject anyway)
  if (/^\s*javascript\s*:/i.test(trimmed)) return false
  if (/^\s*data\s*:/i.test(trimmed)) return false
  return SAFE_PROTOCOLS.test(trimmed) || trimmed.startsWith("/")
}

/**
 * Sanitise an attribute value.
 * Returns the cleaned value, or null to drop the attribute entirely.
 */
function sanitizeAttr(tag: string, attr: string, value: string): string | null {
  const a = attr.toLowerCase()
  // Drop all event handlers
  if (a.startsWith("on")) return null
  // Drop srcdoc, formaction, data-* with javascript
  if (a === "srcdoc" || a === "formaction") return null

  const tagAllowed = TAG_ATTRS[tag] ?? new Set<string>()
  if (!tagAllowed.has(a) && !GLOBAL_ATTRS.has(a)) return null

  // URL-typed attributes must use a safe protocol
  if (a === "href" || a === "src" || a === "action") {
    return isSafeUrl(value) ? value : null
  }

  return value
}

/**
 * Parse and rebuild an HTML attribute string, keeping only safe attributes.
 * Returns the sanitised attribute string (may be empty).
 */
function sanitizeAttrs(tag: string, attrsStr: string): string {
  const result: string[] = []
  // Match attr=value pairs, handling quoted and unquoted values
  const re = /([a-zA-Z][a-zA-Z0-9_:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/g
  let match: RegExpExecArray | null
  while ((match = re.exec(attrsStr)) !== null) {
    const name = match[1]
    const value = match[2] ?? match[3] ?? match[4] ?? ""
    const safe = sanitizeAttr(tag, name, value)
    if (safe !== null) {
      result.push(`${name}="${safe.replace(/"/g, "&quot;")}"`)
    }
  }
  return result.length ? " " + result.join(" ") : ""
}

/**
 * Sanitise an HTML string for safe storage and rendering.
 *
 * - Strips script / style / iframe / object / embed elements (and their contents)
 * - Strips unknown tags (keeps inner text)
 * - Strips dangerous attributes and javascript: URLs
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== "string") return ""

  // Remove dangerous full-content tags (including everything between open/close)
  const stripWithContent = ["script", "style", "iframe", "object", "embed", "noscript", "template"]
  let result = html
  for (const tag of stripWithContent) {
    result = result.replace(new RegExp(`<${tag}[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi"), "")
    result = result.replace(new RegExp(`<${tag}[^>]*/?>`, "gi"), "")
  }

  // Process remaining tags
  result = result.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (match, slash, tagName, attrs) => {
    const tag = tagName.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) {
      // Unknown tag — strip the tag but keep inner text (handled by returning "")
      return ""
    }
    if (slash) {
      // Closing tag — no attributes to sanitise
      return `</${tag}>`
    }
    // Self-closing check
    const selfClose = attrs.trimEnd().endsWith("/") ? " /" : ""
    const cleanAttrs = sanitizeAttrs(tag, attrs.replace(/\/$/, ""))
    return `<${tag}${cleanAttrs}${selfClose}>`
  })

  return result
}

/**
 * Sanitise a single plain-text field (strips all HTML).
 */
export function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim()
}
