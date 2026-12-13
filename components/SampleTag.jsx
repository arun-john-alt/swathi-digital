// A small tag on every design sample: says the page is a sample by The Extra Hands and leads back to the list.
// Styles: "Sample tag" in app/globals.css (that sheet loads on every page).
const base = process.env.NEXT_PUBLIC_BASE || '';

export default function SampleTag() {
  return (
    <a className="sample-tag" href={`${base}/samples/`}>
      <span aria-hidden="true">←</span> Design sample <b>All samples</b>
    </a>
  );
}
