// Every word on the site lives here. Facts only: no invented clients, numbers or results.

export const site = {
  // The pendulum page is now a design sample under /samples/pendulum/ and carries the agency's new name
  // (owner, 13 Dec 2026). `work` and `contact` below are shared with the home page.
  name: 'The Extra Hands',
  mark: 'XH', // the letters on the pendulum's weight (fallback text; the weight shows the logo's figure)
  title: 'The pendulum — a design sample by The Extra Hands',
  description:
    'Websites, Google Ads, Meta ads and Shopify set-up for businesses in Tamil Nadu. Need it? We got you.',
  answer: 'We got you.',
  questions: [
    { text: 'Need a website?', href: '#services' },
    { text: 'Need to manage your Google Ads?', href: '#services' },
    { text: 'Need to manage your Meta ads?', href: '#services' },
    { text: 'Need to set up your Shopify?', href: '#services' },
  ],
  tagline: 'Websites · Ads · Shopify',
  // The agency's contact, confirmed by the owner (30 Nov 2026).
  contact: {
    label: "Let's talk",
    href: 'https://www.instagram.com/swathi_krithvi/',
    display: '@swathi_krithvi',
    channel: 'Instagram',
  },
  services: [
    {
      q: 'Need a website?',
      title: 'Websites',
      text: 'Built from your design: a static site, a WordPress page or a full site, made to work on the phone first.',
    },
    {
      q: 'Need to manage your Google Ads?',
      title: 'Google Ads',
      text: 'Campaigns set up and looked after, so people searching for what you sell can find you.',
    },
    {
      q: 'Need to manage your Meta ads?',
      title: 'Meta ads',
      text: 'Instagram and Facebook ads set up and looked after, aimed at the people who buy from you.',
    },
    {
      q: 'Need to set up your Shopify?',
      title: 'Shopify',
      text: 'Your store set up from your design: home, collections, product pages and a cart that works on phones.',
    },
  ],
  work: [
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
    { title: 'Tell us what you need', text: 'A message is enough: what you sell and what you want done.' },
    { title: 'We agree the plan', text: 'What gets built or run, how long it takes, and the price, before any work starts.' },
    { title: 'We do the work', text: 'The site gets built, or the ads go live, and you see it as it happens.' },
    { title: 'You take it from there', text: 'A short walkthrough so you can update it yourself, or we keep looking after it.' },
  ],
};
