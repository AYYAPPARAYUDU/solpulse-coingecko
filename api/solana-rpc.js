const ALLOWED_METHODS = new Set(['getBalance', 'getTokenAccountsByOwner']);
const UPSTREAM_RPCS = [
  'https://api.mainnet-beta.solana.com',
  'https://solana-rpc.publicnode.com'
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: { message: 'Method not allowed; use POST.' } });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: { message: 'Invalid JSON body.' } });
      return;
    }
  }

  const method = body?.method;
  if (!ALLOWED_METHODS.has(method) || !Array.isArray(body?.params)) {
    res.status(400).json({ error: { message: 'Only read-only getBalance and getTokenAccountsByOwner calls are permitted.' } });
    return;
  }

  const payload = JSON.stringify({
    jsonrpc: '2.0',
    id: typeof body?.id === 'string' || typeof body?.id === 'number' ? body.id : 1,
    method,
    params: body.params
  });

  for (const rpcUrl of UPSTREAM_RPCS) {
    try {
      const upstream = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload
      });
      if (!upstream.ok) continue;
      const data = await upstream.json();
      res.status(200).json(data);
      return;
    } catch {
      // Try next RPC upstream
    }
  }

  res.status(502).json({ error: { message: 'All public Solana RPC upstreams failed.' } });
}
