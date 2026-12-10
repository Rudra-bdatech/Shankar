import { Award, Briefcase, CheckCircle2, Handshake } from "lucide-react";
import { SITE, TESTIMONIALS_EMBED_URL } from "../site.js";
import { ConsultationBlock, Embed } from "../components/Shared.jsx";

const PILLARS = [
  {
    icon: Award,
    title: "Trusted Expertise",
    text: "With 22+ years in the financial industry, you're not just getting advice; you're gaining a wealth of experience to guide you.",
  },
  {
    icon: Briefcase,
    title: "Bespoke Solutions",
    text: "Every financial situation is unique. I offer tailored advice and customized plans to meet your specific needs and goals.",
  },
  {
    icon: Handshake,
    title: "Transparent Communication",
    text: "No hidden fees, no jargon. Just clear, straightforward financial guidance that you can trust.",
  },
];

export const HOME_FAQ = [
  {
    q: "Who is Shankar K?",
    a: `Shankar K is a SEBI Registered Investment Adviser (registration no. ${SITE.sebiRia}, BSE enrolment no. ${SITE.bseEnrolment}) based in Thane, Maharashtra, with 22+ years in financial research at organisations such as Edelweiss, Dun & Bradstreet and NatWest.`,
  },
  {
    q: "What services does Shankar K offer?",
    a: "Financial planning and investment advice: budgeting and cash flow, debt management, savings and investment planning, risk management and insurance, tax planning and retirement planning.",
  },
  {
    q: "How much does financial planning with Shankar K cost?",
    a: "A flat annual fee of Rs. 11,000 for the first year of ongoing support, then Rs. 5,000 a year for continued help and reviews. The fee does not depend on your income or assets.",
  },
  {
    q: "How do I book a consultation?",
    a: `Book a call online at shankark.com/call, call or WhatsApp ${SITE.phone}, or email ${SITE.email}.`,
  },
];

export default function Home() {
  return (
    <>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <h1>Shankar K</h1>
            <p className="home-hero-role">SEBI Registered Investment Adviser</p>
            <p className="home-hero-text">{SITE.tagline}</p>
            <a className="btn btn-white btn-lg" href="/call">
              Book A Consultation Call
            </a>
            <ul className="hero-badges" aria-label="Why clients choose Shankar">
              {["Trusted", "Experienced", "Professional"].map((t) => (
                <li key={t}>
                  <CheckCircle2 aria-hidden="true" size={16} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <img
            className="home-hero-photo"
            src="/images/shankar-hero.png"
            alt="Shankar K, SEBI Registered Investment Adviser"
            width="600"
            height="884"
            fetchPriority="high"
          />
        </div>
      </section>

      <section className="press" aria-labelledby="press-title">
        <div className="container">
          <h2 id="press-title" className="press-title">
            As Featured In:
          </h2>
          <ul className="press-logos">
            {SITE.press.map((p) => (
              <li key={p.name}>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  <img src={p.logo} alt={`${p.name}: articles by Shankar K`} width="200" height="100" loading="lazy" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section-blob" aria-labelledby="coach-title">
        <div className="container">
          <h2 id="coach-title" className="section-title">
            Meet Your Financial Coach
          </h2>
          <div className="split">
            <div>
              <h3 className="h3">About Shankar K</h3>
              <p>
                Shankar is a seasoned financial research expert with more than 22+ years in the industry. He has
                worked with top-tier organizations like Edelweiss, Dun &amp; Bradstreet, and NatWest. His rich
                experience has equipped him with deep insights into the financial world, making him a reliable guide
                for your financial journey. His endeavour is to optimally invest your money so as to help achieve your
                financial objectives at the earliest.
              </p>
              <ul className="employers" aria-label="Organisations Shankar has worked with">
                {[1, 2, 3].map((n, i) => (
                  <li key={n}>
                    <img
                      src={`/images/employer-${n}.png`}
                      alt={SITE.formerEmployers[i]}
                      width="200"
                      height="100"
                      loading="lazy"
                    />
                  </li>
                ))}
              </ul>
              <a className="btn btn-outline-primary" href="/about">
                More about Shankar
              </a>
            </div>
            <img
              className="rounded-photo"
              src="/images/shankar-desk.png"
              alt="Shankar K at work"
              width="640"
              height="426"
              loading="lazy"
            />
          </div>

          <h2 className="section-title section-title-spaced">Your Pathway to Financial Success</h2>
          <p className="section-lead">
            Shankar can help you navigate the complex financial landscape and achieve your goals.
          </p>
          <div className="split">
            <img
              className="rounded-photo"
              src="/images/counting-money.jpg"
              alt="Counting money at a desk"
              width="640"
              height="426"
              loading="lazy"
            />
            <div>
              <h3 className="h3">Financial Planning &amp; Advisory</h3>
              <p>
                With 22+ years in the industry, Shankar specializes in personalized investment strategies, retirement
                planning, and tax optimization. His approach is tailored to your financial goals and risk tolerance,
                ensuring you make informed decisions for long-term success. He focuses on asset allocation and risk
                management to maximize returns and minimize risks, empowering you to achieve financial well-being, such
                that you avoid bad decisions and poor outcomes in your investment journey.
              </p>
              <a className="btn btn-outline-primary" href="/services">
                Read More
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="wellness-title">
        <div className="container">
          <h2 id="wellness-title" className="section-title">
            Committed to Your Financial Wellness
          </h2>
          <p className="section-lead">Shankar believes that financial fitness is a crucial part of overall well-being.</p>
          <div className="cards-3">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <article className="card" key={title}>
                <span className="icon-tile">
                  <Icon aria-hidden="true" size={22} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="faq-title">
        <div className="container container-narrow">
          <h2 id="faq-title" className="section-title">
            Common Questions
          </h2>
          <div className="faq-list">
            {HOME_FAQ.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>
                  <h3>{f.q}</h3>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="clients-title">
        <div className="container">
          <h2 id="clients-title" className="section-title">
            Words from Satisfied Clients
          </h2>
          <p className="section-lead">
            Client reviews of Shankar&apos;s financial planning. <a href="/testimonials">See all testimonials</a>.
          </p>
          <Embed src={TESTIMONIALS_EMBED_URL} title="Client testimonials" className="testimonial-embed" height={400} />
        </div>
      </section>

      <ConsultationBlock />
    </>
  );
}
