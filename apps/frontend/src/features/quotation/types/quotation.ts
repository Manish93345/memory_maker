
export type QuotationAddon = {
  id: string;
  name: string;
  price: number;
  description: string;
};

export type QuotationDetails = {
  eventType: string;
  packageName: string;
  eventDate: string;
  notes: string;
  selectedAddons: QuotationAddon[];
  basePrice: number;
  addonTotal: number;
  grandTotal: number;
};
