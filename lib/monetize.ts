// Optional income: a donation link and bookshop affiliate links.
// Everything is switched on by environment variables and does nothing when they are empty.

const clean = (v?: string) => (v ?? "").trim();

// Donation page, e.g. https://ko-fi.com/yourname (only https links are used)
export function donateUrl() {
  const u = clean(process.env.DONATE_URL);
  return /^https:\/\//.test(u) ? u : null;
}

// ISBN-10 -> ISBN-13, or null when the number is not a valid length
function isbn13(raw?: string | null) {
  const d = (raw ?? "").replace(/[^0-9Xx]/g, "").toUpperCase();
  if (d.length === 13 && /^\d+$/.test(d)) return d;
  if (d.length !== 10) return null;
  const core = "978" + d.slice(0, 9);
  const sum = [...core].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return core + ((10 - (sum % 10)) % 10);
}

export type BuyLink = { shop: "bookshop" | "amazon"; url: string };

// Links to buy a new copy. Each shop only appears if its affiliate id is set.
export function buyLinks(book: { title: string; author?: string | null; isbn?: string | null }): BuyLink[] {
  const links: BuyLink[] = [];
  const bookshop = clean(process.env.BOOKSHOP_AFFILIATE_ID);
  const amazon = clean(process.env.AMAZON_TAG);
  const code = isbn13(book.isbn);
  if (bookshop && code) links.push({ shop: "bookshop", url: `https://bookshop.org/a/${encodeURIComponent(bookshop)}/${code}` });
  if (amazon) {
    const domain = clean(process.env.AMAZON_DOMAIN) || "amazon.com";
    const q = code ?? `${book.title} ${book.author ?? ""}`.trim();
    links.push({ shop: "amazon", url: `https://www.${domain.replace(/^www\./, "")}/s?k=${encodeURIComponent(q)}&i=stripbooks&tag=${encodeURIComponent(amazon)}` });
  }
  return links;
}

export const affiliateEnabled = () => Boolean(clean(process.env.BOOKSHOP_AFFILIATE_ID) || clean(process.env.AMAZON_TAG));
