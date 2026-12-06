// Page builder blocks: what each block is called, which settings it has and its starting values.
// Shared by the website (src/blocks/render.jsx draws them) and the CMS (its settings panel is built
// from `fields`). Field types: text, textarea, richtext, image, link, select, number, toggle, list, cause.

export const uid = () => Math.random().toString(36).slice(2, 10);
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));

const BTN_STYLES = [
  { value: "primary", label: "Blue" },
  { value: "outline", label: "Outline" },
  { value: "light", label: "White (on dark)" },
  { value: "outline-light", label: "Outline (on dark)" },
  { value: "ghost", label: "Text only" },
];

const TITLE_HELP = "Wrap words in *asterisks* to show them in the italic accent style.";
export const HEAD_FIELDS = [
  { key: "eyebrow", label: "Small heading", type: "text" },
  { key: "title", label: "Title", type: "text", help: TITLE_HELP },
  { key: "text", label: "Introduction", type: "textarea" },
];
const BUTTON = { key: "button", label: "Button below", type: "group", fields: [
  { key: "label", label: "Button text", type: "text" },
  { key: "to", label: "Link", type: "link" },
] };
export const BUTTON_FIELDS = [
  { key: "label", label: "Text", type: "text" },
  { key: "to", label: "Link", type: "link" },
  { key: "style", label: "Style", type: "select", options: BTN_STYLES },
];
const BUTTONS = { key: "buttons", label: "Buttons", type: "list", itemLabel: (b) => b.label, fields: BUTTON_FIELDS, newItem: { label: "Donate now", to: "/donate", style: "primary" } };

/** Section settings every block has (the "Style" tab). */
export const STYLE_FIELDS = [
  { key: "bg", label: "Background", type: "select", options: [
    { value: "none", label: "White" }, { value: "soft", label: "Light blue" }, { value: "deep", label: "Deep blue" }, { value: "image", label: "Photo (darkened)" },
  ] },
  { key: "bgImage", label: "Background photo", type: "image", when: (s) => s.bg === "image" },
  { key: "pad", label: "Space above and below", type: "select", options: [
    { value: "md", label: "Normal" }, { value: "sm", label: "Small" }, { value: "lg", label: "Large" }, { value: "none", label: "None" },
  ] },
  { key: "width", label: "Content width", type: "select", options: [
    { value: "normal", label: "Normal" }, { value: "narrow", label: "Narrow (reading)" }, { value: "wide", label: "Wide" }, { value: "full", label: "Full width" },
  ] },
  { key: "hide", label: "Show on", type: "select", options: [
    { value: "none", label: "All devices" }, { value: "mobile", label: "Hide on phones" }, { value: "desktop", label: "Hide on computers" },
  ] },
  { key: "anchor", label: "Anchor name (for links like /about#impact)", type: "text" },
  { key: "animate", label: "Fade in while scrolling", type: "toggle" },
];
export const STYLE_DEFAULTS = { bg: "none", pad: "md", width: "normal", hide: "none", anchor: "", animate: true };

export const MODULES = [
  { value: "programs", label: "Programmes list" },
  { value: "appeals", label: "Appeals list and banner" },
  { value: "events", label: "Events list" },
  { value: "gallery", label: "Photo gallery" },
  { value: "blog", label: "Latest activity (blog) with categories and search" },
  { value: "volunteer", label: "Volunteer form and roles" },
  { value: "contact", label: "Contact form, details and FAQs" },
  { value: "donate", label: "Donation form, causes and bank accounts" },
  { value: "zakat", label: "Zakat calculator" },
];

export const BLOCK_GROUPS = [
  { id: "basic", label: "Basic" },
  { id: "layout", label: "Layout" },
  { id: "site", label: "Website sections" },
  { id: "module", label: "Page tools" },
];

export const BLOCKS = {
  // ------------------------------------------------------------------ Basic
  heading: {
    label: "Heading", group: "basic", icon: "H",
    fields: [...HEAD_FIELDS, { key: "align", label: "Alignment", type: "select", options: [{ value: "center", label: "Centre" }, { value: "left", label: "Left" }] }],
    defaults: { eyebrow: "Section", title: "A new *heading*", text: "", align: "center" },
    style: { pad: "sm" },
  },
  text: {
    label: "Text", group: "basic", icon: "¶",
    fields: [{ key: "html", label: "Text", type: "richtext" }, { key: "align", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Centre" }] }],
    defaults: { html: "<p>Write your text here. Use the toolbar for <strong>bold</strong>, lists and links.</p>", align: "left" },
    style: { width: "narrow", pad: "sm" },
  },
  image: {
    label: "Image", group: "basic", icon: "▣",
    fields: [
      { key: "src", label: "Photo", type: "image" },
      { key: "alt", label: "Description (for screen readers)", type: "text" },
      { key: "caption", label: "Caption", type: "text" },
      { key: "to", label: "Link (optional)", type: "link" },
      { key: "ratio", label: "Shape", type: "select", options: [{ value: "auto", label: "Original" }, { value: "wide", label: "Wide (16:9)" }, { value: "photo", label: "Photo (4:3)" }, { value: "square", label: "Square" }] },
    ],
    defaults: { src: "/images/work/education/g2.jpg", alt: "", caption: "", to: "", ratio: "auto" },
    style: { pad: "sm" },
  },
  buttons: {
    label: "Buttons", group: "basic", icon: "⬚",
    fields: [BUTTONS, { key: "align", label: "Alignment", type: "select", options: [{ value: "center", label: "Centre" }, { value: "left", label: "Left" }] }],
    defaults: { buttons: [{ label: "Donate now", to: "/donate", style: "primary" }], align: "center" },
    style: { pad: "sm" },
  },
  quote: {
    label: "Quote", group: "basic", icon: "❝",
    fields: [{ key: "text", label: "Quote", type: "textarea" }, { key: "source", label: "Source", type: "text" }],
    defaults: { text: "Charity does not in any way decrease wealth.", source: "Sahih Muslim" },
    style: { width: "narrow", pad: "sm" },
  },
  checklist: {
    label: "Tick list", group: "basic", icon: "✓",
    fields: [{ key: "items", label: "Points", type: "list", itemLabel: (i) => i.title, fields: [{ key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "textarea" }], newItem: { title: "A new point", text: "" } }],
    defaults: { items: [{ title: "Transparent", text: "Independent audits and published reporting." }] },
    style: { width: "narrow", pad: "sm" },
  },
  video: {
    label: "Video", group: "basic", icon: "▶",
    fields: [
      { key: "url", label: "YouTube or Vimeo address", type: "text", help: "The video loads only when a visitor presses play." },
      { key: "title", label: "Title", type: "text" },
      { key: "poster", label: "Cover photo (optional)", type: "image" },
    ],
    defaults: { url: "", title: "Watch the video", poster: "" },
    style: { width: "narrow", pad: "sm" },
  },
  spacer: {
    label: "Spacer", group: "basic", icon: "↕",
    fields: [{ key: "size", label: "Height", type: "select", options: [{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }] }],
    defaults: { size: "md" },
    style: { pad: "none" },
  },
  divider: { label: "Divider", group: "basic", icon: "—", fields: [], defaults: {}, style: { pad: "sm" } },

  // ------------------------------------------------------------------ Layout
  columns: {
    label: "Columns", group: "layout", icon: "▥",
    fields: [
      { key: "count", label: "Columns", type: "select", options: [{ value: 2, label: "2" }, { value: 3, label: "3" }, { value: 4, label: "4" }] },
      { key: "valign", label: "Line up", type: "select", options: [{ value: "start", label: "Top" }, { value: "center", label: "Middle" }] },
    ],
    defaults: { count: 2, valign: "start", cols: [{ blocks: [] }, { blocks: [] }] },
    style: {},
  },
  "page-hero": {
    label: "Page banner", group: "layout", icon: "▀", bare: true,
    fields: [
      { key: "title", label: "Title", type: "text", help: TITLE_HELP },
      { key: "text", label: "Text", type: "textarea" },
      { key: "image", label: "Photo", type: "image" },
      { key: "crumb", label: "Breadcrumb name", type: "text", help: "Shown as Home / name. Leave empty to hide." },
      BUTTONS,
    ],
    defaults: { title: "Page title", text: "", image: "/images/work/community-services/g2.jpg", crumb: "", buttons: [] },
  },
  cta: {
    label: "Call to action", group: "layout", icon: "★",
    fields: [{ key: "title", label: "Title", type: "text", help: TITLE_HELP }, { key: "text", label: "Text", type: "textarea" }, { key: "image", label: "Photo (optional)", type: "image" }, BUTTONS],
    defaults: { title: "Your generosity is someone's *lifeline.*", text: "Every gift reaches a woman or child who needs it most.", image: "", buttons: [{ label: "Donate now", to: "/donate", style: "light" }] },
  },
  "media-text": {
    label: "Photo and text", group: "layout", icon: "◧",
    fields: [
      { key: "image", label: "Photo", type: "image" },
      { key: "reverse", label: "Photo on the right", type: "toggle" },
      ...HEAD_FIELDS.slice(0, 2),
      { key: "html", label: "Text", type: "richtext" },
      { key: "list", label: "Tick list", type: "list", itemLabel: (i) => i.title, fields: [{ key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "textarea" }], newItem: { title: "A new point", text: "" } },
      BUTTONS,
    ],
    defaults: { image: "/images/photos/aghosh-college.jpg", reverse: false, eyebrow: "Who We Are", title: "A heading with an *accent*", html: "<p>Tell the story here.</p>", list: [], buttons: [] },
  },
  cards: {
    label: "Cards", group: "layout", icon: "▦",
    fields: [
      ...HEAD_FIELDS,
      { key: "columns", label: "Cards per row", type: "select", options: [{ value: 2, label: "2" }, { value: 3, label: "3" }, { value: 4, label: "4" }] },
      { key: "items", label: "Cards", type: "list", itemLabel: (i) => i.title, fields: [
        { key: "image", label: "Photo", type: "image" }, { key: "title", label: "Title", type: "text" }, { key: "text", label: "Text", type: "textarea" },
        { key: "to", label: "Link", type: "link" }, { key: "linkLabel", label: "Link text", type: "text" },
      ], newItem: { image: "/images/work/wash/g1.jpg", title: "Card title", text: "", to: "", linkLabel: "Learn more" } },
    ],
    defaults: { eyebrow: "", title: "", text: "", columns: 3, items: [
      { image: "/images/work/education/g2.jpg", title: "Education", text: "Schools and scholarships for girls.", to: "/programs/education", linkLabel: "Learn more" },
      { image: "/images/work/wash/handpump.jpg", title: "Clean water", text: "Hand pumps and wells for villages.", to: "/programs/wash", linkLabel: "Learn more" },
      { image: "/images/work/health-services/camps.jpg", title: "Health", text: "Clinics and medical camps.", to: "/programs/health-services", linkLabel: "Learn more" },
    ] },
  },
  stats: {
    label: "Numbers", group: "layout", icon: "#",
    fields: [...HEAD_FIELDS, { key: "items", label: "Numbers", type: "list", itemLabel: (i) => `${i.value} ${i.label}`, fields: [{ key: "value", label: "Number", type: "text" }, { key: "label", label: "Label", type: "text" }], newItem: { value: "100", label: "Families" } }],
    defaults: { eyebrow: "", title: "At a *glance*", text: "", items: [{ value: "1,102", label: "Volunteers" }, { value: "10", label: "Response centres" }, { value: "50", label: "Shelter homes" }] },
  },
  faq: {
    label: "Questions", group: "layout", icon: "?",
    fields: [
      ...HEAD_FIELDS,
      { key: "source", label: "Questions", type: "select", options: [{ value: "site", label: "The site's FAQs (Content → FAQs)" }, { value: "own", label: "Written here" }] },
      { key: "items", label: "Questions", type: "list", when: (p) => p.source === "own", itemLabel: (i) => i.q, fields: [{ key: "q", label: "Question", type: "text" }, { key: "a", label: "Answer", type: "textarea" }], newItem: { q: "A question?", a: "The answer." } },
    ],
    defaults: { eyebrow: "FAQs", title: "Common *questions*", text: "", source: "site", items: [] },
    style: { width: "narrow" },
  },
  photos: {
    label: "Photo grid", group: "layout", icon: "▤",
    fields: [
      ...HEAD_FIELDS,
      { key: "source", label: "Photos", type: "select", options: [{ value: "own", label: "Chosen here" }, { value: "gallery", label: "The gallery (Content → Gallery)" }, { value: "moments", label: "Home page moments" }] },
      { key: "images", label: "Photos", type: "list", when: (p) => p.source === "own", itemLabel: (i) => i.caption, fields: [{ key: "src", label: "Photo", type: "image" }, { key: "caption", label: "Caption", type: "text" }], newItem: { src: "/images/gallery/g2.jpg", caption: "" } },
      BUTTON,
    ],
    defaults: { eyebrow: "", title: "", text: "", source: "gallery", images: [], button: { label: "", to: "" } },
  },

  // ------------------------------------------------------------------ Website sections (filled from Content)
  "hero-slider": { label: "Hero slider and donate box", group: "site", icon: "◫", bare: true, note: "Slides are edited under Content → Hero slides.", fields: [], defaults: {} },
  ticker: { label: "Programme ticker", group: "site", icon: "≋", bare: true, note: "Shows every programme (Content → Programmes).", fields: [], defaults: {} },
  "impact-strip": {
    label: "Impact counters", group: "site", icon: "∑", note: "Numbers are edited under Content → Impact numbers.", fields: [], defaults: {},
    style: { bg: "deep", pad: "sm" },
  },
  "program-explorer": {
    label: "Programme explorer", group: "site", icon: "◎", note: "Shows Content → Programmes.",
    fields: [...HEAD_FIELDS, BUTTON],
    defaults: { eyebrow: "What We Do", title: "Relief, care and dignity for *women and families*", text: "", button: { label: "Explore all programmes →", to: "/programs" } },
  },
  reach: {
    label: "Reach figures", group: "site", icon: "◔", note: "Figures are edited under Content → Reach figures.",
    fields: HEAD_FIELDS, defaults: { eyebrow: "Our Reach", title: "Measured impact, *real lives*", text: "" }, style: { bg: "soft" },
  },
  "featured-causes": {
    label: "Featured causes", group: "site", icon: "♥", note: "Causes are edited under Content → Featured causes.",
    fields: [...HEAD_FIELDS, { key: "zakatButton", label: "Show the Zakat calculator button", type: "toggle" }, { key: "buttonLabel", label: "Card button text", type: "text" }],
    defaults: { eyebrow: "Featured Causes", title: "Give in the way that *moves you*", text: "", zakatButton: true, buttonLabel: "Donate now →" },
  },
  appeals: {
    label: "Appeals", group: "site", icon: "!", note: "Appeals are edited under Content → Appeals.",
    fields: [...HEAD_FIELDS, { key: "buttonLabel", label: "Button text", type: "text" }, { key: "limit", label: "How many (0 = all)", type: "number" }],
    defaults: { eyebrow: "Urgent Appeals", title: "Answer *the call*", text: "", buttonLabel: "Donate now", limit: 0 }, style: { bg: "soft" },
  },
  "get-involved": {
    label: "Get involved cards", group: "site", icon: "☺", note: "Cards are edited under Content → Get involved.",
    fields: HEAD_FIELDS, defaults: { eyebrow: "Get Involved", title: "Three ways to *stand with us*", text: "" },
  },
  "latest-news": {
    label: "Latest activity (blog)", group: "site", icon: "✎", note: "The newest posts from Blog. Write and publish them under Blog.",
    fields: [
      ...HEAD_FIELDS,
      { key: "limit", label: "How many", type: "number" },
      { key: "category", label: "Only this category (its address, e.g. relief; empty for all)", type: "text" },
      BUTTON,
    ],
    defaults: { eyebrow: "Latest Activity", title: "Stories from *the field*", text: "", limit: 3, category: "", button: { label: "See all activity →", to: "/latest-activity" } }, style: { bg: "soft" },
  },
  values: {
    label: "Our values", group: "site", icon: "◇", note: "Values are edited under Content → About.",
    fields: HEAD_FIELDS, defaults: { eyebrow: "What Guides Us", title: "Our *values*", text: "" },
  },
  timeline: {
    label: "Timeline", group: "site", icon: "⋮", note: "Years are edited under Content → About.",
    fields: HEAD_FIELDS, defaults: { eyebrow: "Our Journey", title: "Twenty-five years of *service*", text: "" }, style: { bg: "soft" },
  },
  "cause-grid": {
    label: "Donation causes", group: "site", icon: "₨", note: "Causes and prices are edited under Content → Donation causes.",
    fields: HEAD_FIELDS, defaults: { eyebrow: "Choose Where to Give", title: "All programmes and *appeals*", text: "" }, style: { bg: "soft" },
  },
  "donate-box": {
    label: "Quick donate box", group: "site", icon: "₨",
    fields: [...HEAD_FIELDS.slice(0, 2), { key: "cause", label: "Cause chosen at first", type: "cause" }],
    defaults: { eyebrow: "", title: "", cause: "" }, style: { width: "narrow" },
  },

  // ------------------------------------------------------------------ Page tools (the working parts of built-in pages)
  module: {
    label: "Page tool", group: "module", icon: "⚙",
    note: "Forms, calculators and lists that make a page work. Their wording comes from Content.",
    fields: [{ key: "name", label: "Tool", type: "select", options: MODULES }],
    defaults: { name: "contact" }, bare: true,
  },
};

/** A new block of `type` with its starting settings. */
export function newBlock(type) {
  const def = BLOCKS[type];
  const props = clone(def.defaults || {});
  if (type === "columns") props.cols = Array.from({ length: props.count }, () => ({ blocks: [] }));
  return { id: uid(), type, props, style: { ...STYLE_DEFAULTS, ...(def.style || {}) } };
}

/** Copy of a block (and anything inside it) with fresh ids. */
export function copyBlock(b) {
  const c = clone(b);
  const renew = (x) => {
    x.id = uid();
    for (const col of x.props?.cols || []) for (const inner of col.blocks || []) renew(inner);
  };
  renew(c);
  return c;
}
