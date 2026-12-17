import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import BlogPost, { PostPreview } from "./pages/BlogPost.jsx";
import { posts } from "./data/content.js";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import NotFound from "./pages/NotFound.jsx";
import { CorePage, CustomPage, PreviewPage } from "./pages/CmsPage.jsx";
import { cmsPage } from "./lib/siteContent.js";
import ProgramDetail from "./pages/ProgramDetail.jsx";
import { programPage } from "./data/programPages.js";
import BackToTop from "./components/BackToTop.jsx";
import Preloader from "./components/Preloader.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Account from "./pages/Account.jsx";
import DonateConfirm from "./pages/DonateConfirm.jsx";
import { ForgotPassword, ResetPassword, VerifyEmail } from "./pages/AccountRecovery.jsx";

const homeTitle = "Alkhidmat Khawateen — Empowering Women, Uplifting Communities";
const titles = {
  "/": homeTitle, "/about": "About", "/programs": "Our Work", "/appeals": "Appeals",
  "/events": "Events", "/gallery": "Gallery", "/volunteer": "Volunteer", "/latest-activity": "Latest Activity",
  "/contact": "Contact", "/donate": "Donate", "/donate/confirm": "Donation confirmation", "/zakat": "Zakat Calculator",
  "/login": "Log in", "/register": "Create an account", "/account": "My donations",
  "/forgot-password": "Reset your password", "/reset-password": "Choose a new password", "/verify-email": "Confirm your email",
};

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/(.)\/$/, "$1").replace(/^(\/donate\/confirm)\/.+$/, "$1");
    const title =
      titles[path] || programPage(path.replace(/^\/programs\//, ""))?.title ||
      posts.find((p) => path === `/latest-activity/${p.slug}`)?.title || cmsPage(path.slice(1))?.title || "Page not found";
    document.title = title === homeTitle ? title : `${title} — Alkhidmat Khawateen`;
  }, [pathname]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!hash) return;
    // wait for the new page to render before gliding to the anchor
    const t = setTimeout(
      () => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }),
      250
    );
    return () => clearTimeout(t);
  }, [pathname, search, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <Preloader />
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById("main");
          main.setAttribute("tabindex", "-1");
          main.focus();
        }}
      >
        Skip to content
      </a>
      <Navbar />
      <ScrollToTop />
      <main id="main" tabIndex={-1}>
        {/* keyed wrapper replays the page-enter fade on every route change */}
        <div key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<CorePage slug="home" />} />
          <Route path="/donate/confirm" element={<DonateConfirm />} />
          <Route path="/donate/confirm/:ref/:t" element={<DonateConfirm />} />
          <Route path="/about" element={<CorePage slug="about" />} />
          <Route path="/programs" element={<CorePage slug="programs" />} />
          <Route path="/programs/:slug" element={<ProgramDetail />} />
          <Route path="/appeals" element={<CorePage slug="appeals" />} />
          <Route path="/events" element={<CorePage slug="events" />} />
          <Route path="/gallery" element={<CorePage slug="gallery" />} />
          <Route path="/volunteer" element={<CorePage slug="volunteer" />} />
          <Route path="/latest-activity" element={<CorePage slug="latest-activity" />} />
          <Route path="/latest-activity/:slug" element={<BlogPost />} />
          {/* old addresses of the news page */}
          <Route path="/news" element={<Navigate to="/latest-activity" replace />} />
          <Route path="/blog" element={<Navigate to="/latest-activity" replace />} />
          <Route path="/contact" element={<CorePage slug="contact" />} />
          <Route path="/donate" element={<CorePage slug="donate" />} />
          <Route path="/zakat" element={<CorePage slug="zakat" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/account" element={<Account />} />
          <Route path="/__preview" element={<PreviewPage />} />
          <Route path="/__preview/post" element={<PostPreview />} />
          {/* pages made in the CMS */}
          <Route path="/:slug" element={<CustomPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
