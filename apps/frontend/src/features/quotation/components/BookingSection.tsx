
import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";

export default function BookingSection() {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_PHONE ?? "";

  const bookingUrl = phone
    ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        "Hello Memory Maker! I would like to enquire about booking my event. Please let me know your availability.",
      )}`
    : null;

  return (
    <section
      id="book"
      className="bg-[#201b15] px-5 py-24 text-white sm:py-28"
    >
      <div className="mx-auto max-w-5xl border border-[#d9b879]/30 px-7 py-14 text-center sm:px-14 sm:py-20">
        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#d9b879]">
          Let&apos;s make something memorable
        </p>

        <h2 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
          Book your date.
          <span className="mt-2 block italic text-[#d9b879]">
            We confirm the same day.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/60 sm:text-base">
          Tell us about your celebration. Let&apos;s discuss your requirements,
          check availability and plan the coverage that feels right.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="#calculator"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d9b879] px-7 py-4 text-sm font-semibold text-[#201b15] transition hover:bg-white"
          >
            Build Your Quotation
            <ArrowUpRight size={17} />
          </Link>

          {bookingUrl && (
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-7 py-4 text-sm font-medium text-white transition hover:border-[#d9b879] hover:text-[#d9b879]"
            >
              <MessageCircle size={17} />
              Enquire on WhatsApp
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
