import { buildDepartments } from "@/lib/navigation";
import { COMPANY_LINKS, POLICY_LINKS, shopSections } from "@/lib/agent-docs";
import { getSiteFacts } from "@/lib/site-facts";
import { WebMcpTools, type AgentPage } from "./webmcp-tools";

/**
 * Hands the in-browser agent tools (webmcp-tools.tsx) the same pages and
 * contacts that /llms.txt lists, from the same cached reads.
 */
export async function AgentTools() {
  const [facts, departments] = await Promise.all([getSiteFacts(), buildDepartments()]);

  const pages: AgentPage[] = [
    ...shopSections(departments),
    { title: "About and contact", links: COMPANY_LINKS },
    { title: "Policies", links: POLICY_LINKS },
  ].flatMap((section) => section.links.map((link) => ({ section: section.title, label: link.label, path: link.href })));

  return (
    <WebMcpTools
      pages={pages}
      contact={{
        name: facts.name,
        email: facts.email,
        telephone: facts.telephone,
        address: facts.address,
        whatsAppUrl: facts.whatsAppUrl,
      }}
    />
  );
}
