// /samples/pass/: the lanyard-pass story, a design sample (plan: spec-v3.md; until 13 Dec 2026 it lived at /v3/).
// Styles in ./pass.css, every class prefixed p3-.
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './pass.css';
import PassStory from '../../../components/v3/PassStory';
import SampleTag from '../../../components/SampleTag';
import { v3 } from '../../../data/v3';

const title = `${v3.brand} — a design sample by The Extra Hands`;
const description = "A made-up yoga teacher's brand, designed and built by The Extra Hands to show what a site can do.";

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Pass() {
  return (
    <>
      <PassStory />
      <SampleTag />
    </>
  );
}
