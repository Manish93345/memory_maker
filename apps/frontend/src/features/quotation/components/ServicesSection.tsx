
import {
  Camera,
  Heart,
  PartyPopper,
  Plane,
  MonitorPlay,
  Sparkles,
} from "lucide-react";

const services = [
  {
    number: "01",
    title: "Grand Weddings",
    description:
      "Complete wedding photography and cinematic films that preserve every emotion, ritual and celebration.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Pre-Wedding Shoots",
    description:
      "Beautifully planned couple shoots that capture your chemistry and the story before the big day.",
    icon: Heart,
  },
  {
    number: "03",
    title: "Engagements & Roka",
    description:
      "The beginning of a new journey, documented with care, candid moments and timeless portraits.",
    icon: Sparkles,
  },
  {
    number: "04",
    title: "Birthday Milestones",
    description:
      "From intimate birthdays to grand celebrations, we capture the smiles and moments that matter.",
    icon: PartyPopper,
  },
  {
    number: "05",
    title: "Drone & Aerial Films",
    description:
      "A spectacular perspective of your venue and celebration through cinematic aerial coverage.",
    icon: Plane,
  },
  {
    number: "06",
    title: "Live Screen Broadcasts",
    description:
      "Bring distant family and friends closer by displaying your celebration live on event screens.",
    icon: MonitorPlay,
  },
];

export default function ServicesSection() {
  return (
    <section
      id="services"
      className="bg-[#16130f] px-5 py-24 text-white sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 max-w-2xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#d9b879]">
            What we create
          </p>

          <h2 className="font-serif text-4xl leading-tight sm:text-5xl">
            Every milestone,
            <span className="block italic text-[#d9b879]">
              honestly told.
            </span>
          </h2>

          <p className="mt-5 leading-7 text-white/60">
            Every celebration is different. We bring the right kind of
            storytelling, photography and cinematic coverage to each one.
          </p>
        </div>

        <div className="grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <article
                key={service.number}
                className="group bg-[#1d1914] p-7 transition duration-300 hover:bg-[#282117] sm:p-9"
              >
                <div className="mb-10 flex items-center justify-between">
                  <span className="text-xs tracking-widest text-[#d9b879]/60">
                    {service.number}
                  </span>

                  <Icon
                    size={25}
                    strokeWidth={1.4}
                    className="text-[#d9b879] transition-transform duration-300 group-hover:scale-110"
                  />
                </div>

                <h3 className="font-serif text-2xl text-white">
                  {service.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-white/55">
                  {service.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
