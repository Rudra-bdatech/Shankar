import { CalendarCheck } from "lucide-react";
import { SITE, formatInr } from "../site.js";
import { CtaBand, PageHero } from "../components/Shared.jsx";

export const SERVICE_AREAS = [
  {
    title: "Budgeting and Cash Flow Management",
    text: "We assist you in crafting and sticking to a budget, monitoring your spending, and overseeing your cash flow.",
  },
  {
    title: "Debt Management",
    text: "We offer practical advice on cutting down and handling debt, along with a roadmap to clear existing liabilities effectively.",
  },
  {
    title: "Savings and Investment Planning",
    text: "We help you pinpoint your financial objectives and suggest fitting savings and investment approaches to reach them.",
  },
  {
    title: "Risk Management and Insurance",
    text: "We evaluate possible risks and suggest the right insurance coverage to safeguard you and your assets.",
  },
  {
    title: "Tax Planning",
    text: "We offer tactics to lessen your tax burden, making the most of tax-smart investments and write-offs.",
  },
  {
    title: "Retirement Planning",
    text: "We guide you in preparing for a worry-free retirement, calculating future costs and crafting a savings strategy.",
  },
];

export default function Services() {
  return (
    <>
      <PageHero title="Services" image={2} intro="Fee-only financial planning and investment advice from a SEBI Registered Investment Adviser." />

      <section className="section" aria-labelledby="fpa-title">
        <div className="container">
          <img
            className="rounded-photo wide-photo"
            src="/images/calculator-notes.jpg"
            alt="Working out a budget with a calculator and notes"
            width="640"
            height="426"
          />
          <h2 id="fpa-title" className="h3 spaced-top">
            Financial Planning &amp; Advisory
          </h2>
          <p>
            Financial planning is key to achieving financial well-being. It guides you through the maze of personal
            finance, helping you make smart choices. We equip you with the know-how and assurance to handle your money
            wisely and reach your financial aims. We get to know your specific financial standing, objectives, and
            comfort with risk. This lets us give you custom advice and plans, putting you in the driver&apos;s seat of
            your financial journey.
          </p>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="areas-title">
        <div className="container">
          <h2 id="areas-title" className="section-title">
            What Financial Planning Covers
          </h2>
          <div className="split split-top">
            <img
              src="/images/planning-overview.png"
              alt="Comprehensive financial planning overview: sensitivity analysis, financial health score, goal planning and more"
              width="1024"
              height="890"
              loading="lazy"
            />
            <div className="service-list">
              {SERVICE_AREAS.map((s) => (
                <div key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="process-title">
        <div className="container">
          <h2 id="process-title" className="section-title">
            The Process We Follow
          </h2>
          <img
            className="process-img"
            src="/images/process-we-follow.png"
            alt="The financial planning process Shankar follows, step by step"
            width="1280"
            height="720"
            loading="lazy"
          />
        </div>
      </section>

      <section className="section section-white" aria-labelledby="fee-title">
        <div className="container split">
          <div>
            <h2 id="fee-title" className="section-title section-title-left">
              What Does the Fee Entail?
            </h2>
            <p>
              Our pricing is simple and clear-cut, unrelated to your income or assets. We have an annual flat fee of{" "}
              <strong>{formatInr(SITE.fee.firstYear)}</strong> for ongoing support. After the first year, the annual fee
              for continued help and reviews is <strong>{formatInr(SITE.fee.renewal)}</strong>.
            </p>
            <p>
              Our clients see the value in investing in reliable, impartial advice. They understand that the benefits
              far outweigh the upfront cost. Unlike &ldquo;free&rdquo; advice that can end up being costly due to hidden
              fees or poor recommendations, our guidance is transparent and trustworthy. We help you sidestep bad
              financial products and hidden costs, enabling you to make well-informed choices. Each piece of advice we
              give is tailored to fit your specific financial goals and needs.
            </p>
            <table className="fee-table">
              <caption>Fees</caption>
              <tbody>
                <tr>
                  <th scope="row">First year, ongoing support</th>
                  <td>{formatInr(SITE.fee.firstYear)}</td>
                </tr>
                <tr>
                  <th scope="row">Each following year, continued help and reviews</th>
                  <td>{formatInr(SITE.fee.renewal)}</td>
                </tr>
              </tbody>
            </table>
            <a className="btn btn-primary btn-lg" href="/call">
              <CalendarCheck aria-hidden="true" size={18} />
              Book A Consultation Call
            </a>
          </div>
          <img
            className="fee-photo"
            src="/images/shankar-standing.png"
            alt="Shankar K"
            width="600"
            height="884"
            loading="lazy"
          />
        </div>
      </section>

      <CtaBand />
    </>
  );
}
