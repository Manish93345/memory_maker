
import Link from "next/link";

export default function HeroSection() {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[680px] items-center overflow-hidden bg-[#16130f] py-24 text-white sm:min-h-[740px]"
    >
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: "url('/assets/images/hero.jpg')" }}
      />

      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#16130f]/95 via-[#16130f]/75 to-[#16130f]/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#16130f]/70 via-transparent to-[#16130f]/20" />

      <div className="mx-auto w-full max-w-7xl px-5 lg:px-8">
        <div className="max-w-3xl">
          <div className="mb-8 inline-flex flex-col items-start gap-4">
            <img
              src="/assets/brand/logo_light.png"
              alt="Memory Maker 4K Videography"
              className="h-24 w-auto max-w-[260px] object-contain object-left sm:h-32"
            />

            <span className="border border-[#d9b879]/40 bg-black/20 px-4 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#e6c991] sm:text-xs">
              Cinematic Wedding Films & Candid Photography · Season 2026
            </span>
          </div>

          <h1 className="font-serif text-5xl font-medium leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            We don’t just record your wedding.
            <span className="mt-2 block italic text-[#d9b879]">
              We make memories.
            </span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-white/75 sm:text-lg">
            That is the whole reason we are called Memory Maker — the film
            outlives the day, the album outlives the film, and both are still
            there when the family is old.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <Link
              href="#packages"
              className="rounded-full bg-[#d9b879] px-7 py-3.5 text-center text-sm font-semibold text-[#16130f] transition hover:bg-white"
            >
              Explore Packages & Pricing ↓
            </Link>

            <Link
              href="#calculator"
              className="rounded-full border border-white/40 px-7 py-3.5 text-center text-sm font-medium text-white transition hover:border-[#d9b879] hover:text-[#d9b879]"
            >
              Custom Quote Calculator ✦
            </Link>

            <a
              href="https://wa.me/917992382506?text=Hello%20Memory%20Maker%2C%20I%20would%20like%20to%20discuss%20coverage%20for%20my%20event."
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#d9b879]/60 px-7 py-3.5 text-center text-sm font-medium text-[#e6c991] transition hover:bg-[#d9b879] hover:text-[#16130f]"
            >
              WhatsApp Direct Chat
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
