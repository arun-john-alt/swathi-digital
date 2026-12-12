// Makes The Extra Hands page (app/v2/page.jsx) the home page, and removes the other two versions.
// Run ONLY by the deploy workflow for https://theextrahands.github.io/ (on a fresh checkout, before the build).
// It rewrites files in app/: don't run it in your working copy, or undo it afterwards with
//   git restore app
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const from = 'app/v2/page.jsx';
let page = readFileSync(from, 'utf8');
const before = page;
// the page moves up one folder, so its imports do too; its stylesheet stays in app/v2/
page = page.replaceAll("from '../../", "from '../").replace("import './v2.css'", "import './v2/v2.css'");
if (page === before || page.includes("'../../")) throw new Error('app/v2/page.jsx imports changed: update this script');
writeFileSync('app/page.jsx', page);
rmSync(from);
rmSync('app/v3', { recursive: true, force: true });
console.log('home page is now The Extra Hands; /v2/ and /v3/ removed from this build');
