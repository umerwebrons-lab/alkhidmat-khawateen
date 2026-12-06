// Pages drawn from page-builder blocks: the built-in pages (their CMS version if one is published, otherwise
// the layout in src/blocks/defaults.js), new pages made in the CMS, and the CMS's live preview.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import BlockPage, { EditContext } from "../blocks/render.jsx";
import { defaultDoc } from "../blocks/defaults.js";
import { cmsPage, inPreviewFrame } from "../lib/siteContent.js";
import { site } from "../data/content.js";
import NotFound from "./NotFound.jsx";

const TITLE_SUFFIX = " — Alkhidmat Khawateen";

function useSeo(page) {
  useEffect(() => {
    if (!page) return;
    const seo = page.seo && !Array.isArray(page.seo) ? page.seo : {};
    if (seo.title) document.title = seo.title.includes("Alkhidmat") ? seo.title : seo.title + TITLE_SUFFIX;
    const meta = document.querySelector('meta[name="description"]');
    const before = meta?.getAttribute("content");
    if (meta && seo.description) meta.setAttribute("content", seo.description);
    return () => {
      if (meta && before != null) meta.setAttribute("content", before);
    };
  }, [page]);
}

const usable = (doc) => doc && Array.isArray(doc.blocks);

export function CorePage({ slug }) {
  const page = cmsPage(slug);
  useSeo(page);
  return <BlockPage doc={usable(page?.doc) ? page.doc : defaultDoc(slug)} />;
}

export function CustomPage() {
  const { slug } = useParams();
  const page = cmsPage(slug);
  useSeo(page);
  useEffect(() => {
    if (page?.title && !page.seo?.title) document.title = page.title + TITLE_SUFFIX;
  }, [page]);
  if (!page || page.kind === "core" || !usable(page.doc)) return <NotFound />;
  return <BlockPage doc={page.doc} />;
}

// --- CMS preview ------------------------------------------------------------------------------------
// Kept outside the component so a content refresh (which remounts the app) does not lose the layout.
let lastDoc = null;
let lastSelected = null;

export function PreviewPage() {
  const [doc, setDoc] = useState(lastDoc);
  const [selected, setSelected] = useState(lastSelected);
  const framed = inPreviewFrame();

  useEffect(() => {
    if (!framed) return;
    const origin = window.location.origin;
    const onMessage = (e) => {
      if (e.origin !== origin || e.source !== window.parent) return;
      const m = e.data || {};
      if (m.type === "akt:doc") {
        lastDoc = m.doc;
        setDoc(m.doc);
      }
      if (m.type === "akt:doc" || m.type === "akt:select") {
        lastSelected = m.selected ?? null;
        setSelected(lastSelected);
        if (m.scroll && lastSelected) {
          requestAnimationFrame(() =>
            document.querySelector(`[data-bid="${CSS.escape(lastSelected)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" })
          );
        }
      }
    };
    // Links in the header and footer would leave the preview: keep the frame on the page being edited
    const stay = (e) => {
      const a = e.target.closest?.("a[href]");
      if (a && !e.target.closest("[data-bid]")) e.preventDefault();
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", stay, true);
    window.parent.postMessage({ type: "akt:preview-ready" }, origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", stay, true);
    };
  }, [framed]);

  if (!framed) return <NotFound />;
  const edit = {
    selected,
    select: (id) => {
      lastSelected = id;
      setSelected(id);
      window.parent.postMessage({ type: "akt:select", id }, window.location.origin);
    },
  };
  return (
    <EditContext.Provider value={edit}>
      {doc?.blocks?.length ? (
        <BlockPage doc={doc} />
      ) : (
        <section className="section">
          <div className="container center muted">
            <h1 className="sr-only">{site.name}</h1>
            <p>{doc ? "This page is empty. Add a block from the panel on the left." : "Loading the preview…"}</p>
          </div>
        </section>
      )}
    </EditContext.Provider>
  );
}
