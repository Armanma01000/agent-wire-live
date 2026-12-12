const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const MIN_SOL = 200;

async function rpc(method, params = []) {
  const r = await fetch(RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(7000),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

function scan(block, slot) {
  const out = [];
  for (const tx of block.transactions || []) {
    const m = tx.meta;
    if (!m || m.err) continue;
    const keys = tx.transaction.accountKeys || [];
    let maxDrop = 0, from = -1, maxRise = 0, to = -1;
    for (let i = 0; i < m.preBalances.length; i++) {
      const d = m.postBalances[i] - m.preBalances[i];
      if (d < maxDrop) { maxDrop = d; from = i; }
      if (d > maxRise) { maxRise = d; to = i; }
    }
    const sol = -maxDrop / 1e9;
    if (sol >= MIN_SOL && from >= 0 && to >= 0) {
      out.push({
        sol,
        from: keys[from] && keys[from].pubkey,
        to: keys[to] && keys[to].pubkey,
        sig: tx.transaction.signatures && tx.transaction.signatures[0],
        slot,
        time: block.blockTime,
      });
    }
  }
  return out;
}

export default async function handler(req, res) {
  try {
    const head = await rpc('getSlot', [{ commitment: 'finalized' }]);
     const slots = [3, 150, 300, 450].map(n => head - n);
    const results = await Promise.allSettled(
      slots.map(s =>
        rpc('getBlock', [s, { encoding: 'json', transactionDetails: 'accounts', rewards: false, maxSupportedTransactionVersion: 0 }])
          .then(b => scan(b, s))
      )
    );
    if (results.every(r => r.status === 'rejected')) throw new Error(String(results[0].reason && results[0].reason.message));
    const moves = results.filter(r => r.status === 'fulfilled').flatMap(r => r.value);
    moves.sort((a, b) => b.sol - a.sol);
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    res.status(200).json({ threshold: MIN_SOL, moves: moves.slice(0, 8), updated: Date.now() });
  } catch (e) {
    res.status(502).json({ error: 'Large-transfer data unavailable.', detail: String(e && e.message).slice(0, 200) });
  }
}
