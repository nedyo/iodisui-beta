/**
 * Loads Sofia Sans from Google Fonts (variable weight, Cyrillic and Latin by unicode-range). --io-font-family-text only
 * names the face; this component loads it. Render it once, inside <head>. Confirm that the face renders: a missing one
 * silently falls back to system-ui.
 */
export function IodisFonts() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sofia+Sans:wght@100..900&display=swap" />
    </>
  );
}
