'use client';

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ background: '#09090B', color: '#fff', fontFamily: 'system-ui', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <div style={{ textAlign: 'center' }}>
          <h1>CineVault hit an unexpected error</h1>
          <button type="button" onClick={reset} style={{ background: '#E50914', color: '#fff', border: 0, padding: '10px 20px', borderRadius: 6, cursor: 'pointer' }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
