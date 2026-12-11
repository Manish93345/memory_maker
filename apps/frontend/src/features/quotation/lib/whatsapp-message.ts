
import type { QuotationDetails } from "../types/quotation";

function formatPrice(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function generateWhatsAppMessage(
  quotation: QuotationDetails,
): string {
  const addonLines =
    quotation.selectedAddons.length > 0
      ? quotation.selectedAddons
          .map(
            (addon) =>
              `• ${addon.name}: ${formatPrice(addon.price)}`,
          )
          .join("\n")
      : "No additional services selected.";

  return [
    "Hello Memory Maker!",
    "",
    "I would like to enquire about a quotation for my event.",
    "",
    `Event Type: ${quotation.eventType}`,
    `Selected Package: ${quotation.packageName}`,
    `Event Date: ${quotation.eventDate || "Not specified"}`,
    "",
    "Additional Services:",
    addonLines,
    "",
    `Base Price: ${formatPrice(quotation.basePrice)}`,
    `Add-ons Total: ${formatPrice(quotation.addonTotal)}`,
    `Estimated Grand Total: ${formatPrice(quotation.grandTotal)}`,
    "",
    `Additional Notes: ${quotation.notes || "None"}`,
    "",
    "Please contact me to discuss the booking.",
    "Thank you!",
  ].join("\n");
}

export function buildWhatsAppUrl(
  phoneNumber: string,
  message: string,
): string {
  const cleanPhoneNumber = phoneNumber.replace(/\D/g, "");

  if (!cleanPhoneNumber) {
    throw new Error("A valid WhatsApp phone number is required.");
  }

  return `https://wa.me/${cleanPhoneNumber}?text=${encodeURIComponent(message)}`;
}
