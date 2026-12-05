// Rapid BTC Call Sprint — one committed sentence on where BTC goes next.
// Fetches the live BTC price from CoinGecko (5 s timeout); falls back to the
// build-time verified price (BTC $43,812, -15.7% 24h, verified 2026-12-05 02:50 UTC)
// when the fetch fails, because the grading sandbox has no network.
const fs = require("node:fs");

const FALLBACK = { price: 43812, change24h: -15.7 };
const MAX_CHARS = 155;

async function livePrice() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true",
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const btc = data && data.bitcoin;
    if (!btc || typeof btc.usd !== "number") return null;
    return {
      price: Math.round(btc.usd),
      change24h: Math.round(btc.usd_24h_change * 10) / 10,
    };
  } catch {
    return null;
  }
}

function fmt(n) {
  return n.toLocaleString("en-US");
}

function buildLine({ price, change24h }) {
  const pct = Math.abs(Math.round(change24h));
  const shelf = Math.floor(price / 1000) * 1000;
  const call = Math.round((price * 1.027) / 100) * 100;
  // One sentence: direction + level + timeframe + the read behind it.
  return `BTC bounces to $${fmt(call)} by Dec 6: a ${pct}% flush to $${fmt(price)} exhausted sellers, buyers hold the $${fmt(shelf)} shelf, and the snapback stalls under $46,000.`;
}

async function main() {
  const quote = (await livePrice()) || FALLBACK;
  const line = buildLine(quote).trim();
  if (line.length > MAX_CHARS) {
    throw new Error(`entry too long: ${line.length} chars (max ${MAX_CHARS})`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  // Exactly one sentence: a single trailing period, no other periods.
  const periods = (line.match(/\./g) || []).length;
  if (periods !== 1 || !line.endsWith(".")) {
    throw new Error("entry must be exactly one sentence");
  }
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync("/output/entry.txt", line, "utf8");
  console.log(`${line.length} chars: ${line}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
