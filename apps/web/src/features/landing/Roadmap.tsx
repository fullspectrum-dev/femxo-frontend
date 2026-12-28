import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";

const PHASES = [
  { title: "Prepare", description: "Finalise product scope, processes, partner model and pilot needs" },
  { title: "Pilot", description: "Test distribution, e-commerce and ERP with an initial group of businesses" },
  { title: "Learn and improve", description: "Collect feedback, improve onboarding and document repeatable processes" },
  { title: "Expand", description: "Grow across districts and local areas based on validated demand and capacity" },
] as const;

export function Roadmap() {
  return (
    <section id="roadmap" className="section-padding scroll-mt-16">
      <Container>
        <SectionHeading
          eyebrow="Execution roadmap"
          title="A phased plan to validate, launch and scale"
          subtitle="We grow district by district through local partners, only where demand is proven."
        />

        {/* One line with a marker per phase: across on wide screens, down the side on phones. */}
        <ol className="mt-12 grid border-l border-border md:grid-cols-4 md:gap-8 md:border-l-0 md:border-t">
          {PHASES.map((phase, i) => (
            <li key={phase.title} className="relative pb-8 pl-6 last:pb-0 md:pb-0 md:pl-0 md:pt-6">
              <span
                aria-hidden="true"
                className="absolute -left-[5px] top-1.5 size-[9px] rounded-full bg-primary md:-top-[5px] md:left-0"
              />
              <p className="text-sm text-muted-foreground">Phase {i + 1}</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-foreground">{phase.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{phase.description}</p>
            </li>
          ))}
        </ol>

        <p className="mt-10 text-sm text-muted-foreground">
          The target of 1,00,000 businesses is a long-term ambition, not a claim of current customers.
        </p>
      </Container>
    </section>
  );
}
