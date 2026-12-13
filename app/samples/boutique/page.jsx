// /samples/boutique/: The Friday Rack, a design sample for a made-up clothing boutique. A line-drawn figure
// changes outfit as the headline word changes (components/samples/Wardrobe.jsx; the idea is after
// hellomonday.com). Styles: ./boutique.css, classes fr-. DM Serif Display for the words, Inter for the rest.
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './boutique.css';
import Wardrobe from '../../../components/samples/Wardrobe';
import SampleTag from '../../../components/SampleTag';
import { boutique } from '../../../data/boutique';
import { site } from '../../../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = `${boutique.brand} — a design sample by The Extra Hands`;
const description = 'A made-up clothing boutique, designed and built by The Extra Hands to show what a site can do.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Boutique() {
  return (
    <>
      <Wardrobe base={base} contact={site.contact} />
      <SampleTag />
    </>
  );
}
