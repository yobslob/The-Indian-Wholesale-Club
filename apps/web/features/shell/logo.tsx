/**
 * The logo (D-226, the founder's drawing: an "i" and a "w" that make a shopping trolley), traced from their two files: wine
 * on light, cream on dark. One shape that takes its colour from where it stands (globals.css, `.site-mark`), so it follows
 * the header over Home's photo and back. The icons and the email's copy are files: app/icon.svg, app/apple-icon.png,
 * app/favicon.ico, public/images/logo.png, public/email/logo.png.
 */
const PATH = 'M0.7 50.5a49.3 49.3 0 1 0 98.6 0a49.3 49.3 0 1 0-98.6 0zM261.5 313.8C266.4 319.1 270.3 326.2 274.2 332.5C286.4 352.2 302.8 381.6 323.5 392.8C349.2 406.6 392.9 410.3 417.5 392.5C424.6 387.4 431 379.9 435.6 372.5C448.8 351.6 457.5 327.7 468.4 305.5C479.1 283.6 490 261.7 500.3 239.5C502.9 233.8 506.3 228.4 508.6 222.5C511.1 215.8 512.5 208.6 511.7 201.5C509.3 178.4 461 159.1 441.5 166.2C435.1 168.5 429.3 173 425.3 178.5C415.4 192 388.5 255.7 379.3 275.5C376.8 280.9 375.1 287.5 371.5 292.2C370.3 293.8 369.2 294.1 367.5 295C365.9 294.4 364.8 294.8 363.4 293.5C358.6 289.1 320.5 226.3 312.5 214.7C304.2 202.7 297 188.6 284.5 180.1C255.9 160.8 236.8 185 222.9 207.5C217.9 215.5 212.7 223.4 207.8 231.5C199.2 245.9 190 260.1 181.3 274.5C177.1 281.5 173.1 292 165.5 295C163.9 294.2 162.9 294 161.8 292.5C158.3 287.9 157 280.8 154.7 275.5C140.6 243.3 128.3 210.1 115 177.5C110.5 166.6 106.8 155.2 101.9 144.5C100.1 140.5 97.6 136.7 94.6 133.5C88.4 126.8 79.4 123.8 70.5 123.2C63.9 122.8 57.2 123.2 50.5 123.2C36.5 123.1 14.9 121.5 8.4 137.5C5.9 143.7 6.2 151.1 7.8 157.5C11.5 173.2 18.1 188.4 23.6 203.5C30.4 222.5 37 241.5 43.7 260.5C51.8 283.2 59.7 305.8 67.8 328.5C71.3 338.4 74.4 348.7 78.5 358.3C81.4 365.2 85.4 371.9 90.3 377.5C113.4 403.9 164.9 411.6 195.5 395.8C220.2 383.1 238.3 348.3 253.7 325.5C256.3 321.6 258.4 317.3 261.5 313.8zM107 455.9a38.1 38.1 0 1 0 76.1 0a38.1 38.1 0 1 0-76.1 0zM334.3 455.9a38.1 38.1 0 1 0 76.3 0a38.1 38.1 0 1 0-76.3 0z';

/** The trolley alone. Drawn in full once a page, in the header; `again` points at that one. */
export function LogoMark({ again = false }: { again?: boolean }): React.JSX.Element {
  return (
    <svg className="site-mark" viewBox="0 0 513 495" aria-hidden="true" focusable="false">
      {again ? <use href="#iwc-logo" /> : <path id="iwc-logo" d={PATH} />}
    </svg>
  );
}

/** The header's: the trolley and the store's name. */
export function Logo(): React.JSX.Element {
  return (
    <>
      <LogoMark />
      <span>Indian Wholesale Club</span>
    </>
  );
}
