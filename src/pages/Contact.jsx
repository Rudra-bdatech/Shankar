import { Mail, MapPin, MessageCircle } from "lucide-react";
import { SITE } from "../site.js";
import { ConsultationBlock, LinkedInButton, PageHero } from "../components/Shared.jsx";

export default function Contact() {
  return (
    <>
      <PageHero title="Contact" image={6} intro="Reach Shankar K by WhatsApp, phone or email, or book a consultation call." />

      <section className="section" aria-labelledby="details-title">
        <div className="container">
          <p className="eyebrow">Get in Touch</p>
          <h2 id="details-title" className="section-title section-title-left">
            Contact Details
          </h2>
          <ul className="contact-list">
            <li>
              <span className="icon-tile">
                <MapPin aria-hidden="true" size={20} />
              </span>
              <div>
                <h3>Address</h3>
                <p>{SITE.address.display}, India</p>
              </div>
            </li>
            <li>
              <span className="icon-tile">
                <MessageCircle aria-hidden="true" size={20} />
              </span>
              <div>
                <h3>WhatsApp and phone</h3>
                <p>
                  <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    {SITE.phone}
                  </a>
                </p>
              </div>
            </li>
            <li>
              <span className="icon-tile">
                <Mail aria-hidden="true" size={20} />
              </span>
              <div>
                <h3>Email</h3>
                <p>
                  <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                </p>
              </div>
            </li>
          </ul>
          <p>
            To book a time directly, use the <a href="/call">online booking calendar</a>.
          </p>
          <LinkedInButton />
        </div>
      </section>

      <ConsultationBlock />
    </>
  );
}
