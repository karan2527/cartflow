import DOMPurify from "dompurify";

// Product and blog descriptions are rich text (HTML) written in the admin panel.
// Rendering stored HTML as-is would run any <script> or onerror=... it contains
// in every visitor's browser (stored XSS), with access to the login token in
// localStorage. The backend already cleans descriptions when they are saved;
// this is the second layer, for older data and in case the backend is bypassed.
const ALLOWED_TAGS = [
  "p", "br", "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup",
  "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "code",
  "ol", "ul", "li", "a", "span", "img",
];
const ALLOWED_ATTR = ["href", "target", "rel", "src", "alt", "class"];

// Safe HTML for dangerouslySetInnerHTML.
export const toSafeHtml = (html) =>
  DOMPurify.sanitize(html || "", { ALLOWED_TAGS, ALLOWED_ATTR });

// Plain text (no tags at all), e.g. for short previews. Cutting raw HTML at a
// fixed length can break a tag in half; cutting text can't.
export const toPlainText = (html) => {
  const clean = DOMPurify.sanitize(html || "", { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  return new DOMParser().parseFromString(clean, "text/html").body.textContent || "";
};
