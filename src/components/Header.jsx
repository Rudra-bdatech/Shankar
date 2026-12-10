import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV, SITE } from "../site.js";

const isCurrent = (href, path) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export default function Header({ path }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="logo" href="/" aria-label={`${SITE.name}, home`}>
          <img src="/images/logo.png" alt={SITE.name} width="180" height="40" />
        </a>

        <nav className={`main-nav${open ? " is-open" : ""}`} id="main-nav" aria-label="Main">
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} aria-current={isCurrent(item.href, path) ? "page" : undefined}>
                  {item.label}
                </a>
              </li>
            ))}
            <li className="nav-cta-mobile">
              <a className="btn btn-primary" href="/call">
                Book A Call
              </a>
            </li>
          </ul>
        </nav>

        <a className="btn btn-outline header-cta" href="/call">
          Book A Call
        </a>

        <button
          type="button"
          className="nav-toggle"
          aria-controls="main-nav"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
