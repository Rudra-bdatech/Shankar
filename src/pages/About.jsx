import { BadgeCheck, Building2, MapPin, Newspaper } from "lucide-react";
import { SITE, formatInr } from "../site.js";
import { CtaBand, PageHero } from "../components/Shared.jsx";

export default function About() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title="About Shankar K"
        image={3}
        intro="SEBI Registered Investment Adviser with 22+ years in financial research, based in Thane, Maharashtra."
      />

      <section className="section" aria-labelledby="story-title">
        <div className="container split">
          <div>
            <h2 id="story-title" className="section-title section-title-left">
              Your Financial Coach
            </h2>
            <p>
              Shankar K is a seasoned financial research expert with more than 22 years in the industry. He has worked
              with top-tier organisations like Edelweiss, Dun &amp; Bradstreet and NatWest. That experience has given him
              deep insight into how markets, products and financial institutions really work, and he now uses it to
              guide individuals and families through their own financial journey.
            </p>
            <p>
              His endeavour is to invest your money optimally so that you reach your financial objectives at the
              earliest. He focuses on asset allocation and risk management: getting the mix of investments right for
              your goals and your comfort with risk, so that you avoid bad decisions and poor outcomes along the way.
            </p>
            <p>
              Shankar believes that financial fitness is a crucial part of overall well-being. His advice is
              personalised to your situation, explained without jargon, and given for a flat fee rather than for
              commissions on products.
            </p>
          </div>
          <img
            className="rounded-photo"
            src="/images/shankar-desk.png"
            alt="Shankar K at work"
            width="640"
            height="426"
          />
        </div>
      </section>

      <section className="section section-white" aria-labelledby="facts-title">
        <div className="container">
          <h2 id="facts-title" className="section-title">
            At a Glance
          </h2>
          <div className="cards-2">
            <article className="card">
              <span className="icon-tile">
                <BadgeCheck aria-hidden="true" size={22} />
              </span>
              <h3>SEBI registration</h3>
              <p>
                SEBI Registered Investment Adviser, registration no. {SITE.sebiRia} (registration type:{" "}
                {SITE.registrationType}). BSE enrolment no. {SITE.bseEnrolment}. All regulatory details are on the{" "}
                <a href="/sebi-disclosures">SEBI Disclosures</a> page.
              </p>
            </article>
            <article className="card">
              <span className="icon-tile">
                <Building2 aria-hidden="true" size={22} />
              </span>
              <h3>Experience</h3>
              <p>
                22+ years in financial research, including roles at {SITE.formerEmployers.join(", ").replace(/, ([^,]*)$/, " and $1")}.
              </p>
            </article>
            <article className="card">
              <span className="icon-tile">
                <Newspaper aria-hidden="true" size={22} />
              </span>
              <h3>In the media</h3>
              <p>
                Shankar&apos;s articles have been published by{" "}
                {SITE.press.map((p, i) => (
                  <span key={p.name}>
                    {i > 0 && (i === SITE.press.length - 1 ? " and " : ", ")}
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      {p.name}
                    </a>
                  </span>
                ))}
                . See the <a href="/media">Media</a> page for podcasts.
              </p>
            </article>
            <article className="card">
              <span className="icon-tile">
                <MapPin aria-hidden="true" size={22} />
              </span>
              <h3>Location and contact</h3>
              <p>
                Based in {SITE.address.display}. Call or WhatsApp <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a>,
                or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="approach-title">
        <div className="container container-narrow">
          <h2 id="approach-title" className="section-title">
            How Shankar Works
          </h2>
          <ul className="check-list">
            <li>
              <strong>Trusted expertise.</strong> Two decades of financial research behind every recommendation.
            </li>
            <li>
              <strong>Bespoke solutions.</strong> Every financial situation is unique, so every plan is tailored to your
              needs and goals.
            </li>
            <li>
              <strong>Transparent communication.</strong> No hidden fees and no jargon: clear, straightforward guidance.
            </li>
            <li>
              <strong>Simple, flat fee.</strong> {formatInr(SITE.fee.firstYear)} for the first year of ongoing support,
              then {formatInr(SITE.fee.renewal)} a year, unrelated to your income or assets. Details on the{" "}
              <a href="/services">Services</a> page.
            </li>
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
