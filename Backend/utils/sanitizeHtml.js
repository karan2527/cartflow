const sanitize = require("sanitize-html");

// Rich text (product and blog descriptions) is written in the admin panel with
// react-quill and later rendered as HTML on the storefront. Without cleaning,
// anyone who can save a description (or a stolen admin token) could store
// <script> or <img onerror=...> that runs in every visitor's browser (stored XSS).
// Only the formatting tags Quill produces are kept; scripts, event handlers and
// javascript: links are removed.
const OPTIONS = {
  allowedTags: [
    "p", "br", "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup",
    "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "code",
    "ol", "ul", "li", "a", "span", "img",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt"],
    "*": ["class"],
  },
  allowedClasses: { "*": ["ql-*"] }, // Quill's alignment/indent classes only
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https", "data"] }, // Quill embeds images as data: URLs
  transformTags: {
    a: sanitize.simpleTransform("a", { rel: "noopener noreferrer" }),
  },
};

const sanitizeRichText = (html) => (typeof html === "string" ? sanitize(html, OPTIONS) : html);

module.exports = { sanitizeRichText };
