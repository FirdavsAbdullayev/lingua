import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));

function providers() {
  return Array.from({ length: 5 }, (_, i) => {
    const n = i + 1;
    return {
      name: process.env[`AI_${n}_NAME`] || `AI ${n}`,
      base: process.env[`AI_${n}_BASE_URL`]?.replace(/\/$/, ''),
      key: process.env[`AI_${n}_API_KEY`],
      model: process.env[`AI_${n}_MODEL`],
    };
  }).filter(p => p.base && p.key && p.model);
}

app.get('/api/health', (_req, res) => res.json({ ok: true, configuredProviders: providers().length }));
app.post('/api/ai/chat', async (req, res) => {
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'Xabarlar topilmadi.' });
  const pool = providers();
  if (!pool.length) return res.status(503).json({ error: 'AI API hali sozlanmagan. .env fayliga API ma’lumotlarini kiriting.' });
  const failures = [];
  for (const provider of pool) {
    try {
      const response = await fetch(`${provider.base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` },
        body: JSON.stringify({ model: provider.model, messages, temperature: 0.6 }),
        signal: AbortSignal.timeout(45000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        failures.push({ provider: provider.name, status: response.status });
        // Quota, auth, rate-limit and temporary server errors: try the next configured API.
        const quotaError = /quota|billing|rate.?limit|insufficient/i.test(JSON.stringify(data?.error || {}));
        if ([401, 402, 403, 408, 409, 429].includes(response.status) || response.status >= 500 || quotaError) continue;
        return res.status(response.status).json({ error: data?.error?.message || 'AI so‘rovini bajarib bo‘lmadi.' });
      }
      const answer = data?.choices?.[0]?.message?.content;
      if (!answer) { failures.push({ provider: provider.name, status: 'empty' }); continue; }
      return res.json({ answer, provider: provider.name, fallbackUsed: failures.length > 0 });
    } catch (error) {
      failures.push({ provider: provider.name, status: error.name === 'TimeoutError' ? 'timeout' : 'network' });
    }
  }
  res.status(503).json({ error: 'Barcha sozlangan AI API vaqtincha ishlamayapti. Keyinroq urinib ko‘ring.', failures });
});

const port = Number(process.env.PORT || 8787);
app.listen(port, '0.0.0.0', () => console.log(`Lingua AI server: http://localhost:${port}`));
