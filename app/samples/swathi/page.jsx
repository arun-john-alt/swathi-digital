// /samples/swathi/: "Swathi does it all", a portfolio page for Swathi (a real person, so no made-up-brand tag).
// A lens follows the pointer over her portrait and switches between her four roles
// (components/samples/SwathiAll.jsx; the idea is after landonorris.com). Styles: ./swathi.css, classes sw-.
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './swathi.css';
import SwathiAll from '../../../components/samples/SwathiAll';
import SampleTag from '../../../components/SampleTag';
import { site } from '../../../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = 'Swathi does it all — a design sample by The Extra Hands';
const description = 'Web designer, ads, business backend, awesome mom: a portfolio page for Swathi, designed and built by The Extra Hands.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Swathi() {
  return (
    <>
      <SwathiAll base={base} contact={site.contact} work={site.work} />
      <SampleTag label="Design sample" />
    </>
  );
}
