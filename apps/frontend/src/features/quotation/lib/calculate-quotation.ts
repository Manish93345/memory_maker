
import { quotationAddons } from "../data/addons";
import type { QuotationDetails } from "../types/quotation";

type CalculateQuotationInput = {
  eventType: string;
  packageName: string;
  basePrice: number;
  selectedAddonIds: string[];
  eventDate: string;
  notes: string;
};

export function calculateQuotation(
  input: CalculateQuotationInput,
): QuotationDetails {
  if (!Number.isSafeInteger(input.basePrice) || input.basePrice < 0) {
    throw new Error("Base price must be a valid non-negative integer.");
  }

  const uniqueAddonIds = [...new Set(input.selectedAddonIds)];

  const selectedAddons = uniqueAddonIds.map((id) => {
    const addon = quotationAddons.find((item) => item.id === id);

    if (!addon) {
      throw new Error(`Unknown quotation add-on: ${id}`);
    }

    return addon;
  });

  const addonTotal = selectedAddons.reduce(
    (total, addon) => total + addon.price,
    0,
  );

  return {
    eventType: input.eventType,
    packageName: input.packageName,
    eventDate: input.eventDate,
    notes: input.notes,
    selectedAddons,
    basePrice: input.basePrice,
    addonTotal,
    grandTotal: input.basePrice + addonTotal,
  };
}
