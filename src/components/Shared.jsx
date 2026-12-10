import { CONTACT_FORM_URL, SITE } from "../site.js";

export function LinkedInButton({ className = "" }) {
  return (
    <a className={`btn btn-linkedin ${className}`} href={SITE.linkedinFollow} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
      </svg>
      Connect with me on LinkedIn
    </a>
  );
}

/** Blue banner at the top of inner pages. */
export function PageHero({ eyebrow, title, intro, image = 1 }) {
  return (
    <section className="page-hero" style={{ "--hero-photo": `url(/images/hero-bg-${image}.jpg)` }}>
      <div className="container">
        {eyebrow && <p className="eyebrow eyebrow-light">{eyebrow}</p>}
        <h1>{title}</h1>
        {intro && <p className="page-hero-intro">{intro}</p>}
      </div>
    </section>
  );
}

/** Third-party iframe; pages always describe the content in text too, so nothing depends on the embed. */
export function Embed({ src, title, height, className = "" }) {
  return (
    <div className={`embed ${className}`}>
      <iframe src={src} title={title} loading="lazy" style={height ? { height } : undefined} />
    </div>
  );
}

/** "Request a consultation" form section, shared by the home and contact pages. */
export function ConsultationBlock() {
  return (
    <section className="consult" aria-labelledby="consult-title">
      <div className="container consult-grid">
        <div className="consult-card">
          <h2 id="consult-title">Request A Consultation</h2>
          <p>
            Share your name, phone and email, and Shankar will get back to you. Prefer to talk now? Call or WhatsApp{" "}
            <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a> or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
          <Embed src={CONTACT_FORM_URL} title="Request a consultation form" className="consult-form" height={560} />
        </div>
        <img
          className="consult-photo"
          src="/images/shankar-portrait.png"
          alt="Shankar K, SEBI Registered Investment Adviser"
          width="599"
          height="679"
          loading="lazy"
        />
      </div>
    </section>
  );
}

/** Closing call-to-action band. */
export function CtaBand({ title = "Request A Consultation", text, eyebrow = "Free consultation" }) {
  return (
    <section className="cta-band">
      <div className="container cta-band-inner">
        <div>
          <p className="eyebrow eyebrow-light">{eyebrow}</p>
          <h2>{title}</h2>
          <p>
            {text ||
              "Request a consultation today for personalized advice that aligns with your unique financial goals."}
          </p>
        </div>
        <a className="btn btn-white btn-lg" href="/call">
          Book a Call
        </a>
      </div>
    </section>
  );
}
