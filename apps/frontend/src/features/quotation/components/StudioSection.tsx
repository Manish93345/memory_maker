
export default function StudioSection() {
  return (
    <section
      id="studio"
      className="bg-[#f7f4ed] px-5 py-24 text-[#242018] sm:py-32"
    >
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#987747]">
            A little about us
          </p>

          <h2 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            A celebration passes in about eighteen hours.
            <span className="mt-2 block italic text-[#a47b43]">
              We spend them making sure you never lose it.
            </span>
          </h2>
        </div>

        <div className="space-y-6 text-base leading-8 text-[#625b50]">
          <p>
            Some moments deserve more than a photograph. They deserve to be
            remembered exactly as they felt — the laughter, the happy tears,
            the little details and the people who made the day special.
          </p>

          <p>
            At Memory Maker, we believe every celebration has a story worth
            preserving. Through thoughtful photography and cinematic
            filmmaking, we turn fleeting moments into memories your family
            can return to for years.
          </p>

          <div className="border-l-2 border-[#b18a50] pl-5">
            <p className="font-serif text-xl italic text-[#332c22]">
              The day may pass. The memories should stay.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
