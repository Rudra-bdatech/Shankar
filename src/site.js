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

/** Main menu, in order. */
export const NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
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
