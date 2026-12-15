// Offer prices. Upgrades (tinted finish, glass tile) have no price here: the owner
// gives the difference at the agreement visit.
export const PRICES = {
  base: { resurface: 3999, resurface_tile: 5599 },
  spa: { resurface: 400, resurface_tile: 550 },
};

const usd = (n) => '$' + n.toLocaleString('en-US');

export function quote(lead) {
  const base = PRICES.base[lead.option] || 0;
  const spa = lead.spa ? PRICES.spa[lead.option] || 0 : 0;
  return { base, spa, total: base + spa };
}

// "$5,599 + $550 spa = $6,149" or "$3,999"
export function quoteText(lead) {
  const q = quote(lead);
  return q.spa ? `${usd(q.base)} + ${usd(q.spa)} spa = ${usd(q.total)}` : usd(q.total);
}
