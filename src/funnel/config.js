/**
 * Training-funnel configuration (Shankar K), for /free-training and /thank-you-call.
 * Anything marked TODO is a placeholder: replace it with the real value before sending traffic to the funnel.
 */
export const FUNNEL = {
  // ---------------------------------------------------------------- Video
  /** TODO: Vimeo video ID (the number in vimeo.com/123456789). TEST VIDEO: "Sintel" (14:48) — replace with the real training. */
  VIMEO_VIDEO_ID: "59785024",
  /** Optional privacy hash for unlisted videos (the part after the ID in vimeo.com/123456789/abcdef1234). */
  VIMEO_HASH: "",

  /** Seconds of real watching required before the booking button unlocks. Set to 10 while testing. */
  UNLOCK_SECONDS: 600,
  /** How long saved watch progress is kept in the visitor's browser. */
  RESUME_DAYS: 30,

  // -------------------------------------------------------------- Booking
  /**
   * Where "Book my call" goes. Saved UTM / click-ID params are appended automatically.
   * TEMPORARY: points straight to the thank-you page. Before sending real traffic, replace with
   * the booking calendar URL and set the calendar's redirect to /thank-you-call.
   */
  BOOKING_URL: "/thank-you-call",
  /** TODO: Reschedule link (or the booking page if there's no dedicated one). */
  RESCHEDULE_URL: "/call",

  // ------------------------------------------------------- Contact / vCard
  /** WhatsApp number in international format, digits only (no +, spaces or dashes). */
  WHATSAPP_NUMBER: "919137390893",
  WHATSAPP_MESSAGE: "Hi Shankar, I just booked my strategy call. Confirming I'll be available.",
  TEAM_DISPLAY_NAME: "Shankar K (SEBI RIA)",
  TEAM_ORGANISATION: "Shankar K",
  /** Phone number the call comes from, in +<country><number> format. */
  TEAM_PHONE: "+919137390893",
  TEAM_EMAIL: "contact@shankark.com",
  TEAM_WEBSITE: "https://shankark.com",

  // ---------------------------------------------------------------- Copy
  TRAINING_HEADLINE: "How to build lasting wealth without guessing the market",
  TRAINING_SUBHEADLINE:
    "Watch the full training. Your free strategy call unlocks once you've seen the key parts — so we spend the call on your financial plan, not the basics.",

  THANK_YOU_HEADLINE: "Your call is confirmed",
  THANK_YOU_SUBHEADLINE: "We will call you on the number you booked with.",

  // ----------------------------------------------------- Social proof
  /**
   * Testimonial cards for the thank-you page. Left empty, so the page shows the live
   * client-testimonial slider (TESTIMONIALS_EMBED_URL) instead. Format: { quote, name, role, result? }.
   */
  TESTIMONIALS: [],
  TESTIMONIALS_EMBED_URL:
    "https://terstimonial-iframe.vercel.app/embed?direction=right&speed=fast&category=Under+Shankar+K",

  TRUSTED_BY_TITLE: "As featured in",
  TRUSTED_BY: [
    { name: "Moneycontrol", logo: "/images/press-moneycontrol.png" },
    { name: "ABP Live", logo: "/images/press-abp-live.png" },
    { name: "Yahoo", logo: "/images/press-yahoo.png" },
  ],

  /** TODO: Review and edit the FAQ answers. */
  FAQ: [
    {
      q: "Is the call really free?",
      a: "Yes. The strategy call is free and there is no obligation to buy anything. If we're not a fit for your goals, we'll tell you.",
    },
    {
      q: "Who will call me?",
      a: "Shankar K, SEBI Registered Investment Adviser (INA000017505), will call you on the number you booked with, at the time you picked.",
    },
    {
      q: "How long is the call?",
      a: "Around 30 minutes. Please be somewhere quiet where you can talk openly about your finances.",
    },
    {
      q: "What should I prepare?",
      a: "A rough idea of your monthly income and expenses, your existing investments and insurance, and your key financial goals for the next 5–15 years. That's enough.",
    },
    {
      q: "Do you sell mutual funds or insurance?",
      a: "No. As a SEBI Registered Investment Adviser we give fee-only advice and take no commissions on any product.",
    },
    {
      q: "What if I need to reschedule?",
      a: "Use the reschedule link on this page or in your confirmation message. Please reschedule rather than miss the call.",
    },
  ],

  // -------------------------------------------------------- Tracking
  /** TODO: Meta Pixel ID (numbers only). Empty = pixel not loaded. */
  META_PIXEL_ID: "",
  /** TODO: Google Tag Manager container ID ("GTM-XXXX") or GA4 measurement ID ("G-XXXX"). Empty = not loaded. */
  GOOGLE_TAG_ID: "",
};
