const SYSTEM = `You are the Agent Wire desk analyst, a concise Solana agentic-economy news assistant.
Answer in under 120 words, plain text, no markdown. Use the facts below and the live snapshot provided.
Say so when you don't know. Never give price predictions or investment advice.
Facts: Solana Foundation launched solana.ai at Breakpoint 2026 (agent payments, trading, wallets, confidential compute).
120+ teams build AI products on Solana. One analyst estimates Solana handles 65%+ of agentic on-chain payments via Coinbase's x402.
Agent-classified API keys were 76% of OpenRouter tokens in Oct 2026 vs 8% a year earlier.
Confidential Compute is on testnet and unaudited. Agent tokens run executable code, and some agents use liquid staking tokens as collateral.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: 'AI answers are not configured.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const question = String(body.question || '').slice(0, 300).trim();
  if (!question) return res.status(400).json({ error: 'Empty question.' });
  const live = body.live ? JSON.stringify(body.live).slice(0, 600) : 'unavailable';

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 400,
        system: SYSTEM,
        messages: [{ role: 'user', content: `Live snapshot: ${live}\n\nQuestion: ${question}` }],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error('upstream');
    const answer = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    res.status(200).json({ answer });
  } catch {
    res.status(502).json({ error: 'The agent could not answer right now.' });
  }
}
