/** Shared funnel sections: progress steps, in-app browser notice, logo marquee, testimonials, FAQ, WhatsApp button. */
import { useEffect, useState } from "react";
import { Check, ChevronDown, Copy, ExternalLink, Lock, Quote, Star, VolumeX, X } from "lucide-react";
import { FUNNEL as F } from "./config.js";
import { copyText, detectInAppBrowser, externalBrowserUrl } from "./lib.js";

/** Lucide icon with the funnel's sizing class. */
export function Ic({ as: C, className = "", strokeWidth = 2 }) {
  return <C className={`sk-icon ${className}`} strokeWidth={strokeWidth} aria-hidden="true" />;
}

/** Progress row: [icon] Label — [icon] Label — [icon] Label. states: done | active | locked. */
export function Steps({ steps }) {
  return (
    <ol className="sk-steps" aria-label="Your progress">
      {steps.map((s, i) => (
        <li className="sk-step" key={s.label}>
          <div className="sk-step-item" aria-current={s.state === "active" ? "step" : undefined}>
            <span className={`sk-step-badge is-${s.state}`}>
              {s.state === "done" ? <Ic as={Check} strokeWidth={2.5} /> : s.state === "locked" ? <Ic as={Lock} /> : i + 1}
            </span>
            <span className={`sk-step-label is-${s.state}`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <span className="sk-step-line" aria-hidden="true">
              <span className={s.state === "done" ? "is-full" : ""} />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

const DISMISS_KEY = "sk_inapp_notice_dismissed";

/** Shown only inside Instagram / Facebook / WhatsApp / Telegram / Snapchat webviews. */
export function InAppNotice() {
  const [app, setApp] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* ignore */
    }
    setApp(detectInAppBrowser());
  }, []);

  if (!app) return null;
  const href = window.location.href;
  const openUrl = externalBrowserUrl(app, href);

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setApp(null);
  };
  const copy = async () => {
    await copyText(href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="sk-inapp">
      <button type="button" className="sk-inapp-close" aria-label="Dismiss" onClick={dismiss}>
        <Ic as={X} />
      </button>
      <div className="sk-inapp-row">
        <Ic as={VolumeX} className="sk-inapp-icon" />
        <div>
          <p className="sk-inapp-title">No sound? Open this page in your browser</p>
          <p className="sk-inapp-text">
            {app.name}&apos;s built-in browser can block video sound and save your progress unreliably.
            {openUrl ? "" : " Tap ⋯ or the share icon and choose “Open in browser”, or copy the link."}
          </p>
          <div className="sk-inapp-actions">
            {openUrl && (
              <a className="sk-inapp-open" href={openUrl}>
                <Ic as={ExternalLink} />
                {app.os === "android" ? "Open in Chrome" : "Open in browser"}
              </a>
            )}
            <button type="button" className="sk-inapp-copy" onClick={copy}>
              <Ic as={Copy} />
              <span>{copied ? "Link copied" : "Copy link"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Logos scrolling right-to-left in an endless loop; pauses on hover. */
export function TrustedBy() {
  const logos = F.TRUSTED_BY || [];
  if (!logos.length) return null;
  // Repeat a short list so one half of the strip is always wider than the screen.
  let set = [];
  while (set.length < 10) set = set.concat(logos);
  const items = set.concat(set);
  return (
    <section className="sk-trusted">
      <div className="sk-trusted-inner">
        <p className="sk-trusted-title">{F.TRUSTED_BY_TITLE || "Trusted by"}</p>
        <div className="sk-marquee">
          <ul className="sk-marquee-track">
            {items.map((c, i) => {
              const copy = i >= logos.length;
              return (
                <li key={i} aria-hidden={copy ? "true" : undefined} className={copy ? "is-copy" : undefined}>
                  <div className="sk-logo-card">
                    <img src={c.logo} alt={copy ? "" : c.name} width="200" height="100" decoding="async" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Testimonials({ title }) {
  const list = F.TESTIMONIALS || [];
  let body;
  if (list.length) {
    body = (
      <div className="sk-testimonials">
        {list.map((t) => (
          <figure className="sk-tcard" key={t.name}>
            <div className="sk-tcard-top">
              <div className="sk-stars" aria-label="5 out of 5">
                {[0, 1, 2, 3, 4].map((n) => (
                  <Ic as={Star} className="sk-star" key={n} />
                ))}
              </div>
              <Ic as={Quote} className="sk-quote" />
            </div>
            {t.result && <p className="sk-tcard-result">{t.result}</p>}
            <blockquote className="sk-tcard-quote">“{t.quote}”</blockquote>
            <figcaption className="sk-tcard-by">
              <span className="sk-avatar">
                {t.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <span>
                <span className="sk-tcard-name">{t.name}</span>
                <span className="sk-tcard-role">{t.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    );
  } else if (F.TESTIMONIALS_EMBED_URL) {
    body = (
      <iframe className="sk-testimonial-embed" src={F.TESTIMONIALS_EMBED_URL} title="Client testimonials" loading="lazy" />
    );
  } else {
    return null;
  }
  return (
    <section className="sk-section">
      <div className="sk-wrap-5xl">
        <h2 className="sk-h2">{title}</h2>
        {body}
      </div>
    </section>
  );
}

/** Single-open, collapsible accordion; first item open by default. */
export function Faq() {
  const faq = F.FAQ || [];
  const [open, setOpen] = useState(0);
  if (!faq.length) return null;
  return (
    <section className="sk-section">
      <div className="sk-wrap-3xl">
        <h2 className="sk-h2">Questions before the call</h2>
        <div className="sk-faq">
          {faq.map((f, i) => {
            const isOpen = open === i;
            return (
              <div className={`sk-faq-item${isOpen ? " is-open" : ""}`} key={f.q}>
                <h3 className="sk-faq-h">
                  <button
                    type="button"
                    className="sk-faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-trigger-${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <span>{f.q}</span>
                    <Ic as={ChevronDown} className="sk-faq-chevron" />
                  </button>
                </h3>
                {/* Answers stay in the HTML (hidden="until-found") so they can be read and searched while closed. */}
                <div
                  className="sk-faq-panel"
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${i}`}
                  hidden={isOpen ? undefined : "until-found"}
                >
                  <div className="sk-faq-body">{f.a}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function WhatsAppFloat() {
  if (!F.WHATSAPP_NUMBER) return null;
  return (
    <a
      className="sk-wa-float"
      href={`https://wa.me/${F.WHATSAPP_NUMBER}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
    >
      <svg width="46" height="46" viewBox="0 0 39 39" fill="none" aria-hidden="true">
        <circle cx="19.4395" cy="19.4395" r="19.4395" fill="#25D366" />
        <path
          d="M12.9821 10.1115C12.7029 10.7767 11.5862 11.442 10.7486 11.575C10.1902 11.7081 9.35269 11.8411 6.84003 10.7767C3.48981 9.44628 1.39593 6.25317 1.25634 6.12012C1.11674 5.85403 2.13001e-06 4.39053 2.13001e-06 2.92702C2.13001e-06 1.46351 0.83755 0.665231 1.11673 0.399139C1.39592 0.133046 1.8147 1.01506e-06 2.23348 1.01506e-06C2.37307 1.01506e-06 2.51267 1.01506e-06 2.65226 1.01506e-06C2.93144 1.01506e-06 3.21063 -2.02219e-06 3.35022 0.532183C3.62941 1.19741 4.32736 2.66092 4.32736 2.79397C4.46696 2.92702 4.46696 3.19311 4.32736 3.32616C4.18777 3.59225 4.18777 3.59224 3.90858 3.85834C3.76899 3.99138 3.6294 4.12443 3.48981 4.39052C3.35022 4.52357 3.21063 4.78966 3.35022 5.05576C3.48981 5.32185 4.18777 6.38622 5.16491 7.18449C6.42125 8.24886 7.39839 8.51496 7.81717 8.78105C8.09636 8.91409 8.37554 8.9141 8.65472 8.648C8.93391 8.38191 9.21309 7.98277 9.49228 7.58363C9.77146 7.31754 10.0507 7.1845 10.3298 7.31754C10.609 7.45059 12.2841 8.11582 12.5633 8.38191C12.8425 8.51496 13.1217 8.648 13.1217 8.78105C13.1217 8.78105 13.1217 9.44628 12.9821 10.1115Z"
          transform="translate(12.9597 12.9597)"
          fill="#FAFAFA"
        />
        <path
          d="M0.196998 23.295L0.131434 23.4862L0.323216 23.4223L5.52771 21.6875C7.4273 22.8471 9.47325 23.4274 11.6637 23.4274C18.134 23.4274 23.4274 18.134 23.4274 11.6637C23.4274 5.19344 18.134 -0.1 11.6637 -0.1C5.19344 -0.1 -0.1 5.19344 -0.1 11.6637C-0.1 13.9996 0.624492 16.3352 1.93021 18.2398L0.196998 23.295ZM5.87658 19.8847L5.84025 19.8665L5.80154 19.8788L2.78138 20.8398L3.73978 17.9646L3.75932 17.906L3.71562 17.8623L3.43104 17.5777C2.27704 15.8437 1.55796 13.8245 1.55796 11.6637C1.55796 6.03288 6.03288 1.55796 11.6637 1.55796C17.2945 1.55796 21.7695 6.03288 21.7695 11.6637C21.7695 17.2945 17.2945 21.7695 11.6637 21.7695C9.64222 21.7695 7.76778 21.1921 6.18227 20.039L6.17557 20.0342L6.16817 20.0305L5.87658 19.8847Z"
          transform="translate(7.7758 7.77582)"
          fill="white"
          stroke="white"
          strokeWidth="0.2"
        />
      </svg>
    </a>
  );
}
