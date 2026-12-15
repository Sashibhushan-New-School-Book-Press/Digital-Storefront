import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, Callout, PageHeader, Standfirst, Wrap } from "@/components/primitives";
import { PROSE_CLASS } from "@/components/legal/policy-page";
import { JsonLd } from "@/components/primitives/json-ld";
import { getCachedContent } from "@/lib/cms";
import { buildDepartments } from "@/lib/navigation";
import { getSiteFacts } from "@/lib/site-facts";
import { organizationNode, webPageNode } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "About Us",
  description: "Who we are, what we make and sell, and how to reach us.",
  alternates: { canonical: "/about" },
};

/** Paragraphs from a multi-line content field: blank lines separate them. */
function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

// The words come from the "About us page" content group in the admin; what
// we sell follows the department bar (so a hidden department drops out here
// too); the contact details are Site Settings', as on the Contact page.
export default async function AboutPage() {
  const [content, departments, facts] = await Promise.all([getCachedContent(), buildDepartments(), getSiteFacts()]);
  const trust = content["about.trust"].trim();

  return (
    <>
      <JsonLd
        nodes={[
          webPageNode(facts.baseUrl, {
            type: "AboutPage",
            path: "/about",
            name: `About ${facts.name}`,
            description: content["about.standfirst"],
          }),
          organizationNode(facts),
        ]}
      />

      <Wrap>
        <Breadcrumb trail={[{ label: "Home", href: "/" }, { label: "About us" }]} />
      </Wrap>

      <PageHeader>
        <Callout tone="tile">About us</Callout>
        <h1 className="mt-4">{facts.name}</h1>
        <Standfirst>{content["about.standfirst"]}</Standfirst>
      </PageHeader>

      <Wrap className="py-12">
        <article className={PROSE_CLASS}>
          <section>
            <h2>Who we are</h2>
            {paragraphs(content["about.body"]).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>

          {departments.length > 0 && (
            <section>
              <h2>What we offer</h2>
              <ul>
                {departments.map((department) => {
                  const items = department.columns?.flatMap((column) => column.items) ?? [];
                  return (
                    <li key={department.href}>
                      <Link href={department.href}>{department.label}</Link>
                      {items.length > 1 && (
                        <>
                          {": "}
                          {items.map((item, index) => (
                            <span key={item.href}>
                              {index > 0 && ", "}
                              <Link href={item.href}>{item.label}</Link>
                            </span>
                          ))}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {trust && (
            <section>
              <h2>Giving back</h2>
              {paragraphs(trust).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          )}

          <section>
            <h2>Get in touch</h2>
            <ul>
              {facts.email && (
                <li>
                  Email: <a href={`mailto:${facts.email}`}>{facts.email}</a>
                </li>
              )}
              {facts.telephone && (
                <li>
                  Phone: <a href={`tel:${facts.telephone}`}>{facts.telephone}</a>
                </li>
              )}
              {facts.address && <li>Address: {facts.address}</li>}
            </ul>
            <p>
              Support hours, our Grievance Officer and the full business details are on the{" "}
              <Link href="/contact">Contact us</Link> page.
            </p>
          </section>
        </article>
      </Wrap>
    </>
  );
}
