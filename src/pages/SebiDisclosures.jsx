import { FileText, Scale, ShieldCheck, TriangleAlert } from "lucide-react";
import { SITE } from "../site.js";
import { PageHero } from "../components/Shared.jsx";

export default function SebiDisclosures() {
  return (
    <>
      <PageHero
        title="SEBI Disclosures"
        image={5}
        intro="This page contains all the regulatory disclosures required to be displayed on the website."
      />

      <section className="section" aria-labelledby="reg-title">
        <div className="container">
          <h2 id="reg-title" className="section-title">
            SEBI Registration Details
          </h2>
          <dl className="reg-details">
            <div>
              <dt>Name</dt>
              <dd>{SITE.name}</dd>
            </div>
            <div>
              <dt>SEBI RIA registration no.</dt>
              <dd>{SITE.sebiRia}</dd>
            </div>
            <div>
              <dt>BSE enrolment no.</dt>
              <dd>{SITE.bseEnrolment}</dd>
            </div>
            <div>
              <dt>Registration type</dt>
              <dd>{SITE.registrationType}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${SITE.regulatoryEmail}`}>{SITE.regulatoryEmail}</a>
              </dd>
            </div>
          </dl>

          <div className="cards-2 spaced-top">
            <article className="card">
              <span className="icon-tile">
                <ShieldCheck aria-hidden="true" size={22} />
              </span>
              <h3>SEBI Investor Charter</h3>
              <p>
                To facilitate investor awareness, SEBI has created an &lsquo;Investor Charter&rsquo; pertaining to
                Investment Advisers, available below for your reference.
              </p>
              <a className="btn btn-primary" href="/docs/investor-charter-july-2025.pdf">
                <FileText aria-hidden="true" size={16} />
                Read the Investor Charter (PDF)
              </a>
            </article>
            <article className="card">
              <span className="icon-tile">
                <TriangleAlert aria-hidden="true" size={22} />
              </span>
              <h3>Regulatory Complaints Disclosure</h3>
              <p>
                SEBI mandates all RIAs to display the complaints status on the website, as linked below. Investors can
                first contact the intermediary in case of complaints, in our case through the{" "}
                <a href="/contact">contact page</a>. The SEBI SCORES website, which lets investors log complaints against
                listed companies or intermediaries, is at <a href="https://scores.sebi.gov.in/">scores.sebi.gov.in</a>,
                and online dispute resolution is available through SMART ODR.
              </p>
              <a className="btn btn-primary" href="https://smartodr.in/terms-and-conditions" target="_blank" rel="noopener noreferrer">
                <Scale aria-hidden="true" size={16} />
                SMART ODR terms and conditions
              </a>
            </article>
            <article className="card">
              <h3>Latest Status Reports</h3>
              <p>The monthly status of complaints received, resolved and pending.</p>
              <a className="btn btn-outline-primary" href="/status-report">
                View the status report
              </a>
            </article>
            <article className="card">
              <h3>Grievance &amp; Escalation</h3>
              <p>How to raise a grievance and whom to escalate it to if it is not resolved.</p>
              <a className="btn btn-outline-primary" href="/grievance-escalation">
                View the grievance and escalation process
              </a>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
