// Two things live here:
//  1. `contact` and `work`: The Extra Hands' own Instagram and the client sites it built. Facts only. Shared by
//     the home page and the samples.
//  2. Everything else: the words of the pendulum design sample at /samples/pendulum/. Since 13 Dec 2026 (owner:
//     "make each sample a made-up brand") that page is for Tinker Home Repairs, a brand we invented to show the
//     design. It is not a real business, the page says so, and its buttons lead to The Extra Hands.

export const site = {
  name: 'Tinker Home Repairs',
  mark: 'T', // fallback letter on the pendulum's weight (the weight shows the logo's i)
  title: 'Tinker Home Repairs — a design sample by The Extra Hands',
  description: 'A made-up home repairs brand, designed and built by The Extra Hands to show what a site can do.',
  answer: 'We got you.',
  questions: [
    { text: 'Tap leaking?', href: '#services' },
    { text: 'Fan stopped working?', href: '#services' },
    { text: "Door won't close?", href: '#services' },
    { text: 'Walls need paint?', href: '#services' },
  ],
  tagline: 'Plumbing · Electrical · Carpentry · Painting',
  // The Extra Hands' contact, confirmed by the owner (30 Nov 2026). The sample's buttons lead here.
  contact: {
    label: 'Get a site like this',
    href: 'https://www.instagram.com/swathi_krithvi/',
    display: '@swathi_krithvi',
    channel: 'Instagram',
  },
  servicesTitle: 'One team for every small job at home.',
  services: [
    { q: 'Tap leaking?', title: 'Plumbing', text: 'Taps, pipes, tanks and drains, fixed the same day.' },
    { q: 'Fan stopped working?', title: 'Electrical', text: 'Fans, lights, switches and wiring, done safely.' },
    { q: "Door won't close?", title: 'Carpentry', text: 'Doors, hinges, shelves and furniture repairs.' },
    { q: 'Walls need paint?', title: 'Painting', text: 'One room or the whole house, with the mess cleaned up.' },
  ],
  // The sample says plainly that the brand is invented, then shows real work.
  workTitle: 'Tinker is made up. These sites are real.',
  workNote: 'Built by The Extra Hands for real businesses. Tap one to open it.',
  howTitle: 'How it works.',
  closing: 'Something else broken?',
  closingCta: 'Get a site like this',
  madeBy: 'Tinker Home Repairs is a made-up brand. Design sample by The Extra Hands.',
  work: [
    // Added first at the owner's request (16 Dec 2026: "that is a good site"). Platform checked on the live site.
    { slug: 'ecr-resorts', name: 'ECR Resorts', type: 'WordPress website', what: 'Private pool villas on ECR, Chennai', url: 'https://ecrresorts.in/' },
    { slug: 'kattam', name: 'Kattam', type: 'Shopify store', what: 'Temple, American diamond and kundan jewellery', url: 'https://www.kattam.in/' },
    { slug: 'tunic-closet', name: 'Tunic Closet', type: 'Shopify store', what: "Women's ethnic wear", url: 'https://tuniccloset.com/' },
    { slug: 'vastara-the-label', name: 'Vastara the Label', type: 'Shopify store', what: 'Organic cotton clothing label', url: 'https://vastarathelabel.com/' },
    { slug: '10x-healthy-skin', name: '10X Healthy Skin', type: 'WordPress landing page', what: 'Skin and hair clinic, Coimbatore', url: 'https://10xhealthyskin.com/skin-and-hair-transformation-clinic/' },
    { slug: 'rave-adventures', name: 'Rave Adventures', type: 'WordPress website', what: 'Surf, scuba, kayak and sailing trips', url: 'https://raveadventures.com/' },
    // From the team's "about us" list (Client Leads sheet, FAQ & replies tab). Platform checked on each live site, 30 Nov 2026.
    { slug: 'the-purple-passion', name: 'Purple Passion', type: 'Shopify store', what: 'Sarees, suits and lehengas', url: 'https://thepurplepassion.in/' },
    { slug: 'mira-by-shilpa', name: 'Mira by Shilpa', type: 'WooCommerce store', what: 'Anarkalis, sarees and skirt sets', url: 'https://mirabyshilpa.com/' },
    { slug: 'ramya-shiva', name: 'Ramya Shiva', type: 'WordPress website', what: 'Bridal makeup artist', url: 'https://ramyashiva.com/' },
    { slug: 'luxe-by-colors', name: 'Luxe by Colors', type: 'Shopify store', what: 'Lehengas and festive wear', url: 'https://luxebycolors.com/' },
    { slug: 'posh-jewelery', name: 'Posh Jewelery', type: 'WooCommerce store', what: 'Temple, bridal and American diamond jewellery', url: 'https://poshjewelery.com/' },
    { slug: 'fashionn-library', name: 'Fashionn Library', type: 'Shopify store', what: 'Kurta sets, co-ords and anarkalis', url: 'https://fashionnlibrary.in/' },
    { slug: 'mukta-banerjee', name: 'Mukta Banerjee', type: 'Shopify store', what: 'Anarkalis, party wear and gowns', url: 'https://www.muktabanerjee.com/' },
    { slug: 'madhu-hydro-products', name: 'Madhu Hydro Products', type: 'WordPress website', what: 'Hydraulic and pneumatic fittings', url: 'https://madhuhydroproducts.com/' },
  ],
  steps: [
    { title: "Tell us what's broken", text: 'A message or a call is enough.' },
    { title: 'We quote a price', text: 'Before anyone picks up a tool.' },
    { title: 'We fix it', text: 'On the day we agreed.' },
    { title: "It stays fixed", text: 'Or we come back.' },
  ],
};
