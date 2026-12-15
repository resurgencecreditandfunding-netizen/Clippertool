// The four services. Each one gets a 3-page funnel:
//   /<slug>/            service page (SEO content)
//   /<slug>/estimate/   multi-step estimate form
//   /<slug>/thank-you/  confirmation (noindex), fires the Lead event
// Edit copy here. Form questions are validated on the server from this same file,
// so adding or removing an option needs no other change.
// Copy rules: no em dashes, no rhetorical questions, no emojis, no hype words.

const TIMELINE = {
  id: 'timeline',
  type: 'choice',
  label: 'When do you want the work done',
  options: [
    ['asap', 'As soon as possible'],
    ['1month', 'Within 1 month'],
    ['1to3', 'In 1 to 3 months'],
    ['3plus', 'In more than 3 months'],
    ['pricing', 'Just getting prices'],
  ],
};

export const SERVICES = [
  {
    slug: 'pool-renovation',
    name: 'Pool Renovation',
    short: 'Resurfacing, tile, coping and pool decks.',
    title: 'Pool Renovation and Resurfacing in Central Florida',
    metaTitle: 'Pool Renovation & Resurfacing in Central Florida | Revive',
    metaDescription: 'Pool resurfacing, new tile, coping and deck work in Orange, Seminole, Volusia, Osceola, Lake and Brevard counties. Free estimates. Call 321-304-0312.',
    h1: 'Pool renovation and resurfacing in Central Florida',
    intro: [
      'A worn pool surface gets rough on feet, stains easily and starts to lose material. We strip the old finish, prep the shell and apply a new quartz surface. We also replace waterline tile, coping and pool decks, alone or as one project.',
      'The owner supervises and works every pool job. You get one point of contact from the estimate to the final walk-through.',
    ],
    offer: { text: 'Quartz resurfacing for pools up to 450 sq ft: $3,999, material and labor included. No money up front.', href: '/pool-resurfacing-special/', cta: 'See the resurfacing special' },
    includes: [
      ['Quartz resurfacing', 'We drain the pool, remove loose and failing finish, prep the shell and apply a quartz finish that resists stains and wears longer than plain plaster.'],
      ['Waterline tile', 'Old tile cracks, loses grout and holds calcium. We remove it and set new tile along the waterline.'],
      ['Coping', 'We replace cracked or loose coping stones and reset the edge of the pool.'],
      ['Pool decks', 'We break out and haul away a failed deck, then pour new concrete around the pool. See our concrete services for finishes.'],
      ['Full renovations', 'Surface, tile, coping and deck in one project, planned so each trade follows the last without gaps.'],
    ],
    signs: [
      'Rough surface that scrapes feet or snags swimsuits',
      'Stains that return after brushing and chemicals',
      'Chipping, flaking or delamination',
      'Bare spots where the gray shell shows through',
      'Cracked or missing waterline tile',
    ],
    process: [
      ['Request an estimate', 'Answer a few questions and send photos. It takes about 2 minutes.'],
      ['Photo review and visit', 'The owner reviews your photos and sets a time to see the pool if needed.'],
      ['Written quote', 'You get a written price and a service agreement before any work starts.'],
      ['Drain, prep and resurface', 'We drain the pool, prep the shell and apply the new finish, tile and coping.'],
      ['Refill and walk-through', 'We walk the finished pool with you before we leave.'],
    ],
    faqs: [
      ['How long does pool resurfacing take?', 'Up to 7 working days from drain to refill with new tile, and less for resurfacing only. We work most Saturdays. Steady rain can add 2 to 3 days. The finish itself goes on in one day, after the bonding agent cures for 24 hours.'],
      ['How often does a pool need resurfacing?', 'Most plaster finishes need resurfacing every 7 to 12 years. Quartz finishes usually last longer. Water chemistry and use change the timeline.'],
      ['Can you resurface a pool without replacing the tile?', 'Yes. You can resurface only, or add new tile in the same project. Doing both at once avoids draining the pool twice.'],
      ['Do I need to be home during the work?', 'No. We need gate access, water and power. We tell you before we arrive and when each stage is done.'],
      ['When do I pay?', 'Nothing is due when you sign. Materials are due after the pool is drained and surface prep is done, and the balance is due on resurfacing day, when we start filling the pool. Every payment is written in the service agreement.'],
    ],
    form: {
      heading: 'Get a free pool renovation estimate',
      photos: { min: 0, max: 5, help: 'Optional. One photo of the whole pool and one close-up of the worst area help us price it faster.' },
      fields: [
        { id: 'project', type: 'multi', label: 'What do you want done', help: 'Pick all that apply.', options: [
          ['resurface', 'Resurfacing'], ['tile', 'New waterline tile'], ['coping', 'Coping'], ['deck', 'Pool deck'], ['full', 'Full renovation'], ['unsure', 'Not sure yet'],
        ] },
        { id: 'surface', type: 'choice', label: 'Current pool surface', options: [
          ['plaster', 'Plaster or marcite'], ['quartz', 'Quartz or pebble'], ['painted', 'Painted'], ['unsure', 'Not sure'],
        ] },
        { id: 'size', type: 'choice', label: 'Approximate pool size', options: [
          ['small', 'Under 300 sq ft'], ['medium', '300 to 450 sq ft'], ['large', 'Over 450 sq ft'], ['unsure', 'Not sure'],
        ] },
        TIMELINE,
      ],
    },
  },
  {
    slug: 'demolition',
    name: 'Total Demolition',
    short: 'Houses, mobile homes, outbuildings and pool removal.',
    title: 'Demolition Contractor in Central Florida',
    metaTitle: 'Demolition Contractor in Central Florida | Revive Services',
    metaDescription: 'Total demolition of houses, mobile homes, garages, sheds and pools, with haul-off and site cleanup across Central Florida. Free estimates: 321-304-0312.',
    h1: 'Total demolition in Central Florida',
    intro: [
      'We take down full structures and leave you a clean site. That includes houses, mobile homes, garages, sheds, barns and small commercial buildings, plus swimming pool removal.',
      'You get a written scope that lists what comes down, what stays, how debris leaves the site and what the lot looks like when we finish.',
    ],
    includes: [
      ['House demolition', 'Full teardown of single-family homes, including the slab when your plan calls for it.'],
      ['Mobile and manufactured homes', 'Removal of the home, skirting, steps and attached structures.'],
      ['Garages, sheds and barns', 'Detached outbuildings taken down and hauled away.'],
      ['Swimming pool removal', 'Breakout and removal or fill of in-ground pools so you get usable yard space back. [PLACEHOLDER: confirm full removal, partial removal or both]'],
      ['Commercial structures', 'Small commercial buildings. [PLACEHOLDER: confirm size limits]'],
      ['Haul-off and site cleanup', 'Debris removed from the property and the site left graded and clean.'],
    ],
    signs: [
      'You plan to build new on the lot',
      'Storm, fire or termite damage makes repair cost more than rebuilding',
      'An unused pool takes up the yard',
      'An old outbuilding is a safety risk',
      'You need a lot cleared before a sale',
    ],
    process: [
      ['Request an estimate', 'Tell us what needs to come down and send photos if you have them.'],
      ['Site visit', 'We walk the site, check access and note utilities, trees and nearby structures.'],
      ['Written scope and quote', 'You get the price, the scope and the steps for permits and utility disconnects. [PLACEHOLDER: confirm who pulls demolition permits]'],
      ['Demolition and haul-off', 'We take the structure down and remove the debris.'],
      ['Final cleanup', 'We grade and clean the site and walk it with you.'],
    ],
    faqs: [
      ['Do I need a permit to demolish a house in Florida?', 'Most Central Florida counties and cities require a demolition permit, plus proof that utilities are disconnected. Rules differ by jurisdiction. We go over what your property needs during the estimate.'],
      ['Who disconnects the utilities?', 'Power, gas and water must be disconnected and capped before demolition. Your utility providers handle the disconnects. We tell you which ones to call and when.'],
      ['How long does a house demolition take?', 'The teardown of a typical single-family home takes [PLACEHOLDER: number] days once permits and disconnects are in place. Haul-off and cleanup add time based on the debris.'],
      ['Can you remove a swimming pool?', 'Yes. Pool removal is part of our demolition work. We explain the removal options and what each one means for future building on that spot.'],
      ['What happens to the debris?', 'We haul it off the property. [PLACEHOLDER: describe recycling of concrete and metal, if you do it]'],
    ],
    form: {
      heading: 'Get a free demolition estimate',
      photos: { min: 0, max: 5, help: 'Optional. Photos of the structure and the access to it help us price it faster.' },
      fields: [
        { id: 'structure', type: 'choice', label: 'What needs to come down', options: [
          ['house', 'House'], ['mobile', 'Mobile or manufactured home'], ['outbuilding', 'Garage, shed or barn'], ['pool', 'Swimming pool'], ['commercial', 'Commercial building'], ['other', 'Something else'],
        ] },
        { id: 'size', type: 'choice', label: 'Approximate size', options: [
          ['under1000', 'Under 1,000 sq ft'], ['1000to2500', '1,000 to 2,500 sq ft'], ['over2500', 'Over 2,500 sq ft'], ['unsure', 'Not sure'],
        ] },
        { id: 'utilities', type: 'choice', label: 'Are the utilities disconnected', options: [
          ['yes', 'Yes, all disconnected'], ['no', 'No, still connected'], ['unsure', 'Not sure'],
        ] },
        TIMELINE,
      ],
    },
  },
  {
    slug: 'selective-demolition',
    name: 'Selective Demolition',
    short: 'Interior gut-outs, kitchens, baths, walls and slabs.',
    title: 'Selective and Interior Demolition in Central Florida',
    metaTitle: 'Selective & Interior Demolition | Central Florida | Revive',
    metaDescription: 'Kitchen and bath tear-outs, interior gut-outs, wall removal, tile and concrete removal for homeowners and contractors in Central Florida. Call 321-304-0312.',
    h1: 'Selective and interior demolition in Central Florida',
    intro: [
      'Selective demolition removes only what you mark and protects everything else. We tear out kitchens and bathrooms, gut interiors to the studs, take out non-load-bearing walls and remove tile, flooring and concrete.',
      'Homeowners use us to prep for a remodel. Contractors use us so their crews start on a clean, open space.',
    ],
    includes: [
      ['Kitchen tear-outs', 'Cabinets, countertops, backsplash, flooring and soffits removed and hauled away.'],
      ['Bathroom tear-outs', 'Tubs, showers, vanities, toilets, tile and drywall removed down to the framing or slab.'],
      ['Full interior gut-outs', 'Interiors stripped to the studs for a full remodel or after water damage.'],
      ['Wall removal', 'Removal of non-load-bearing walls. Load-bearing walls need an engineer\'s plan first. [PLACEHOLDER: confirm whether you remove load-bearing walls with a plan]'],
      ['Tile and flooring removal', 'Tile, wood, vinyl and carpet removed, with thinset ground down where the next floor needs it.'],
      ['Concrete and slab removal', 'Interior slab sections cut and removed for plumbing or layout changes.'],
    ],
    signs: [
      'You are starting a kitchen or bathroom remodel',
      'Water or mold damage requires materials to come out',
      'You want an open floor plan',
      'Your contractor wants the space cleared before work starts',
      'A rental or flip needs a fast turnover',
    ],
    process: [
      ['Request an estimate', 'Tell us what needs to come out and send photos.'],
      ['Walk-through', 'We mark what stays and what goes, and how we protect the rest of the home.'],
      ['Written scope and quote', 'You get the price and a clear list of what we remove.'],
      ['Protection and demolition', 'We cover floors and openings, remove the marked items and keep dust contained. [PLACEHOLDER: confirm dust control methods]'],
      ['Haul-off and cleanup', 'Debris leaves the property and the space is broom clean.'],
    ],
    faqs: [
      ['Can you remove a wall to open up my kitchen?', 'Non-load-bearing walls can come out directly. A load-bearing wall needs a beam designed by an engineer and usually a permit first. We tell you which kind of wall you have during the walk-through.'],
      ['Can I stay in the house during interior demolition?', 'Often yes. We contain dust and keep a clear path through the work area. Full gut-outs usually need the home empty.'],
      ['Do you work for general contractors?', 'Yes. We take selective demolition as a subcontractor and work to your schedule and scope.'],
      ['Do you haul away the debris?', 'Yes. Haul-off and a broom-clean finish are part of every selective demolition job.'],
      ['How fast can you start?', 'Most jobs start [PLACEHOLDER: typical lead time] after you approve the quote.'],
    ],
    form: {
      heading: 'Get a free selective demolition estimate',
      photos: { min: 0, max: 5, help: 'Optional. Photos of each room or area help us price it faster.' },
      fields: [
        { id: 'scope', type: 'multi', label: 'What needs to come out', help: 'Pick all that apply.', options: [
          ['kitchen', 'Kitchen'], ['bath', 'Bathroom'], ['gut', 'Full interior gut-out'], ['wall', 'Walls'], ['floor', 'Tile or flooring'], ['concrete', 'Concrete or slab'], ['other', 'Something else'],
        ] },
        { id: 'property', type: 'choice', label: 'Property type', options: [
          ['house', 'Single-family home'], ['condo', 'Condo or townhome'], ['commercial', 'Commercial space'], ['other', 'Other'],
        ] },
        { id: 'occupied', type: 'choice', label: 'Will anyone live or work there during the job', options: [
          ['occupied', 'Yes, occupied'], ['vacant', 'No, vacant'], ['unsure', 'Not sure'],
        ] },
        { id: 'role', type: 'choice', label: 'You are the', options: [
          ['owner', 'Property owner'], ['contractor', 'Contractor'], ['manager', 'Property manager'], ['other', 'Other'],
        ] },
        TIMELINE,
      ],
    },
  },
  {
    slug: 'concrete',
    name: 'Concrete Services',
    short: 'Driveways, patios, pool decks, slabs and walkways.',
    title: 'Concrete Contractor in Central Florida',
    metaTitle: 'Concrete Contractor: Driveways, Patios, Pool Decks | Revive',
    metaDescription: 'Concrete driveways, patios, pool decks, sidewalks and slabs, plus removal and replacement of old concrete in Central Florida. Free estimates: 321-304-0312.',
    h1: 'Concrete driveways, patios and pool decks in Central Florida',
    intro: [
      'We pour new concrete and replace failed concrete. Because we also do demolition, one crew breaks out the old slab, hauls it away, preps the base and pours the new one.',
      'Every job starts with the base. Proper grading, compaction and reinforcement keep a slab from cracking and settling.',
    ],
    includes: [
      ['Driveways', 'New driveways and full replacement of cracked or sunken ones, including the apron where your city allows it.'],
      ['Patios', 'New patios and patio extensions for outdoor living space.'],
      ['Pool decks', 'New decks and replacement of cracked or lifting decks around the pool.'],
      ['Sidewalks and walkways', 'Front walks, side paths and garden walkways.'],
      ['Slabs and pads', 'Slabs for sheds, equipment, carports and additions. [PLACEHOLDER: confirm structural foundation work]'],
      ['Removal and replacement', 'Old concrete broken out, hauled away and replaced in one project.'],
    ],
    signs: [
      'Cracks wide enough to catch a shoe or grow weeds',
      'Sunken or lifted sections that hold water or trip people',
      'Tree roots pushing up the driveway',
      'A pool deck that is cracked, loose or hot to walk on',
      'You need more outdoor space or parking',
    ],
    process: [
      ['Request an estimate', 'Tell us the project and the size, and send photos.'],
      ['Measure and plan', 'We measure, check drainage and agree on the layout and finish.'],
      ['Written quote', 'You get the price, the thickness and reinforcement, and the schedule.'],
      ['Remove, prep and pour', 'We remove old concrete, grade and compact the base, set forms and pour.'],
      ['Cure and walk-through', 'We tell you when to walk and drive on it, and walk the finished job with you.'],
    ],
    faqs: [
      ['How long before I can drive on a new driveway?', 'Foot traffic after about 24 hours. Cars after about 7 days. Heavy vehicles should wait longer. We give you exact times for your pour.'],
      ['Can you pour new concrete over my old driveway?', 'Sometimes. An overlay only works when the old slab is sound and the added height does not cause drainage or door problems. Cracked or sunken slabs should come out first.'],
      ['Do you remove the old concrete?', 'Yes. Removal and haul-off are part of our replacement jobs. That is one of the benefits of a contractor that also does demolition.'],
      ['How thick should a driveway be?', 'A residential driveway is usually 4 inches thick, and thicker where heavy vehicles park. We set the thickness and reinforcement in your quote. [PLACEHOLDER: confirm your standard spec]'],
      ['Do I need a permit for a driveway?', 'Many Central Florida cities require a permit for driveways and aprons that meet the street. We go over the rules for your address during the estimate.'],
    ],
    form: {
      heading: 'Get a free concrete estimate',
      photos: { min: 0, max: 5, help: 'Optional. Photos of the area and any existing concrete help us price it faster.' },
      fields: [
        { id: 'project', type: 'choice', label: 'What is the project', options: [
          ['driveway', 'Driveway'], ['patio', 'Patio'], ['pooldeck', 'Pool deck'], ['walkway', 'Sidewalk or walkway'], ['slab', 'Slab or pad'], ['repair', 'Replace damaged concrete'], ['other', 'Something else'],
        ] },
        { id: 'size', type: 'choice', label: 'Approximate size', options: [
          ['under200', 'Under 200 sq ft'], ['200to600', '200 to 600 sq ft'], ['over600', 'Over 600 sq ft'], ['unsure', 'Not sure'],
        ] },
        { id: 'existing', type: 'choice', label: 'Is there old concrete to remove', options: [
          ['no', 'No, new pour only'], ['yes', 'Yes, remove and replace'], ['unsure', 'Not sure'],
        ] },
        { id: 'finish', type: 'choice', label: 'Finish you want', options: [
          ['broom', 'Standard broom finish'], ['decorative', 'Decorative finish'], ['unsure', 'Not sure'],
        ] },
        TIMELINE,
      ],
    },
  },
];

// The general contact form uses the same pipeline with service "general".
export const GENERAL_FORM = {
  slug: 'general',
  name: 'General inquiry',
  fields: [
    { id: 'service', type: 'choice', label: 'What do you need help with', options: [
      ['pool-renovation', 'Pool renovation'], ['demolition', 'Total demolition'], ['selective-demolition', 'Selective demolition'], ['concrete', 'Concrete'], ['other', 'Something else'],
    ] },
  ],
  photos: { min: 0, max: 5 },
};

export const serviceBySlug = (slug) => SERVICES.find((s) => s.slug === slug) || (slug === 'general' ? GENERAL_FORM : null);
