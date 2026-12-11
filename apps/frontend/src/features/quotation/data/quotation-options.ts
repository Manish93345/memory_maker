
export type QuotationPackageOption = {
  id: string;
  eventType: string;
  name: string;
  price: number;
};

export const quotationPackageOptions: QuotationPackageOption[] = [
  {
    id: "wedding-essential",
    eventType: "Wedding",
    name: "Essential",
    price: 31000,
  },
  {
    id: "wedding-signature",
    eventType: "Wedding",
    name: "Signature",
    price: 51000,
  },
  {
    id: "wedding-heirloom",
    eventType: "Wedding",
    name: "Heirloom",
    price: 71000,
  },
  {
    id: "engagement",
    eventType: "Engagement",
    name: "Engagement Package",
    price: 15000,
  },
  {
    id: "pre-wedding",
    eventType: "Pre-Wedding",
    name: "Pre-Wedding Package",
    price: 18000,
  },
  {
    id: "birthday",
    eventType: "Birthday & Milestone",
    name: "Birthday & Milestone Package",
    price: 12000,
  },
];
