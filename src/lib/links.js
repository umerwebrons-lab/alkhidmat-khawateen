// Links typed into the CMS can point inside the site ("/donate") or elsewhere ("https://...", "tel:...").

export const isExternal = (to = "") => /^(https?:|mailto:|tel:|\/\/)/i.test(String(to)) || /^\/(api|uploads)\//.test(String(to));

/** Never let a stored link run script. */
export const safeHref = (u = "") => {
  const s = String(u ?? "").trim();
  return /^(javascript|data|vbscript|file):/i.test(s.replace(/[\x00-\x20]/g, "")) ? "#" : s;
};

const RICH_TAGS = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "A", "UL", "OL", "LI", "H2", "H3", "H4", "BLOCKQUOTE", "SPAN", "SUB", "SUP", "HR", "SMALL", "MARK"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "TEXTAREA", "SELECT", "BUTTON", "SVG", "MATH", "TEMPLATE", "LINK", "META", "BASE"]);

/** Same rules as the server's sanitize_html: simple formatting only (drafts in the editor preview pass through here too). */
export function cleanHtml(html = "") {
  if (typeof DOMParser === "undefined") return String(html || "");
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const root = doc.body.firstChild;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 8) { child.remove(); continue; }
      if (child.nodeType !== 1) continue;
      if (DROP.has(child.tagName)) { child.remove(); continue; }
      walk(child);
      if (!RICH_TAGS.has(child.tagName)) { child.replaceWith(...child.childNodes); continue; }
      const href = child.tagName === "A" ? safeHref(child.getAttribute("href") || "") : null;
      const blank = child.getAttribute("target") === "_blank";
      for (const a of [...child.attributes]) child.removeAttribute(a.name);
      if (href && href !== "#") child.setAttribute("href", href);
      if (href && blank) { child.setAttribute("target", "_blank"); child.setAttribute("rel", "noopener noreferrer"); }
    }
  };
  walk(root);
  return root.innerHTML;
}
