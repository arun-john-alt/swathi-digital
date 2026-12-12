// The little scenes on /v2/: phone screens for the story and the contact section, and the visuals on the service
// cards. Built from markup and our own site screenshots only; no stock or borrowed pictures. The chats are clearly
// examples (labelled), not real conversations, and they show the support team replying (people, not a bot: the
// agency doesn't do AI, owner 12 Dec 2026).

const Heart = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z" />
  </svg>
);
const Bubble = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
  </svg>
);
const Send = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
  </svg>
);

function Chat({ compact = false }) {
  const lines = [
    ['in', 'Hi! Is the green kurta set available in M?'],
    ['out', 'Yes, M is in stock. Shall I send you the link to order?'],
    ['in', 'Yes please'],
    ['out', "Here it is. I've also noted your size for next time."],
  ];
  return (
    <div className={`lq-chat${compact ? ' lq-chat--compact' : ''}`}>
      <div className="lq-chat__head">
        <span className="lq-chat__dot" />
        <span>
          <strong>Your shop</strong>
          <small>Support team · online</small>
        </span>
        <em>Example</em>
      </div>
      <div className="lq-chat__body">
        {lines.map(([side, text], i) => (
          <p className={`lq-msg lq-msg--${side}`} style={{ '--m': i }} key={i}>
            {text}
          </p>
        ))}
        <p className="lq-msg lq-msg--typing" style={{ '--m': 4 }}>
          <span />
          <span />
          <span />
        </p>
      </div>
    </div>
  );
}

export function PhoneScreen({ kind, base }) {
  if (kind === 'search') {
    return (
      <div className="lq-scr lq-scr--search">
        <div className="lq-search">
          <span className="lq-search__icon" />
          <span className="lq-search__q">saree shop chennai</span>
          <span className="lq-search__caret" />
        </div>
        {[0, 1, 2].map((i) => (
          <div className="lq-result" key={i} style={{ '--m': i }}>
            <span className="lq-result__l1" />
            <span className="lq-result__l2" />
            <span className="lq-result__l3" />
          </div>
        ))}
        <div className="lq-result lq-result--you" style={{ '--m': 3 }}>
          Your shop isn&apos;t here
        </div>
      </div>
    );
  }
  if (kind === 'site') {
    return (
      <div className="lq-scr lq-scr--site">
        <img src={`${base}/work/kattam/phone.jpg`} alt="" width="360" height="779" loading="lazy" decoding="async" />
      </div>
    );
  }
  if (kind === 'ad') {
    return (
      <div className="lq-scr lq-scr--ad">
        <div className="lq-post__head">
          <span className="lq-post__avatar" />
          <span>
            <strong>your.brand</strong>
            <small>Sponsored</small>
          </span>
        </div>
        <img src={`${base}/work/vastara-the-label/phone.jpg`} alt="" width="360" height="779" loading="lazy" decoding="async" />
        <div className="lq-post__shop">Shop now</div>
        <div className="lq-post__icons">
          <Heart />
          <Bubble />
          <Send />
        </div>
        <span className="lq-post__like">
          <Heart />
        </span>
      </div>
    );
  }
  if (kind === 'chat') {
    return (
      <div className="lq-scr lq-scr--chat">
        <Chat />
      </div>
    );
  }
  // dm: a message to us, ready to send
  return (
    <div className="lq-scr lq-scr--dm">
      <div className="lq-chat__head">
        <span className="lq-chat__dot lq-chat__dot--us" />
        <span>
          <strong>swathi_krithvi</strong>
          <small>The Extra Hands</small>
        </span>
      </div>
      <div className="lq-chat__body">
        <p className="lq-msg lq-msg--out lq-msg--draft">Hi! I&apos;d like a website for my shop.</p>
      </div>
      <div className="lq-dm__input">
        Message…<span className="lq-search__caret" />
      </div>
    </div>
  );
}

export function ServiceVisual({ kind, base, work }) {
  if (kind === 'sites') {
    return (
      <div className="lq-vis lq-vis--sites">
        {work.slice(0, 3).map((w, i) => (
          <img key={w.slug} style={{ '--k': i }} src={`${base}/work/${w.slug}/desktop.jpg`} alt="" width="960" height="600" loading="lazy" decoding="async" />
        ))}
      </div>
    );
  }
  if (kind === 'store') {
    return (
      <div className="lq-vis lq-vis--store">
        <div className="lq-browser">
          <span className="lq-browser__bar">
            <i />
            <i />
            <i />
          </span>
          <img src={`${base}/work/tunic-closet/desktop.jpg`} alt="" width="960" height="600" loading="lazy" decoding="async" />
        </div>
        <div className="lq-cart">
          <span className="lq-cart__tick">✓</span> Added to cart
        </div>
      </div>
    );
  }
  if (kind === 'ads') {
    return (
      <div className="lq-vis lq-vis--ads">
        <div className="lq-dash">
          <div className="lq-dash__top">
            <span>Campaign</span>
            <em>Live</em>
          </div>
          <div className="lq-dash__bars">
            {[38, 52, 46, 64, 58, 78, 72, 90].map((h, i) => (
              <span key={i} style={{ '--h': `${h}%`, '--k': i }} />
            ))}
          </div>
          <div className="lq-dash__legend">
            <span>Google</span>
            <span>Meta</span>
            <span>Myntra</span>
          </div>
        </div>
      </div>
    );
  }
  if (kind === 'team') {
    // a support desk board: calls, chats and backend work being handled by people (initials), no numbers
    const rows = [
      ['Call', 'Order status, asked by phone', 'Answered', 'RK'],
      ['Chat', 'Size query on Instagram', 'Replied', 'AS'],
      ['WhatsApp', 'Delivery date for an order', 'Replied', 'MV'],
      ['Backend', 'New stock added to the store', 'Done', 'PL'],
    ];
    return (
      <div className="lq-vis lq-vis--team">
        <div className="lq-desk">
          <div className="lq-dash__top">
            <span>Support desk</span>
            <em>Team online</em>
          </div>
          {rows.map(([kind2, what, state, who], i) => (
            <div className="lq-desk__row" style={{ '--k': i }} key={what}>
              <span className="lq-desk__kind">{kind2}</span>
              <span className="lq-desk__what">{what}</span>
              <span className="lq-desk__state">{state}</span>
              <span className="lq-desk__who">{who}</span>
            </div>
          ))}
          <p className="lq-desk__note">Example</p>
        </div>
      </div>
    );
  }
  if (kind === 'pnl') {
    // a profit and loss sheet: lines and bars only, no figures (we have none to show)
    const lines = [
      ['Sales', 92, 'in'],
      ['Ads', 34, 'out'],
      ['Team', 28, 'out'],
      ['Stock and shipping', 18, 'out'],
    ];
    return (
      <div className="lq-vis lq-vis--pnl">
        <div className="lq-pnl">
          <div className="lq-dash__top">
            <span>Profit and loss</span>
            <em>Up to date</em>
          </div>
          {lines.map(([name, w, dir], i) => (
            <div className={`lq-pnl__row lq-pnl__row--${dir}`} style={{ '--w': `${w}%`, '--k': i }} key={name}>
              <span>{name}</span>
              <i />
            </div>
          ))}
          <div className="lq-pnl__row lq-pnl__row--left" style={{ '--w': '12%', '--k': 4 }}>
            <span>{"What's left"}</span>
            <i />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="lq-vis lq-vis--chat">
      <Chat compact />
    </div>
  );
}
