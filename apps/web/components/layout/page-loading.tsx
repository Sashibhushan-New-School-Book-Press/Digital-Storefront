import { Wrap } from "@/components/primitives";

/**
 * Shown between the header and footer the moment a shopper follows a link,
 * while the next page's data loads. Without a loading boundary the old page
 * just sits there until the new one has fully rendered on the server, and
 * Next.js can't prefetch anything useful for a dynamic route. Shaped like the
 * common PageHeader band + product grid so the swap-in doesn't jump.
 *
 * Each route group's `loading.tsx` re-exports this; there is deliberately no
 * `app/loading.tsx`. A loading boundary starts the streamed response, and
 * once it has started Next.js can't turn a `notFound()` below it into a 404
 * status (node_modules/next/dist/docs: loading.md, "Status codes"). Keeping
 * the root boundary-free lets `(menu)/[slug]`, which catches every unknown
 * top-level path, answer a real 404.
 */
export function PageLoading() {
  return (
    <div role="status" aria-label="Loading" className="motion-safe:animate-pulse">
      <div className="bg-tile py-[34px]">
        <Wrap>
          <div className="h-9 w-72 max-w-full rounded-lg bg-ground" />
          <div className="mt-4 h-4 w-[28rem] max-w-full rounded bg-ground" />
        </Wrap>
      </div>
      <Wrap className="py-10">
        <TileGrid />
      </Wrap>
    </div>
  );
}

/**
 * The account area's version: its layout (the name header and side nav)
 * stays on screen, so only the content column pulses, without the band.
 */
export function ColumnLoading() {
  return (
    <div role="status" aria-label="Loading" className="motion-safe:animate-pulse">
      <TileGrid />
    </div>
  );
}

function TileGrid() {
  return (
    <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
      {Array.from({ length: 8 }, (_, tile) => (
        <div key={tile}>
          <div className="aspect-[3/4] rounded-tile bg-tile" />
          <div className="mt-3 h-4 w-3/4 rounded bg-tile" />
          <div className="mt-2 h-4 w-1/3 rounded bg-tile" />
        </div>
      ))}
    </div>
  );
}
