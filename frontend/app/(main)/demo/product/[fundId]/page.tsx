import { DemoProductDetailPage } from "@/components/demo/DemoProductDetailPage";

interface Props {
  params: { fundId: string };
}

export default function DemoProductRoute({ params }: Props) {
  return <DemoProductDetailPage fundId={params.fundId} />;
}
