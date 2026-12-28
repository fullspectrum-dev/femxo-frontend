import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";

const PROBLEMS = [
  {
    title: "Fragmented distribution",
    description: "Dealer and sub-dealer networks are hard to coordinate without shared processes.",
  },
  {
    title: "Limited digital adoption",
    description: "Small businesses need practical, affordable support to move online.",
  },
  {
    title: "Operational complexity",
    description: "Orders, stock and billing sit in separate tools or paper records.",
  },
  {
    title: "Uneven access to support",
    description: "Smaller towns and villages have few nearby options for technology guidance.",
  },
] as const;

const ENGINES = [
  {
    label: "Engine 1",
    title: "E-commerce and Distribution",
    summary: "Connects businesses to markets.",
    points: [
      "Online commerce and product discovery",
      "Dealer and sub-dealer distribution network",
      "GST-registered and MSME business support",
      "Better coordination of orders and market access",
    ],
  },
  {
    label: "Engine 2",
    title: "Femxo Tech",
    summary: "Helps them run and improve operations.",
    points: [
      "ERP for orders, inventory and billing",
      "Website and app development",
      "AI integration and agentic automation",
      "Cloud and infrastructure support",
    ],
  },
] as const;

export function WhyFemxo() {
  return (
    <section id="why" className="band section-padding scroll-mt-16">
      <Container>
        <SectionHeading
          title="Two connected engines, one goal: business growth"
          subtitle="Local businesses need organised operations and digital access. Femxo solves both sides at once."
        />

        <div className="mt-12 grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">What holds businesses back</h3>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {PROBLEMS.map(({ title, description }) => (
                <li key={title} className="py-4">
                  <h4 className="font-display text-base font-semibold text-foreground">{title}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col">
            <h3 className="text-sm font-medium text-muted-foreground">How Femxo fixes it</h3>
            <div className="mt-4 grid flex-1 overflow-hidden rounded-xl border border-border bg-background sm:grid-cols-2">
              {ENGINES.map((engine) => (
                <article key={engine.title} className="border-border p-6 last:border-t sm:p-8 sm:last:border-l sm:last:border-t-0">
                  <p className="text-sm text-highlight">{engine.label}</p>
                  <h4 className="mt-2 font-display text-xl font-semibold leading-snug text-foreground sm:min-h-14">{engine.title}</h4>
                  <p className="mt-2 text-sm text-muted-foreground">{engine.summary}</p>
                  <ul className="mt-6 divide-y divide-border border-t border-border">
                    {engine.points.map((point) => (
                      <li key={point} className="py-3 text-sm leading-relaxed text-foreground">
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
