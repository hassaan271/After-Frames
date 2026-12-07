/**
 * ─────────────────────────────────────────────────────────────
 *  SITE CONFIG — the ONLY file you edit to rebrand this system.
 *  Name, logo, colours, contact, services, portfolio categories,
 *  budget ranges, timelines and lead-scoring rules all live here.
 * ─────────────────────────────────────────────────────────────
 */

export const siteConfig = {
  // ── Identity ────────────────────────────────────────────────
  name: "After Frames",
  shortName: "AF",
  tagline: "Video editing, motion graphics and websites for growing brands.",
  description:
    "After Frames is a creative studio for video editing, motion graphics and websites for growing businesses in India, the US, the UK and Europe.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_IN",

  // ── Logo ────────────────────────────────────────────────────
  // Replace these files in /public/brand to swap the logo.
  logo: {
    mark: "/brand/logo-mark.svg", // square icon (favicon, small spaces)
    full: "/brand/logo.svg", // horizontal mark + wordmark
    alt: "After Frames logo",
  },

  // ── Colours ─────────────────────────────────────────────────
  // Generated as the "Cinematic Noir" palette. Ember on Noir = 5.9:1 (WCAG AA).
  // Every colour in the UI reads from these values via CSS variables.
  colors: {
    background: "#0A0A0C", // Celluloid Noir — page background
    surface: "#121216", // cards, inputs
    surfaceRaised: "#1A1A20", // hover states, popovers
    border: "#26262E",
    foreground: "#F5EEDC", // Tungsten Projector — main text
    muted: "#97A6B8", // Steel 300 — secondary text (8:1 on background)
    accent: "#FF4B26", // REC Ember — primary brand colour
    accentHover: "#FF6644", // Ember 300
    accentForeground: "#0A0A0C", // text on accent buttons
    highlight: "#E8A33D", // Amber Filter — "Hot" badges, highlights
  },

  // ── Contact & social ────────────────────────────────────────
  contact: {
    email: "hello@afterframes.studio",
    whatsapp: "+910000000000", // E.164 — used for the WhatsApp button
    location: "India · Working worldwide",
  },
  social: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "YouTube", href: "https://youtube.com/" },
    { label: "LinkedIn", href: "https://linkedin.com/" },
  ],

  // ── Services (Services pages + enquiry form) ────────────────
  services: [
    {
      key: "video",
      title: "Video",
      headline: "Edits with rhythm. Stories that hold attention.",
      summary:
        "Brand films, ads, reels and YouTube content cut for retention, from raw footage to final grade.",
      offerings: [
        "Video editing & colour grading",
        "Short-form reels, Shorts & TikToks",
        "Brand films & product launches",
        "Motion graphics & animated explainers",
        "YouTube channel editing",
        "Subtitles, sound design & mixing",
      ],
      portfolioCategories: ["video", "motion", "reels"],
    },
    {
      key: "websites",
      title: "Websites",
      headline: "Fast, beautiful websites that turn visitors into enquiries.",
      summary:
        "Launch-ready websites for new businesses: designed, built, and optimised for mobile and search.",
      offerings: [
        "Brand & landing page design",
        "Business websites & portfolios",
        "E-commerce storefronts",
        "Copywriting & SEO setup",
        "Booking, WhatsApp & lead forms",
        "Hosting, analytics & care plans",
      ],
      portfolioCategories: ["websites"],
    },
  ],

  // Extra choices in the enquiry form's "service needed" field.
  enquiryServices: [
    { key: "video", label: "Video editing" },
    { key: "motion", label: "Motion graphics" },
    { key: "reels", label: "Reels / short-form content" },
    { key: "websites", label: "Website" },
    { key: "video_website", label: "Video + website package" },
    { key: "other", label: "Something else" },
  ],

  // ── Portfolio categories (filter chips) ─────────────────────
  portfolioCategories: [
    { key: "video", label: "Video" },
    { key: "motion", label: "Motion" },
    { key: "reels", label: "Reels" },
    { key: "websites", label: "Websites" },
  ],

  // ── Budget ranges (shown in INR and USD) ────────────────────
  // `points` = 0–100 budget score used in lead scoring.
  budgets: [
    { key: "starter", inr: "Under ₹25,000", usd: "Under $300", points: 20 },
    { key: "small", inr: "₹25,000 – ₹75,000", usd: "$300 – $900", points: 45 },
    { key: "mid", inr: "₹75,000 – ₹2 lakh", usd: "$900 – $2,500", points: 70 },
    { key: "large", inr: "₹2 – 5 lakh", usd: "$2,500 – $6,000", points: 90 },
    { key: "premium", inr: "₹5 lakh+", usd: "$6,000+", points: 100 },
  ],

  // ── Timelines ───────────────────────────────────────────────
  // `points` = 0–100 urgency score used in lead scoring.
  timelines: [
    { key: "asap", label: "Within 2 weeks", points: 100 },
    { key: "month", label: "Within a month", points: 75 },
    { key: "quarter", label: "1 – 3 months", points: 45 },
    { key: "flexible", label: "Flexible / just exploring", points: 15 },
  ],

  // ── Lead scoring ────────────────────────────────────────────
  scoring: {
    budgetWeight: 0.5,
    timelineWeight: 0.5,
    hotThreshold: 80, // leads scoring >= this are marked "Hot"
  },

  // ── Admin: time zone used for dates and "overdue" follow-ups ─
  adminTimeZone: "Asia/Kolkata",

  // ── Automations (Phase 4) ───────────────────────────────────
  automation: {
    // Auto follow-up email to a lead nobody has contacted yet.
    followUpAfterDays: 2,
    followUpMaxAgeDays: 14, // never auto-email leads older than this
    followUp: {
      subject: "Following up on your enquiry",
      // {firstName} and {service} (e.g. "your website project") are filled in automatically.
      body: [
        "Hi {firstName},",
        "Thanks again for reaching out about {service}. We've been looking at your brief and would love to hear a little more.",
        "Would a quick 15-minute call or WhatsApp chat this week work for you? Just reply to this email with a time that suits, or message us on WhatsApp.",
      ],
      signOff: "The After Frames team",
    },
  },

  // ── Default country for WhatsApp numbers without a + prefix ─
  defaultPhoneCountry: "IN",
} as const;

export type SiteConfig = typeof siteConfig;
export type ServiceKey = SiteConfig["services"][number]["key"];
export type CategoryKey = SiteConfig["portfolioCategories"][number]["key"];
export type BudgetKey = SiteConfig["budgets"][number]["key"];
export type TimelineKey = SiteConfig["timelines"][number]["key"];
export type EnquiryServiceKey = SiteConfig["enquiryServices"][number]["key"];
