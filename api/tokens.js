const headers = process.env.COINGECKO_KEY ? { 'x-cg-demo-api-key': process.env.COINGECKO_KEY } : {};

async function getTokens() {
  const url = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=30&page=1&price_change_percentage=24h';
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('coingecko ' + r.status);
  const j = await r.json();
  return j.filter(c => !(c.current_price > 0.97 && c.current_price < 1.03)).slice(0, 10).map(c => ({
    symbol: String(c.symbol || '').toUpperCase(),
    name: c.name,
    price: c.current_price,
    change24h: c.price_change_percentage_24h,
    marketCap: c.market_cap,
  }));
}

async function getStables() {
  const r = await fetch('https://stablecoins.llama.fi/stablecoins?includePrices=false', { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('llama ' + r.status);
  const j = await r.json();
  const list = (j.peggedAssets || [])
    .map(a => ({
      symbol: a.symbol,
      name: a.name,
      amount: a.chainCirculating && a.chainCirculating.Solana && a.chainCirculating.Solana.current && a.chainCirculating.Solana.current.peggedUSD,
    }))
    .filter(a => a.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const total = list.reduce((s, a) => s + a.amount, 0);
  return { total, top: list.slice(0, 6) };
}

export default async function handler(req, res) {
  const [t, s] = await Promise.allSettled([getTokens(), getStables()]);
  if (t.status === 'rejected' && s.status === 'rejected') {
    return res.status(502).json({ error: 'Token data unavailable.', detail: String(t.reason && t.reason.message).slice(0, 120) });
  }
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.status(200).json({
    tokens: t.status === 'fulfilled' ? t.value : null,
    stables: s.status === 'fulfilled' ? s.value : null,
    updated: Date.now(),
  });
}
