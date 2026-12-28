import { Container } from "@/components/shared/Container";

const SUPPORT = [
  { title: "Digital onboarding", description: "Simple guidance to begin using digital tools" },
  { title: "Business enablement", description: "Access to e-commerce, distribution links and ERP" },
  { title: "Skills and confidence", description: "Practical training in digital business and online markets" },
  { title: "Local support network", description: "Help close to home, from people in the community" },
] as const;

/** The page's one brand-coloured block: plum in both themes. */
export function Women() {
  return (
    <section id="women" className="ink band-plum section-padding scroll-mt-16">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-sm font-medium text-gold-300">Women empowerment</p>
            <h2 className="section-title mt-3">Women at the centre of Bihar&rsquo;s digital growth</h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">
              Femxo makes business support more accessible to women entrepreneurs in towns and villages, through our
              dealer network and digital system.
            </p>
            <a href="#contact" className="btn-gold mt-8">
              Special focus on women entrepreneurs
            </a>
          </div>

          <ul className="grid content-start gap-x-8 sm:grid-cols-2">
            {SUPPORT.map(({ title, description }) => (
              <li key={title} className="border-t border-white/25 pb-8 pt-4">
                <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-white/80">{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
