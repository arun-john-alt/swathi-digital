// /samples/swathi-3d/: "Swathi in 3D", a second portfolio page for Swathi. A cartoon 3D character stays in the
// middle while the page scrolls through what she does (components/samples/Swathi3D.jsx; words data/swathi3d.js;
// how the model was made: scripts/3d/). Styles: ./swathi3d.css, classes s3-.
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './swathi3d.css';
import Swathi3D from '../../../components/samples/Swathi3D';
import SampleTag from '../../../components/SampleTag';
import { site } from '../../../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const title = 'Swathi in 3D: a design sample by The Extra Hands';
const description = 'A 3D character walks you through what Swathi does: websites, ads, support, social media, profit and loss. Designed and built by The Extra Hands.';

export const metadata = { title, description, openGraph: { title, description, type: 'website' } };

export default function Swathi3DPage() {
  return (
    <>
      <Swathi3D base={base} contact={site.contact} />
      <SampleTag label="Design sample" />
    </>
  );
}
