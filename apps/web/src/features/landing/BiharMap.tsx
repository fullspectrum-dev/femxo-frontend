/*
 * Bihar as a flat dot map: the outline filled with a grid, the major cities on it and a line from Patna to each.
 * Drawn on the server with the theme's own tokens, so it follows light and dark without any client code.
 */

type LonLat = readonly [number, number];

// A rough outline of Bihar, clockwise from the north-west corner.
const OUTLINE: readonly LonLat[] = [
  [83.95, 27.45], [84.6, 27.05], [85.2, 26.85], [85.9, 26.65], [86.6, 26.5], [87.2, 26.4],
  [87.9, 26.45], [88.15, 26.3], [88.0, 25.8], [87.8, 25.3], [87.2, 25.05], [86.5, 24.9],
  [86.0, 24.6], [85.5, 24.4], [84.9, 24.4], [84.3, 24.5], [83.8, 24.8], [83.4, 25.2],
  [83.6, 25.6], [84.1, 25.75], [84.3, 26.1], [84.0, 26.4], [83.9, 26.9],
];

const WEST = 83.35;
const NORTH = 27.5;
const SCALE = 200;
/** A degree of longitude is shorter than one of latitude this far north: cos(26°). */
const LON_SCALE = SCALE * 0.9;
const STEP = 0.09;

/** Rounded for the markup: 0.1 px is invisible at this size. */
const round = (n: number) => Math.round(n * 10) / 10;
const project = ([lon, lat]: LonLat) => ({ x: round((lon - WEST) * LON_SCALE), y: round((NORTH - lat) * SCALE) });

function inside([lon, lat]: LonLat) {
  let hit = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]!;
    const [xj, yj] = OUTLINE[j]!;
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// One path for every dot: a zero-length segment with a round cap is a dot as wide as the stroke.
const DOTS = (() => {
  let d = "";
  for (let lat = NORTH; lat > 24.3; lat -= STEP) {
    for (let lon = WEST; lon < 88.25; lon += STEP / 0.9) {
      if (!inside([lon, lat])) continue;
      const { x, y } = project([lon, lat]);
      d += `M${x} ${y}h0`;
    }
  }
  return d;
})();

const PATNA = project([85.14, 25.61]);

/** Bihar's major cities; the few with a `label` side are named, spread out enough to stay readable. */
const CITIES: readonly { name: string; at: LonLat; label?: "left" | "right" }[] = [
  { name: "Raxaul", at: [84.85, 26.98], label: "right" },
  { name: "Bettiah", at: [84.5, 26.8] },
  { name: "Motihari", at: [84.92, 26.65] },
  { name: "Gopalganj", at: [84.43, 26.47] },
  { name: "Sitamarhi", at: [85.49, 26.6] },
  { name: "Madhubani", at: [86.08, 26.35] },
  { name: "Siwan", at: [84.36, 26.22] },
  { name: "Muzaffarpur", at: [85.39, 26.12], label: "left" },
  { name: "Darbhanga", at: [85.9, 26.15], label: "right" },
  { name: "Supaul", at: [86.6, 26.12] },
  { name: "Araria", at: [87.47, 26.15] },
  { name: "Kishanganj", at: [87.95, 26.1] },
  { name: "Chhapra", at: [84.73, 25.78] },
  { name: "Samastipur", at: [85.78, 25.86] },
  { name: "Saharsa", at: [86.6, 25.88] },
  { name: "Purnia", at: [87.47, 25.78], label: "left" },
  { name: "Buxar", at: [83.98, 25.56] },
  { name: "Arrah", at: [84.66, 25.56] },
  { name: "Katihar", at: [87.58, 25.54] },
  { name: "Begusarai", at: [86.13, 25.42] },
  { name: "Munger", at: [86.47, 25.37] },
  { name: "Bhagalpur", at: [86.98, 25.25], label: "right" },
  { name: "Jehanabad", at: [84.99, 25.21] },
  { name: "Bihar Sharif", at: [85.52, 25.2] },
  { name: "Sasaram", at: [84.03, 24.95], label: "right" },
  { name: "Jamui", at: [86.22, 24.92] },
  { name: "Nawada", at: [85.54, 24.88] },
  { name: "Gaya", at: [85.0, 24.79], label: "right" },
  { name: "Aurangabad", at: [84.37, 24.75] },
];

const POINTS = CITIES.map((city) => ({ ...city, ...project(city.at) }));
const ROUTES = POINTS.map(({ x, y }) => `M${PATNA.x} ${PATNA.y}L${x} ${y}`).join("");

/** A halo in the page colour keeps names readable over the dots. */
const HALO = { stroke: "hsl(var(--background))", strokeWidth: 7, paintOrder: "stroke", strokeLinejoin: "round" } as const;

export function BiharMap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -4 880 636" className={className} role="img" aria-label="Map of Bihar with lines from Patna to 29 cities">
      <path d={DOTS} stroke="hsl(var(--highlight))" strokeOpacity="0.32" strokeWidth="5.5" strokeLinecap="round" />
      <path d={ROUTES} stroke="hsl(var(--highlight))" strokeOpacity="0.45" strokeWidth="1.5" />
      {POINTS.map(({ name, x, y }) => (
        <circle key={name} cx={x} cy={y} r="5.5" fill="hsl(var(--highlight))" />
      ))}
      <g fontSize="20" fontWeight="500" fill="hsl(var(--foreground))">
        {POINTS.filter((city) => city.label).map(({ name, x, y, label }) => (
          <text key={name} x={label === "left" ? x - 13 : x + 13} y={y + 7} textAnchor={label === "left" ? "end" : "start"} {...HALO}>
            {name}
          </text>
        ))}
      </g>
      <circle cx={PATNA.x} cy={PATNA.y} r="11" fill="#ffc65c" stroke="hsl(var(--foreground))" strokeWidth="3" />
      <text x={PATNA.x + 20} y={PATNA.y + 9} fontSize="25" fontWeight="600" fill="hsl(var(--foreground))" {...HALO}>
        Patna
      </text>
    </svg>
  );
}
