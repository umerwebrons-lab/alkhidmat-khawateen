// The built-in layout of each main page, as page-builder blocks. The site shows these until a page is
// edited and published in the CMS; "Reset to built-in" in the CMS goes back to them.
import { site } from "../data/content.js";

const b = (id, type, props = {}, style = {}) => ({
  id, type, props,
  style: { bg: "none", pad: "md", width: "normal", hide: "none", anchor: "", animate: true, ...style },
});
const hero = (id, title, text, image, crumb, extra = {}) => b(id, "page-hero", { title, text, image, crumb, buttons: [], ...extra });
const tool = (id, name) => b(id, "module", { name });

export const CORE_PAGES = [
  { slug: "home", path: "/", title: "Home" },
  { slug: "about", path: "/about", title: "About" },
  { slug: "programs", path: "/programs", title: "Our Work" },
  { slug: "appeals", path: "/appeals", title: "Appeals" },
  { slug: "events", path: "/events", title: "Events" },
  { slug: "gallery", path: "/gallery", title: "Gallery" },
  { slug: "volunteer", path: "/volunteer", title: "Volunteer" },
  { slug: "latest-activity", path: "/latest-activity", title: "Latest Activity" },
  { slug: "contact", path: "/contact", title: "Contact" },
  { slug: "donate", path: "/donate", title: "Donate" },
  { slug: "zakat", path: "/zakat", title: "Zakat Calculator" },
];

export function defaultDoc(slug) {
  switch (slug) {
    case "home":
      return { blocks: [
        b("home-hero", "hero-slider"),
        b("home-ticker", "ticker"),
        b("home-impact", "impact-strip", {}, { bg: "deep", pad: "sm" }),
        b("home-explorer", "program-explorer", {
          eyebrow: "What We Do", title: "Relief, care and dignity for *women and families*",
          text: "For over two decades we have stood with Pakistan's most vulnerable — through disaster, illness, poverty and loss.",
          button: { label: "Explore all programmes →", to: "/programs" },
        }),
        b("home-reach", "reach", {
          eyebrow: "Our Reach", title: "Measured impact, *real lives*",
          text: "Numbers drawn from our published programme reporting — every figure is a person we served.",
        }, { bg: "soft" }),
        b("home-causes", "featured-causes", {
          eyebrow: "Featured Causes", title: "Give in the way that *moves you*",
          text: "From obligatory Zakat to voluntary Sadaqah and interest-free loans — choose the path of giving that fits you.",
          zakatButton: true, buttonLabel: "Donate now →",
        }),
        b("home-appeals", "appeals", {
          eyebrow: "Urgent Appeals", title: "Answer *the call*",
          text: "Time-critical campaigns where your support changes outcomes immediately.", buttonLabel: "Donate now", limit: 0,
        }, { bg: "soft" }),
        b("home-involved", "get-involved", {
          eyebrow: "Get Involved", title: "Three ways to *stand with us*", text: "However you can help, there is a place for you in this work.",
        }),
        b("home-moments", "photos", {
          eyebrow: "Moments", title: "See your support *at work*", text: "Tap any photograph to look closer.",
          source: "moments", images: [], button: { label: "Open the gallery →", to: "/gallery" },
        }, { bg: "deep" }),
        b("home-news", "latest-news", {
          eyebrow: "Latest Activity", title: "Stories from *the field*",
          text: "Updates on relief, rehabilitation and the people behind the mission.", limit: 3,
          button: { label: "See all activity →", to: "/latest-activity" },
        }, { bg: "soft" }),
        b("home-cta", "cta", {
          title: "Your generosity is someone's *lifeline.*",
          text: "Every gift — small or large — reaches a woman or child who needs it most. Give today and watch your impact grow.",
          image: "/images/work/orphan-care/g4.jpg",
          buttons: [{ label: "Donate now", to: "/donate", style: "light" }, { label: "Become a volunteer", to: "/volunteer", style: "outline-light" }],
        }),
      ] };
    case "about":
      return { blocks: [
        hero("about-hero", "About Alkhidmat Khawateen", site.description, "/images/work/education/sdc.jpg", "About"),
        b("about-who", "media-text", {
          image: "/images/photos/aghosh-college.jpg", reverse: false, eyebrow: "Who We Are", title: "A women-led movement of *compassion*",
          html: "<p>Alkhidmat Khawateen Trust Pakistan is an independent, non-governmental, non-profit charitable organisation, registered as an NGO since 2000. We provide relief to suffering humanity through education, healthcare and support services for deserving women across Pakistan and abroad — irrespective of religion, creed or political affiliation.</p>",
          list: [
            { title: "Financial assistance & rights", text: "We don't only give — we educate women about their rights and stand with them." },
            { title: "Vocational training (SDCs)", text: "Our Skill Development Centers make women self-sufficient and productive members of society." },
            { title: "Transparent & accountable", text: "Independent audits and published reporting keep every rupee accountable." },
          ],
          buttons: [],
        }),
        b("about-reach", "reach", { eyebrow: "Our Reach", title: "Measured impact, *real lives*", text: "" }, { bg: "soft", anchor: "impact" }),
        b("about-values", "values", { eyebrow: "What Guides Us", title: "Our *values*", text: "" }, { anchor: "values" }),
        b("about-timeline", "timeline", { eyebrow: "Our Journey", title: "Twenty-five years of *service*", text: "" }, { bg: "soft" }),
        b("about-cta", "cta", {
          title: "Stand with women who refuse to give up.",
          text: "Your support funds education, healthcare and livelihoods for the families who need them most.", image: "",
          buttons: [{ label: "Donate now", to: "/donate", style: "light" }, { label: "See our programmes", to: "/programs", style: "outline-light" }],
        }),
      ] };
    case "programs":
      return { blocks: [
        hero("programs-hero", "Our Work", "Seven core programmes that together answer the full arc of a woman's needs — from emergency relief to lasting independence.", "/images/work/orphan-care/g3.jpg", "Our Work"),
        tool("programs-list", "programs"),
      ] };
    case "appeals":
      return { blocks: [
        hero("appeals-hero", "Urgent Appeals", "Campaigns where a gift made today reaches women and children this week.", "/images/work/disaster-management/relief.jpg", "Appeals"),
        tool("appeals-list", "appeals"),
      ] };
    case "events":
      return { blocks: [
        hero("events-hero", "Events", "Openings, drives and graduations. Come and meet the women and families your support reaches.", "/images/work/community-services/g1.jpg", "Events"),
        tool("events-list", "events"),
      ] };
    case "gallery":
      return { blocks: [
        hero("gallery-hero", "Gallery", "Moments of dignity, resilience and hope from our work across Pakistan.", "/images/work/wash/g1.jpg", "Gallery"),
        tool("gallery-grid", "gallery"),
      ] };
    case "volunteer":
      return { blocks: [
        hero("volunteer-hero", "Become a Volunteer", "Relief drives, clinic camps, training centres and fundraising. Tell us what you can give and we will find the right place for you.", "/images/work/disaster-management/rehab.jpg", "Volunteer"),
        tool("volunteer-form", "volunteer"),
      ] };
    case "latest-activity":
      return { blocks: [
        hero("blog-hero", "Latest Activity", "Stories, field reports and updates from our teams across Pakistan.", "/images/work/community-services/g2.jpg", "Latest Activity"),
        tool("blog-list", "blog"),
      ] };
    case "contact":
      return { blocks: [
        hero("contact-hero", "Contact Us", "Questions about our programmes, a donation or volunteering? Write to us or call the helpline.", "/images/work/health-services/g4.jpg", "Contact"),
        tool("contact-form", "contact"),
      ] };
    case "donate":
      return { blocks: [
        hero("donate-hero", "Make a Donation", "Every gift is Zakat-eligible. Pick a programme or appeal, then choose your amount, or arrange doorstep collection.", "/images/work/community-services/g4.jpg", "Donate"),
        tool("donate-flow", "donate"),
      ] };
    case "zakat":
      return { blocks: [
        hero("zakat-hero", "Zakat Calculator", "Work out your Zakat in five short steps. It follows the Hanafi rules most people in Pakistan use, and nothing you type leaves your device.", "/images/work/community-services/ramadan.jpg", "Zakat Calculator"),
        tool("zakat-calc", "zakat"),
      ] };
    default:
      return { blocks: [] };
  }
}
