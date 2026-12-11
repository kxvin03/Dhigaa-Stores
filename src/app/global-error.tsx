'use client';

// Shown only if the root layout itself fails, so it can't rely on the site's
// CSS, fonts or providers: everything here is inline.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FAF7F2',
          color: '#2B211C',
          fontFamily: 'Georgia, "Times New Roman", serif',
          textAlign: 'center',
          padding: 24,
        }}
      >
        <main>
          <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Dhigaa Fashions</h1>
          <p style={{ fontFamily: 'system-ui, sans-serif', fontSize: 15, maxWidth: 420, lineHeight: 1.6 }}>
            Our site is having a moment. Please try again in a few seconds.
          </p>
          {error.digest && (
            <p style={{ fontFamily: 'system-ui, sans-serif', fontSize: 11, opacity: 0.6 }}>Reference: {error.digest}</p>
          )}
          <button
            onClick={() => reset()}
            style={{
              marginTop: 16,
              padding: '12px 28px',
              borderRadius: 999,
              border: 'none',
              background: '#B8924A',
              color: '#1B1512',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
