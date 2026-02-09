import { ProductDetailPage } from "@/components/product/ProductDetailPage";

interface ProductPageProps {
  params: {
    fundId: string;
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  return <ProductDetailPage fundId={params.fundId} />;
}
