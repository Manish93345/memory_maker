
"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Check, MessageCircle, Plus, Minus } from "lucide-react";

import { quotationPackageOptions } from "../data/quotation-options";
import { quotationAddons } from "../data/addons";
import { calculateQuotation } from "../lib/calculate-quotation";
import { generateWhatsAppMessage, buildWhatsAppUrl } from "../lib/whatsapp-message";

function formatPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function QuotationCalculator() {
  const [selectedPackageId, setSelectedPackageId] = useState(
    "wedding-signature",
  );

  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [eventDate, setEventDate] = useState("");
  const [notes, setNotes] = useState("");

  const selectedPackage = quotationPackageOptions.find(
    (pkg) => pkg.id === selectedPackageId,
  ) ?? quotationPackageOptions[0];

  const quotation = useMemo(
    () =>
      calculateQuotation({
        eventType: selectedPackage.eventType,
        packageName: selectedPackage.name,
        basePrice: selectedPackage.price,
        selectedAddonIds,
        eventDate,
        notes,
      }),
    [selectedPackage, selectedAddonIds, eventDate, notes],
  );

  const whatsappPhone = process.env.NEXT_PUBLIC_WHATSAPP_PHONE ?? "";

  const whatsappUrl = whatsappPhone
    ? buildWhatsAppUrl(
        whatsappPhone,
        generateWhatsAppMessage(quotation),
      )
    : null;

  function toggleAddon(addonId: string) {
    setSelectedAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((id) => id !== addonId)
        : [...current, addonId],
    );
  }

  return (
    <section
      id="calculator"
      className="bg-[#f7f4ed] px-5 py-24 text-[#242018] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#987747]">
            Your celebration, your choice
          </p>

          <h2 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Build your custom
            <span className="block italic text-[#a47b43]">
              quotation.
            </span>
          </h2>

          <p className="mt-5 text-sm leading-7 text-[#756d61] sm:text-base">
            Choose a package, add the services you need, and see your
            estimated quotation update instantly.
          </p>
        </div>

        <div className="grid overflow-hidden border border-[#ded7c9] bg-white shadow-sm lg:grid-cols-[1.5fr_0.85fr]">
          <div className="p-6 sm:p-10">
            <div className="mb-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#201b15] text-sm font-semibold text-[#d9b879]">
                  01
                </span>
                <h3 className="font-serif text-2xl">Choose your package</h3>
              </div>

              <label
                htmlFor="quotation-package"
                className="mb-2 block text-sm font-medium text-[#625b50]"
              >
                Event and package
              </label>

              <select
                id="quotation-package"
                value={selectedPackageId}
                onChange={(event) => setSelectedPackageId(event.target.value)}
                className="w-full rounded-sm border border-[#ded7c9] bg-[#faf8f3] px-4 py-3.5 text-sm outline-none transition focus:border-[#a47b43]"
              >
                <optgroup label="Wedding Packages">
                  {quotationPackageOptions
                    .filter((pkg) => pkg.eventType === "Wedding")
                    .map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} — {formatPrice(pkg.price)}
                      </option>
                    ))}
                </optgroup>

                <optgroup label="Other Celebrations">
                  {quotationPackageOptions
                    .filter((pkg) => pkg.eventType !== "Wedding")
                    .map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.eventType} — {formatPrice(pkg.price)}
                      </option>
                    ))}
                </optgroup>
              </select>

              <div className="mt-5 flex items-center justify-between border border-[#e9e3d8] bg-[#faf8f3] p-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#81796d]">
                    Selected package
                  </p>
                  <p className="mt-1 font-serif text-xl">
                    {selectedPackage.name}
                  </p>
                </div>

                <p className="font-serif text-2xl text-[#987747]">
                  {formatPrice(selectedPackage.price)}
                </p>
              </div>
            </div>

            <div className="mb-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#201b15] text-sm font-semibold text-[#d9b879]">
                  02
                </span>
                <h3 className="font-serif text-2xl">Add extra services</h3>
              </div>

              <div className="space-y-3">
                {quotationAddons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);

                  return (
                    <label
                      key={addon.id}
                      className={`flex cursor-pointer items-center justify-between gap-4 border p-4 transition ${
                        checked
                          ? "border-[#a47b43] bg-[#faf6ed]"
                          : "border-[#e9e3d8] hover:border-[#c5ad87]"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-1 h-4 w-4 accent-[#987747]"
                        />

                        <div>
                          <p className="text-sm font-semibold">
                            {addon.name}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#81796d]">
                            {addon.description}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-sm font-semibold text-[#987747]">
                        +{formatPrice(addon.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mb-8">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#201b15] text-sm font-semibold text-[#d9b879]">
                  03
                </span>
                <h3 className="font-serif text-2xl">Event details</h3>
              </div>

              <label
                htmlFor="quotation-date"
                className="mb-2 flex items-center gap-2 text-sm font-medium text-[#625b50]"
              >
                <CalendarDays size={16} />
                Event date
              </label>

              <input
                id="quotation-date"
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="mb-5 w-full rounded-sm border border-[#ded7c9] bg-[#faf8f3] px-4 py-3.5 text-sm outline-none focus:border-[#a47b43]"
              />

              <label
                htmlFor="quotation-notes"
                className="mb-2 block text-sm font-medium text-[#625b50]"
              >
                Additional notes or requirements
              </label>

              <textarea
                id="quotation-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={4}
                placeholder="Tell us about your event, venue, special requirements..."
                className="w-full resize-y rounded-sm border border-[#ded7c9] bg-[#faf8f3] px-4 py-3.5 text-sm outline-none placeholder:text-[#aaa397] focus:border-[#a47b43]"
              />
            </div>
          </div>

          <aside className="flex flex-col bg-[#201b15] p-6 text-white sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d9b879]">
              Your quotation
            </p>

            <h3 className="mt-3 font-serif text-3xl">
              Estimated total
            </h3>

            <div className="my-8 border-y border-white/10 py-7">
              <p className="font-serif text-4xl text-[#d9b879] sm:text-5xl">
                {formatPrice(quotation.grandTotal)}
              </p>
              <p className="mt-2 text-xs text-white/45">
                All prices in Indian Rupees (INR)
              </p>
            </div>

            <div className="space-y-5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-white/60">Selected package</span>
                <span className="text-right">{selectedPackage.name}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-white/60">Base price</span>
                <span>{formatPrice(quotation.basePrice)}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-white/60">Additional services</span>
                <span>{formatPrice(quotation.addonTotal)}</span>
              </div>

              <div className="border-t border-white/10 pt-5">
                <p className="mb-3 text-xs uppercase tracking-wider text-white/45">
                  Selected add-ons
                </p>

                {quotation.selectedAddons.length > 0 ? (
                  <ul className="space-y-3">
                    {quotation.selectedAddons.map((addon) => (
                      <li
                        key={addon.id}
                        className="flex justify-between gap-3 text-xs"
                      >
                        <span className="text-white/70">{addon.name}</span>
                        <span className="shrink-0">
                          {formatPrice(addon.price)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-white/40">
                    No additional services selected.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-auto pt-10">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-3 rounded-full bg-[#d9b879] px-5 py-4 text-sm font-semibold text-[#201b15] transition hover:bg-white"
                >
                  <MessageCircle size={18} />
                  Send Quotation on WhatsApp
                </a>
              ) : (
                <div className="border border-[#d9b879]/30 p-4 text-center">
                  <p className="text-sm text-[#d9b879]">
                    WhatsApp setup pending
                  </p>
                  <p className="mt-2 text-xs leading-5 text-white/50">
                    Configure the business WhatsApp number to enable
                    quotation sharing.
                  </p>
                </div>
              )}

              <p className="mt-5 text-center text-xs leading-6 text-white/40">
                This is an estimated quotation. Final pricing and availability
                will be confirmed by Memory Maker.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
