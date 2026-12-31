// Service-area pages, one per county. City lists come from service-zips.json.
import fs from 'node:fs';

const zips = JSON.parse(fs.readFileSync(new URL('./service-zips.json', import.meta.url), 'utf8')).zips;

const FIX = { Deland: 'DeLand', Debary: 'DeBary', 'De Leon Springs': 'DeLeon Springs', 'Saint Cloud': 'St. Cloud' };
const titleCase = (s) => {
  const t = s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return FIX[t] || t;
};

function citiesOf(county) {
  return [...new Set(Object.values(zips).filter((z) => z.county === county).map((z) => titleCase(z.city)))].sort();
}

// `note` is the only hand-written line per county. Make it specific to how you
// work there (projects done, typical homes, permit office). PLACEHOLDER text marks what to confirm.
export const AREAS = [
  { county: 'Orange', slug: 'orange-county', seat: 'Orlando', note: 'Orange County is home to Orlando, Winter Park, Apopka and Winter Garden. We clear building lots, take down old structures and replace driveways here.' },
  { county: 'Seminole', slug: 'seminole-county', seat: 'Sanford', note: 'Seminole County covers Sanford, Oviedo, Lake Mary, Longwood and Altamonte Springs. Remodels here often start with a kitchen or bath tear-out, and rebuilds with a full house teardown.' },
  { county: 'Volusia', slug: 'volusia-county', seat: 'DeLand', note: 'Volusia County runs from Deltona and DeLand to Daytona Beach and New Smyrna Beach. We clear lots, demolish old structures and pour new concrete from the river to the coast.' },
  { county: 'Osceola', slug: 'osceola-county', seat: 'Kissimmee', note: 'Osceola County includes Kissimmee, St. Cloud and Celebration. We clear building lots and handle demolition and concrete for builders and owners here.' },
  { county: 'Lake', slug: 'lake-county', seat: 'Tavares', note: 'Lake County covers Clermont, Leesburg, Eustis, Mount Dora and Tavares. Larger lots here mean more outbuilding demolition, site clearing and long driveways.' },
  { county: 'Brevard', slug: 'brevard-county', seat: 'Titusville', note: 'Brevard County runs along the Space Coast from Titusville to Melbourne and Palm Bay. Coastal conditions are hard on concrete, and building lots here often need clearing before the pad.' },
].map((a) => ({ ...a, cities: citiesOf(a.county) }));
