import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Icon, type IconName } from "./components/Icon";
import { stop } from "./lib/audio";
import { isDue } from "./lib/srs";
import { useStore } from "./lib/store";
import { Dialogue } from "./pages/Dialogue";
import { Learn } from "./pages/Learn";
import { Practice } from "./pages/Practice";
import { Review } from "./pages/Review";
import { Settings } from "./pages/Settings";
import { Talk } from "./pages/Talk";
import { ToneQuiz } from "./pages/ToneQuiz";
import { Tones } from "./pages/Tones";
import { Unit } from "./pages/Unit";
import { Words } from "./pages/Words";

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Learn", icon: "learn" },
  { to: "/talk", label: "Talk", icon: "talk" },
  { to: "/tones", label: "Tones", icon: "tones" },
  { to: "/review", label: "Review", icon: "review" },
  { to: "/words", label: "Words", icon: "words" },
];

function NotFound() {
  return (
    <section className="empty">
      <h1>There's nothing at this address</h1>
      <p>The link may be old or mistyped.</p>
      <Link className="btn" to="/">Go to lessons</Link>
    </section>
  );
}

export function App() {
  const { pathname } = useLocation();
  const due = useStore((s) => Object.values(s.cards).filter((c) => isDue(c, Date.now())).length);
  useEffect(() => {
    stop();
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={/\/(practice|quiz)$/.test(pathname) ? "app is-focus" : "app"}>
      <a className="skip" href="#main">Skip to content</a>
      <header className="rail">
        <Link to="/" className="brand" aria-label="Learn Hokkien, home">
          <span className="seal" lang="nan-Hant" aria-hidden="true">講</span>
          <span className="brand-name">Learn Hokkien</span>
        </Link>
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === "/"}
              className={({ isActive }) => (isActive || (t.to === "/" && pathname.startsWith("/unit")) ? "tab is-active" : "tab")}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
              {t.to === "/review" && due > 0 && <span className="count" aria-label={`${due} due`}>{due > 99 ? "99+" : due}</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/settings" className="tab tab-settings" aria-label="Settings"><Icon name="gear" /><span>Settings</span></NavLink>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Learn />} />
          <Route path="/unit/:id" element={<Unit />} />
          <Route path="/unit/:id/practice" element={<Practice key={pathname} />} />
          <Route path="/talk" element={<Talk />} />
          <Route path="/talk/:id" element={<Dialogue key={pathname} />} />
          <Route path="/tones" element={<Tones />} />
          <Route path="/tones/quiz" element={<ToneQuiz />} />
          <Route path="/review" element={<Review />} />
          <Route path="/words" element={<Words />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}
