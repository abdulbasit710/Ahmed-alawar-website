import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { books } from "./books.js";
import { Footer, Home, World } from "./Pages.jsx";
import { Entrances } from "./Entrances.jsx";
import "./styles.css";
import "./cinema.js";

const $ = (selector) => document.querySelector(selector);
const cinema = () => window.Cinematic;
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const navigation = [
  ["home", "Home", "الرئيسية"],
  ["library", "Novels", "رواياتي"],
  ["about", "About", "عن أحمد"],
  ["journal", "Journal", "المقالات"],
  ["reviews", "Reader reviews", "آراء القراء"],
];

function getRoute() {
  const hash = location.hash.slice(1) || "home";
  const id = hash.startsWith("world-")
    ? hash.slice(6)
    : hash.startsWith("buy-")
      ? hash.slice(4)
      : null;
  return { hash, book: books.find((b) => b.id === id) ?? null };
}
function getLanguage() {
  try {
    return localStorage.getItem("alawarLanguage") === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}
function makeSparks(element, count = 28) {
  if (!element) return;
  element.replaceChildren();
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.cssText =
      "--x:" +
      (7 + Math.random() * 86) +
      "%;--y:" +
      (15 + Math.random() * 80) +
      "%;--size:" +
      (1 + Math.random() * 3) +
      "px;--duration:" +
      (3 + Math.random() * 6) +
      "s;--delay:" +
      -Math.random() * 5 +
      "s;--move:" +
      (Math.random() - 0.5) * 100 +
      "px";
    element.append(spark);
  }
}
function scrollToRoute(route) {
  const id = route.book && !route.hash.startsWith("buy-") ? "home" : route.hash;
  if (id && id !== "home") {
    requestAnimationFrame(() =>
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" }),
    );
  } else window.scrollTo({ top: 0, behavior: "instant" });
}

function App() {
  const [lang, setLang] = useState(getLanguage);
  const [route, setRoute] = useState(getRoute);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(window.scrollY > 30);
  const introTimer = useRef(0);
  const portalTimer = useRef(0);
  const closeTimer = useRef(0);
  const pendingBook = useRef(null);
  const t = (en, ar) => (lang === "ar" ? ar : en);

  const endOverlay = useCallback((el) => {
    if (!el || el.hidden || el.classList.contains("closing")) return;
    el.classList.add("closing");
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      el.hidden = true;
      cinema()?.stop();
      el.classList.remove("closing", "running");
      document.body.style.overflow = "";
      $("#app")?.focus({ preventScroll: true });
    }, 450);
  }, []);

  const endIntro = useCallback(() => {
    clearTimeout(introTimer.current);
    endOverlay($("#intro"));
  }, [endOverlay]);

  const startIntro = useCallback(() => {
    if (reducedMotion()) return;
    const el = $("#intro");
    if (!el || !el.hidden || !$("#portal")?.hidden) return;
    clearTimeout(introTimer.current);
    el.hidden = false;
    el.classList.remove("running", "closing");
    void el.offsetWidth;
    el.classList.add("running");
    makeSparks(el.querySelector(".sparks"), 50);
    cinema()?.start("book", el);
    document.body.style.overflow = "hidden";
    el.querySelector(".skip-intro").focus({ preventScroll: true });
    introTimer.current = setTimeout(
      endIntro,
      cinema()?.duration("book") || 8000,
    );
  }, [endIntro]);

  const goToBook = useCallback((book) => {
    if (location.hash !== "#world-" + book.id)
      history.pushState(null, "", "#world-" + book.id);
    setRoute(getRoute());
  }, []);

  const finishPortal = useCallback(() => {
    const el = $("#portal");
    const book = pendingBook.current;
    if (!book || !el || el.hidden || el.classList.contains("closing")) return;
    clearTimeout(portalTimer.current);
    pendingBook.current = null;
    goToBook(book);
    endOverlay(el);
  }, [endOverlay, goToBook]);

  const enterWorld = (id) => {
    const book = books.find((b) => b.id === id);
    if (!book) return;
    if (reducedMotion()) return goToBook(book);
    const el = $("#portal");
    if (!el || !el.hidden || !$("#intro")?.hidden) return;
    clearTimeout(portalTimer.current);
    pendingBook.current = book;
    el.dataset.theme = book.id;
    el.style.setProperty("--portal-art", "url(/assets/" + book.art + ")");
    $("#portal-label").textContent = t(
      "ENTERING THE WORLD OF",
      "الدخول إلى عالم",
    );
    $("#portal-title").textContent = t(book.name, book.ar);
    $("#portal-sub").textContent = t(book.tag, book.tagAr);
    el.hidden = false;
    el.classList.remove("closing", "running");
    void el.offsetWidth;
    el.classList.add("running");
    makeSparks(el.querySelector(".sparks"), id === "wheels" ? 10 : 38);
    cinema()?.start(id, el);
    document.body.style.overflow = "hidden";
    el.querySelector(".skip-intro").focus({ preventScroll: true });
    portalTimer.current = setTimeout(
      finishPortal,
      cinema()?.duration(id) || 7300,
    );
  };

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = route.book
      ? (lang === "ar" ? route.book.ar : route.book.name) + " — Ahmad Alawar"
      : lang === "ar"
        ? "أحمد العَوَر — كتاب العوالم"
        : "Ahmad Alawar — The Book of Worlds";
    cinema()?.soundUpdate();
  }, [lang, route.book]);

  useLayoutEffect(() => {
    makeSparks(
      $("#app .sparks"),
      route.book?.id === "wheels" ? 10 : route.book ? 25 : 28,
    );
    scrollToRoute(route);
  }, [route]);

  useEffect(() => {
    const navigate = () => setRoute(getRoute());
    const onScroll = () => setScrolled(window.scrollY > 30);
    const onKey = (e) => {
      const intro = $("#intro");
      const portal = $("#portal");
      const overlay =
        intro && !intro.hidden
          ? intro
          : portal && !portal.hidden
            ? portal
            : null;
      if (e.key === "Escape" && overlay)
        overlay === intro ? endIntro() : finishPortal();
      if (e.key === "Tab" && overlay) {
        const controls = [...overlay.querySelectorAll("button")];
        const index = controls.indexOf(document.activeElement);
        e.preventDefault();
        controls[
          (index + (e.shiftKey ? -1 : 1) + controls.length) % controls.length
        ]?.focus();
      }
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("popstate", navigate);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    let seen = false;
    if (!location.hash || location.hash === "#home") {
      try {
        seen = sessionStorage.getItem("alawarIntroSeen") === "yes";
        sessionStorage.setItem("alawarIntroSeen", "yes");
      } catch {}
      if (!seen) startIntro();
    }
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("popstate", navigate);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
      [introTimer, portalTimer, closeTimer].forEach((timer) =>
        clearTimeout(timer.current),
      );
      cinema()?.stop();
      document.body.style.overflow = "";
    };
  }, [endIntro, finishPortal, startIntro]);

  const changeLanguage = () => {
    const newLang = lang === "en" ? "ar" : "en";
    try {
      localStorage.setItem("alawarLanguage", newLang);
    } catch {}
    setLang(newLang);
  };
  const handleClick = (e) => {
    const button = e.target.closest("[data-world],[data-action]");
    if (button?.dataset.world) enterWorld(button.dataset.world);
    else if (button?.dataset.action === "replay") startIntro();
    else if (button?.dataset.action === "skip") endIntro();
    else if (button?.dataset.action === "skip-portal") finishPortal();
    if (e.target.closest("#nav a")) setMenuOpen(false);
  };

  return (
    <div onClick={handleClick}>
      <a href="#library" className="skip-link" id="skip-link">
        {t("Skip to the library", "تخطَّ إلى المكتبة")}
      </a>
      <Entrances lang={lang} />
      <header id="header" className={"header" + (scrolled ? " scrolled" : "")}>
        <a className="identity" href="#home" aria-label="Ahmad Alawar home">
          <span className="monogram" aria-hidden="true">
            ع
          </span>
          <span>
            <b>Ahmad Alawar</b>
            <small>أحمد العَوَر</small>
          </span>
        </a>
        <button
          id="menu-toggle"
          className="mobile-menu"
          type="button"
          aria-expanded={menuOpen}
          aria-label={t("Open menu", "فتح القائمة")}
          onClick={() => setMenuOpen((v) => !v)}
        >
          ☰
        </button>
        <nav
          id="nav"
          aria-label="Main navigation"
          className={menuOpen ? "open" : ""}
        >
          {navigation.map(([id, en, ar]) => (
            <a
              key={id}
              href={"#" + id}
              className={
                (route.book ? "library" : route.hash) === id
                  ? "active"
                  : undefined
              }
            >
              {t(en, ar)}
            </a>
          ))}
        </nav>
        <div className="header-tools">
          <button
            type="button"
            className="header-sound"
            data-action="sound"
            aria-pressed="false"
            aria-label="Enable sound"
          >
            ♩
          </button>
          <button
            type="button"
            id="language"
            className="language"
            aria-label={t("Switch to Arabic", "Switch to English")}
            onClick={changeLanguage}
          >
            {t("العربية", "English")}
          </button>
        </div>
      </header>
      <main id="app" tabIndex={-1}>
        {route.book ? (
          <World key={route.book.id} lang={lang} book={route.book} />
        ) : (
          <Home lang={lang} />
        )}
      </main>
      <Footer lang={lang} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
