import { notFound } from "next/navigation";
import { prisma } from "@repo/database";
import { PageHeader, Pill } from "@/components/ui";
import { getProductLineConfig, lineBasePath } from "../../_shared/product-line-config";
import { updateLineProduct } from "../../_shared/actions";
import { SimpleProductForm } from "../../_shared/simple-product-form";
import { requireStaffPage } from "@/lib/guard";

const config = getProductLineConfig("teaching-learning-materials");

export default async function EditTeachingLearningMaterialPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireStaffPage();
  const { id } = await params;
  const { error } = await searchParams;
  const product = await prisma.product.findUnique({ where: { id } });
  // Guard the line boundary: a Books id pasted into this route is a 404 here,
  // not an edit form that would silently re-tag the row on save.
  if (!product || product.productLine !== config.productLine) notFound();

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={product.title}
        description={product.author}
        backHref={lineBasePath(config.slug)}
        backLabel={config.label}
        action={
          <Pill tone={product.isPublished ? "on" : "off"}>
            {product.isPublished ? "Showing in the shop" : "Hidden from the shop"}
          </Pill>
        }
      />
      <SimpleProductForm
        action={updateLineProduct.bind(null, config.slug, product.id)}
        config={config}
        product={product}
        error={error}
      />
    </div>
  );
}
