import { jsonLdGraph, serializeJsonLd, type JsonLdNode } from "@/lib/structured-data";

/**
 * A page's schema.org JSON-LD (see lib/structured-data.ts). A data block,
 * not a script: browsers never run it, so the CSP's script-src doesn't apply
 * and it needs no nonce. `serializeJsonLd` escapes `<` so CMS text can't
 * close the tag.
 */
export function JsonLd({ nodes }: { nodes: readonly (JsonLdNode | null | undefined)[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLdGraph(nodes)) }}
    />
  );
}
