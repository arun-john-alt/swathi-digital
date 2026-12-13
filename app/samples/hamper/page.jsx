// /samples/hamper/: Tied Up Nicely, a design sample for a made-up gift-hamper shop. The page is covered in
// sticker drawings you can drag; dropping them on the basket builds a hamper (components/samples/HamperPlay.jsx;
// the idea is after rogerjunior.com). Styles: ./hamper.css, classes th-. Bricolage Grotesque and Inter.
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './hamper.css';
import HamperPlay from '../../../components/samples/HamperPlay';
import SampleTag from '../../../components/SampleTag';
import { hamper } from '../../../data/hamper';
import { site } from '../../../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = `${hamper.brand} — a design sample by The Extra Hands`;
const description = 'A made-up gift-hamper shop, designed and built by The Extra Hands to show what a site can do.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Hamper() {
  return (
    <>
      <HamperPlay base={base} contact={site.contact} />
      <SampleTag />
    </>
  );
}
