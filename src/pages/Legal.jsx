import { ExternalLink } from "lucide-react";
import { SITE, SITE_URL, TESTIMONIALS_EMBED_URL } from "../site.js";
import { CtaBand, Embed, PageHero } from "../components/Shared.jsx";

export function PrivacyPolicy() {
  return (
    <>
      <PageHero title="Privacy Policy" image={2} />
      <section className="section">
        <div className="container container-narrow prose">
          <h2>Who we are</h2>
          <p>
            Our website address is: <a href="/">{SITE_URL.replace(/^https?:\/\//, "")}</a>.
          </p>

          <h2>Comments</h2>
          <p>
            When visitors leave comments on the site we collect the data shown in the comments form, and also the
            visitor&rsquo;s IP address and browser user agent string to help spam detection.
          </p>
          <p>
            An anonymized string created from your email address (also called a hash) may be provided to the Gravatar
            service to see if you are using it. The Gravatar service privacy policy is available here:{" "}
            <a href="https://automattic.com/privacy/">https://automattic.com/privacy/</a>. After approval of your comment,
            your profile picture is visible to the public in the context of your comment.
          </p>

          <h2>Media</h2>
          <p>
            If you upload images to the website, you should avoid uploading images with embedded location data (EXIF
            GPS) included. Visitors to the website can download and extract any location data from images on the
            website.
          </p>

          <h2>Cookies</h2>
          <p>
            If you leave a comment on our site you may opt-in to saving your name, email address and website in
            cookies. These are for your convenience so that you do not have to fill in your details again when you leave
            another comment. These cookies will last for one year.
          </p>
          <p>
            If you visit our login page, we will set a temporary cookie to determine if your browser accepts cookies.
            This cookie contains no personal data and is discarded when you close your browser.
          </p>
          <p>
            When you log in, we will also set up several cookies to save your login information and your screen display
            choices. Login cookies last for two days, and screen options cookies last for a year. If you select
            &ldquo;Remember Me&rdquo;, your login will persist for two weeks. If you log out of your account, the login
            cookies will be removed.
          </p>
          <p>
            If you edit or publish an article, an additional cookie will be saved in your browser. This cookie includes
            no personal data and simply indicates the post ID of the article you just edited. It expires after 1 day.
          </p>

          <h2>Embedded content from other websites</h2>
          <p>
            Articles on this site may include embedded content (e.g. videos, images, articles, etc.). Embedded content
            from other websites behaves in the exact same way as if the visitor has visited the other website.
          </p>
          <p>
            These websites may collect data about you, use cookies, embed additional third-party tracking, and monitor
            your interaction with that embedded content, including tracking your interaction with the embedded content
            if you have an account and are logged in to that website.
          </p>

          <h2>Who we share your data with</h2>
          <p>If you request a password reset, your IP address will be included in the reset email.</p>

          <h2>How long we retain your data</h2>
          <p>
            If you leave a comment, the comment and its metadata are retained indefinitely. This is so we can recognize
            and approve any follow-up comments automatically instead of holding them in a moderation queue.
          </p>
          <p>
            For users that register on our website (if any), we also store the personal information they provide in
            their user profile. All users can see, edit, or delete their personal information at any time (except they
            cannot change their username). Website administrators can also see and edit that information.
          </p>

          <h2>What rights you have over your data</h2>
          <p>
            If you have an account on this site, or have left comments, you can request to receive an exported file of
            the personal data we hold about you, including any data you have provided to us. You can also request that
            we erase any personal data we hold about you. This does not include any data we are obliged to keep for
            administrative, legal, or security purposes.
          </p>

          <h2>Where we send your data</h2>
          <p>Visitor comments may be checked through an automated spam detection service.</p>

          <h2>Contact</h2>
          <p>
            For any privacy question, email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}

export function Testimonials() {
  return (
    <>
      <PageHero eyebrow="What my clients say" title="Testimonials" image={3} />
      <section className="section" aria-labelledby="t-title">
        <div className="container">
          <h2 id="t-title" className="section-title">
            Clients I&apos;ve Helped
          </h2>
          <p className="section-lead">
            Reviews from clients of {SITE.name}&apos;s financial planning and investment advisory service. They describe
            planning for retirement, getting their finances under control and building a clear investment structure.
          </p>
          <Embed src={TESTIMONIALS_EMBED_URL} title="Client testimonials" className="testimonial-embed" height={400} />
        </div>
      </section>
      <CtaBand />
    </>
  );
}

function DocPage({ title, intro, children, src, openUrl, height, linkLabel, image }) {
  return (
    <>
      <PageHero title={title} image={image} intro={intro} />
      <section className="section">
        <div className="container">
          <div className="prose prose-wide">{children}</div>
          <p>
            <a className="btn btn-outline-primary" href={openUrl} target="_blank" rel="noopener noreferrer">
              {linkLabel} <ExternalLink aria-hidden="true" size={15} />
            </a>
          </p>
          <Embed src={src} title={title} className="doc-embed" height={height} />
        </div>
      </section>
    </>
  );
}

const SHEET = "1iD5wHkL6GEJj8bOWJCoRVp66P_B67XeJlhQ-b0SGKbo";
const DOC = "1ED9hRjBPOtQnHk2AH4WDtdv3-X9QzFQDVbbIzuPxQN8";

export function StatusReport() {
  return (
    <DocPage
      title="Status Report"
      image={4}
      intro="Complaints status report, published as required by SEBI for Registered Investment Advisers."
      src={`https://docs.google.com/spreadsheets/d/${SHEET}/preview`}
      openUrl={`https://docs.google.com/spreadsheets/d/${SHEET}/view`}
      linkLabel="Open the status report in Google Sheets"
      height={1500}
    >
      <p>
        SEBI requires every Registered Investment Adviser to publish the status of complaints on its website. The
        report below, for {SITE.name} (SEBI RIA no. {SITE.sebiRia}), is updated every month. It shows the complaints
        brought forward from the previous month, received, resolved and pending, by source (investors, SEBI SCORES and
        others), and a month-by-month trend for the last twelve months.
      </p>
      <p>
        If you have a complaint, first contact us through the <a href="/contact">contact page</a>. If it is not
        resolved, see the <a href="/grievance-escalation">grievance and escalation process</a>, SEBI SCORES at{" "}
        <a href="https://scores.sebi.gov.in/">scores.sebi.gov.in</a> or SMART ODR at{" "}
        <a href="https://smartodr.in/login">smartodr.in</a>.
      </p>
    </DocPage>
  );
}

export function GrievanceEscalation() {
  return (
    <DocPage
      title="Grievance & Escalation"
      image={5}
      intro="How to raise a grievance with Shankar K and how to escalate it if it is not resolved."
      src={`https://docs.google.com/document/d/${DOC}/preview`}
      openUrl={`https://docs.google.com/document/d/${DOC}/view`}
      linkLabel="Open the grievance and escalation matrix in Google Docs"
      height={1400}
    >
      <p>
        If you have a grievance about the investment advisory service of {SITE.name} (SEBI RIA no. {SITE.sebiRia}),
        first raise it directly: email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call{" "}
        <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a>. The escalation matrix below gives the adviser&apos;s
        registration details and address, the SEBI regional office to contact, and the grievance redressal mechanism,
        including the dedicated channels for accessibility-related complaints.
      </p>
      <p>
        If your grievance is not resolved, you can lodge a complaint with SEBI on SCORES at{" "}
        <a href="https://scores.sebi.gov.in/">scores.sebi.gov.in</a>, and after that pursue online conciliation or
        arbitration through SMART ODR at <a href="https://smartodr.in/login">smartodr.in</a>. The monthly complaints
        figures are on the <a href="/status-report">status report</a> page.
      </p>
    </DocPage>
  );
}

export function NotFound() {
  return (
    <>
      <PageHero title="Page not found" image={6} intro="The page you were looking for doesn't exist or has moved." />
      <section className="section">
        <div className="container container-narrow prose">
          <h2>Where to go next</h2>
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
        </div>
      </section>
    </>
  );
}
