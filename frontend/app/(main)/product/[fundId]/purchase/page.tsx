import { PurchasePage } from "@/components/purchase";

interface PurchasePageProps {
  params: {
    fundId: string;
  };
}

export default function PurchaseRoute({ params }: PurchasePageProps) {
  return <PurchasePage fundId={params.fundId} />;
}
