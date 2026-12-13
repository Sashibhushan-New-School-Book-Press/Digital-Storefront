import { notFound } from "next/navigation";
import { prisma } from "@repo/database";
import { PageHeader, Pill } from "@/components/ui";
import { updateProduct } from "../actions";
import { ProductForm } from "../product-form";
import { requireStaffPage } from "@/lib/guard";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireStaffPage();
  const { id } = await params;
  const { error } = await searchParams;
  const product = await prisma.product.findUnique({ where: { id }, include: { editions: true } });
  if (!product) notFound();

  const ebookAsset = await prisma.fileAsset.findFirst({
    where: { productId: product.id, kind: "EBOOK_FILE" },
  });

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={product.title}
        description={product.author}
        backHref="/educational-material/books"
        backLabel="Books"
        action={
          <Pill tone={product.isPublished ? "on" : "off"}>
            {product.isPublished ? "Showing in the shop" : "Hidden from the shop"}
          </Pill>
        }
      />
      <ProductForm
        action={updateProduct.bind(null, product.id)}
        product={product}
        ebookFile={
          ebookAsset
            ? { path: ebookAsset.blobPath, fileName: ebookAsset.fileName, sizeBytes: ebookAsset.sizeBytes }
            : null
        }
        error={error}
      />
    </div>
  );
}
