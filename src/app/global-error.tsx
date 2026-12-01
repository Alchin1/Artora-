"use client";

/** Last-resort error page if the root layout itself fails. Renders its own document. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f7f4ee", color: "#1c1a17", fontFamily: "Georgia, serif" }}>
        <title>Artora — something went wrong</title>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 48, fontWeight: 400, margin: 0 }}>Artora is briefly closed.</h1>
          <p style={{ fontFamily: "system-ui, sans-serif", color: "#4a4640" }}>An unexpected error occurred. Please try again.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 16, padding: "12px 24px", borderRadius: 999, border: 0, background: "#1c1a17", color: "#f7f4ee", cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
