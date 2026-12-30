"use client";

/** Poslední záchrana, když spadne i kostra stránky (proto vlastní html a styly). */
export default function GlobalError() {
  return (
    <html lang="cs">
      <body style={{ fontFamily: "system-ui, sans-serif", color: "#0b1f3a", textAlign: "center", padding: "64px 16px" }}>
        <h1>Něco se pokazilo</h1>
        <p>Zkuste stránku načíst znovu. Rozepsaný protokol zůstává uložený.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ background: "#c2480a", color: "#fff", border: 0, borderRadius: 10, minHeight: 48, padding: "0 24px", fontSize: 16, fontWeight: 600 }}
        >
          Načíst znovu
        </button>
      </body>
    </html>
  );
}
