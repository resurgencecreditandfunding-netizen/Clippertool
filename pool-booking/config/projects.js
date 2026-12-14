// Real job photos and the projects they belong to.
// Images live in public/img/work/<file>-480|720|960.webp (stripped of GPS and camera data).
// To add a photo: convert it with the command in the README, add it to PHOTOS,
// then reference its key from a project, SERVICE_PHOTOS or AREA_PROJECTS.

export const PHOTOS = {
  'a-before': { file: 'pool-a-before-drained', alt: 'Drained pool and spa with a stained, worn interior surface before resurfacing', caption: 'Before: the drained pool with a worn, stained surface' },
  'a-spa-prep': { file: 'pool-a-spa-prep', alt: 'Drained spa and pool walls cleaned and prepped for a new finish', caption: 'Prep: spa and pool walls cleaned down for the new finish' },
  'a-spillway-rebar': { file: 'pool-a-spillway-rebar', alt: 'Spa spillway cut out with new rebar set in place before rebuilding', caption: 'Spa spillway cut out and new rebar set' },
  'a-spillway-form': { file: 'pool-a-spillway-form', alt: 'Spa spillway formed and filled with new concrete', caption: 'Spillway formed and rebuilt with new concrete' },
  'a-turtles': { file: 'pool-a-new-finish-turtles', alt: 'New pool finish applied with three sea turtle mosaics set in the floor', caption: 'New finish going on, with sea turtle mosaics set in the floor' },
  'a-steps': { file: 'pool-a-steps-finish', alt: 'Crew member finishing the new surface on curved pool steps', caption: 'Finishing the new surface on the steps' },
  'a-wall': { file: 'pool-a-wall-finish', alt: 'Close view of a freshly troweled pool wall below the waterline tile', caption: 'Fresh wall finish below the tile line' },
  'a-after-water': { file: 'pool-a-after-water', alt: 'Refilled pool with a smooth new finish under clear water', caption: 'After: refilled, with a smooth new finish' },
  'a-after-steps': { file: 'pool-a-after-steps', alt: 'Refilled pool steps with the new finish under clear water', caption: 'After: the steps under water' },
  'a-after-spa': { file: 'pool-a-after-spa', alt: 'Refilled spa with a new interior finish and brick coping', caption: 'After: the spa refilled' },
  'a-after-spa-floor': { file: 'pool-a-after-spa-floor', alt: 'Close view of the new spa floor finish and drain covers', caption: 'After: new spa floor and drain covers' },
  'c-peeling': { file: 'pool-c-peeling-waterline', alt: 'Drained pool with the old finish peeling off the wall below the tile line', caption: 'Old finish peeling off below the tile line' },
  'e-bench': { file: 'pool-e-bench-flaking', alt: 'Pool bench with the old finish flaking off in patches', caption: 'Finish flaking off the bench in patches' },
  'e-fitting': { file: 'pool-e-fitting-cracked', alt: 'Old pool finish cracked and broken away around a wall fitting', caption: 'Finish cracked and broken around a fitting' },
  'd-prep': { file: 'pool-d-prep-tile-line', alt: 'Drained pool with the old surface removed below green waterline tile and the skimmer opening', caption: 'Old surface removed down to the shell in Kissimmee' },
  'd-finish': { file: 'pool-d-new-finish', alt: 'Drained pool with a fresh, smooth white finish applied to the walls, floor and bench', caption: 'New finish applied to the walls, floor and bench in Kissimmee' },
  'g-after-steps': { file: 'pool-g-after-steps', alt: 'Finished screened pool with clear blue water and blue step marker tiles', caption: 'Finished pool in Daytona Beach with new step marker tiles' },
  'g-after-spa': { file: 'pool-g-after-spa', alt: 'Finished pool and attached spa with clear water and new blue waterline tile', caption: 'Finished pool and spa in Daytona Beach' },
  'sd-trench': { file: 'slab-trench-wide', alt: 'Interior concrete slab saw-cut and trenched for new plumbing, with rebar dowels set along both edges', caption: 'Slab saw-cut and trenched for new plumbing in Ormond Beach' },
  'sd-trench-close': { file: 'slab-trench-close', alt: 'Trench in a concrete slab lined with vapor barrier and rebar dowels, ready for the patch pour', caption: 'Vapor barrier and dowels set for the pour back in Ormond Beach' },
  'c-walkway': { file: 'concrete-walkway', alt: 'New concrete walkway poured along the side of a block house', caption: 'New walkway poured along the house' },
  'c-patio': { file: 'concrete-patio-pour', alt: 'Freshly poured concrete slab tied into an existing slab next to a house', caption: 'New slab poured and tied into the existing concrete' },
  'h-shell': { file: 'pool-h-shell', alt: 'Drained pool stripped down to the gray shell, ready for a new finish', caption: 'Stripped to the shell and prepped in Port Orange' },
  'h-finish': { file: 'pool-h-new-finish', alt: 'Two crew members troweling a new white interior finish in a drained pool', caption: 'Crew finishing the new surface in Daytona Beach' },
  'h-steps': { file: 'pool-h-steps', alt: 'Curved pool steps with a new white finish and blue step marker tiles', caption: 'New finish on the steps in Daytona Beach, before the refill' },
  'cp-wide': { file: 'pool-cp-wide', alt: 'Large commercial pool with a new white finish, blue waterline tile and depth markers', caption: 'Commercial pool resurfaced in Orlando' },
  'cp-coping': { file: 'pool-cp-coping', alt: 'Commercial pool edge with new coping bed and blue tile beside the new white finish', caption: 'Coping rebuilt on a commercial pool in Orlando' },
  'c-slab': { file: 'concrete-slab-joints', alt: 'Large new concrete slab with saw-cut control joints under shade trees', caption: 'New slab with control joints cut in' },
  'c-beach-walk': { file: 'concrete-beach-walk', alt: 'Long new concrete sidewalk poured across a beachfront lot with the ocean behind', caption: 'Beach access sidewalk poured in Daytona Beach' },
  'c-beach-junction': { file: 'concrete-beach-junction', alt: 'Freshly poured concrete sidewalk junction on a beachfront construction site', caption: 'Sidewalk junction poured and finished' },
  'c-service-slab': { file: 'concrete-service-slab', alt: 'New concrete pad poured behind a commercial building around bollards and a cleanout', caption: 'Commercial service pad poured around bollards' },
  'sd-interior': { file: 'demo-interior-skidsteer', alt: 'Skid steer clearing ceiling grid, ductwork and drywall from a commercial interior', caption: 'Commercial interior gutted in Columbia, South Carolina' },
  'sd-stripped': { file: 'demo-interior-stripped', alt: 'Commercial space stripped down to the steel roof joists and deck', caption: 'Ceilings removed to the steel joists in Columbia, South Carolina' },
  'td-excavator': { file: 'demo-house-excavator', alt: 'Mini excavator sorting debris from a demolished house', caption: 'Excavator sorting debris for haul-off in Sanford' },
  'td-teardown': { file: 'demo-house-teardown', alt: 'House partly torn down with a roll-off dumpster beside it', caption: 'House teardown in Sanford, loaded straight into roll-offs' },
  'sd-bath': { file: 'demo-bath-gut', alt: 'Bathroom torn out to the wall studs and slab, with the shower valve and drain lines left in place', caption: 'Bathroom gutted to the studs in Clermont, plumbing kept' },
  'sd-room': { file: 'demo-room-studs', alt: 'Bedroom walls opened to the studs, showing water staining on the sheathing behind the old drywall', caption: 'Drywall removed to expose water damage in Sanford' },
  'sd-plumb-trench': { file: 'demo-plumbing-trench', alt: 'Commercial slab cut open along a wall for new plumbing, with broken concrete stacked beside the trench', caption: 'Commercial slab cut out for new plumbing runs' },
  'td-tower': { file: 'demo-tower', alt: 'Rotted wood tower on a lakefront pool deck being taken apart by hand, with scaffolding at its base', caption: 'Rotted lakefront tower taken apart by hand in DeBary' },
  'td-deck-frame': { file: 'demo-deck-frame', alt: 'Lakefront deck stripped down to its joists and block piers after the decking was removed', caption: 'Deck stripped to the joists and piers in DeBary' },
  'c-driveway': { file: 'concrete-driveway', alt: 'New concrete driveway poured from the street to a carport at a single-story home', caption: 'New driveway poured up to the carport in Ormond Beach' },
  'c-driveway-brick': { file: 'concrete-driveway-brick', alt: 'Long new concrete driveway poured beside a brick home with a control joint cut across it', caption: 'Driveway extension poured beside the house in Ormond Beach' },
  'c-front-walk-prep': { file: 'concrete-front-walk-prep', alt: 'Old walkway removed and the ground graded with a bender board form set along the edge', caption: 'Before: old walk removed, ground graded and formed' },
  'c-front-walk': { file: 'concrete-front-walk', alt: 'New concrete entry walk poured up to a front door between stone columns', caption: 'After: new entry walk poured and broom finished, Ormond Beach' },
  'c-pad-forms': { file: 'concrete-pad-forms', alt: 'Wood forms set and leveled for a new concrete walk outside a screened pool enclosure door', caption: 'Forms set outside the pool enclosure in DeLand' },
  'c-pad-pour': { file: 'concrete-pad-pour', alt: 'Fresh concrete walk poured outside a pool screen enclosure door, with a deck drain set along one edge', caption: 'Walk poured with a deck drain from the pool patio, DeLand' },
  'c-patio-house': { file: 'concrete-patio-house', alt: 'Fresh concrete patio slab poured behind a block house up to the sliding glass door', caption: 'Back patio slab poured to the sliding door in Sanford' },
  'e-pits': { file: 'pool-e-pits', alt: 'Close view under water of small pits and dark spots worn into an old pool finish', caption: 'Pits and dark spots in an old finish' },
  'sd-kitchen-wall': { file: 'demo-kitchen-wall', alt: 'Kitchen wall opened to the studs with wiring and plumbing left in place, in a home still being lived in', caption: 'Kitchen wall opened to the studs in Clermont' },
  'sd-kitchen-bar': { file: 'demo-kitchen-bar', alt: 'Kitchen bar and wall stripped to the framing while the rest of the kitchen stays in use', caption: 'Kitchen bar stripped while the family stayed home, Clermont' },
  'c-driveway-prep': { file: 'concrete-driveway-prep', alt: 'Vapor barrier laid and forms set for a new driveway in front of a carport', caption: 'Vapor barrier and forms set before the pour, Ormond Beach' },
  'c-approach': { file: 'concrete-approach', alt: 'New concrete driveway approach with a curved flare poured out to the street', caption: 'Driveway approach poured out to the street, Ormond Beach' },
  'c-driveway-gate': { file: 'concrete-driveway-gate', alt: 'New concrete driveway poured up to a white privacy gate between two homes', caption: 'New driveway poured up to the gate, Ormond Beach' },
  'c-walk-widen': { file: 'concrete-walk-widen', alt: 'New strip of concrete poured along an existing driveway to widen it', caption: 'Driveway widened with a new strip, Ormond Beach' },
  'cp2-finish': { file: 'pool-cp2-finish', alt: 'Drained commercial pool with a fresh white finish and new blue depth marker tile, ready to fill', caption: 'Commercial pool with a new finish, ready to fill, Melbourne' },
  'b-after': { file: 'pool-b-after', alt: 'Finished screened-in pool with a new light interior finish', caption: 'Another finished pool' },
};

export const PROJECTS = [
  {
    slug: 'port-orange-pool-spa-renovation',
    title: 'Pool and spa renovation in Port Orange',
    city: 'Port Orange',
    area: 'volusia-county',
    service: 'pool-renovation',
    summary: 'A lakefront pool with an attached spa. The old surface was worn and stained, and the spa spillway was failing. We drained the pool, rebuilt the spillway and applied a new interior finish.',
    scope: [
      'Drained the pool and spa and prepped every surface.',
      'Cut out the failing spa spillway, set new rebar and rebuilt it with new concrete.',
      'Applied a new interior finish to the pool, spa and steps.',
      'Set three sea turtle mosaics in the pool floor.',
      'Refilled the pool and spa and started the water.',
    ],
    stages: [
      ['Before', ['a-before']],
      ['Prep and spillway repair', ['a-spa-prep', 'a-spillway-rebar', 'a-spillway-form']],
      ['New finish', ['a-turtles', 'a-steps', 'a-wall']],
      ['After', ['a-after-water', 'a-after-steps', 'a-after-spa', 'a-after-spa-floor']],
    ],
    cover: 'a-before',
  },
];

// Photos shown in the "projects" section of each service page. Empty = placeholder stays.
export const SERVICE_PHOTOS = {
  'pool-renovation': ['h-finish', 'g-after-spa', 'h-steps', 'g-after-steps', 'h-shell', 'cp-wide', 'cp-coping', 'cp2-finish', 'b-after'],
  demolition: ['td-teardown', 'td-tower', 'td-deck-frame', 'td-excavator'],
  'selective-demolition': ['sd-kitchen-bar', 'sd-kitchen-wall', 'sd-bath', 'sd-room', 'sd-interior', 'sd-stripped', 'sd-plumb-trench', 'a-spillway-rebar'],
  concrete: ['c-driveway', 'c-front-walk-prep', 'c-front-walk', 'c-pad-forms', 'c-pad-pour', 'c-driveway-prep', 'c-approach', 'c-driveway-gate', 'c-driveway-brick', 'c-walk-widen', 'c-patio-house'],
};

// "Signs it is time" photos on a service page: real worn surfaces we were called to fix.
// Each entry is [photo, what the photo tells a pool owner]. Also shown on the resurfacing special page.
export const SIGN_PHOTOS = {
  'pool-renovation': [
    ['a-before', 'Stained and dull all over: the finish is past what cleaning can fix'],
    ['c-peeling', 'Peeling below the tile line: the finish is letting go of the shell'],
    ['e-bench', 'Blotchy patches on the bench: the finish is wearing thin'],
    ['e-pits', 'Pits and dark spots: rough on feet and they hold stains'],
    ['e-fitting', 'Cracks around a fitting: water can get behind the finish'],
  ],
};

// Homepage "Recent projects": one strong photo per service.
export const HOME_PHOTOS = ['g-after-spa', 'td-teardown', 'sd-kitchen-bar', 'c-driveway'];

// Extra photos on a county page, for jobs with a known city.
export const AREA_PHOTOS = {
  'volusia-county': ['h-finish', 'g-after-spa', 'td-tower', 'td-deck-frame', 'sd-trench', 'c-driveway', 'c-front-walk', 'c-pad-pour', 'c-beach-walk'],
  'seminole-county': ['td-teardown', 'td-excavator', 'sd-room', 'c-patio-house'],
  'brevard-county': ['cp2-finish'],
  'lake-county': ['sd-kitchen-bar', 'sd-kitchen-wall', 'sd-bath'],
  'orange-county': ['cp-wide', 'cp-coping'],
  'osceola-county': ['d-prep', 'd-finish'],
};

// Offer page hero: one Daytona Beach pool, during and after, [photo, label].
export const OFFER_HERO = [['h-finish', 'New finish going on'], ['g-after-spa', 'Refilled']];

export const projectBySlug = (slug) => PROJECTS.find((p) => p.slug === slug);
