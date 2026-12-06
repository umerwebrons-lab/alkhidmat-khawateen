// Links typed into the CMS can point inside the site ("/donate") or elsewhere ("https://...", "tel:...").

export const isExternal = (to = "") => /^(https?:|mailto:|tel:|\/\/)/i.test(String(to)) || /^\/(api|uploads)\//.test(String(to));

/** Never let a stored link run script. */
export const safeHref = (u = "") => {
  const s = String(u ?? "").trim();
  return /^(javascript|data|vbscript|file):/i.test(s.replace(/[\x00-\x20]/g, "")) ? "#" : s;
};

const RICH_TAGS = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "A", "UL", "OL", "LI", "H2", "H3", "H4", "BLOCKQUOTE", "SPAN", "SUB", "SUP", "HR", "SMALL", "MARK"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "TEXTAREA", "SELECT", "BUTTON", "SVG", "MATH", "TEMPLATE", "LINK", "META", "BASE"]);

const MEDIA_TAGS = new Set(["IMG", "FIGURE", "FIGCAPTION"]);

/** Photos in blog posts: only from this site or https addresses (same rule as the server's safe_img_src). */
export const safeImgSrc = (u = "") => {
  const s = String(u || "").trim();
  return /^\/(?!\/)[^\s"'<>]*$/.test(s) || /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
};

/**
 * Same rules as the server's sanitize_html: simple formatting only (drafts in the editor preview pass through
 * here too). { media: true } also keeps photos with captions, as blog posts allow.
 */
export function cleanHtml(html = "", { media = false } = {}) {
  if (typeof DOMParser === "undefined") return String(html || "");
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const root = doc.body.firstChild;
  const allowed = (tag) => RICH_TAGS.has(tag) || (media && MEDIA_TAGS.has(tag));
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 8) { child.remove(); continue; }
      if (child.nodeType !== 1) continue;
      if (DROP.has(child.tagName)) { child.remove(); continue; }
      // Browsers make each new line a <div> while typing: keep it as a paragraph, or the lines run together
      // (a paragraph holding a list or heading, which the editor can make, is unwrapped: <p><ul> is not valid)
      if (child.tagName === "DIV" || child.tagName === "P") {
        const hasBlocks = [...child.children].some((c) => /^(P|DIV|UL|OL|H2|H3|H4|BLOCKQUOTE|FIGURE|HR)$/.test(c.tagName));
        if (hasBlocks) {
          walk(child);
          child.replaceWith(...child.childNodes);
          continue;
        }
        if (child.tagName === "DIV") {
          const p = doc.createElement("p");
          p.append(...child.childNodes);
          child.replaceWith(p);
          walk(p); // a new element: no attributes to strip
          continue;
        }
      }
      walk(child);
      if (child.tagName === "P" && !child.childNodes.length) { child.remove(); continue; }
      if (!allowed(child.tagName)) { child.replaceWith(...child.childNodes); continue; }
      if (child.tagName === "IMG") {
        const src = safeImgSrc(child.getAttribute("src"));
        const alt = (child.getAttribute("alt") || "").slice(0, 200);
        if (!src) { child.remove(); continue; }
        for (const a of [...child.attributes]) child.removeAttribute(a.name);
        child.setAttribute("src", src);
        child.setAttribute("alt", alt);
        child.setAttribute("loading", "lazy");
        continue;
      }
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
