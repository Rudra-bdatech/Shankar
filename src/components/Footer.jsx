import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { DISCLAIMER, SITE } from "../site.js";
import { LinkedInButton } from "./Shared.jsx";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-col">
          <img src="/images/logo-white.png" alt={SITE.name} width="180" height="40" loading="lazy" />
          <p>
            {SITE.name} is a SEBI Registered Investment Adviser with SEBI RIA no: {SITE.sebiRia} &amp; BSE
            Enrolment no: {SITE.bseEnrolment}
          </p>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Quick Links</h2>
          <ul className="footer-list">
            <li>
              <a href="/about">About Shankar K</a>
            </li>
            <li>
              <a href="/services">Services and fees</a>
            </li>
            <li>
              <a href="/sebi-disclosures">SEBI Disclosures</a>
            </li>
            <li>
              <a href="/privacy-policy">Privacy Policy</a>
            </li>
            <li>
              <a href="https://scores.sebi.gov.in/" target="_blank" rel="noopener noreferrer">
                SEBI SCORES <ExternalLink aria-hidden="true" size={13} />
              </a>
            </li>
            <li>
              <a href="https://smartodr.in/login" target="_blank" rel="noopener noreferrer">
                SMART ODR <ExternalLink aria-hidden="true" size={13} />
              </a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Contact Info</h2>
          <ul className="footer-list footer-contact">
            <li>
              <MapPin aria-hidden="true" size={15} />
              <span>{SITE.address.display}</span>
            </li>
            <li>
              <Phone aria-hidden="true" size={15} />
              <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a>
            </li>
            <li>
              <Mail aria-hidden="true" size={15} />
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Get in Touch</h2>
          <p>Start your journey toward financial success.</p>
          <LinkedInButton />
        </div>
      </div>

      <div className="container footer-disclaimer">
        <p>
          <strong>Disclaimer:</strong> {DISCLAIMER}
        </p>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p suppressHydrationWarning>
            Copyright © {year} {SITE.name} | {SITE.role}
          </p>
          <p>Designed by BrandingChef</p>
        </div>
      </div>
    </footer>
  );
}
