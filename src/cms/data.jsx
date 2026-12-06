// What the CMS knows about the site: every content section (saved version or the built-in wording) and
// the list of pages. Loaded once after sign-in and kept up to date as things are saved.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { builtInContent } from "../data/live.js";
import { CORE_PAGES } from "../blocks/defaults.js";
import { get } from "./api.js";

const BUILT_IN = builtInContent();
const DataContext = createContext(null);

export function CmsDataProvider({ children }) {
  const [saved, setSaved] = useState(null); // { key: { data, version, updatedAt, updatedBy } }
  const [pages, setPages] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([get("content.get"), get("pages.list")]);
      setSaved(c.content && !Array.isArray(c.content) ? c.content : {});
      setPages(p.pages || []);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const reloadPages = useCallback(async () => {
    const p = await get("pages.list");
    setPages(p.pages || []);
  }, []);

  const value = useMemo(() => {
    const s = saved || {};
    /** The section as the site shows it now. */
    const current = (key) => (s[key] ? s[key].data : BUILT_IN[key]);
    const content = {};
    for (const key of Object.keys(BUILT_IN)) content[key] = current(key);
    // Suggestions for link fields: every page, programme and cause
    const links = [
      ...CORE_PAGES.map((p) => ({ to: p.path, label: p.title })),
      ...pages.filter((p) => p.kind === "custom").map((p) => ({ to: `/${p.slug}`, label: `${p.title} (page)` })),
      ...(content.programs || []).map((p) => ({ to: `/programs/${p.slug}`, label: `${p.title} (programme)` })),
      ...(content.donateCauses || []).map((c) => ({ to: `/donate?cause=${c.id}`, label: `Donate: ${c.name}` })),
      { to: "/donate#bank-accounts", label: "Bank accounts" },
      { to: "/contact#faqs", label: "FAQs" },
      { to: "/login", label: "Donor log in" },
      { to: "/register", label: "Donor registration" },
    ];
    return {
      ready: saved !== null,
      error,
      reload,
      saved: s,
      builtIn: BUILT_IN,
      current,
      content,
      info: (key) => s[key] || null,
      setSection: (key, entry) => setSaved((old) => {
        const next = { ...(old || {}) };
        if (entry) next[key] = entry;
        else delete next[key];
        return next;
      }),
      pages,
      reloadPages,
      links,
      causes: (content.donateCauses || []).map((c) => ({ value: c.id, label: c.name })),
    };
  }, [saved, pages, error, reload, reloadPages]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useCmsData = () => useContext(DataContext);
