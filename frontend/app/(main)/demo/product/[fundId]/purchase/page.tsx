import { DemoPurchasePage } from "@/components/demo/DemoPurchasePage";

interface Props {
  params: { fundId: string };
}

export default function DemoPurchaseRoute({ params }: Props) {
  return <DemoPurchasePage fundId={params.fundId} />;
}
