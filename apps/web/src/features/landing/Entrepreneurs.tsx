import { Container } from "@/components/shared/Container";
import { ENTREPRENEUR_MODEL } from "@/lib/constants";

/*
 * How the network adds up to roughly one lakh local entrepreneurs: a dealer in every gram panchayat, two sub-dealers in
 * every village and one urban dealer in every municipal ward, set out as the sum it is.
 */

const { panchayats, dealersPerPanchayat, villages, subDealersPerVillage, urbanWards, dealersPerWard } =
  ENTREPRENEUR_MODEL;
const DEALERS = panchayats * dealersPerPanchayat;
const SUB_DEALERS = villages * subDealersPerVillage;
const URBAN_DEALERS = urbanWards * dealersPerWard;
const TOTAL = DEALERS + SUB_DEALERS + URBAN_DEALERS;

const fmt = (n: number) => n.toLocaleString("en-IN");

const TERMS = [
  { unit: "gram panchayats", count: panchayats, rule: `${dealersPerPanchayat} dealer each`, result: DEALERS, role: "Panchayat dealers" },
  { unit: "villages", count: villages, rule: `${subDealersPerVillage} sub-dealers each`, result: SUB_DEALERS, role: "Village sub-dealers" },
  { unit: "urban wards", count: urbanWards, rule: `${dealersPerWard} urban dealer each`, result: URBAN_DEALERS, role: "Urban dealers" },
] as const;

export function Entrepreneurs() {
  return (
    <section id="entrepreneurs" className="section-padding scroll-mt-16" aria-labelledby="entrepreneurs-heading">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-3">Entrepreneurs across Bihar</p>
            <h2 id="entrepreneurs-heading" className="section-title">
              How Femxo builds 1 lakh+ local entrepreneurs
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              One dealer in every gram panchayat, two sub-dealers in every village and one urban dealer in every town
              ward. Each one runs a business of their own on the Femxo platform.
            </p>
          </div>

          <div className="panel overflow-hidden">
            <ul className="divide-y divide-border">
              {TERMS.map(({ unit, count, rule, result, role }) => (
                <li key={unit} className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
                  <div>
                    <p className="text-base font-medium tabular-nums text-foreground">
                      {fmt(count)} {unit}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      <span aria-hidden="true">× </span>
                      {rule}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-semibold tabular-nums text-foreground">{fmt(result)}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{role}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-end justify-between gap-4 border-t border-border bg-secondary px-5 py-6 sm:px-8">
              <div>
                <p className="text-base font-medium text-foreground">Total entrepreneurs</p>
                <p className="mt-0.5 text-sm text-muted-foreground">1 lakh+</p>
              </div>
              <p className="font-display text-4xl font-semibold tabular-nums tracking-tight text-foreground sm:text-5xl">{fmt(TOTAL)}</p>
            </div>
          </div>
        </div>

        <p className="mt-8 max-w-4xl text-xs leading-relaxed text-muted-foreground">
          Panchayats: 8,072 in the 2021 Bihar panchayat elections (CAG audit report). Villages: 44,874 (Census 2011).
          Urban wards: 3,398 across municipal corporations, nagar parishads and nagar panchayats (CAG, 2019). A long-term
          target, built in phases through local partners and verified demand.
        </p>
      </Container>
    </section>
  );
}
