/**
 * The catalogue of admin-editable storefront copy.
 *
 * Every heading, description, and button label on the storefront that isn't
 * a product, FAQ, testimonial or nav link is listed here once, with:
 *
 *   - the plain-English label and hint apps/admin shows the Publisher, and
 *   - the default copy apps/web renders until someone edits it.
 *
 * The database (`ContentBlock`) only ever stores *overrides*. That means a
 * key can be added here in a release without a migration or a backfill, and
 * a storefront section can never end up blank because nobody filled a field
 * in — the shipped default is always the floor.
 */

export interface ContentEntry {
  key: string;
  /** Field label in the admin form — written for a non-technical reader. */
  label: string;
  /** One-line hint under the label explaining where this text appears. */
  help?: string;
  defaultValue: string;
  /** Render as a textarea rather than a single-line input. */
  multiline?: boolean;
}

export interface ContentGroup {
  id: string;
  /** Section heading in the admin form, named after what's on the page. */
  title: string;
  description: string;
  entries: readonly ContentEntry[];
}

export const CONTENT_GROUPS = [
  {
    id: "popular",
    title: "Popular titles",
    description: "The horizontal shelf of best-selling books.",
    entries: [
      {
        key: "homepage.popular.title",
        label: "Heading",
        defaultValue: "Our most popular books",
      },
      {
        key: "homepage.popular.standfirst",
        label: "Description",
        help: "One line under the heading.",
        defaultValue: "What readers are ordering most this week.",
      },
    ],
  },
  {
    id: "trust",
    title: "Promises band",
    description: "The three short promises shown on catalog item pages (no longer shown on the homepage).",
    entries: [
      {
        key: "homepage.trust.item1.title",
        label: "Promise 1 — heading",
        defaultValue: "Print & e-book, every title",
      },
      {
        key: "homepage.trust.item1.body",
        label: "Promise 1 — description",
        defaultValue: "Buy the physical edition, the e-book, or both — most titles ship either way.",
        multiline: true,
      },
      {
        key: "homepage.trust.item2.title",
        label: "Promise 2 — heading",
        defaultValue: "Easy returns",
      },
      {
        key: "homepage.trust.item2.body",
        label: "Promise 2 — description",
        defaultValue: "Free replacement or full refund on any printed order within seven days.",
        multiline: true,
      },
      {
        key: "homepage.trust.item3.title",
        label: "Promise 3 — heading",
        defaultValue: "Royalties, paid monthly",
      },
      {
        key: "homepage.trust.item3.body",
        label: "Promise 3 — description",
        defaultValue: "Self-published authors see payouts land in their dashboard like clockwork.",
        multiline: true,
      },
    ],
  },
  {
    id: "educationalLearning",
    title: "Educational and Learning band",
    description: "Short highlight for the educational-materials product lines.",
    entries: [
      {
        key: "homepage.educationalLearning.title",
        label: "Heading",
        defaultValue: "Educational and Learning",
      },
      {
        key: "homepage.educationalLearning.body",
        label: "Description",
        defaultValue:
          "Charts, worksheets, activity puzzles and teaching materials published under our Ink & Imagination imprint — classroom-ready resources for primary students and educators alike.",
        multiline: true,
      },
    ],
  },
  {
    id: "professionalProducts",
    title: "Professional products band",
    description: "Short highlight for the Advocate's Diary (Naya Bandhu).",
    entries: [
      {
        key: "homepage.professionalProducts.title",
        label: "Heading",
        defaultValue: "Professional products",
      },
      {
        key: "homepage.professionalProducts.body",
        label: "Description",
        defaultValue:
          "The Advocate's Diary (Naya Bandhu) is legal stationery built for the job — a daily planner sized for case lists, hearing dates and client notes.",
        multiline: true,
      },
    ],
  },
  {
    id: "digitalTechSolutions",
    title: "Digital & Tech Solutions band",
    description: "Short highlight for the Naya Bandhu app and Digital Tracking System.",
    entries: [
      {
        key: "homepage.digitalTechSolutions.title",
        label: "Heading",
        defaultValue: "Digital & Tech Solutions",
      },
      {
        key: "homepage.digitalTechSolutions.body",
        label: "Description",
        defaultValue:
          "Naya Bandhu puts legal productivity tools in an advocate's pocket, and our Digital Tracking System gives institutions a direct software entitlement for enterprise-grade tracking.",
        multiline: true,
      },
    ],
  },
  {
    id: "publishing",
    title: "Services band",
    description: "Short highlight for self-publishing and bulk publishing.",
    entries: [
      {
        key: "homepage.publishing.title",
        label: "Heading",
        defaultValue: "Services",
      },
      {
        key: "homepage.publishing.body",
        label: "Description",
        defaultValue:
          "Publish a single title through our guided self-publishing program, or place a bulk print run for schools, reading groups and institutions ordering in quantity.",
        multiline: true,
      },
    ],
  },
  {
    id: "lifestyle",
    title: "Lifestyle band",
    description: "Short highlight for the indoor plants line.",
    entries: [
      {
        key: "homepage.lifestyle.title",
        label: "Heading",
        defaultValue: "Lifestyle",
      },
      {
        key: "homepage.lifestyle.body",
        label: "Description",
        defaultValue:
          "Chatterjee's Green Veranda brings indoor plants to your doorstep, fostering environmental conservation and a connection with nature at home.",
        multiline: true,
      },
    ],
  },
  {
    id: "testimonials",
    title: "Testimonials",
    description: "Heading above the quote cards. Edit the quotes themselves under Testimonials.",
    entries: [
      {
        key: "homepage.testimonials.title",
        label: "Heading",
        defaultValue: "From our readers & authors",
      },
    ],
  },
  {
    id: "newsletter",
    title: "Newsletter sign-up",
    description: "The blue band near the bottom of the homepage.",
    entries: [
      {
        key: "homepage.newsletter.title",
        label: "Heading",
        defaultValue: "Subscribe to get latest updates",
      },
      {
        key: "homepage.newsletter.body",
        label: "Description",
        defaultValue:
          "What we printed, what authors published with us, and the occasional first chapter. No more than one email a month.",
        multiline: true,
      },
      {
        key: "homepage.newsletter.placeholder",
        label: "Grey text inside the email box",
        defaultValue: "you@example.com",
      },
      {
        key: "homepage.newsletter.buttonLabel",
        label: "Button text",
        defaultValue: "Subscribe",
      },
    ],
  },
  {
    id: "faq",
    title: "Questions section",
    description: "Heading above the questions. Add and edit the questions themselves under FAQs.",
    entries: [
      {
        key: "homepage.faq.title",
        label: "Heading",
        defaultValue: "Common questions",
      },
    ],
  },
  {
    id: "policies",
    title: "Policies and contact page",
    description:
      "The business details quoted on the Privacy, Terms, Refund, Shipping and Contact pages (linked from the footer). The site name, email, phone and address come from Site Settings.",
    entries: [
      {
        key: "policies.legalName",
        label: "Registered business name",
        help: "The legal name of the business or proprietor, as on your GST or trade registration. Leave empty to use the site name.",
        defaultValue: "",
      },
      {
        key: "policies.gstin",
        label: "GSTIN",
        help: "Shown on the Contact page and in the Terms. Leave empty if you are not GST-registered.",
        defaultValue: "",
      },
      {
        key: "policies.grievanceOfficer.name",
        label: "Grievance Officer — name",
        help: "Indian e-commerce and data-protection rules require a named person customers can complain to.",
        defaultValue: "",
      },
      {
        key: "policies.grievanceOfficer.email",
        label: "Grievance Officer — email",
        help: "Leave empty to use the contact email from Site Settings.",
        defaultValue: "",
      },
      {
        key: "policies.jurisdiction",
        label: "Courts with jurisdiction",
        help: "The city whose courts hear disputes, e.g. “Kolkata, West Bengal”. Leave empty to say “the courts where our registered office is”.",
        defaultValue: "",
      },
      {
        key: "policies.supportHours",
        label: "Support hours",
        help: "Shown on the Contact page.",
        defaultValue: "Monday to Saturday, 10 am – 6 pm IST (closed on public holidays)",
      },
      {
        key: "policies.returnWindowDays",
        label: "Return window (days)",
        help: "How many days after delivery a printed item can be reported damaged, defective or wrong. Use digits only.",
        defaultValue: "7",
      },
      {
        key: "policies.dispatchTime",
        label: "Dispatch time",
        help: "How long it takes to hand an order to the courier, shown on the Shipping page.",
        defaultValue: "1–2 working days",
      },
      {
        key: "policies.lastUpdated",
        label: "Policies last updated",
        help: "The date printed at the top of each policy page. Change it whenever you change a policy.",
        defaultValue: "27 October 2026",
      },
    ],
  },
  {
    id: "about",
    title: "About us page",
    description:
      "The About us page, linked from the footer. The list of what we sell follows the department bar, and the email, phone and address come from Site Settings.",
    entries: [
      {
        key: "about.standfirst",
        label: "Summary",
        help: "One sentence under the page heading.",
        defaultValue: "A book press making books, learning materials and publishing services for readers, schools, advocates and authors.",
      },
      {
        key: "about.body",
        label: "Who we are",
        help: "A few short paragraphs. Leave an empty line between paragraphs.",
        multiline: true,
        defaultValue:
          "We print and sell books in paperback, hardcover and e-book editions, along with educational charts, worksheets, activity puzzles and teaching aids for classrooms and homes.\n\nFor advocates we publish the Naya Bandhu Advocate's Diary, and we build the Naya Bandhu app and the Digital Tracking System.\n\nAuthors can publish with us too: a single self-published title, an e-book conversion, or a bulk print run for a school or institution.",
      },
      {
        key: "about.trust",
        label: "Giving back",
        help: "Shown under its own heading. Leave empty to hide the section.",
        multiline: true,
        defaultValue: "25% of sale volume funds the Sashibhusan Book Press Memorial Trust.",
      },
    ],
  },
] as const satisfies readonly ContentGroup[];

/** Every key in the registry, as a union — so a typo in apps/web won't compile. */
export type ContentKey = (typeof CONTENT_GROUPS)[number]["entries"][number]["key"];

export type ContentMap = Record<ContentKey, string>;

/**
 * The same groups, widened to the interface.
 *
 * `CONTENT_GROUPS` is `as const` so `ContentKey` can be a union of literals,
 * but that also makes every entry its own object type — code that just wants
 * to loop and read `entry.help` would hit "property does not exist on this
 * member of the union". UI code iterates this instead.
 */
export const CONTENT_GROUP_LIST: readonly ContentGroup[] = CONTENT_GROUPS;

export const CONTENT_ENTRIES: readonly ContentEntry[] = CONTENT_GROUP_LIST.flatMap((group) => [...group.entries]);

export const CONTENT_DEFAULTS = Object.freeze(
  Object.fromEntries(CONTENT_ENTRIES.map((entry) => [entry.key, entry.defaultValue]))
) as ContentMap;

/** True for any key this build still knows about — guards against stale rows. */
export function isContentKey(key: string): key is ContentKey {
  return key in CONTENT_DEFAULTS;
}

/**
 * Merge stored overrides onto the shipped defaults. A blank override is
 * treated as "not set" rather than "show nothing", because clearing a field
 * in the admin form should restore the default rather than break the layout
 * — except where the entry's own default is blank to begin with.
 */
export function mergeContent(rows: readonly { key: string; value: string }[]): ContentMap {
  const merged = { ...CONTENT_DEFAULTS };
  for (const row of rows) {
    if (!isContentKey(row.key)) continue; // key retired in a later release
    const value = row.value.trim();
    if (value) merged[row.key] = value;
  }
  return merged;
}
