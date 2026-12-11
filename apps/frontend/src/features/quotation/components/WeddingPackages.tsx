
import Image from "next/image";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { weddingPackages } from "../data/packages";

function formatPrice(price: number) {
  return `₹ ${price.toLocaleString("en-IN")}`;
}

export default function WeddingPackages() {
  return (
    <section
      id="packages"
      className="bg-[#f7f4ed] px-5 py-24 text-[#242018] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#987747]">
            Wedding Packages · 2026
          </p>

          <h2 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Three ways to
            <span className="block italic text-[#a47b43]">keep the day.</span>
          </h2>

          <p className="mt-5 text-sm leading-7 text-[#756d61] sm:text-base">
            All figures in Indian Rupees (INR), all-inclusive. Every package
            can be reshaped and customized around your family&apos;s rituals.
          </p>
        </div>

        <div className="grid gap-7 lg:grid-cols-3">
          {weddingPackages.map((pkg) => (
            <article
              key={pkg.id}
              className={`relative flex flex-col overflow-hidden border ${
                pkg.featured
                  ? "border-[#b18a50] bg-[#201b15] text-white shadow-xl"
                  : "border-[#ded7c9] bg-white text-[#242018]"
              }`}
            >
              {pkg.featured && (
                <div className="flex items-center justify-center gap-2 bg-[#b18a50] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#17130e]">
                  <Sparkles size={14} />
                  Most Chosen
                </div>
              )}

              <div className="relative h-56 w-full">
                <Image
                  src={pkg.image}
                  alt={`${pkg.name} wedding photography package`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                <span className="absolute bottom-5 left-6 text-xs uppercase tracking-[0.2em] text-white/80">
                  Package {pkg.number} · {pkg.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <h3 className="font-serif text-3xl">{pkg.name}</h3>

                <p
                  className={`mt-3 text-sm leading-6 ${
                    pkg.featured ? "text-white/65" : "text-[#756d61]"
                  }`}
                >
                  {pkg.description}
                </p>

                <div className="my-7 border-y border-current/10 py-5">
                  <p className="font-serif text-4xl">
                    {formatPrice(pkg.price)}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      pkg.featured ? "text-white/55" : "text-[#81796d]"
                    }`}
                  >
                    INR · all inclusive
                  </p>
                </div>

                <p
                  className={`mb-5 text-sm font-semibold ${
                    pkg.featured ? "text-[#d9b879]" : "text-[#987747]"
                  }`}
                >
                  {pkg.tagline}
                </p>

                <ul className="flex-1 space-y-4">
                  {pkg.inclusions.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6">
                      <Check
                        size={17}
                        className={`mt-1 shrink-0 ${
                          pkg.featured ? "text-[#d9b879]" : "text-[#a47b43]"
                        }`}
                      />
                      <span
                        className={
                          pkg.featured ? "text-white/80" : "text-[#625b50]"
                        }
                      >
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                <div
                  className={`mt-8 border-t border-current/10 pt-6 ${
                    pkg.featured ? "text-[#d9b879]" : "text-[#987747]"
                  }`}
                >
                  <p className="font-serif text-2xl">
                    {pkg.photoCount} Photographs Included
                  </p>
                </div>

                <Link
                  href="#calculator"
                  className={`mt-7 block rounded-full px-6 py-3.5 text-center text-sm font-semibold transition ${
                    pkg.featured
                      ? "bg-[#d9b879] text-[#17130e] hover:bg-white"
                      : "bg-[#201b15] text-white hover:bg-[#a47b43]"
                  }`}
                >
                  Build Your Quotation →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
