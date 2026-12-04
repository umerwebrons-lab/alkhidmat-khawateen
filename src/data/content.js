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
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
];

export const heroSlides = [
  {
    image: "/images/ref-hero/floods.jpg",
    eyebrow: "Emergency Relief",
    title: "When disaster strikes,",
    accent: "we are already there",
    text: "Floods, earthquakes and inflation hit women and children hardest. Our volunteers mobilise within hours to deliver food, shelter and cash assistance.",
    cta: { label: "Send Emergency Aid", to: "/donate?cause=relief" },
    secondary: { label: "Our Work", to: "/programs" },
  },
  {
    image: "/images/ref-hero/akim.jpg",
    eyebrow: "Islamic Microfinance",
    title: "Finance a future —",
    accent: "interest-free.",
    text: "Through Mawakhat, we extend Qarz-e-Hasna to women entrepreneurs, freeing families from usury and building lasting independence.",
    cta: { label: "Fund a Loan", to: "/donate?cause=microfinance" },
    secondary: { label: "Programs", to: "/programs" },
  },
  {
    image: "/images/ref-hero/zakat.jpg",
    eyebrow: "Give Zakat",
    title: "Your Zakat is",
    accent: "someone's lifeline.",
    text: "Purify your wealth and lift a family out of poverty. Your Zakat is distributed in full, to those who qualify, with complete transparency.",
    cta: { label: "Pay Your Zakat", to: "/donate?cause=zakat" },
    secondary: { label: "Ways to Give", to: "/donate" },
  },
];

export const impactStrip = [
  { value: 1.4, suffix: "M+", label: "People served" },
  { value: 1902.4, prefix: "PKR ", suffix: "M", label: "Aid delivered (2023–25)" },
  { value: 25, suffix: "+", label: "Years of service" },
  { value: 7, label: "Core programmes" },
];

// "By the numbers" band — figures from the organisation's reporting.
export const reachStats = [
  { icon: "/images/impact/lives.svg", value: "1.4M+", label: "Women & children served" },
  { icon: "/images/impact/food.svg", value: "15,000+", label: "Ramadhan ration packs" },
  { icon: "/images/impact/water.svg", value: "4.9M+", label: "Clean-water beneficiaries" },
  { icon: "/images/impact/orphans.svg", value: "21,856", label: "Orphans under care" },
  { icon: "/images/impact/loan.svg", value: "68,770", label: "Interest-free loans" },
  { icon: "/images/impact/schools.svg", value: "7,895", label: "Girls educated" },
];

export const programs = [
  {
    slug: "disaster-management",
    causeId: "relief",
    title: "Disaster Management",
    icon: "/images/icons/disaster.svg",
    beneficiaries: "601,117",
    spend: "PKR 4,043 M",
    summary:
      "Rapid relief and rehabilitation when floods, earthquakes and climate shocks displace vulnerable families.",
    description:
      "Our disaster management teams pre-position supplies and deploy within hours of an emergency, providing food, shelter, hygiene kits and cash assistance—then stay for the long recovery.",
  },
  {
    slug: "health-services",
    title: "Health Services",
    icon: "/images/icons/health.svg",
    beneficiaries: "9.97M",
    spend: "PKR 100.36 M+",
    summary:
      "Mother-and-child clinics, mobile health units and maternal care for families who cannot afford private treatment.",
    description:
      "From antenatal checkups to malnutrition treatment, our health services put dignified, compassionate care within reach of the poorest women and their children.",
  },
  {
    slug: "education",
    title: "Education",
    icon: "/images/icons/education.svg",
    beneficiaries: "7,895",
    spend: "PKR 99.70 M+",
    summary:
      "Community schools and need-based scholarships so every girl can learn, grow and lead.",
    description:
      "We run schools and learning centres and fund scholarships, books and uniforms—while our adult literacy classes bring mothers into the cycle of education.",
  },
  {
    slug: "wash",
    title: "WASH Program",
    icon: "/images/icons/wash.svg",
    beneficiaries: "4.91M",
    spend: "PKR 50.61 M+",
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
    beneficiaries: "21,856",
    spend: "PKR 661.11 M+",
    summary:
      "Safe homes, schooling and emotional care for orphaned and vulnerable girls.",
    description:
      "Our Aghosh homes provide shelter, education and love to girls who have lost everything—a promise of safety, dignity and a future.",
  },
  {
    slug: "microfinance",
    title: "Islamic Microfinance (Mawakhat)",
    icon: "/images/icons/microfinance.svg",
    beneficiaries: "68,770",
    spend: "PKR 5.33 M+",
    summary:
      "Interest-free loans that turn hard work into a sustainable livelihood.",
    description:
      "Through Mawakhat, we extend Qarz-e-Hasna (interest-free loans) to women entrepreneurs, freeing them from usury and building lasting independence.",
  },
  {
    slug: "community-services",
    title: "Community Services",
    icon: "/images/icons/community.svg",
    beneficiaries: "3.01M",
    spend: "PKR 370.80 M+",
    summary:
      "Legal aid, rights counselling and neighbourhood support that hold families together.",
    description:
      "Our community services connect women to legal help, psychosocial support and protection—ensuring no woman faces the system alone.",
  },
];

export const featuredCauses = [
  {
    slug: "zakat",
    title: "Give Zakat",
    image: "/images/featured/cause-zakat.jpg",
    text: "Purify your wealth and lift a family out of poverty. Your Zakat is distributed to those who qualify, in full.",
    to: "/donate?cause=zakat",
  },
  {
    slug: "sadaqah",
    title: "Give Sadaqah",
    image: "/images/featured/cause-sadaqah.jpg",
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
    image: "/images/appeals/winter.jpg",
    text: "Blankets, heaters and warm clothing for families who would otherwise face the Pakistani winter without them.",
    raised: 19,
    goal: 100,
  },
  {
    slug: "aghosh",
    causeId: "orphan",
    title: "Aghosh Homes",
    image: "/images/appeals/aghosh.png",
    text: "Support safe homes, schooling and care for orphaned and vulnerable girls who deserve a loving future.",
    raised: 63,
    goal: 100,
  },
  {
    slug: "palestine",
    title: "Palestine Emergency",
    image: "/images/appeals/palestine.jpeg",
    text: "Palestinian families are living through a humanitarian emergency. Our appeal gets your help to them.",
    raised: 81,
    goal: 100,
  },
];

// Causes power the donate widget / donate page. Amounts are in PKR.
export const donateCauses = [
  {
    id: "general",
    name: "Where Most Needed",
    blurb: "Flexible support for our highest-priority work.",
    presets: [1000, 5000, 10000, 25000],
  },
  {
    id: "winter",
    name: "Winter Appeal",
    blurb: "Blankets, heaters and warm clothing for freezing families.",
    presets: [3000, 5000, 12000, 25000],
  },
  {
    id: "skills",
    name: "Skill Development Center",
    blurb: "Fund vocational training and toolkits for women.",
    presets: [5000, 15000, 30000, 50000],
  },
  {
    id: "relief",
    name: "Emergency Relief",
    blurb: "Food, shelter and cash for families hit by disaster.",
    presets: [2000, 5000, 10000, 50000],
  },
  {
    id: "orphan",
    name: "Orphan Care (Aghosh)",
    blurb: "Safe homes, schooling and care for orphaned girls.",
    presets: [3000, 6000, 12000, 30000],
  },
  {
    id: "microfinance",
    name: "Islamic Microfinance",
    blurb: "An interest-free loan (Qarz-e-Hasna) for a woman entrepreneur.",
    presets: [25000, 50000, 100000, 150000],
  },
  {
    id: "zakat",
    name: "Zakat",
    blurb: "Your obligatory charity, distributed in full to those who qualify.",
    presets: [2500, 5000, 10000, 25000],
  },
  {
    id: "sadaqah",
    name: "Sadaqah",
    blurb: "A voluntary gift that never diminishes your wealth.",
    presets: [500, 1000, 5000, 10000],
  },
  {
    id: "palestine",
    name: "Palestine Emergency",
    blurb: "Emergency aid for our brothers and sisters in Palestine.",
    presets: [2000, 5000, 10000, 25000],
  },
  {
    id: "health-services",
    name: "Health Services",
    blurb: "Mother-and-child clinics, mobile health units and maternal care.",
    presets: [1000, 5000, 10000, 25000],
  },
  {
    id: "education",
    name: "Education",
    blurb: "Community schools and need-based scholarships for girls.",
    presets: [1000, 5000, 10000, 25000],
  },
  {
    id: "wash",
    name: "WASH Program",
    blurb: "Clean water, sanitation and hygiene facilities.",
    presets: [1000, 5000, 10000, 25000],
  },
  {
    id: "community-services",
    name: "Community Services",
    blurb: "Legal aid, rights counselling and neighbourhood support.",
    presets: [1000, 5000, 10000, 25000],
  },
];

export const paymentMethods = [
  { id: "card", label: "Debit / Credit Card", note: "Visa, Mastercard" },
  { id: "bank", label: "Bank Transfer", note: "Direct to our accounts" },
  { id: "jazzcash", label: "JazzCash", note: "Mobile account" },
  { id: "easypaisa", label: "EasyPaisa", note: "Mobile account" },
];

export const bankDetails = [
  { bank: "Askari Bank Limited", title: "Alkhidmat Khawateen Trust Pakistan", account: "0000-0000-000000-0", iban: "PK00 ASCM 0000000000000000" },
  { bank: "United Bank Limited", title: "Alkhidmat Khawateen Trust Pakistan", account: "0000-0000-000000-0", iban: "PK00 UNIL 0000000000000000" },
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
  { year: "2025", text: "Over 1.4 million people served; PKR 1,902.4M in aid delivered." },
];

export const news = [
  {
    title: "Alkhidmat Delivers Food to 2,000 Flood-Hit Families in Kasur",
    date: "October 2, 2025",
    category: "Relief",
    image: "/images/ref-news/n1.jpeg",
    excerpt:
      "Our teams distributed emergency rations and clean-water kits to families displaced by rising floods across Punjab.",
  },
  {
    title: "Alkhidmat Spends Rs 1.10 Billion on Flood Relief and Rehabilitation",
    date: "September 25, 2025",
    category: "Impact",
    image: "/images/ref-news/n2.jpg",
    excerpt:
      "A nationwide rehabilitation effort rebuilt homes, restored livelihoods and returned dignity to affected communities.",
  },
  {
    title: "This World Water Day, We Prepare for the Most Vulnerable",
    date: "March 21, 2025",
    category: "WASH",
    image: "/images/ref-news/n3.jpg",
    excerpt:
      "New submersible pumps and community filtration units are bringing safe drinking water to drought-hit settlements.",
  },
  {
    title: "World Orphans Day: Partner With Us to Change Lives",
    date: "March 15, 2025",
    category: "Aghosh",
    image: "/images/ref-news/n4.jpeg",
    excerpt:
      "Join our Aghosh programme and give orphaned girls the safe home, schooling and love they deserve.",
  },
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
    text: "Give a few hours a month at a relief drive, a clinic camp or behind a desk. Every pair of hands counts.",
    cta: { label: "Join Us", to: "/volunteer" },
  },
  {
    title: "Bank Transfer",
    text: "Transfer straight into our Askari Bank or UBL account. Account numbers and IBANs are on the Donate page.",
    cta: { label: "View Bank List", to: "/donate" },
  },
  {
    title: "Doorstep Collection",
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
    label: "Programs",
    href: "/programs",
    mega: [
      {
        title: "What we do",
        links: programs.map((p) => ({
          label: p.title,
          to: `/programs#${p.slug}`,
          desc: p.summary,
        })),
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
        links: [
          { label: "All Appeals", to: "/appeals", desc: "Every campaign that needs you now" },
          ...appeals.map((a) => ({
            label: a.title,
            to: `/donate?cause=${a.causeId || a.slug}`,
            desc: a.text,
          })),
        ],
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
    href: "/news",
    mega: [
      {
        title: "Stories & updates",
        links: [
          { label: "Latest News", to: "/news", desc: "Field reports and press releases" },
          { label: "Events", to: "/events", desc: "Ceremonies, drives and launches" },
          { label: "Photo Gallery", to: "/gallery", desc: "Moments from across the field" },
        ],
      },
    ],
    feature: {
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
          { label: "Donate Now", to: "/donate", desc: "One-time or monthly giving" },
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
