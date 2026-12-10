/** /thank-you-call — React port of the BDA funnel's thank-you page. */
import { useEffect } from "react";
import { CalendarClock, Check, Download, MessageCircle, PhoneCall } from "lucide-react";
import { FUNNEL as F } from "./config.js";
import { downloadTeamVCard, formatPhone, getAttribution, initFunnelPage, trackEvent, whatsappUrl } from "./lib.js";
import { Faq, Ic, Steps, Testimonials, WhatsAppFloat } from "./parts.jsx";

const PHONE_LIKE = /^\+?[\d\s\-().]{7,20}$/;
const PII_PARAMS = [
  "invitee_email",
  "invitee_full_name",
  "invitee_first_name",
  "invitee_last_name",
  "text_reminder_number",
  ...Array.from({ length: 15 }, (_, i) => `answer_${i + 1}`),
];

/** Read Calendly's redirect params ("pass event details to your redirected page"). */
function readCalendlyParams(search) {
  let phone = (search.get("text_reminder_number") || "").trim();
  if (!phone) {
    for (let n = 1; n <= 15; n++) {
      const v = (search.get("answer_" + n) || "").trim();
      if (v && PHONE_LIKE.test(v) && v.replace(/\D/g, "").length >= 7) {
        phone = v;
        break;
      }
    }
  }
  return {
    inviteeUuid: (search.get("invitee_uuid") || "").trim(),
    email: (search.get("invitee_email") || "").trim(),
    fullName: (search.get("invitee_full_name") || "").trim(),
    phone,
  };
}

function trackBooking() {
  const url = new URL(window.location.href);
  const invitee = readCalendlyParams(url.searchParams);

  // Strip personal data from the address bar so it doesn't leak into analytics / shares.
  const cleaned = new URL(url.href);
  PII_PARAMS.forEach((p) => cleaned.searchParams.delete(p));
  if (cleaned.href !== url.href) window.history.replaceState(window.history.state, "", cleaned.href);

  if (!invitee.inviteeUuid) return;

  // Fire once per booking.
  const dedupeKey = "sk_booking_tracked_" + invitee.inviteeUuid;
  try {
    if (window.localStorage.getItem(dedupeKey)) return;
    window.localStorage.setItem(dedupeKey, String(Date.now()));
  } catch {
    /* storage blocked — still fire once for this page view */
  }

  const eventId = "mtg_" + invitee.inviteeUuid;
  trackEvent("booking_confirmed", { event_id: eventId, invitee_uuid: invitee.inviteeUuid, ...getAttribution() });
  if (window.fbq) window.fbq("track", "Schedule", {}, { eventID: eventId });
}

function StepCard({ n, icon, title, body, children }) {
  return (
    <div className="sk-step-card">
      <div className="sk-step-card-top">
        <span className="sk-step-num">{n}</span>
        <span className="sk-step-icon">
          <Ic as={icon} />
        </span>
      </div>
      <h3 className="sk-step-card-title">{title}</h3>
      <p className="sk-step-card-body">{body}</p>
      <div className="sk-step-card-foot">{children}</div>
    </div>
  );
}

export default function ThankYou() {
  useEffect(() => {
    initFunnelPage();
    trackBooking();
  }, []);

  return (
    <div className="sk-funnel">
      <section className="sk-hero sk-hero-ty">
        <div className="sk-wrap-3xl">
          <Steps
            steps={[
              { label: "Registered", state: "done" },
              { label: "Watch training", state: "done" },
              { label: "Book call", state: "done" },
            ]}
          />
          <div className="sk-confirm sk-fade-up">
            <span className="sk-confirm-badge">
              <Ic as={Check} strokeWidth={2.5} />
            </span>
            <h1 className="sk-h1 sk-h1-ty">{F.THANK_YOU_HEADLINE}</h1>
            <p className="sk-sub">{F.THANK_YOU_SUBHEADLINE}</p>
          </div>
          <div className="sk-todo">
            <h2 className="sk-todo-title">Do these now — two things before the call</h2>
            <div className="sk-todo-grid">
              <StepCard n={1} icon={PhoneCall} title="Save our number" body="So you recognise us when we call and don't miss it.">
                <p className="sk-phone">{formatPhone(F.TEAM_PHONE)}</p>
                <button
                  type="button"
                  className="sk-btn sk-btn-primary sk-btn-block sk-save-contact"
                  onClick={() => {
                    downloadTeamVCard();
                    trackEvent("save_contact_click");
                  }}
                >
                  <Ic as={Download} />
                  Save to contacts
                </button>
              </StepCard>
              <StepCard
                n={2}
                icon={MessageCircle}
                title="Confirm on WhatsApp"
                body="Send us a quick message so we know you'll be there. We'll share reminders here too."
              >
                <a
                  className="sk-btn sk-btn-wa sk-btn-block"
                  href={whatsappUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("whatsapp_confirm_click")}
                >
                  <Ic as={MessageCircle} />
                  Confirm on WhatsApp
                </a>
              </StepCard>
            </div>
            <p className="sk-reschedule">
              <Ic as={CalendarClock} />
              Can&apos;t make this time?{" "}
              <a href={F.RESCHEDULE_URL} onClick={() => trackEvent("reschedule_click")}>
                Reschedule
              </a>
            </p>
          </div>
        </div>
      </section>
      <Testimonials title="You're in good company" />
      <Faq />
      <WhatsAppFloat />
    </div>
  );
}
