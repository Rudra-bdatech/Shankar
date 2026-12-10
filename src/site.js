/**
 * Facts about Shankar K's practice, used across pages, structured data, llms.txt and the sitemap.
 * Change a fact here and every page, schema and agent file picks it up on the next build.
 */

/** Official address of the site, set at build time in vite.config.js. */
// eslint-disable-next-line no-undef
export const SITE_URL = typeof __SITE_URL__ !== "undefined" ? __SITE_URL__ : "https://shankark.com";

export const SITE = {
  name: "Shankar K",
  role: "SEBI Registered Investment Adviser",
  tagline:
    "Empowering Your Journey to Financial Success through Practical Financial Advice that You Can Count On.",
  description:
    "Shankar K is a SEBI Registered Investment Adviser (INA000017505) in Thane, Maharashtra, with 22+ years in financial research. He offers fee-only financial planning and investment advice: budgeting, debt management, savings and investment planning, insurance, tax and retirement planning.",
  sebiRia: "INA000017505",
  bseEnrolment: "1933",
  registrationType: "Individual",
  experienceYears: "22+",
  formerEmployers: ["Edelweiss", "Dun & Bradstreet", "NatWest"],
  phone: "+91 91373 90893",
  phoneE164: "+919137390893",
  whatsapp: "919137390893",
  email: "contact@shankark.com",
  regulatoryEmail: "shank_k@yahoo.com",
  address: {
    locality: "Thane",
    region: "Maharashtra",
    postalCode: "400604",
    country: "IN",
    display: "Thane, Maharashtra 400604",
  },
  linkedin: "https://www.linkedin.com/in/shankar-k-ria/",
  linkedinFollow:
    "https://www.linkedin.com/comm/mynetwork/discovery-see-all?usecase=PEOPLE_FOLLOWS&followMember=shankar-k-ria",
  fee: { firstYear: 11000, renewal: 5000, currency: "INR" },
  knowsAbout: [
    "Financial planning",
    "Investment advisory",
    "Retirement planning",
    "Tax planning",
    "Asset allocation",
    "Risk management and insurance",
    "Debt management",
    "Budgeting and cash flow management",
  ],
  press: [
    { name: "Moneycontrol", url: "https://www.moneycontrol.com/author/shankar-k-11801/", logo: "/images/press-moneycontrol.png" },
    { name: "ABP Live", url: "https://news.abplive.com/authors/amitabh-tiwari-and-k-shankar", logo: "/images/press-abp-live.png" },
    { name: "Yahoo", url: "https://www.yahoo.com/author/amitabh-tiwari_and_k_shankar/", logo: "/images/press-yahoo.png" },
  ],
};

/** Main menu, in order (as shown in the site header). */
export const NAV = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/media", label: "Media" },
  { href: "/sebi-disclosures", label: "SEBI Disclosures" },
  { href: "/free-training", label: "Free Training" },
  { href: "/contact", label: "Contact" },
];

export const BOOKING_WIDGET_URL = "https://api.leadconnectorhq.com/widget/booking/utAguQ4qUjUATJs7Nz0W";
export const CONTACT_FORM_URL = "https://links.shankark.com/widget/form/Ivmz3JR8AHQNeFdfJIFm";
export const TESTIMONIALS_EMBED_URL =
  "https://terstimonial-iframe.vercel.app/embed?direction=right&speed=fast&category=Under+Shankar+K";

export const DISCLAIMER =
  "Investment in securities market are subject to market risks. Read all the related documents carefully before investing. Registration granted by SEBI, enlistment of BSE and certification from NISM in no way guarantee performance of the Investment Adviser or provide assurance of returns to investors.";

export const formatInr = (n) => "Rs. " + n.toLocaleString("en-IN");
export const abs = (path) => SITE_URL + (path === "/" ? "/" : path);

/** What financial planning covers (Services page). */
export const SERVICE_AREAS = [
  { title: "Budgeting and Cash Flow Management", text: "We assist you in crafting and sticking to a budget, monitoring your spending, and overseeing your cash flow." },
  { title: "Debt Management", text: "We offer practical advice on cutting down and handling debt, along with a roadmap to clear existing liabilities effectively." },
  { title: "Savings and Investment Planning", text: "We help you pinpoint your financial objectives and suggest fitting savings and investment approaches to reach them." },
  { title: "Risk Management and Insurance", text: "We evaluate possible risks and suggest the right insurance coverage to safeguard you and your assets." },
  { title: "Tax Planning", text: "We offer tactics to lessen your tax burden, making the most of tax-smart investments and write-offs." },
  { title: "Retirement Planning", text: "We guide you in preparing for a worry-free retirement, calculating future costs and crafting a savings strategy." },
];

/** Podcast episodes on the Media page (YouTube IDs). */
export const PODCASTS = [
  { id: "2jIeQTWwFvU", title: "Podcast episode 1 with Shankar K" },
  { id: "hPnmkcJMDpE", title: "Podcast episode 2 with Shankar K" },
  { id: "QwnUYoI-L5s", title: "Podcast episode 3 with Shankar K" },
  { id: "YShRjxUHMhY", title: "Podcast episode 4 with Shankar K" },
];
