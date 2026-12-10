/**
 * Every page of the site: its path, component, search/social metadata and structured data (JSON-LD).
 * The prerender script turns each entry into static HTML, a Markdown copy, a sitemap entry and an llms.txt line.
 */
import { NAV, SITE, abs } from "./site.js";
import Home, { HOME_FAQ } from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Services, { SERVICE_AREAS } from "./pages/Services.jsx";
import Media, { PODCASTS } from "./pages/Media.jsx";
import SebiDisclosures from "./pages/SebiDisclosures.jsx";
import Contact from "./pages/Contact.jsx";
import Call from "./pages/Call.jsx";
import { GrievanceEscalation, NotFound, PrivacyPolicy, StatusReport, Testimonials } from "./pages/Legal.jsx";
import FreeTraining from "./funnel/FreeTraining.jsx";
import ThankYou from "./funnel/ThankYou.jsx";

const ORG_ID = abs("/") + "#organization";
const PERSON_ID = abs("/") + "#shankar-k";
const WEBSITE_ID = abs("/") + "#website";

const postalAddress = {
  "@type": "PostalAddress",
  addressLocality: SITE.address.locality,
  addressRegion: SITE.address.region,
  postalCode: SITE.address.postalCode,
  addressCountry: SITE.address.country,
};

/** Entities shared by every page: the practice, Shankar himself and the website. */
const baseGraph = () => [
  {
    "@type": ["Organization", "FinancialService"],
    "@id": ORG_ID,
    name: SITE.name,
    alternateName: `${SITE.name}, ${SITE.role}`,
    url: abs("/"),
    logo: { "@type": "ImageObject", url: abs("/images/logo.png"), width: 280, height: 62 },
    image: abs("/images/shankar-hero.png"),
    description: SITE.description,
    email: SITE.email,
    telephone: SITE.phoneE164,
    address: postalAddress,
    areaServed: { "@type": "Country", name: "India" },
    priceRange: "Rs. 5,000 to Rs. 11,000 a year",
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: SITE.phoneE164,
        email: SITE.email,
        areaServed: "IN",
      },
    ],
    founder: { "@id": PERSON_ID },
    knowsAbout: SITE.knowsAbout,
    keywords: "SEBI Registered Investment Adviser, financial planning, investment advisory, retirement planning, tax planning",
    sameAs: [SITE.linkedin],
  },
  {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.name,
    url: abs("/about"),
    description:
      "SEBI Registered Investment Adviser (INA000017505) and financial research expert with 22+ years in the industry, formerly with Edelweiss, Dun & Bradstreet and NatWest.",
    jobTitle: SITE.role,
    image: abs("/images/shankar-hero.png"),
    email: SITE.email,
    telephone: SITE.phoneE164,
    address: postalAddress,
    worksFor: { "@id": ORG_ID },
    knowsAbout: SITE.knowsAbout,
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      name: `SEBI Registered Investment Adviser, registration no. ${SITE.sebiRia}`,
      credentialCategory: "Regulatory registration",
      recognizedBy: { "@type": "GovernmentOrganization", name: "Securities and Exchange Board of India", url: "https://www.sebi.gov.in/" },
    },
    sameAs: [SITE.linkedin, ...SITE.press.map((p) => p.url)],
  },
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: abs("/"),
    name: SITE.name,
    description: SITE.description,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-IN",
  },
];

const webPage = (route, type = "WebPage", extra = {}) => ({
  "@type": type,
  "@id": abs(route.path) + "#webpage",
  url: abs(route.path),
  name: route.title,
  description: route.description,
  isPartOf: { "@id": WEBSITE_ID },
  about: { "@id": ORG_ID },
  inLanguage: "en-IN",
  ...extra,
});

const breadcrumbs = (route) => ({
  "@type": "BreadcrumbList",
  "@id": abs(route.path) + "#breadcrumb",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
    { "@type": "ListItem", position: 2, name: route.label, item: abs(route.path) },
  ],
});

const faqPage = (route, faq) => ({
  "@type": "FAQPage",
  "@id": abs(route.path) + "#faq",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

const innerPage = (type) => (route) => [
  webPage(route, type, { breadcrumb: { "@id": abs(route.path) + "#breadcrumb" } }),
  breadcrumbs(route),
];

export const ROUTES = [
  {
    path: "/",
    label: "Home",
    component: Home,
    title: "Shankar K | SEBI Registered Investment Adviser in Thane, Financial Planning",
    description:
      "Shankar K is a SEBI Registered Investment Adviser (INA000017505) in Thane with 22+ years of experience, offering fee-only financial planning and investment advice for a flat annual fee.",
    keywords:
      "Shankar K, SEBI Registered Investment Adviser, SEBI RIA Thane, financial planning, investment advisory, retirement planning, tax planning, fee-only financial adviser",
    priority: "1.0",
    schema: (route) => [
      webPage(route, "WebPage", { mainEntity: { "@id": ORG_ID } }),
      {
        "@type": "ItemList",
        "@id": abs("/") + "#site-pages",
        name: "Pages on shankark.com",
        itemListElement: NAV.filter((n) => n.href !== "/").map((n, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.label,
          url: abs(n.href),
        })),
      },
      faqPage(route, HOME_FAQ),
    ],
  },
  {
    path: "/about",
    label: "About",
    component: About,
    title: "About Shankar K | SEBI Registered Investment Adviser",
    description:
      "About Shankar K: SEBI Registered Investment Adviser (INA000017505) in Thane, Maharashtra, with 22+ years in financial research at Edelweiss, Dun & Bradstreet and NatWest.",
    priority: "0.9",
    schema: (route) => [
      webPage(route, "AboutPage", { mainEntity: { "@id": PERSON_ID }, breadcrumb: { "@id": abs(route.path) + "#breadcrumb" } }),
      breadcrumbs(route),
    ],
  },
  {
    path: "/services",
    label: "Services",
    component: Services,
    title: "Financial Planning Services and Fees | Shankar K, SEBI RIA",
    description:
      "Financial planning and advisory by Shankar K, SEBI RIA: budgeting, debt, savings and investment, insurance, tax and retirement planning. Flat fee of Rs. 11,000 for the first year, then Rs. 5,000 a year.",
    priority: "0.9",
    schema: (route) => [
      ...innerPage("WebPage")(route),
      {
        "@type": "Service",
        "@id": abs(route.path) + "#financial-planning",
        name: "Financial Planning & Advisory",
        serviceType: "Financial planning",
        description:
          "Personalised financial planning and investment advice from a SEBI Registered Investment Adviser, tailored to your financial standing, objectives and comfort with risk.",
        provider: { "@id": ORG_ID },
        areaServed: { "@type": "Country", name: "India" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "What financial planning covers",
          itemListElement: SERVICE_AREAS.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.title, description: s.text },
          })),
        },
        offers: [
          {
            "@type": "Offer",
            name: "First year of ongoing support",
            price: SITE.fee.firstYear,
            priceCurrency: SITE.fee.currency,
            url: abs(route.path),
          },
          {
            "@type": "Offer",
            name: "Annual renewal: continued help and reviews",
            price: SITE.fee.renewal,
            priceCurrency: SITE.fee.currency,
            url: abs(route.path),
          },
        ],
      },
    ],
  },
  {
    path: "/media",
    label: "Media",
    component: Media,
    title: "Shankar K in the Media: News and Podcasts",
    description:
      "Shankar K in the media: articles published by Moneycontrol, ABP Live and Yahoo, and podcast episodes on investing and personal finance.",
    priority: "0.6",
    schema: (route) => [
      ...innerPage("CollectionPage")(route),
      {
        "@type": "ItemList",
        "@id": abs(route.path) + "#podcasts",
        name: "Podcast episodes",
        itemListElement: PODCASTS.map((v, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: v.title,
          url: `https://www.youtube.com/watch?v=${v.id}`,
        })),
      },
    ],
  },
  {
    path: "/sebi-disclosures",
    label: "SEBI Disclosures",
    component: SebiDisclosures,
    title: "SEBI Disclosures | Shankar K, RIA INA000017505",
    description:
      "Regulatory disclosures for Shankar K, SEBI Registered Investment Adviser INA000017505 (BSE enrolment 1933): SEBI investor charter, complaints status and grievance escalation.",
    priority: "0.7",
    schema: innerPage("WebPage"),
  },
  {
    path: "/free-training",
    label: "Free Training",
    component: FreeTraining,
    funnel: true,
    title: "Free Training: How to Build Lasting Wealth Without Guessing the Market | Shankar K",
    description:
      "Watch Shankar K's free training on building lasting wealth without guessing the market, then book a free strategy call with a SEBI Registered Investment Adviser.",
    priority: "0.8",
    schema: innerPage("WebPage"),
  },
  {
    path: "/contact",
    label: "Contact",
    component: Contact,
    title: "Contact Shankar K | SEBI Registered Investment Adviser, Thane",
    description: `Contact Shankar K, SEBI Registered Investment Adviser in Thane, Maharashtra: WhatsApp or call ${SITE.phone}, email ${SITE.email}, or request a consultation.`,
    priority: "0.8",
    schema: innerPage("ContactPage"),
  },
  {
    path: "/call",
    label: "Book a Call",
    component: Call,
    title: "Book a Consultation Call | Shankar K",
    description:
      "Book a consultation call with Shankar K, SEBI Registered Investment Adviser. Pick a date and time online, or call or WhatsApp to arrange one.",
    priority: "0.8",
    schema: innerPage("WebPage"),
  },
  {
    path: "/testimonials",
    label: "Testimonials",
    component: Testimonials,
    title: "Client Testimonials | Shankar K",
    description: "Reviews from clients of Shankar K's financial planning and investment advisory service.",
    priority: "0.5",
    schema: innerPage("WebPage"),
  },
  {
    path: "/status-report",
    label: "Status Report",
    component: StatusReport,
    title: "Complaints Status Report | Shankar K, SEBI RIA",
    description: "Monthly complaints status report of Shankar K, SEBI Registered Investment Adviser INA000017505.",
    priority: "0.4",
    schema: innerPage("WebPage"),
  },
  {
    path: "/grievance-escalation",
    label: "Grievance & Escalation",
    component: GrievanceEscalation,
    title: "Grievance & Escalation | Shankar K, SEBI RIA",
    description:
      "How to raise a grievance with Shankar K, SEBI Registered Investment Adviser, and how to escalate it through SEBI SCORES and SMART ODR.",
    priority: "0.4",
    schema: innerPage("WebPage"),
  },
  {
    path: "/privacy-policy",
    label: "Privacy Policy",
    component: PrivacyPolicy,
    title: "Privacy Policy | Shankar K",
    description: "Privacy policy of shankark.com: what data the site collects, how long it is kept and your rights over it.",
    priority: "0.3",
    schema: innerPage("WebPage"),
  },
  {
    path: "/thank-you-call",
    label: "Call Booked",
    component: ThankYou,
    funnel: true,
    noindex: true,
    title: "Your Call Is Confirmed | Shankar K",
    description: "Your strategy call with Shankar K is booked. Save the number and confirm on WhatsApp.",
    schema: innerPage("WebPage"),
  },
];

export const NOT_FOUND = {
  path: "/404",
  label: "Page not found",
  component: NotFound,
  noindex: true,
  notFound: true,
  title: "Page Not Found | Shankar K",
  description: "This page does not exist on shankark.com.",
  schema: () => [],
};

export const normalizePath = (p) => {
  let path = (p || "/").split(/[?#]/)[0];
  path = path.replace(/\/index\.html?$/, "/").replace(/\.html?$/, "");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
};

export const matchRoute = (p) => ROUTES.find((r) => r.path === normalizePath(p)) || NOT_FOUND;

/** The JSON-LD document for a route. */
export const jsonLd = (route) => ({
  "@context": "https://schema.org",
  "@graph": [...baseGraph(), ...route.schema(route)],
});
