// A page that only forwards an old address to its new one (links already shared keep working). Works without
// JavaScript: the browser follows the refresh tag, and the link is there if it doesn't.
const base = process.env.NEXT_PUBLIC_BASE || '';

export default function Forward({ to, label }) {
  const href = `${base}${to}`;
  return (
    <main style={{ padding: '18vh 24px', fontFamily: 'system-ui, sans-serif', textAlign: 'center', color: '#0b1526', background: '#fff', minHeight: '100vh' }}>
      <meta httpEquiv="refresh" content={`0; url=${href}`} />
      <p>
        This page has moved. <a href={href}>{label}</a>
      </p>
    </main>
  );
}
