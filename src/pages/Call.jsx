import { BOOKING_WIDGET_URL, SITE } from "../site.js";
import { Embed, PageHero } from "../components/Shared.jsx";

export default function Call() {
  return (
    <>
      <PageHero
        title="Book a Consultation Call"
        image={1}
        intro="Pick a time that suits you for a call with Shankar K, SEBI Registered Investment Adviser."
      />
      <section className="section" aria-labelledby="booking-title">
        <div className="container">
          <h2 id="booking-title" className="section-title">
            Choose a Time
          </h2>
          <p className="section-lead">
            Select a date and time in the calendar below and confirm your details. On the call Shankar will understand
            your financial situation, goals and comfort with risk, and explain how his financial planning service and
            flat fee work. If you can&apos;t find a suitable slot, call or WhatsApp{" "}
            <a href={`tel:${SITE.phoneE164}`}>{SITE.phone}</a> or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
          <Embed src={BOOKING_WIDGET_URL} title="Booking calendar" className="booking-embed" height={900} />
        </div>
      </section>
    </>
  );
}
