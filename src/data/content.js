// Central content for Alkhidmat Khawateen. Figures are drawn from the
// organisation's published reporting (alkhidmatkhawateen.org) and the
// programme structure of Alkhidmat Foundation (alkhidmat.org).

export const site = {
  name: "Alkhidmat Khawateen",
  fullName: "Alkhidmat Khawateen Trust Pakistan",
  tagline: "Empowering Women · Uplifting Communities",
  phone: "0800-77778",
  phoneHref: "tel:080077778",
  email: "info@alkhidmatkhawateen.org",
  founded: 2000,
  address: "Alkhidmat Khawateen Trust Pakistan, Karachi, Sindh, Pakistan",
  description:
    "A women-led welfare organisation providing relief, healthcare, education and economic empowerment to women and families across Pakistan.",
};

export const socials = [
  { label: "Facebook", short: "F", href: "https://www.facebook.com/akktp" },
  { label: "Instagram", short: "I", href: "https://www.instagram.com/akktpak" },
  { label: "LinkedIn", short: "L", href: "https://www.linkedin.com/company/akktpak/" },
  { label: "YouTube", short: "Y", href: "https://www.youtube.com/@akktpak" },
  { label: "TikTok", short: "T", href: "https://www.tiktok.com/@akktpak" },
  { label: "WhatsApp", short: "W", href: "https://bit.ly/WhatsAppAKT" },
];

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/programs", label: "Programs" },
  { href: "/appeals", label: "Appeals" },
  { href: "/events", label: "Events" },
  { href: "/gallery", label: "Gallery" },
  { href: "/volunteer", label: "Volunteer" },
  { href: "/latest-activity", label: "Latest Activity" },
  { href: "/contact", label: "Contact" },
];

// Campaign artwork for the home slider, in the order supplied (slide-1 to slide-6).
// The wording is part of each image, so the alt text repeats it.
export const heroSlides = [
  { image: "/images/slider/slide-1.jpg", alt: "Gaza Winter Emergency 2026", to: "/donate?cause=palestine" },
  { image: "/images/slider/slide-2.jpg", alt: "Winter Appeal: PKR 8,000 per package. Donate now", to: "/donate?cause=winter&amount=8000" },
  { image: "/images/slider/slide-3.jpg", alt: "Support Gaza: let kindness reach the devastated families in Gaza", to: "/donate?cause=palestine" },
  { image: "/images/slider/slide-4.jpg", alt: "Your 2.5% can be 100% for someone. Give Zakat, support a family", to: "/donate?cause=zakat" },
  { image: "/images/slider/slide-5.jpg", alt: "Support an orphan in Aghosh Homes: PKR 20,000 per month or PKR 240,000 per year per student", to: "/donate?cause=orphan&amount=20000" },
  { image: "/images/slider/slide-6.jpg", alt: "Famine in Thar once again: affected families are waiting for attention", to: "/donate?cause=relief" },
];

export const impactStrip = [
  { value: 1.4, suffix: "M+", label: "People served" },
  { value: 1955.3, prefix: "PKR ", suffix: "M", label: "Total expenditure (2023–25)" },
  { value: 25, suffix: "+", label: "Years of service" },
  { value: 7, label: "Core programmes" },
];

// "By the numbers" band — figures from the organisation's reporting.
export const reachStats = [
  { icon: "/images/impact/lives.svg", value: "1.4M+", label: "People served", photo: "/images/work/community-services/g4.jpg", to: "/programs" },
  { icon: "/images/impact/hospitals.svg", value: "153,981", label: "Health beneficiaries", photo: "/images/work/health-services/camps.jpg", to: "/programs/health-services" },
  { icon: "/images/impact/water.svg", value: "21,201", label: "Clean-water beneficiaries", photo: "/images/work/wash/g2.jpg", to: "/programs/wash" },
  { icon: "/images/impact/schools.svg", value: "6,031", label: "Education beneficiaries", photo: "/images/work/education/g4.jpg", to: "/programs/education" },
  { icon: "/images/impact/loan.svg", value: "1,442", label: "Microfinance beneficiaries", photo: "/images/work/microfinance/g3.jpg", to: "/programs/microfinance" },
  { icon: "/images/impact/orphans.svg", value: "856", label: "Orphan care beneficiaries", photo: "/images/work/orphan-care/g4.jpg", to: "/programs/orphan-care" },
];

export const programs = [
  {
    slug: "disaster-management",
    causeId: "relief",
    title: "Disaster Management",
    icon: "/images/icons/disaster.svg",
    beneficiaries: "14,179",
    spend: "PKR 560.93 M+",
    photo: "/images/work/disaster-management/relief.jpg",
    poster: "/images/posters/disaster.jpg",
    summary:
      "Rapid relief and rehabilitation when floods, earthquakes and climate shocks displace vulnerable families.",
    description:
      "Our disaster management teams pre-position supplies and deploy within hours of an emergency, providing food, shelter, hygiene kits and cash assistance—then stay for the long recovery.",
  },
  {
    slug: "health-services",
    title: "Health Services",
    icon: "/images/icons/health.svg",
    beneficiaries: "153,981",
    spend: "PKR 129.93 M+",
    photo: "/images/work/health-services/camps.jpg",
    poster: "/images/posters/health.jpg",
    summary:
      "Mother-and-child clinics, mobile health units and maternal care for families who cannot afford private treatment.",
    description:
      "From antenatal checkups to malnutrition treatment, our health services put dignified, compassionate care within reach of the poorest women and their children.",
  },
  {
    slug: "education",
    title: "Education",
    icon: "/images/icons/education.svg",
    beneficiaries: "6,031",
    spend: "PKR 114.89 M+",
    photo: "/images/work/education/g2.jpg",
    poster: "/images/posters/education.jpg",
    summary:
      "Community schools and need-based scholarships so every girl can learn, grow and lead.",
    description:
      "We run schools and learning centres and fund scholarships, books and uniforms—while our adult literacy classes bring mothers into the cycle of education.",
  },
  {
    slug: "wash",
    title: "WASH Program",
    icon: "/images/icons/wash.svg",
    beneficiaries: "21,201",
    spend: "PKR 63.82 M+",
    photo: "/images/work/wash/handpump.jpg",
    poster: "/images/posters/wash.jpg",
    summary:
      "Clean water, sanitation and hygiene facilities that keep communities healthy.",
    description:
      "We install community pumps and build women-friendly wash facilities in schools and settlements, cutting waterborne disease and the long walks that keep girls out of class.",
  },
  {
    slug: "orphan-care",
    causeId: "orphan",
    title: "Orphan Care (Aghosh)",
    icon: "/images/icons/orphan.svg",
    beneficiaries: "856",
    spend: "PKR 685.14 M+",
    photo: "/images/work/orphan-care/g4.jpg",
    poster: "/images/posters/orphan-care.jpg",
    summary:
      "Safe homes, schooling and emotional care for orphaned and vulnerable girls.",
    description:
      "Our Aghosh homes provide shelter, education and love to girls who have lost everything—a promise of safety, dignity and a future.",
  },
  {
    slug: "microfinance",
    title: "Islamic Microfinance (Mawakhat)",
    icon: "/images/icons/microfinance.svg",
    beneficiaries: "1,442",
    spend: "PKR 12.51 M+",
    photo: "/images/work/microfinance/loan.jpg",
    poster: "/images/posters/microfinance.jpg",
    summary:
      "Interest-free loans that turn hard work into a sustainable livelihood.",
    description:
      "Through Mawakhat, we extend Qarz-e-Hasna (interest-free loans) to women entrepreneurs, freeing them from usury and building lasting independence.",
  },
  {
    slug: "community-services",
    title: "Community Services",
    icon: "/images/icons/community.svg",
    beneficiaries: "304,443",
    spend: "PKR 388.12 M+",
    photo: "/images/work/community-services/ramadan.jpg",
    poster: "/images/posters/community.jpg",
    summary:
      "Ramadan and winter packages, Qurbani, marriage boxes and wheelchairs for families in need.",
    description:
      "Our community services bring food in Ramadan, Qurbani meat, warm clothing, marriage essentials and wheelchairs to families who need them.",
  },
];

export const featuredCauses = [
  {
    slug: "zakat",
    title: "Give Zakat",
    image: "/images/work/community-services/g4.jpg",
    text: "Purify your wealth and lift a family out of poverty. Your Zakat is distributed to those who qualify, in full.",
    to: "/donate?cause=zakat",
  },
  {
    slug: "sadaqah",
    title: "Give Sadaqah",
    image: "/images/work/wash/pump.jpg",
    text: "\"Who is it that will lend to Allah a goodly loan so He may multiply it?\" — a voluntary gift that never diminishes.",
    to: "/donate?cause=sadaqah",
  },
  {
    slug: "microfinance",
    title: "Finance a Future",
    image: "/images/featured/cause-micro.jpg",
    text: "Fund an interest-free loan for a woman entrepreneur and watch a whole household rise.",
    to: "/donate?cause=microfinance",
  },
];

export const appeals = [
  {
    slug: "winter",
    title: "Winter Appeal",
    image: "/images/posters/winter.jpg",
    text: "Blankets, heaters and warm clothing for families who would otherwise face the Pakistani winter without them.",
    raised: 19,
    goal: 100,
  },
  {
    slug: "aghosh",
    causeId: "orphan",
    title: "Aghosh Homes",
    image: "/images/posters/aghosh.jpg",
    text: "Support safe homes, schooling and care for orphaned and vulnerable girls who deserve a loving future.",
    raised: 63,
    goal: 100,
  },
  {
    slug: "palestine",
    title: "Palestine Emergency",
    image: "/images/posters/gaza-winter.jpg",
    text: "Palestinian families are living through a humanitarian emergency. Our appeal gets your help to them.",
    raised: 81,
    goal: 100,
  },
];

// Causes power the donate widget / donate page. Amounts are in PKR.
// `options` are the giving packages. Named ones (label) are the client's own prices from
// alkhidmatkhawateen.org/causes-to-donate and its programme pages (read 2026-12-05); unnamed ones are
// suggested amounts. `presets` (the quick chips) is derived from options at the end of this list.
export const donateCauses = [
  {
    id: "general",
    group: "Giving",
    image: "/images/work/community-services/g2.jpg",
    name: "Where Most Needed",
    blurb: "Flexible support for our highest-priority work.",
    options: [{ amount: 1000 }, { amount: 5000 }, { amount: 10000 }, { amount: 25000 }],
  },
  {
    id: "winter",
    group: "Appeals",
    image: "/images/posters/winter.jpg",
    name: "Winter Appeal",
    blurb: "Winter Family Packs (warm clothing, blankets and essentials) for families facing the cold.",
    options: [
      { amount: 8000, label: "1 Winter Family Pack" },
      { amount: 16000, label: "2 Winter Family Packs" },
      { amount: 40000, label: "5 Winter Family Packs" },
      { amount: 80000, label: "10 Winter Family Packs" },
    ],
  },
  {
    id: "skills",
    group: "Programmes",
    image: "/images/posters/skills.jpg",
    page: "/programs/education",
    name: "Skill Development Center",
    blurb: "Fund vocational training and toolkits for women.",
    options: [{ amount: 5000 }, { amount: 15000 }, { amount: 30000 }, { amount: 50000 }],
  },
  {
    id: "relief",
    group: "Programmes",
    image: "/images/posters/disaster.jpg",
    page: "/programs/disaster-management",
    name: "Emergency Relief",
    blurb: "Pakistan Emergency Flood relief: food, shelter and cash for families hit by disaster.",
    options: [{ amount: 2000 }, { amount: 5000 }, { amount: 10000 }, { amount: 50000 }],
  },
  {
    id: "orphan",
    group: "Programmes",
    image: "/images/posters/orphan-care.jpg",
    page: "/programs/orphan-care",
    name: "Orphan Care (Aghosh)",
    blurb: "Safe homes, schooling and care for orphaned girls.",
    options: [
      { amount: 5500, label: "Family Support: a one-off gift for an orphan cared for in their own home" },
      { amount: 20000, label: "At Aghosh: one month of care for a child" },
      { amount: 60000, label: "At Aghosh: three months of care for a child" },
      { amount: 240000, label: "At Aghosh: a full year for a child" },
    ],
  },
  {
    id: "microfinance",
    group: "Programmes",
    image: "/images/posters/microfinance.jpg",
    page: "/programs/microfinance",
    name: "Islamic Microfinance",
    blurb: "An interest-free loan (Qarz-e-Hasna) for a woman entrepreneur.",
    options: [
      { amount: 12000, label: "A sewing machine" },
      { amount: 75000, label: "An interest-free loan (Qarz-e-Hasna)" },
      { amount: 150000, label: "Two interest-free loans" },
    ],
  },
  {
    id: "zakat",
    group: "Giving",
    image: "/images/posters/zakat-sadaqah.jpg",
    name: "Zakat",
    blurb: "Your obligatory charity, distributed in full to those who qualify.",
    options: [{ amount: 2500 }, { amount: 5000 }, { amount: 10000 }, { amount: 25000 }],
  },
  {
    id: "sadaqah",
    group: "Giving",
    image: "/images/posters/zakat-sadaqah.jpg",
    name: "Sadaqah",
    blurb: "A voluntary gift that never diminishes your wealth.",
    options: [{ amount: 1000 }, { amount: 5000 }, { amount: 10000 }, { amount: 20000, label: "Sadaqah goat" }],
  },
  {
    id: "palestine",
    group: "Appeals",
    image: "/images/posters/gaza-fund.jpg",
    name: "Palestine Emergency",
    blurb: "Emergency aid for our brothers and sisters in Palestine.",
    options: [{ amount: 2000 }, { amount: 5000 }, { amount: 10000 }, { amount: 25000 }],
  },
  {
    id: "health-services",
    group: "Programmes",
    image: "/images/posters/health.jpg",
    page: "/programs/health-services",
    name: "Health Services",
    blurb: "Mother-and-child clinics, mobile health units and maternal care.",
    options: [
      { amount: 3000, label: "Medical supplies" },
      { amount: 50000, label: "Metabolic disorder aid for a child" },
      { amount: 75000, label: "A medical camp" },
      { amount: 100000, label: "A clinic's monthly expenses" },
    ],
  },
  {
    id: "education",
    group: "Programmes",
    image: "/images/posters/education.jpg",
    page: "/programs/education",
    name: "Education",
    blurb: "Community schools and need-based scholarships for girls.",
    options: [
      { amount: 3000, label: "Child Protection Centres" },
      { amount: 3000, label: "Hifz & Nazra Quran" },
      { amount: 5000, label: "Educational kits" },
      { amount: 8000, label: "Alfalah scholarship" },
    ],
  },
  {
    id: "wash",
    group: "Programmes",
    image: "/images/posters/wash.jpg",
    page: "/programs/wash",
    name: "WASH Program",
    blurb: "Clean water, sanitation and hygiene facilities.",
    options: [
      { amount: 120000, label: "A community hand pump" },
      { amount: 220000, label: "A water well" },
      { amount: 800000, label: "A solar submersible pump" },
      { amount: 2500000, label: "A water filtration plant" },
    ],
  },
  {
    id: "community-services",
    group: "Programmes",
    image: "/images/posters/community.jpg",
    page: "/programs/community-services",
    name: "Community Services",
    blurb: "Food and winter packages, wedding support, Sadaqah and masjid rehabilitation.",
    options: [
      { amount: 10000, label: "A food package" },
      { amount: 10000, label: "A winter package" },
      { amount: 20000, label: "Sadaqah goat" },
      { amount: 25000, label: "A wedding package" },
      { amount: 2500000, label: "Masjid rehabilitation" },
    ],
  },
  {
    id: "metabolic",
    name: "Children with Metabolic Disorders",
    blurb: "Formula milk, medicines and doctor care for children who cannot digest ordinary food.",
    options: [{ amount: 10000 }, { amount: 25000 }, { amount: 50000, label: "Metabolic disorder aid for a child" }, { amount: 100000, label: "Aid for two children" }],
    group: "Appeals",
    image: "/images/work/health-services/metabolic.jpg",
    page: "/programs/health-services",
  },
];
// Quick-pick amounts for the hero box: the distinct option amounts (at most four).
export const withPresets = (list) => {
  for (const c of list) c.presets = [...new Set((c.options || []).map((o) => Number(o.amount)).filter((n) => n > 0))].slice(0, 4);
  return list;
};
withPresets(donateCauses);

export const causeGroups = ["Programmes", "Appeals", "Giving"];

export const paymentMethods = [
  { id: "card", label: "Debit / Credit Card", note: "Visa, Mastercard" },
  { id: "bank", label: "Bank Transfer", note: "Direct to our accounts" },
  { id: "jazzcash", label: "JazzCash", note: "Mobile account" },
  { id: "easypaisa", label: "EasyPaisa", note: "Mobile account" },
];

// Copied verbatim from alkhidmatkhawateen.org/causes-to-donate (read 2026-12-05), confirmed by the client
// 2026-12-06. Account titles are kept exactly as listed there (they differ slightly between banks).
// `npm test` checks every IBAN (mod-97) and that it contains its account number.
export let bankNtn = "4336457-8";
export const setBankNtn = (v) => (bankNtn = v);
export const bankDetails = [
  { city: "Karachi", bank: "Meezan Bank", title: "Al Khidmat Khawateen Trust Pakistan", account: "10270107921348", iban: "PK23MEZN0010270107921348", branch: "Block-J, North Nazimabad (1027), Karachi", swift: "MEZNPKKA" },
  { city: "Karachi", bank: "MCB Bank", title: "Al Khidmat Trust Khawateen Pakistan", account: "0133701010013602", iban: "PK74MUCB0133701010013602", branch: "Allama Iqbal Road (1337), Karachi", swift: "MUCBPKKA" },
  { city: "Karachi", bank: "MCB Islamic Bank", title: "Al Khidmat Khawateen Trust Pakistan", account: "0011000189710001", iban: "PK71MCIB0011000189710001", branch: "Shahrah-e-Faisal (001), Karachi", swift: "MCIBPKKI" },
  { city: "Karachi", bank: "Soneri Bank", title: "Al Khidmat Khawateen Trust Pakistan", account: "20010483795", iban: "PK70SONE0007020010483795", branch: "Zaibunnisa Street (0070), Karachi", swift: "SONEPKKA" },
  { city: "Karachi", bank: "National Bank of Pakistan", title: "Al Khidmat Khawateen Trust Pakistan", account: "3002768889", iban: "PK22NBPA2288003002768889", branch: "NBP Aitemaad, Gulistan-e-Johar (2288), Karachi", swift: "NBPAPKKA" },
  { city: "Islamabad", bank: "Meezan Bank", title: "Alkhidmat Khawateen Trust", account: "03330113607508", iban: "PK25MEZN0003330113607508", branch: "D12 Markaz Branch (0333), Islamabad", swift: "MEZNPKKA", contact: "0333-5132205 · 0335-3480032" },
  { city: "Lahore", bank: "MCB Bank", title: "Alkhidmat Trust Khawateen Pakistan", account: "0138801010016193", iban: "PK56MUCB0138801010016193", branch: "Z Block, Phase-3, DHA (1388), Lahore", swift: "MUCBPKKA", contact: "042 3592 4021-22 · WhatsApp 0317-8403770" },
  { city: "Faisalabad", bank: "MCB Islamic Bank", title: "Alkhidmat Khawateen Trust Pakistan", account: "0011000189710002", iban: "PK44MCIB0011000189710002", branch: "Shahrah-e-Faisal (001)", swift: "MCIBPKKI", contact: "041-8542926 · 0321-8655536" },
  { city: "Peshawar", bank: "MCB Bank", title: "Alkhidmat Khawateen Trust Pakistan", account: "0144801010007770", iban: "PK60MUCB0144801010007770", branch: "Phase-5, Hayatabad (1448), Peshawar", swift: "MUCBPKKA", contact: "091-3096086 · 0336-5957693" },
];

export const values = [
  { title: "Dignity First", text: "We serve with respect, protecting the privacy and dignity of every woman and family." },
  { title: "Transparency", text: "Every rupee is accounted for. Donors receive clear reporting on the impact they make possible." },
  { title: "Community Led", text: "Programmes are designed with local women, not for them—ensuring solutions that truly fit." },
  { title: "Sustainability", text: "We build skills and systems so communities thrive long after our first support ends." },
];

export const timeline = [
  { year: "2000", text: "Registered as a non-governmental welfare organisation in Pakistan." },
  { year: "2005", text: "First Skill Development Centers (SDCs) opened for underprivileged women." },
  { year: "2012", text: "Mawakhat interest-free microfinance launched for women entrepreneurs." },
  { year: "2020", text: "COVID-19 and flood relief delivered to millions of vulnerable households." },
  { year: "2025", text: "Over 1.4 million people served; PKR 1,955.3M spent across 2023–25." },
];

// Blog ("Latest Activity"). Posts are written and published in the CMS; until the first one is published the
// site shows these sample stories. Dates are UTC, as the server stores them.
export const postCategories = [
  { slug: "relief", name: "Relief", description: "" },
  { slug: "impact", name: "Impact", description: "" },
  { slug: "health", name: "Health", description: "" },
  { slug: "education", name: "Education", description: "" },
  { slug: "wash", name: "WASH", description: "" },
  { slug: "aghosh", name: "Aghosh", description: "" },
  { slug: "events", name: "Events", description: "" },
  { slug: "press-releases", name: "Press releases", description: "" },
];

const samplePost = (p) => ({
  coverAlt: "", tags: [], author: "Alkhidmat Khawateen", featured: false, readMinutes: 1, sample: true,
  ...p,
  categoryName: postCategories.find((c) => c.slug === p.category)?.name || "",
  body: `<p>${p.excerpt}</p>`,
});

export const posts = [
  samplePost({
    slug: "food-for-flood-hit-families-in-kasur",
    title: "Alkhidmat Delivers Food to 2,000 Flood-Hit Families in Kasur",
    date: "2025-10-02 06:00:00",
    category: "relief",
    cover: "/images/ref-news/n1.jpeg",
    excerpt: "Our teams distributed emergency rations and clean-water kits to families displaced by rising floods across Punjab.",
    featured: true,
  }),
  samplePost({
    slug: "rs-1-10-billion-on-flood-relief-and-rehabilitation",
    title: "Alkhidmat Spends Rs 1.10 Billion on Flood Relief and Rehabilitation",
    date: "2025-09-25 06:00:00",
    category: "impact",
    cover: "/images/ref-news/n2.jpg",
    excerpt: "A nationwide rehabilitation effort rebuilt homes, restored livelihoods and returned dignity to affected communities.",
  }),
  samplePost({
    slug: "world-water-day-preparing-for-the-most-vulnerable",
    title: "This World Water Day, We Prepare for the Most Vulnerable",
    date: "2025-03-21 06:00:00",
    category: "wash",
    cover: "/images/ref-news/n3.jpg",
    excerpt: "New submersible pumps and community filtration units are bringing safe drinking water to drought-hit settlements.",
  }),
  samplePost({
    slug: "world-orphans-day-partner-with-us",
    title: "World Orphans Day: Partner With Us to Change Lives",
    date: "2025-03-15 06:00:00",
    category: "aghosh",
    cover: "/images/ref-news/n4.jpeg",
    excerpt: "Join our Aghosh programme and give orphaned girls the safe home, schooling and love they deserve.",
  }),
];

export const events = [
  {
    title: "Inauguration of Alkhidmat Aghosh Homes for Girls",
    date: "Upcoming",
    when: "To be announced",
    location: "Karachi",
    image: "/images/events/event-2.jpg",
    text: "Witness hope in action as we open a new safe home for orphaned and vulnerable girls—an initiative for their welfare and empowerment.",
  },
  {
    title: "Mega Plantation Drive — Smog Free Pakistan",
    date: "Past",
    when: "July 22",
    location: "Expo Centre, Johar Town",
    image: "/images/events/event-1.webp",
    text: "Volunteers planted thousands of saplings in our phased campaign to clean the air and green our cities.",
  },
  {
    title: "Vocational Graduation — Batch 14",
    date: "Upcoming",
    when: "April 20, 2026",
    isoDate: "2026-04-20",
    location: "Lahore Community Center",
    image: "/images/gallery/g2.jpg",
    text: "Celebrating 180 women completing our flagship livelihood training and launching home enterprises.",
  },
];

export const gallery = [
  { src: "/images/ref-gallery/g1.jpg", caption: "Gaza winter emergency" },
  { src: "/images/ref-gallery/g2.jpg", caption: "Youth technology programme" },
  { src: "/images/ref-gallery/g3.jpg", caption: "Zakat distribution" },
  { src: "/images/ref-gallery/g4.jpg", caption: "Flood control room" },
  { src: "/images/ref-gallery/g5.jpg", caption: "Relief cargo" },
  { src: "/images/ref-gallery/g6.jpg", caption: "World Water Day" },
  { src: "/images/ref-gallery/g7.jpg", caption: "Orphan sponsorship" },
  { src: "/images/ref-gallery/g8.jpg", caption: "Plantation drive" },
  { src: "/images/appeals/ramadan.jpg", caption: "Daily giving" },
];

export const getInvolved = [
  {
    title: "Become a Volunteer",
    image: "/images/work/disaster-management/rehab.jpg",
    text: "Give a few hours a month at a relief drive, a clinic camp or behind a desk. Every pair of hands counts.",
    cta: { label: "Join Us", to: "/volunteer" },
  },
  {
    title: "Bank Transfer",
    image: "/images/work/microfinance/g1.jpg",
    text: "Transfer straight into our Meezan, MCB, MCB Islamic, Soneri or NBP accounts in five cities. Account numbers and IBANs are on the Donate page.",
    cta: { label: "View Bank List", to: "/donate" },
  },
  {
    title: "Doorstep Collection",
    image: "/images/work/community-services/g3.jpg",
    text: "Donate by cheque or bank draft—call our helpline and a representative will collect it from your door.",
    cta: { label: "Cash Pickup", to: "/contact" },
  },
];

export const faqs = [
  { q: "Can I pay online?", a: "Online payment is not connected yet. The donation form prepares a pledge summary you can email to us, or you can arrange doorstep collection." },
  { q: "How do I give Zakat?", a: "Use the Zakat Calculator to work out what is due, then choose Zakat as the cause in the donation form." },
  { q: "Can someone collect my donation?", a: "Yes. Call the helpline on 0800-77778 and a representative will collect a cheque or bank draft from your door." },
  { q: "How do I volunteer?", a: "Fill in the form on the Volunteer page and send us the prepared email." },
];

// ---------- Mega-menu navigation (desktop) ----------
// Grouped like alkhidmat.org: top-level sections opening rich dropdown panels.
export const navGroups = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  {
    label: "Our Work",
    href: "/programs",
    mega: [
      {
        title: "What we do",
        wide: true, // two columns of links so the panel stays short
        // "auto": the programmes fill this column (in this order; new ones are added at the end),
        // followed by the links below. Edited in the CMS under Navigation.
        auto: "programs",
        order: ["orphan-care", "education", "wash", "health-services", "community-services", "microfinance", "disaster-management"],
        links: [{ label: "All programmes", to: "/programs", desc: "See our work side by side" }],
      },
    ],
    feature: {
      title: "Give in the way that moves you",
      text: "Zakat, Sadaqah or a loan that lifts a family — give in seconds.",
      image: "/images/featured/cause-zakat.jpg",
      to: "/donate",
    },
  },
  {
    label: "Appeals",
    href: "/appeals",
    mega: [
      {
        title: "Urgent appeals",
        // The links below come first, then every appeal (added and edited in the CMS under Appeals).
        auto: "appeals",
        autoAfter: true,
        links: [{ label: "All Appeals", to: "/appeals", desc: "Every campaign that needs you now" }],
      },
    ],
    feature: {
      title: "Winter Appeal",
      text: "Blankets, heaters and warm clothing for families braving the cold.",
      image: "/images/appeals/winter.jpg",
      to: "/donate?cause=winter",
    },
  },
  {
    label: "Media",
    href: "/latest-activity",
    mega: [
      {
        title: "Stories & updates",
        links: [
          { label: "Latest Activity", to: "/latest-activity", desc: "Stories and updates from our teams" },
          { label: "Events", to: "/events", desc: "Ceremonies, drives and launches" },
          { label: "Photo Gallery", to: "/gallery", desc: "Moments from across the field" },
        ],
      },
      { title: "Latest activity", auto: "posts", limit: 4, links: [] },
    ],
    feature: {
      auto: "latest-post",
      title: "On the ground",
      text: "See how your generosity reaches families, village by village.",
      image: "/images/ref-gallery/g4.jpg",
      to: "/gallery",
    },
  },
  {
    label: "Get Involved",
    href: "/volunteer",
    mega: [
      {
        title: "Ways to give",
        links: [
          { label: "Donate Now", to: "/donate", desc: "Zakat, Sadaqah and every appeal" },
          { label: "Zakat Calculator", to: "/zakat", desc: "Work out what is due" },
          { label: "Bank Transfer", to: "/donate", desc: "Direct deposit to partner banks" },
          { label: "Doorstep Collection", to: "/contact", desc: "We collect cheques from your door" },
        ],
      },
      {
        title: "Give your time",
        links: [
          { label: "Become a Volunteer", to: "/volunteer", desc: "Join our field and campus teams" },
          { label: "Contact Us", to: "/contact", desc: "Helpline 0800-77778 · info@alkhidmatkhawateen.org" },
        ],
      },
    ],
  },
];

// Photo wall on the home page.
export const moments = [
  { src: "/images/work/education/g2.jpg", caption: "In class at a community school" },
  { src: "/images/work/wash/handpump.jpg", caption: "A new hand pump in Tharparkar" },
  { src: "/images/work/health-services/g4.jpg", caption: "Mobile health unit for flood-affected families" },
  { src: "/images/work/community-services/g4.jpg", caption: "Winter package distribution" },
  { src: "/images/work/orphan-care/g1.jpg", caption: "Study time at Aghosh" },
  { src: "/images/work/microfinance/g2.jpg", caption: "Sewing machines for new livelihoods" },
  { src: "/images/work/disaster-management/relief.jpg", caption: "Relief for displaced families" },
  { src: "/images/work/wash/g1.jpg", caption: "Collecting clean water" },
  { src: "/images/work/orphan-care/g2.jpg", caption: "Mealtime at Aghosh" },
];

// Links for menus that come from content (programmes, appeals): resolved each time the menu renders,
// so programmes and appeals added in the CMS appear without editing the menu.
export function menuLinks(col) {
  const manual = col.links || [];
  let auto = [];
  if (col.auto === "programs") {
    const order = col.order || [];
    const ranked = [...programs].sort((a, b) => {
      const ia = order.indexOf(a.slug), ib = order.indexOf(b.slug);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
    auto = ranked.filter((p) => !p.hideInMenu).map((p) => ({ label: p.title, to: `/programs/${p.slug}`, desc: p.summary, icon: p.icon }));
  } else if (col.auto === "appeals") {
    auto = appeals.filter((a) => !a.hideInMenu).map((a) => ({ label: a.title, to: `/donate?cause=${a.causeId || a.slug}`, desc: a.text }));
  } else if (col.auto === "posts") {
    auto = posts.slice(0, Number(col.limit) || 4).map((p) => ({
      label: p.title, to: `/latest-activity/${p.slug}`, desc: [postDate(p.date), p.categoryName].filter(Boolean).join(" · "), post: true,
    }));
  }
  return col.autoAfter ? [...manual, ...auto] : [...auto, ...manual];
}

/** A menu panel's feature card: its own photo and words, or the newest post when set to follow the blog. */
export function menuFeature(group) {
  const f = group.feature;
  if (!f) return null;
  const p = f.auto === "latest-post" ? posts[0] : null;
  if (p) return { title: p.title, text: p.excerpt, image: p.cover || f.image, to: `/latest-activity/${p.slug}`, eyebrow: "Latest story" };
  return f.title || f.image ? f : null;
}

/** "2 October 2025" (Pakistan time) from a stored UTC time like "2025-10-02 06:00:00". */
export function postDate(s) {
  if (!s) return "";
  const d = new Date(String(s).replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(s)) ? "" : "Z"));
  if (Number.isNaN(d.getTime())) return String(s);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });
}

// Footer: the short introduction under the logo and the three link columns.
export const footer = {
  about:
    "A women-led welfare organisation providing relief, healthcare, education and economic empowerment to women and families across Pakistan since 2000.",
  columns: [
    {
      title: "Our Work",
      links: [
        { label: "Our Work", to: "/programs" },
        { label: "Appeals", to: "/appeals" },
        { label: "Events", to: "/events" },
        { label: "Gallery", to: "/gallery" },
      ],
    },
    {
      title: "Get Involved",
      links: [
        { label: "Donate", to: "/donate" },
        { label: "Zakat Calculator", to: "/zakat" },
        { label: "Volunteer", to: "/volunteer" },
        { label: "Latest Activity", to: "/latest-activity" },
        { label: "Contact", to: "/contact" },
      ],
    },
    {
      title: "About",
      links: [
        { label: "Who We Are", to: "/about" },
        { label: "Our Impact", to: "/about#impact" },
        { label: "Transparency", to: "/about#values" },
        { label: "FAQs", to: "/contact#faqs" },
      ],
    },
  ],
};