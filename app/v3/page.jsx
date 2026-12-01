// /v3/: the lanyard-pass story (plan: spec-v3.md). Styles in ./v3.css, every class prefixed p3-.
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './v3.css';
import PassStory from '../../components/v3/PassStory';
import { v3 } from '../../data/v3';

export const metadata = {
  title: 'Swathi Digital — hi, I’m Swathi',
  description: `${v3.steps[0].title} ${v3.steps[0].line}`,
};

export default function V3() {
  return <PassStory />;
}
