// /samples/bakery/: Crumb & Candle, a design sample for a made-up home baker. You build your cake on the page
// (components/samples/CakeBuilder.jsx). Styles: ./bakery.css, classes ck-. One family, Fredoka, in two weights.
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import './bakery.css';
import CakeBuilder from '../../../components/samples/CakeBuilder';
import SampleTag from '../../../components/SampleTag';
import { bakery } from '../../../data/bakery';
import { site } from '../../../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = `${bakery.brand} — a design sample by The Extra Hands`;
const description = 'A made-up home bakery, designed and built by The Extra Hands to show what a site can do.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Bakery() {
  return (
    <>
      <CakeBuilder base={base} contact={site.contact} />
      <SampleTag />
    </>
  );
}
