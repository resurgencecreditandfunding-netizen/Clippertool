// Referral offers: where each code sends people, what the yard sign says,
// and what the person who referred them earns.
//
// reward: the dollar amount paid (cash or gift card) to the referrer after a
// referred job is finished and paid. Leave it null until you decide the
// amount. While it is null, customers are not told about a reward anywhere.

// retired: true keeps codes already printed working (their pages redirect) but hides the
// offer when you make new codes. Pool renovation was retired for 2027.
export const REF_OFFERS = {
  'land-clearing': {
    name: 'Land clearing',
    path: '/land-clearing/',
    reward: null,
    sign: {
      headline: ['LAND', 'CLEARING'],
      lines: ['Building lots cleared.', 'Trees, stumps, brush, haul-off.'],
      cta: 'SCAN FOR A FREE ESTIMATE',
    },
  },
  'pool-special': {
    retired: true,
    name: 'Pool resurfacing special',
    path: '/pool-resurfacing-special/',
    reward: 150,
    sign: {
      headline: ['QUARTZ POOL', 'RESURFACING'],
      big: '$3,999',
      lines: ['Material and labor included.', 'Nothing up front. Jan to Mar 2027.'],
      cta: 'SCAN FOR OPEN DATES',
    },
  },
  'pool-renovation': {
    retired: true,
    name: 'Pool renovation',
    path: '/pool-renovation/',
    reward: 150,
    sign: {
      headline: ['POOL', 'RENOVATION'],
      lines: ['Resurfacing, tile, coping', 'and pool decks.'],
      cta: 'SCAN FOR A FREE ESTIMATE',
    },
  },
  demolition: {
    name: 'Total demolition',
    path: '/demolition/',
    reward: null,
    sign: {
      headline: ['DEMOLITION'],
      lines: ['Houses, mobile homes,', 'sheds and pool removal.'],
      cta: 'SCAN FOR A FREE ESTIMATE',
    },
  },
  'selective-demolition': {
    name: 'Selective demolition',
    path: '/selective-demolition/',
    reward: null,
    sign: {
      headline: ['INTERIOR', 'DEMOLITION'],
      lines: ['Kitchens, baths,', 'walls and slabs.'],
      cta: 'SCAN FOR A FREE ESTIMATE',
    },
  },
  concrete: {
    name: 'Concrete',
    path: '/concrete/',
    reward: 150,
    sign: {
      headline: ['NEW', 'CONCRETE'],
      lines: ['Driveways, patios,', 'pool decks and slabs.'],
      cta: 'SCAN FOR A FREE ESTIMATE',
    },
  },
};

// Which referral offer a website funnel or the resurfacing offer belongs to.
export const offerForService = (service) => (service === 'pool-special' || REF_OFFERS[service] ? service : null);
