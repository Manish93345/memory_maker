
import { MessageCircle, Camera, Film } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "We Talk",
    description:
      "We understand your celebration, your expectations and the moments you want us to preserve.",
    icon: MessageCircle,
  },
  {
    number: "02",
    title: "We Shoot",
    description:
      "Our team captures the moments, emotions and little details that make your event yours.",
    icon: Camera,
  },
  {
    number: "03",
    title: "We Edit",
    description:
      "Your photographs and films are carefully edited and delivered as memories to revisit.",
    icon: Film,
  },
];

export default function ProcessSection() {
  return (
    <section
      id="process"
      className="bg-[#f7f4ed] px-5 py-24 text-[#242018] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#987747]">
            Simple from start to finish
          </p>

          <h2 className="font-serif text-4xl sm:text-5xl">
            Three steps.
            <span className="block italic text-[#a47b43]">
              One beautiful story.
            </span>
          </h2>
        </div>

        <div className="grid gap-12 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <article key={step.number} className="relative text-center">
                <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full border border-[#c8b18d] bg-white">
                  <Icon size={30} strokeWidth={1.4} className="text-[#987747]" />
                </div>

                <p className="text-xs font-semibold tracking-[0.2em] text-[#a47b43]">
                  STEP {step.number}
                </p>

                <h3 className="mt-3 font-serif text-3xl">{step.title}</h3>

                <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-[#756d61]">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
