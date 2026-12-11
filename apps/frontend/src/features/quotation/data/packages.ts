
export type WeddingPackage = {
  id: string;
  number: string;
  category: string;
  name: string;
  price: number;
  tagline: string;
  description: string;
  inclusions: string[];
  photoCount: number;
  image: string;
  featured?: boolean;
};

export const weddingPackages: WeddingPackage[] = [
  {
    id: "wedding-essential",
    number: "01",
    category: "Traditional Coverage",
    name: "Essential",
    price: 31000,
    tagline: "The day, honestly kept.",
    description:
      "Traditional video and stills, edited and bound into an album your family will actually open.",
    inclusions: [
      "Traditional video coverage of the wedding day",
      "Traditional still photography throughout",
      "Full traditional video edit — 2 to 3 hours",
      "30-sheet album, standard finish",
      'One couple photo frame — 24" × 36"',
      "Photographs — 220 pcs",
    ],
    photoCount: 220,
    image: "/assets/images/essential.jpg",
  },
  {
    id: "wedding-signature",
    number: "02",
    category: "Traditional + Cinematic",
    name: "Signature",
    price: 51000,
    tagline: "Everything in Essential, plus cinema.",
    description:
      "A teaser for the family group, drone coverage, and a highlight film for the years after.",
    inclusions: [
      "Traditional video + cinematic video",
      "Traditional photography + candid photography, 50 pcs",
      "Traditional video edit — 2 to 3 hours",
      "Cinematic teaser — 1 to 2 minutes",
      "Cinematic highlight film — 4 to 5 minutes",
      "40-sheet album, premium finish",
      "Drone coverage — one day, wedding",
      "Invitation video — 1",
      "Full traditional film — 3 to 4 hours",
      "Photographs only — 260 pcs",
    ],
    photoCount: 260,
    image: "/assets/images/signature.jpg",
    featured: true,
  },
  {
    id: "wedding-heirloom",
    number: "03",
    category: "Complete Cinematic Record",
    name: "Heirloom",
    price: 71000,
    tagline: "The full record, from tilak to vidaai.",
    description:
      "Two invitation films, live LED screen projection on the day, and an album built to be handed down.",
    inclusions: [
      "Traditional video + cinematic video",
      "Traditional photography + candid photography throughout",
      "Drone coverage — Tilak & Wedding day",
      "Invitation videos — 2, Hindi & English",
      "Cinematic highlight film — 4 to 6 minutes",
      "Cinematic teaser — 2 to 3 minutes",
      "50-sheet album — luxury finish",
      "Instagram Reels — 3 to 4 curated cuts",
      "Live video broadcast — Wedding day, 2 LED screens",
      "Framed couple photos — 2 frames",
      "Photographs — 300 pcs",
    ],
    photoCount: 300,
    image: "/assets/images/heirloom.jpg",
  },
];
