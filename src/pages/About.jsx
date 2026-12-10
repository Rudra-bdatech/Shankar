import { SITE, formatInr } from "../site.js";

const list = (items) => items.join(", ").replace(/, ([^,]*)$/, " and $1");

/** /about body, shown inside the site's standard page template (same look as the Privacy Policy page). */
export default function About() {
  return (
    <>
      <p>
        Shankar K is a seasoned financial research expert with more than 22 years in the industry. He has worked with
        top-tier organisations like {list(SITE.formerEmployers)}. That experience has given him deep insight into how
        markets, products and financial institutions really work, and he now uses it to guide individuals and families
        through their own financial journey.
      </p>
      <p>
        His endeavour is to invest your money optimally so that you reach your financial objectives at the earliest. He
        focuses on asset allocation and risk management: getting the mix of investments right for your goals and your
        comfort with risk, so that you avoid bad decisions and poor outcomes along the way.
      </p>

      <h2>SEBI registration</h2>
      <p>
        SEBI Registered Investment Adviser, registration no. {SITE.sebiRia} (registration type:{" "}
        {SITE.registrationType}). BSE enrolment no. {SITE.bseEnrolment}. All regulatory details are on the{" "}
        <a href="/sebi-disclosures">SEBI Disclosures</a> page.
      </p>

      <h2>How Shankar works</h2>
      <ul>
        <li>
          <strong>Trusted expertise:</strong> two decades of financial research behind every recommendation.
        </li>
        <li>
          <strong>Bespoke solutions:</strong> every financial situation is unique, so every plan is tailored to your
          needs and goals.
        </li>
        <li>
          <strong>Transparent communication:</strong> no hidden fees and no jargon.
        </li>
        <li>
          <strong>Simple, flat fee:</strong> {formatInr(SITE.fee.firstYear)} for the first year of ongoing support, then{" "}
          {formatInr(SITE.fee.renewal)} a year, unrelated to your income or assets. See{" "}
          <a href="/services">Services</a>.
        </li>
      </ul>

      <h2>In the media</h2>
      <p>
        Shankar&apos;s articles have been published by{" "}
        {SITE.press.map((p, i) => (
          <span key={p.name}>
            {i > 0 && (i === SITE.press.length - 1 ? " and " : ", ")}
            <a href={p.url}>{p.name}</a>
          </span>
        ))}
        . Podcasts are on the <a href="/media">Media</a> page.
      </p>

      <h2>Contact</h2>
      <p>
        Based in {SITE.address.display}. Call or WhatsApp <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a>, email{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>, or <a href="/call">book a consultation call</a>.
      </p>
    </>
  );
}

export function NotFound() {
  return (
    <>
      <p>The page you were looking for doesn&apos;t exist or has moved.</p>
      <ul>
        <li>
          <a href="/">Home</a>: who Shankar K is and how he can help
        </li>
        <li>
          <a href="/services">Services</a>: what financial planning covers, and the fee
        </li>
        <li>
          <a href="/contact">Contact</a> or <a href="/call">book a call</a>
        </li>
        <li>
          <a href="/sitemap.xml">Sitemap</a> and <a href="/llms.txt">llms.txt</a> list every page
        </li>
      </ul>
    </>
  );
}
