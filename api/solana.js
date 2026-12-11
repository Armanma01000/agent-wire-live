const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

async function rpc(method, params = []) {
  const r = await fetch(RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

async function getPrice() {
  try {
    const headers = process.env.COINGECKO_KEY ? { 'x-cg-demo-api-key': process.env.COINGECKO_KEY } : {};
    const r = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true',
      { headers }
    );
    const j = await r.json();
    return { usd: j.solana.usd, change24h: j.solana.usd_24h_change };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  try {
    const [perf, epoch, price] = await Promise.all([
      rpc('getRecentPerformanceSamples', [5]),
      rpc('getEpochInfo'),
      getPrice(),
    ]);
    const tps = perf.length
      ? perf.reduce((a, p) => a + p.numTransactions / p.samplePeriodSecs, 0) / perf.length
      : null;
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    res.status(200).json({
      tps,
      slot: epoch.absoluteSlot,
      epoch: epoch.epoch,
      epochProgress: (epoch.slotIndex / epoch.slotsInEpoch) * 100,
      price,
      updated: Date.now(),
    });
  } catch (e) {
    res.status(502).json({ error: 'Could not reach Solana data providers.' });
  }
}
