
import Image from "next/image";

const portfolioItems = [
  {
    title: "The Wedding Story",
    category: "Wedding Photography",
    image: "/assets/images/g1.jpg",
  },
  {
    title: "Moments of Togetherness",
    category: "Wedding Celebration",
    image: "/assets/images/g2.jpg",
  },
  {
    title: "A Day to Remember",
    category: "Cinematic Frames",
    image: "/assets/images/g3.jpg",
  },
  {
    title: "Forever Begins",
    category: "Wedding Memories",
    image: "/assets/images/g4.jpg",
  },
];

export default function PortfolioSection() {
  return (
    <section id="work" className="bg-[#16130f] px-5 py-24 text-white sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#d9b879]">
              A glimpse of our work
            </p>

            <h2 className="font-serif text-4xl sm:text-5xl">
              Frames we keep
              <span className="block italic text-[#d9b879]">
                coming back to.
              </span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-7 text-white/55">
            Every frame holds a little piece of someone&apos;s story. Here are a
            few moments that remind us why we love what we do.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {portfolioItems.map((item, index) => (
            <article
              key={item.image}
              className={`group relative overflow-hidden ${
                index === 0 ? "sm:row-span-2" : ""
              }`}
            >
              <div
                className={`relative ${
                  index === 0 ? "h-[500px] sm:h-full" : "h-[240px] sm:h-[280px]"
                }`}
              >
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                <div className="absolute bottom-0 left-0 p-6 sm:p-8">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#e6c991]">
                    {item.category}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl sm:text-3xl">
                    {item.title}
                  </h3>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
