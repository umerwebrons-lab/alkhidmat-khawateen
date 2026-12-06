// Every editable section of the website's content, with the form used to edit it.
// `key` matches an export of src/data/content.js; `preview` is the page shown beside the editor.

const BTN = [
  { key: "label", label: "Text", type: "text" },
  { key: "to", label: "Link", type: "link" },
];
const slugHelp = "Lower-case letters, numbers and hyphens. Used in the page address, so change it with care.";
const slugOk = (s) => /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/.test(String(s || ""));
const unique = (list, key, what) => {
  const seen = new Set();
  for (const item of list) {
    const v = item?.[key];
    if (!slugOk(v)) return `"${v || "(empty)"}" is not a valid ${what} address. ${slugHelp}`;
    if (seen.has(v)) return `Two ${what}s use the address "${v}". Each needs its own.`;
    seen.add(v);
  }
  return "";
};

export const SECTION_GROUPS = ["Site", "Home page", "Giving", "Programmes and appeals", "News and media", "About"];

export const SECTIONS = [
  // -------------------------------------------------------------------------------- Site
  {
    key: "site", group: "Site", title: "Organisation details", preview: "/contact",
    text: "Name, helpline, email and address used across the site (header, footer, contact page, receipts).",
    kind: "object",
    fields: [
      { key: "name", label: "Short name", type: "text" },
      { key: "fullName", label: "Full legal name", type: "text" },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "description", label: "One-line description", type: "textarea", help: "Also the About page introduction." },
      { key: "phone", label: "Helpline (as shown)", type: "text" },
      { key: "phoneHref", label: "Helpline link", type: "text", help: "tel: followed by the digits, e.g. tel:080077778" },
      { key: "email", label: "Email", type: "text" },
      { key: "address", label: "Address", type: "textarea" },
      { key: "founded", label: "Year founded", type: "number" },
    ],
  },
  {
    key: "navGroups", group: "Site", title: "Main menu (mega menu)", preview: "/",
    text: "The top menu. Items with columns open a large panel. A column can fill itself with every programme or appeal, so new ones appear without editing the menu.",
    kind: "list", addLabel: "Add menu item",
    itemLabel: (g) => g.label,
    newItem: { label: "New item", href: "/", mega: [] },
    fields: [
      { key: "label", label: "Menu text", type: "text" },
      { key: "href", label: "Link (for phones, and for items without a panel)", type: "link" },
      {
        key: "mega", label: "Panel columns", type: "list", addLabel: "Add column",
        help: "Leave empty for a plain link.",
        itemLabel: (c) => c.title + (c.auto ? ` (+ all ${c.auto === "programs" ? "programmes" : "appeals"})` : ""),
        newItem: { title: "New column", links: [] },
        fields: [
          { key: "title", label: "Column heading", type: "text" },
          { key: "auto", label: "Fill automatically with", type: "select", options: [
            { value: "", label: "Nothing (only the links below)" },
            { value: "programs", label: "Every programme" },
            { value: "appeals", label: "Every appeal" },
          ] },
          { key: "autoAfter", label: "Put the links below before the automatic ones", type: "toggle", when: (c) => !!c.auto },
          { key: "wide", label: "Two columns of links (for long lists)", type: "toggle" },
          {
            key: "links", label: "Links", type: "list", addLabel: "Add link", itemLabel: (l) => l.label,
            newItem: { label: "New link", to: "/", desc: "" },
            fields: [...BTN, { key: "desc", label: "Short description", type: "text" }, { key: "icon", label: "Icon (optional)", type: "image" }],
          },
        ],
      },
      { key: "feature", label: "Feature card in the panel (optional)", type: "group", fields: [
        { key: "title", label: "Title", type: "text" },
        { key: "text", label: "Text", type: "textarea" },
        { key: "image", label: "Photo", type: "image" },
        { key: "to", label: "Link", type: "link" },
      ] },
    ],
  },
  {
    key: "footer", group: "Site", title: "Footer", preview: "/",
    text: "The introduction under the logo and the link columns at the bottom of every page.",
    kind: "object",
    fields: [
      { key: "about", label: "Introduction", type: "textarea" },
      { key: "columns", label: "Link columns", type: "list", addLabel: "Add column", itemLabel: (c) => c.title, newItem: { title: "New column", links: [] }, fields: [
        { key: "title", label: "Heading", type: "text" },
        { key: "links", label: "Links", type: "list", addLabel: "Add link", itemLabel: (l) => l.label, newItem: { label: "New link", to: "/" }, fields: BTN },
      ] },
    ],
  },
  {
    key: "socials", group: "Site", title: "Social media", preview: "/",
    text: "Icons in the footer.", kind: "list", addLabel: "Add account",
    itemLabel: (s) => s.label, newItem: { label: "Facebook", short: "F", href: "https://" },
    fields: [
      { key: "label", label: "Network", type: "text" },
      { key: "short", label: "Icon", type: "select", options: [
        { value: "F", label: "Facebook" }, { value: "I", label: "Instagram" }, { value: "L", label: "LinkedIn" },
        { value: "Y", label: "YouTube" }, { value: "T", label: "TikTok" }, { value: "W", label: "WhatsApp" },
      ] },
      { key: "href", label: "Address", type: "link" },
    ],
  },

  // -------------------------------------------------------------------------------- Home page
  {
    key: "heroSlides", group: "Home page", title: "Hero slides", preview: "/",
    text: "Campaign artwork in the slider at the top of the home page. The wording is part of each picture, so describe it for screen readers.",
    kind: "list", addLabel: "Add slide", thumb: (s) => s.image, itemLabel: (s) => s.alt,
    newItem: { image: "", alt: "", to: "/donate" },
    fields: [
      { key: "image", label: "Artwork", type: "image", help: "Wide pictures (about 16:9) look best." },
      { key: "alt", label: "What the slide says", type: "textarea" },
      { key: "to", label: "Opens", type: "link" },
    ],
  },
  {
    key: "impactStrip", group: "Home page", title: "Impact counters", preview: "/",
    text: "The counting numbers under the slider.", kind: "list", addLabel: "Add counter",
    itemLabel: (s) => `${s.prefix || ""}${s.value}${s.suffix || ""} ${s.label}`, newItem: { value: 100, prefix: "", suffix: "+", label: "New figure" },
    fields: [
      { key: "value", label: "Number", type: "number", help: "Counts up from zero. Use decimals like 1.4 with suffix M+ for millions." },
      { key: "prefix", label: "Before the number", type: "text" },
      { key: "suffix", label: "After the number", type: "text" },
      { key: "label", label: "Label", type: "text" },
    ],
  },
  {
    key: "reachStats", group: "Home page", title: "Reach figures", preview: "/",
    text: "The photo tiles with figures (home and About pages).", kind: "list", addLabel: "Add figure",
    thumb: (s) => s.photo, itemLabel: (s) => `${s.value} ${s.label}`, newItem: { value: "0", label: "New figure", photo: "", to: "/programs" },
    fields: [
      { key: "value", label: "Figure", type: "text" },
      { key: "label", label: "Label", type: "text" },
      { key: "photo", label: "Photo", type: "image" },
      { key: "to", label: "Opens", type: "link" },
    ],
  },
  {
    key: "featuredCauses", group: "Home page", title: "Featured causes", preview: "/",
    text: "The three large picture cards (Zakat, Sadaqah …).", kind: "list", addLabel: "Add cause card",
    thumb: (c) => c.image, newItem: { slug: "new", title: "New cause", image: "", text: "", to: "/donate" },
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "text", label: "Text", type: "textarea" },
      { key: "image", label: "Photo", type: "image" },
      { key: "to", label: "Button opens", type: "link" },
    ],
  },
  {
    key: "getInvolved", group: "Home page", title: "Get involved cards", preview: "/",
    kind: "list", addLabel: "Add card", thumb: (g) => g.image,
    newItem: { title: "New card", image: "", text: "", cta: { label: "Learn more", to: "/" } },
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "text", label: "Text", type: "textarea" },
      { key: "image", label: "Photo", type: "image" },
      { key: "cta", label: "Link", type: "group", fields: BTN },
    ],
  },
  {
    key: "moments", group: "Home page", title: "Moments photo wall", preview: "/",
    kind: "list", addLabel: "Add photo", thumb: (m) => m.src, itemLabel: (m) => m.caption, newItem: { src: "", caption: "" },
    fields: [{ key: "src", label: "Photo", type: "image" }, { key: "caption", label: "Caption", type: "text" }],
  },

  // -------------------------------------------------------------------------------- Giving
  {
    key: "donateCauses", group: "Giving", title: "Donation causes and prices", preview: "/donate",
    text: "Everything a donor can give to, with its packages and prices. These drive the donation form, the quick donate box and the programme pages. Prices with a name show as packages; prices without one are suggested amounts.",
    kind: "list", addLabel: "Add cause", thumb: (c) => c.image, itemLabel: (c) => `${c.name} · ${(c.options || []).length} amounts`,
    newItem: { id: "new-cause", group: "Programmes", name: "New cause", blurb: "", image: "", page: "", options: [{ amount: 1000 }, { amount: 5000 }] },
    validate: (list) => {
      const bad = unique(list, "id", "cause");
      if (bad) return bad;
      for (const c of list) {
        if (!c.options?.length) return `${c.name} needs at least one amount.`;
        if (c.options.some((o) => !(Number(o.amount) >= 100))) return `Every amount for ${c.name} must be at least PKR 100.`;
      }
      return "";
    },
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "id", label: "Short id", type: "text", help: `Used in links like /donate?cause=zakat. ${slugHelp}` },
      { key: "group", label: "Shown under", type: "select", options: [
        { value: "Programmes", label: "Programmes" }, { value: "Appeals", label: "Appeals" }, { value: "Giving", label: "Giving (Zakat, Sadaqah …)" },
      ] },
      { key: "blurb", label: "Short description", type: "textarea" },
      { key: "image", label: "Photo", type: "image" },
      { key: "focus", label: "Keep this part of the photo in view", type: "select", options: [
        { value: "", label: "Centre" }, { value: "left", label: "Left" }, { value: "right", label: "Right" }, { value: "top", label: "Top" },
      ] },
      { key: "page", label: "\"Learn more\" page (optional)", type: "link" },
      {
        key: "options", label: "Amounts and packages (PKR)", type: "list", addLabel: "Add amount",
        itemLabel: (o) => `PKR ${Number(o.amount || 0).toLocaleString()}${o.label ? ` · ${o.label}` : ""}`,
        newItem: { amount: 1000, label: "" },
        help: "The first four distinct amounts are the quick choices in the donate box.",
        fields: [
          { key: "amount", label: "Amount (PKR)", type: "number", min: 100, step: 1 },
          { key: "label", label: "Package name (leave empty for a plain suggested amount)", type: "text" },
        ],
      },
    ],
  },
  {
    key: "bankDetails", group: "Giving", title: "Bank accounts", preview: "/donate#bank-accounts",
    text: "Accounts shown on the Donate page, grouped by city. Check every number twice: donors copy them.",
    kind: "list", addLabel: "Add account", itemLabel: (b) => `${b.city} · ${b.bank}`,
    newItem: { city: "Karachi", bank: "", title: "Alkhidmat Khawateen Trust Pakistan", account: "", iban: "", branch: "", swift: "" },
    validate: (list) => {
      for (const b of list) {
        const iban = String(b.iban || "").replace(/\s/g, "").toUpperCase();
        if (!/^PK\d{2}[A-Z]{4}\d{16}$/.test(iban)) return `The IBAN for ${b.bank || "an account"} (${b.city}) does not look right: Pakistani IBANs are PK, 2 digits, 4 letters and 16 digits.`;
        const n = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
        let r = 0;
        for (const d of n) r = (r * 10 + Number(d)) % 97;
        if (r !== 1) return `The IBAN for ${b.bank} (${b.city}) fails its check digits. Copy it again from the bank.`;
      }
      return "";
    },
    fields: [
      { key: "city", label: "City", type: "text" },
      { key: "bank", label: "Bank", type: "text" },
      { key: "title", label: "Account title", type: "text" },
      { key: "account", label: "Account number", type: "text" },
      { key: "iban", label: "IBAN", type: "text" },
      { key: "branch", label: "Branch", type: "text" },
      { key: "swift", label: "SWIFT", type: "text" },
      { key: "contact", label: "Contact (optional)", type: "text" },
    ],
  },
  {
    key: "bankNtn", group: "Giving", title: "NTN", preview: "/donate#bank-accounts", kind: "value",
    text: "National Tax Number printed under the bank accounts.", field: { key: "value", label: "NTN", type: "text" },
  },
  {
    key: "paymentMethods", group: "Giving", title: "Payment methods", preview: "/donate?cause=general",
    text: "Choices in the donation form.", kind: "list", addLabel: "Add method", itemLabel: (m) => m.label,
    newItem: { id: "bank", label: "Bank Transfer", note: "" },
    fields: [
      { key: "id", label: "Type", type: "select", options: [
        { value: "card", label: "Card" }, { value: "bank", label: "Bank transfer" }, { value: "jazzcash", label: "JazzCash" },
        { value: "easypaisa", label: "EasyPaisa" }, { value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" },
      ] },
      { key: "label", label: "Name shown", type: "text" },
      { key: "note", label: "Note", type: "text" },
    ],
  },

  // -------------------------------------------------------------------------------- Programmes and appeals
  {
    key: "programs", group: "Programmes and appeals", title: "Programmes", preview: "/programs",
    text: "Each programme has a card (Our Work, home page, menu) and its own page at /programs/<address>. To take donations for a new programme, also add a cause under Donation causes and prices and choose it here.",
    kind: "list", addLabel: "Add programme", thumb: (p) => p.photo, itemLabel: (p) => p.title,
    newItem: {
      slug: "new-programme", title: "New programme", causeId: "", icon: "/images/icons/community.svg", photo: "", beneficiaries: "", spend: "",
      summary: "", description: "",
      page: { banner: "", title: "", intro: [""], stats: [], servicesTitle: "What we do", services: [], gallery: [] },
    },
    validate: (list) => unique(list, "slug", "programme"),
    previewOf: (p) => (p?.slug ? `/programs/${p.slug}` : "/programs"),
    fields: [
      { key: "title", label: "Name", type: "text" },
      { key: "slug", label: "Address", type: "text", help: `The page is /programs/<address>. ${slugHelp}` },
      { key: "causeId", label: "Donations go to", type: "cause", emptyLabel: "A cause with the same id as the address" },
      { key: "summary", label: "Card summary", type: "textarea" },
      { key: "description", label: "Longer description", type: "textarea" },
      { key: "photo", label: "Card photo", type: "image" },
      { key: "icon", label: "Icon", type: "image" },
      { key: "beneficiaries", label: "Beneficiaries (2023–25)", type: "text" },
      { key: "spend", label: "Spend", type: "text", placeholder: "PKR 12.5 M+" },
      { key: "hideInMenu", label: "Hide from the menu", type: "toggle" },
      {
        key: "page", label: "Programme page", type: "group", fields: [
          { key: "title", label: "Page title (if different from the name)", type: "text" },
          { key: "banner", label: "Wide banner photo", type: "image" },
          { key: "intro", label: "Introduction paragraphs", type: "strings" },
          { key: "quote", label: "Quote (optional)", type: "group", fields: [{ key: "text", label: "Quote", type: "textarea" }, { key: "source", label: "Source", type: "text" }] },
          { key: "stats", label: "Highlights (\"At a glance\")", type: "list", addLabel: "Add highlight", itemLabel: (s) => `${s.value} ${s.label}`, newItem: { value: "", label: "" }, fields: [
            { key: "value", label: "Figure", type: "text" }, { key: "label", label: "Label", type: "text" },
          ] },
          { key: "servicesTitle", label: "Services heading", type: "text" },
          { key: "services", label: "Services", type: "list", addLabel: "Add service", thumb: (s) => s.image, newItem: { title: "", image: "", text: "" }, fields: [
            { key: "title", label: "Title", type: "text" }, { key: "image", label: "Photo", type: "image" }, { key: "text", label: "Text", type: "textarea" },
          ] },
          { key: "appeal", label: "Urgent need panel (optional)", type: "group", fields: [
            { key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "textarea" },
            { key: "image", label: "Photo", type: "image" }, { key: "cause", label: "Donations go to", type: "cause" },
          ] },
          { key: "story", label: "Story from the field (optional)", type: "group", fields: [
            { key: "name", label: "Name", type: "text" }, { key: "place", label: "Place", type: "text" }, { key: "text", label: "Story", type: "textarea", rows: 5 },
          ] },
          { key: "gallery", label: "Gallery", type: "list", addLabel: "Add photo", thumb: (g) => g.src, itemLabel: (g) => g.caption, newItem: { src: "", caption: "" }, fields: [
            { key: "src", label: "Photo", type: "image" }, { key: "caption", label: "Caption", type: "text" },
          ] },
          { key: "hadith", label: "Closing quote", type: "group", fields: [{ key: "text", label: "Text", type: "textarea" }, { key: "source", label: "Source", type: "text" }] },
        ],
      },
    ],
  },
  {
    key: "appeals", group: "Programmes and appeals", title: "Appeals", preview: "/appeals",
    text: "Urgent campaigns. Each appeal also appears in the Appeals menu. Choose which donation cause receives the money.",
    kind: "list", addLabel: "Add appeal", thumb: (a) => a.image, itemLabel: (a) => `${a.title} · ${a.raised || 0}%`,
    newItem: { slug: "new-appeal", causeId: "", title: "New appeal", image: "", text: "", raised: 0, goal: 100 },
    validate: (list) => unique(list, "slug", "appeal"),
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "slug", label: "Short id", type: "text", help: slugHelp },
      { key: "causeId", label: "Donations go to", type: "cause", emptyLabel: "A cause with the same id" },
      { key: "text", label: "Text", type: "textarea" },
      { key: "image", label: "Photo", type: "image" },
      { key: "raised", label: "Funded so far (%)", type: "number", min: 0, step: 1 },
      { key: "goal", label: "Goal (%)", type: "number", min: 1, step: 1, help: "Normally 100." },
      { key: "hideInMenu", label: "Hide from the menu", type: "toggle" },
    ],
  },

  // -------------------------------------------------------------------------------- News and media
  {
    key: "news", group: "News and media", title: "News", preview: "/news",
    text: "Newest first: the home page shows the first stories in this list.", kind: "list", addLabel: "Add story",
    thumb: (n) => n.image, newItem: { title: "New story", date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), category: "Relief", image: "", excerpt: "" },
    fields: [
      { key: "title", label: "Headline", type: "text" },
      { key: "date", label: "Date (as shown)", type: "text" },
      { key: "category", label: "Category", type: "text", help: "Stories with the same category are grouped by the filter buttons." },
      { key: "image", label: "Photo", type: "image" },
      { key: "excerpt", label: "Summary", type: "textarea" },
    ],
  },
  {
    key: "events", group: "News and media", title: "Events", preview: "/events", kind: "list", addLabel: "Add event",
    text: "An event with a date moves to Past by itself the day after.", thumb: (e) => e.image,
    newItem: { title: "New event", date: "Upcoming", when: "", isoDate: "", location: "", image: "", text: "" },
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "date", label: "Status", type: "select", options: [{ value: "Upcoming", label: "Upcoming" }, { value: "Past", label: "Past" }] },
      { key: "when", label: "When (as shown)", type: "text", placeholder: "April 20, 2026" },
      { key: "isoDate", label: "Date (YYYY-MM-DD, optional)", type: "text", placeholder: "2026-04-20" },
      { key: "location", label: "Place", type: "text" },
      { key: "image", label: "Photo", type: "image" },
      { key: "text", label: "Description", type: "textarea" },
    ],
  },
  {
    key: "gallery", group: "News and media", title: "Gallery", preview: "/gallery", kind: "list", addLabel: "Add photo",
    thumb: (g) => g.src, itemLabel: (g) => g.caption, newItem: { src: "", caption: "" },
    fields: [{ key: "src", label: "Photo", type: "image" }, { key: "caption", label: "Caption", type: "text" }],
  },

  // -------------------------------------------------------------------------------- About
  {
    key: "values", group: "About", title: "Our values", preview: "/about#values", kind: "list", addLabel: "Add value",
    newItem: { title: "New value", text: "" },
    fields: [{ key: "title", label: "Value", type: "text" }, { key: "text", label: "Text", type: "textarea" }],
  },
  {
    key: "timeline", group: "About", title: "Timeline", preview: "/about", kind: "list", addLabel: "Add year",
    itemLabel: (t) => `${t.year} · ${t.text}`, newItem: { year: String(new Date().getFullYear()), text: "" },
    fields: [{ key: "year", label: "Year", type: "text" }, { key: "text", label: "What happened", type: "textarea" }],
  },
  {
    key: "faqs", group: "About", title: "FAQs", preview: "/contact#faqs", kind: "list", addLabel: "Add question",
    itemLabel: (f) => f.q, newItem: { q: "New question?", a: "" },
    fields: [{ key: "q", label: "Question", type: "text" }, { key: "a", label: "Answer", type: "textarea" }],
  },
];

export const sectionByKey = (key) => SECTIONS.find((s) => s.key === key);
