// /samples/stay/: Mistfall Cottages, a design sample for a made-up hill stay. Scrolling the page is a day there:
// the sky behind it goes from dawn to night (components/samples/StayDay.jsx). Styles: ./stay.css, classes st-.
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './stay.css';
import StayDay from '../../../components/samples/StayDay';
import SampleTag from '../../../components/SampleTag';
import { site } from '../../../data/site';
import { stay } from '../../../data/stay';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = `${stay.brand} — a design sample by The Extra Hands`;
const description = 'A made-up hill stay, designed and built by The Extra Hands to show what a site can do.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Stay() {
  return (
    <>
      <StayDay base={base} contact={site.contact} />
      <SampleTag />
    </>
  );
}
