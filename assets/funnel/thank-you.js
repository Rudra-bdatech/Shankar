/**
 * /thank-you-call — plain-JS port of the BDA funnel's routes/thank-you-call.tsx.
 */
(function () {
  "use strict";
  var F = window.FUNNEL;
  var S = window.SKFunnel;
  var icon = S.icon;
  var root = document.getElementById("sk-thank-you");
  if (!root) return;

  // ------------------------------------------------------- booking tracking

  var PHONE_LIKE = /^\+?[\d\s\-().]{7,20}$/;
  var PII_PARAMS = [
    "invitee_email",
    "invitee_full_name",
    "invitee_first_name",
    "invitee_last_name",
    "text_reminder_number",
  ];
  for (var i = 1; i <= 15; i++) PII_PARAMS.push("answer_" + i);

  /** Read Calendly's redirect params ("pass event details to your redirected page"). */
  function readCalendlyParams(search) {
    var phone = (search.get("text_reminder_number") || "").trim();
    if (!phone) {
      for (var n = 1; n <= 15; n++) {
        var v = (search.get("answer_" + n) || "").trim();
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
      phone: phone,
    };
  }

  (function trackBooking() {
    var url = new URL(window.location.href);
    var invitee = readCalendlyParams(url.searchParams);

    // Strip personal data from the address bar so it doesn't leak into analytics / shares.
    var cleaned = new URL(url.href);
    PII_PARAMS.forEach(function (p) { cleaned.searchParams.delete(p); });
    if (cleaned.href !== url.href) window.history.replaceState(window.history.state, "", cleaned.href);

    if (!invitee.inviteeUuid) return;

    // Fire once per booking.
    var dedupeKey = "sk_booking_tracked_" + invitee.inviteeUuid;
    try {
      if (window.localStorage.getItem(dedupeKey)) return;
      window.localStorage.setItem(dedupeKey, String(Date.now()));
    } catch (e) {
      /* storage blocked — still fire once for this page view */
    }

    var eventId = "mtg_" + invitee.inviteeUuid;
    S.trackEvent(
      "booking_confirmed",
      Object.assign({ event_id: eventId, invitee_uuid: invitee.inviteeUuid }, S.getAttribution())
    );
    if (window.fbq) window.fbq("track", "Schedule", {}, { eventID: eventId });
  })();

  // ------------------------------------------------------------------ markup

  function stepCard(n, iconName, title, body, inner) {
    return (
      '<div class="sk-step-card">' +
      '<div class="sk-step-card-top"><span class="sk-step-num">' + n + "</span>" +
      '<span class="sk-step-icon">' + icon(iconName) + "</span></div>" +
      '<h3 class="sk-step-card-title">' + S.esc(title) + "</h3>" +
      '<p class="sk-step-card-body">' + S.esc(body) + "</p>" +
      '<div class="sk-step-card-foot">' + inner + "</div></div>"
    );
  }

  root.innerHTML =
    '<section class="sk-hero sk-hero-ty">' +
    '<div class="sk-wrap-3xl">' +
    '<ol class="sk-steps" id="sk-steps" aria-label="Your progress"></ol>' +
    '<div class="sk-confirm sk-fade-up">' +
    '<span class="sk-confirm-badge">' + icon("check", "", { strokeWidth: 2.5 }) + "</span>" +
    '<h1 class="sk-h1 sk-h1-ty">' + S.esc(F.THANK_YOU_HEADLINE) + "</h1>" +
    '<p class="sk-sub">' + S.esc(F.THANK_YOU_SUBHEADLINE) + "</p>" +
    "</div>" +
    '<div class="sk-todo">' +
    '<h2 class="sk-todo-title">Do these now — two things before the call</h2>' +
    '<div class="sk-todo-grid">' +
    stepCard(
      1,
      "phone-call",
      "Save our number",
      "So you recognise us when we call and don't miss it.",
      '<p class="sk-phone">' + S.esc(S.formatPhone(F.TEAM_PHONE)) + "</p>" +
        '<button type="button" class="sk-btn sk-btn-primary sk-btn-block sk-save-contact" id="sk-save-contact">' +
        icon("download") + "Save to contacts</button>"
    ) +
    stepCard(
      2,
      "message-circle",
      "Confirm on WhatsApp",
      "Send us a quick message so we know you'll be there. We'll share reminders here too.",
      '<a class="sk-btn sk-btn-wa sk-btn-block" id="sk-wa-confirm" href="' + S.esc(S.whatsappUrl()) +
        '" target="_blank" rel="noopener noreferrer">' + icon("message-circle") + "Confirm on WhatsApp</a>"
    ) +
    "</div>" +
    '<p class="sk-reschedule">' + icon("calendar-clock") + "Can't make this time? " +
    '<a id="sk-reschedule" href="' + S.esc(F.RESCHEDULE_URL) + '">Reschedule</a></p>' +
    "</div>" +
    "</div>" +
    "</section>" +
    '<section class="sk-section" id="sk-testimonials"></section>' +
    '<section class="sk-section" id="sk-faq"></section>';

  S.renderSteps(document.getElementById("sk-steps"), [
    { label: "Registered", state: "done" },
    { label: "Watch training", state: "done" },
    { label: "Book call", state: "done" },
  ]);
  S.renderTestimonials(document.getElementById("sk-testimonials"), "You're in good company");
  S.renderFaq(document.getElementById("sk-faq"));

  document.getElementById("sk-save-contact").addEventListener("click", function () {
    S.downloadTeamVCard();
    S.trackEvent("save_contact_click");
  });
  document.getElementById("sk-wa-confirm").addEventListener("click", function () {
    S.trackEvent("whatsapp_confirm_click");
  });
  document.getElementById("sk-reschedule").addEventListener("click", function () {
    S.trackEvent("reschedule_click");
  });
})();
