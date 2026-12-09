// Generates every brand image/icon/placeholder in /public. Run: npm run assets
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RED = "#b3261e", DEEP = "#7f1812", GREEN = "#1f6b46", GOLD = "#f2b632", CREAM = "#fbf7ef", INK = "#2a1a17";
const pub = (...p) => join(process.cwd(), "public", ...p);
for (const d of ["icons", "brand", "og", "illustrations", "placeholders"]) mkdirSync(pub(d), { recursive: true });
const save = (path, svg) => writeFileSync(pub(path), svg);
const png = async (path, svg, w, h = w) => sharp(Buffer.from(svg), { density: 300 }).resize(w, h).png().toFile(pub(path));

/** The gift-box mark, drawn in a 512 box (without background). `s` scales it about the centre. */
const gift = (s = 1, box = CREAM, ribbon = GREEN, bow = GOLD) => `
<g transform="translate(256 262) scale(${s}) translate(-256 -262)">
  <rect x="116" y="238" width="280" height="200" rx="22" fill="${box}"/>
  <rect x="96" y="190" width="320" height="66" rx="20" fill="${box}"/>
  <rect x="96" y="238" width="320" height="10" fill="#000" opacity=".08"/>
  <rect x="230" y="190" width="52" height="248" fill="${ribbon}"/>
  <path d="M256 190 C206 120 120 130 150 182 C168 208 232 196 256 190Z" fill="${bow}"/>
  <path d="M256 190 C306 120 392 130 362 182 C344 208 280 196 256 190Z" fill="${bow}"/>
  <circle cx="256" cy="190" r="20" fill="${ribbon}"/>
</g>`;

const markSquare = (rx = 112, s = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="${RED}"/>${gift(s)}</svg>`;

// ── App icons ──────────────────────────────────────────
save("icons/icon.svg", markSquare());
await png("icons/icon-192.png", markSquare(), 192);
await png("icons/icon-512.png", markSquare(), 512);
await png("icons/apple-touch-icon.png", markSquare(0, 0.9), 180); // iOS rounds the corners itself
// maskable: full-bleed background, artwork inside the central 80% safe zone
await png("icons/maskable-512.png", markSquare(0, 0.72), 512);
await png("icons/favicon-32.png", markSquare(96, 1.05), 32);
await png("icons/favicon-16.png", markSquare(96, 1.05), 16);
// notification badge (monochrome)
await png("icons/badge-72.png", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${gift(1, "#fff", "#fff", "#fff")}</svg>`, 72);
// favicon.ico (PNG-in-ICO, 32px) → src/app/favicon.ico
{
  const p = await sharp(Buffer.from(markSquare(96, 1.05)), { density: 300 }).resize(32, 32).png().toBuffer();
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = 32; head[7] = 32; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(p.length, 14); head.writeUInt32LE(22, 18);
  writeFileSync(join(process.cwd(), "src/app/favicon.ico"), Buffer.concat([head, p]));
}

// ── Logo ───────────────────────────────────────────────
const wordmark = (fg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160">
<g transform="scale(.3125)">${`<rect width="512" height="512" rx="112" fill="${RED}"/>${gift()}`}</g>
<text x="184" y="104" font-family="Noto Sans, Arial, sans-serif" font-weight="800" font-size="84" fill="${fg}" letter-spacing="-2">Santa<tspan fill="${RED}">Craft</tspan></text></svg>`;
save("brand/logo.svg", wordmark(INK));
save("brand/logo-dark.svg", wordmark("#fff"));
save("brand/logo-mark.svg", markSquare());
await png("brand/logo.png", wordmark(INK), 1280, 320);

// ── Open Graph / social share card (1200×630) ──────────
const snow = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 211) % 1200, y = (i * 137) % 630, r = 2 + (i % 4);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.25 + (i % 5) * 0.1}"/>`;
}).join("");
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${RED}"/><stop offset="1" stop-color="${DEEP}"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/>${snow}
<g transform="translate(700 70) scale(.95)">${gift(1)}</g>
<text x="70" y="250" font-family="Noto Sans, Arial, sans-serif" font-weight="800" font-size="96" fill="#fff">SantaCraft</text>
<text x="74" y="330" font-family="Noto Sans, Arial, sans-serif" font-weight="600" font-size="40" fill="${GOLD}">Personalised Secret Santa gifts</text>
<text x="74" y="400" font-family="Noto Sans, Arial, sans-serif" font-size="30" fill="#fff" opacity=".92">Tell us 3 things about your colleague.</text>
<text x="74" y="445" font-family="Noto Sans, Arial, sans-serif" font-size="30" fill="#fff" opacity=".92">We craft a gift that feels like you picked it.</text>
<rect x="74" y="500" width="400" height="62" rx="31" fill="${GOLD}"/>
<text x="274" y="542" text-anchor="middle" font-family="Noto Sans, Arial, sans-serif" font-weight="700" font-size="28" fill="${INK}">Order on WhatsApp + UPI</text></svg>`;
await png("og/og-image.png", og, 1200, 630);
save("og/og-image.svg", og);

// ── Illustrations ──────────────────────────────────────
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="150" width="20" height="30" fill="#6b4226"/>
<path d="M0 0 L60 70 H25 L75 120 H30 L90 160 H-90 L-30 120 H-75 L-25 70 H-60Z" fill="${GREEN}"/>
<circle cx="-30" cy="108" r="7" fill="${GOLD}"/><circle cx="25" cy="80" r="7" fill="${RED}"/><circle cx="40" cy="140" r="7" fill="${GOLD}"/>
<path d="M0 -18 l6 14 15 1 -11 10 4 15 -14 -8 -14 8 4 -15 -11 -10 15 -1z" fill="${GOLD}"/></g>`;
save("illustrations/hero-gifts.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
<rect width="640" height="360" rx="28" fill="${CREAM}"/>${tree(120, 90, 1)}${tree(520, 130, .75)}
<g transform="translate(220 90) scale(.55)">${gift(1)}</g>
<g transform="translate(110 150) scale(.38)">${gift(1, "#fff", RED, GOLD)}</g>
<rect x="0" y="320" width="640" height="40" rx="0" fill="#fff"/>${snow.slice(0, 400)}</svg>`);
save("illustrations/snowflake.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke="#9cc7e8" stroke-width="3" stroke-linecap="round" fill="none"><path d="M32 4v56M8 18l48 28M8 46l48-28M24 8l8 8 8-8M24 56l8-8 8 8"/></svg>`);
save("illustrations/santa-hat.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><path d="M20 90 C30 20 90 10 112 40 C100 44 92 60 96 90Z" fill="${RED}"/><rect x="12" y="84" width="104" height="24" rx="12" fill="#fff"/><circle cx="112" cy="40" r="12" fill="#fff"/></svg>`);
const emptyBase = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160"><ellipse cx="100" cy="146" rx="70" ry="8" fill="#000" opacity=".06"/>${inner}</svg>`;
save("illustrations/empty-orders.svg", emptyBase(`<g transform="translate(18 -10) scale(.33)">${gift(1)}</g><rect x="20" y="50" width="160" height="90" rx="14" fill="${CREAM}" stroke="${RED}" stroke-width="3" stroke-dasharray="6 6"/><g transform="translate(60 0) scale(.16)">${gift(1,RED,GREEN,GOLD)}</g>`));
save("illustrations/empty-ideas.svg", emptyBase(`<circle cx="100" cy="68" r="38" fill="${GOLD}"/><rect x="82" y="104" width="36" height="18" rx="5" fill="#8a6a1e"/><path d="M88 66 l8 10 16-20" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`));
save("illustrations/empty-stock.svg", emptyBase(`<rect x="50" y="60" width="100" height="70" rx="8" fill="#c99a5b"/><rect x="50" y="60" width="100" height="20" rx="6" fill="#a97c40"/><rect x="88" y="60" width="24" height="70" fill="${RED}" opacity=".8"/>`));

// ── Placeholders for items without a photo ─────────────
const ph = (bg, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${bg}"/>${inner}</svg>`;
const art = {
  mug: ph("#fde8e4", `<path d="M55 70h80v70a22 22 0 0 1-22 22H77a22 22 0 0 1-22-22z" fill="${RED}"/><path d="M135 84h14a16 16 0 0 1 0 38h-14" stroke="${RED}" stroke-width="10" fill="none"/><path d="M80 50c-8-10 8-14 0-24M105 50c-8-10 8-14 0-24" stroke="#c9a" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  ornament: ph("#e6f3ec", `<rect x="92" y="28" width="16" height="16" rx="3" fill="${GOLD}"/><path d="M100 36V50" stroke="#999" stroke-width="3"/><circle cx="100" cy="106" r="52" fill="${RED}"/><path d="M62 90a52 52 0 0 1 60-30" stroke="#fff" stroke-width="6" opacity=".5" fill="none" stroke-linecap="round"/>`),
  chocolate: ph("#f3e7de", `<rect x="46" y="56" width="108" height="88" rx="10" fill="#5a3320"/>${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${54+c*34}" y="${64+r*26}" width="30" height="22" rx="4" fill="#7a4630"/>`).join("")).join("")}`),
  snack: ph("#fff3d6", `<path d="M62 52h76l8 100H54z" fill="${GOLD}"/><rect x="58" y="44" width="84" height="14" rx="4" fill="${RED}"/><circle cx="100" cy="102" r="20" fill="#fff" opacity=".7"/>`),
  plant: ph("#e3f2e6", `<path d="M74 130h52l-8 40H82z" fill="#b4673a"/><path d="M100 130C100 90 70 80 62 56c30 0 42 26 38 74zM100 130c0-34 26-48 42-62-2 32-16 52-42 62z" fill="${GREEN}"/>`),
  candle: ph("#fdf0dc", `<rect x="78" y="86" width="44" height="76" rx="6" fill="#fff" stroke="#e6d3b3" stroke-width="3"/><path d="M100 40c18 18 14 34 0 40-14-6-18-22 0-40z" fill="${GOLD}"/><path d="M100 82V72" stroke="#555" stroke-width="3"/>`),
  packaging: ph("#ece7de", `<rect x="46" y="70" width="108" height="86" rx="6" fill="#c99a5b"/><rect x="46" y="70" width="108" height="22" fill="#a97c40"/><rect x="92" y="70" width="16" height="86" fill="${CREAM}" opacity=".8"/>`),
  other: ph("#f0ecf5", `<g transform="translate(-4 8) scale(.4)">${gift(1,"#fff",RED,GOLD)}</g>`),
};
for (const [k, v] of Object.entries(art)) { save(`placeholders/${k}.svg`, v); }
save("placeholders/gift.svg", art.other);

// ── PWA helpers ────────────────────────────────────────
writeFileSync(pub("robots.txt"), "User-agent: *\nAllow: /order\nDisallow: /admin\nDisallow: /status\nDisallow: /login\n");
console.log("Assets generated.");
