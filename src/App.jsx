import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Programs from "./pages/Programs.jsx";
import Appeals from "./pages/Appeals.jsx";
import Events from "./pages/Events.jsx";
import Gallery from "./pages/Gallery.jsx";
import Volunteer from "./pages/Volunteer.jsx";
import News from "./pages/News.jsx";
import Contact from "./pages/Contact.jsx";
import Donate from "./pages/Donate.jsx";
import NotFound from "./pages/NotFound.jsx";
import Zakat from "./pages/Zakat.jsx";
import ProgramDetail from "./pages/ProgramDetail.jsx";
import { programPage } from "./data/programPages.js";
import BackToTop from "./components/BackToTop.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Account from "./pages/Account.jsx";
import Admin from "./pages/Admin.jsx";
import { ForgotPassword, ResetPassword, VerifyEmail } from "./pages/AccountRecovery.jsx";

const homeTitle = "Alkhidmat Khawateen — Empowering Women, Uplifting Communities";
const titles = {
  "/": homeTitle, "/about": "About", "/programs": "Our Work", "/appeals": "Appeals",
  "/events": "Events", "/gallery": "Gallery", "/volunteer": "Volunteer", "/news": "News",
  "/contact": "Contact", "/donate": "Donate", "/zakat": "Zakat Calculator",
  "/login": "Log in", "/register": "Create an account", "/account": "My donations", "/admin": "Donations admin",
  "/forgot-password": "Reset your password", "/reset-password": "Choose a new password", "/verify-email": "Confirm your email",
};

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/(.)\/$/, "$1");
    const title = titles[path] || programPage(path.replace(/^\/programs\//, ""))?.title || "Page not found";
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
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/programs/:slug" element={<ProgramDetail />} />
          <Route path="/appeals" element={<Appeals />} />
          <Route path="/events" element={<Events />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/volunteer" element={<Volunteer />} />
          <Route path="/news" element={<News />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/zakat" element={<Zakat />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/account" element={<Account />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
