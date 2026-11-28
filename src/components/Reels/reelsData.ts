export const categories = [
  {
    value: "cosmetics",
    label: "Cosmetics",
  },
  {
    value: "accessories-outfits",
    label: "Accessories & Outfits",
  },
  {
    value: "procedures",
    label: "Procedures",
  },
  {
    value: "unboxing",
    label: "Unboxing",
  },
  {
    value: "food-drinks",
    label: "Food & Drinks",
  },
  {
    value: "restaurants-hotels",
    label: "Restaurants & Hotels",
  },
  {
    value: "other",
    label: "Other",
  },
] as const;

export type ReelCategory = (typeof categories)[number]["value"];

export interface Reel {
  id: string;
  title: string;
  client?: string;
  category: ReelCategory;
  video: string;
  poster?: string;
  featured?: boolean;
}

export const fallbackReels: Reel[] = [
  {
    id: "lierac-glow-fresh",
    title: "Glow Fresh",
    client: "Lierac",
    category: "cosmetics",
    featured: true,
    video:
      "https://res.cloudinary.com/dznyfk4z6/video/upload/v1795866809/Lierac_X_Anastasia_kb9rhm.mp4",
    poster:
      "https://res.cloudinary.com/dznyfk4z6/video/upload/so_0,c_fill,w_540,h_960,q_auto/v1795866809/Lierac_X_Anastasia_kb9rhm.webp",
  },
];
