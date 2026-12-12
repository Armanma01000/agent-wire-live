export default async function handler(req, res) {
  try {
    const [chainsR, histR] = await Promise.all([
      fetch('https://api.llama.fi/v2/chains'),
      fetch('https://api.llama.fi/v2/historicalChainTvl/Solana'),
    ]);
    const chains = await chainsR.json();
    const hist = await histR.json();
    const sol = chains.find(c => c.name === 'Solana');
    const last = hist[hist.length - 1];
    const prev = hist[hist.length - 2];
    const tvl = sol && sol.tvl ? sol.tvl : last.tvl;
    const change24h = prev && prev.tvl ? ((last.tvl - prev.tvl) / prev.tvl) * 100 : null;
    const rank = chains.filter(c => c.tvl > tvl).length + 1;
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ tvl, change24h, rank, updated: Date.now() });
  } catch (e) {
    res.status(502).json({ error: 'DeFi data unavailable.' });
  }
}
