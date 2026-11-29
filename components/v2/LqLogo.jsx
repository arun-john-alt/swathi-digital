// The /v2/ logo: SWATHI DIGITAL in Michroma (wide, like the reference's lettering), with our brand's small tile
// hanging over the I and swinging (the same idea as the main logo). Decorative: the link around it carries the name.
export default function LqLogo({ light = false }) {
  return (
    <span className={`lq-logo${light ? ' lq-logo--light' : ''}`} aria-hidden="true">
      <span className="lq-logo__w">
        SWATH
        <span className="lq-logo__i">
          I
          <i className="lq-logo__sw">
            <b />
          </i>
        </span>
      </span>
      <span className="lq-logo__d">DIGITAL</span>
    </span>
  );
}
