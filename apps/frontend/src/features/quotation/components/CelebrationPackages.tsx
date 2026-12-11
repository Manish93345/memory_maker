
import Image from "next/image";
import Link from "next/link";

const celebrationPackages = [
  {
    id: "engagement",
    name: "Engagement",
    price: 15000,
    description:
      "Celebrate the beginning of a beautiful journey with photographs and films that preserve the occasion.",
    image: "/assets/images/engagement.jpg",
    number: "01",
  },
  {
    id: "pre-wedding",
    name: "Pre-Wedding",
    price: 18000,
    description:
      "A chance to capture your story together before the wedding celebrations begin.",
    image: "/assets/images/prewedding.jpg",
    number: "02",
  },
  {
    id: "birthday",
    name: "Birthday & Milestone",
    price: 12000,
    description:
      "Preserve the smiles, celebrations and special moments of your family's milestones.",
    image: "/assets/images/birthday.jpg",
    number: "03",
  },
];

export default function CelebrationPackages() {
  return (
    <section
      id="celebrations"
      className="bg-[#201b15] px-5 py-24 text-white sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 max-w-2xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#d9b879]">
            Beyond Weddings
          </p>

          <h2 className="font-serif text-4xl leading-tight sm:text-5xl">
            Every celebration
            <span className="block italic text-[#d9b879]">
              deserves its own story.
            </span>
          </h2>

          <p className="mt-5 text-sm leading-7 text-white/60 sm:text-base">
            From the first promise to another year around the sun, we help
            preserve the occasions that bring everyone together.
          </p>
        </div>

        <div className="grid gap-7 md:grid-cols-3">
          {celebrationPackages.map((pkg) => (
            <article
              key={pkg.id}
              className="group overflow-hidden border border-white/10 bg-[#29231b]"
            >
              <div className="relative h-64 overflow-hidden">
                <Image
                  src={pkg.image}
                  alt={`${pkg.name} photography`}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />

                <span className="absolute bottom-5 left-6 text-xs tracking-[0.2em] text-white/75">
                  CELEBRATION {pkg.number}
                </span>
              </div>

              <div className="p-7">
                <h3 className="font-serif text-3xl">{pkg.name}</h3>

                <p className="mt-4 min-h-20 text-sm leading-7 text-white/60">
                  {pkg.description}
                </p>

                <div className="mt-6 flex items-end justify-between gap-3 border-t border-white/10 pt-6">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-white/45">
                      Starting package price
                    </p>
                    <p className="mt-2 font-serif text-3xl text-[#d9b879]">
                      ₹{pkg.price.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <Link
                    href="#calculator"
                    className="rounded-full border border-[#d9b879]/60 px-4 py-2.5 text-xs font-semibold text-[#d9b879] transition hover:bg-[#d9b879] hover:text-[#201b15]"
                  >
                    Get Quote →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
