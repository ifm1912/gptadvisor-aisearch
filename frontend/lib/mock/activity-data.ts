export type ActivityType = "promo" | "movement" | "notification";

export interface ActivityItem {
  type: ActivityType;
  title: string;
  subtitle: string;
  date?: string;
  amount?: number;
  icon?: string;
  link?: string;
  image?: string;
}

export const mockActivities: ActivityItem[] = [
  {
    type: "promo" as const,
    title: "Llevate hasta 1.500 EUR",
    subtitle: "25 EUR por cada amigo que traigas",
    link: "#",
    image: "/img/promo-friends.png",
  },
  {
    type: "movement" as const,
    title: "Compra fondo Fidelity S&P 500",
    subtitle: "IE00BYX5MX67",
    date: "2026-03-01",
    amount: -500.0,
    icon: "shopping-cart",
  },
  {
    type: "movement" as const,
    title: "Ingreso en cuenta",
    subtitle: "Transferencia recibida",
    date: "2026-02-28",
    amount: 1000.0,
    icon: "arrow-down",
  },
  {
    type: "notification" as const,
    title: "Valor liquidativo actualizado",
    subtitle: "Fidelity S&P 500 Index Fund: 14,4999 EUR",
    date: "2026-03-03",
    icon: "bell",
  },
  {
    type: "promo" as const,
    title: "Mejor con Premium",
    subtitle: "2,10 % TAE en tu cuenta",
    link: "#",
    image: "/img/promo-premium.png",
  },
  {
    type: "movement" as const,
    title: "Aportacion cartera indexada",
    subtitle: "Cartera Rock",
    date: "2026-02-25",
    amount: -200.0,
    icon: "wallet",
  },
  {
    type: "notification" as const,
    title: "Documento disponible",
    subtitle: "Informe mensual de tu cartera",
    date: "2026-02-20",
    icon: "file-text",
  },
];
