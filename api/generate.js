const usageMap = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = req.headers['x-forwarded-for'] || 'unknown';
  const today = new Date().toISOString().split('T')[0];
  const key = `${ip}-${today}`;
  const count = usageMap.get(key) || 0;

  if (count >= 3) {
    return res.status(429).json({ error: '1日の無料利用回数（3回）に達しました。明日また使えます。' });
  }

  usageMap.set(key, count + 1);

  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URLを入力してください' });
  }

  try {
    // URLのコンテンツを取得
    const siteRes = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SiteAnalyzer/1.0)' },
      signal: AbortSignal.timeout(10000),
    });

    const html = await siteRes.text();

    // HTMLからテキストを抽出（タグを除去）
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 6000);

    const prompt = `以下はウェブサイト「${url}」のテキストコンテンツです。
このサイトをマーケティング・競合分析の観点から分析してください。

【出力形式】
## サービス概要
（何をしているサービスか2〜3文で）

## ターゲット顧客
（どんな人向けか）

## 強み
（箇条書きで3〜5項目）

## 弱み・改善点
（箇条書きで3〜5項目）

## 差別化ポイント
（競合と比べて特徴的な点）

## 参入する場合の戦略
（このサービスに対抗するとしたらどうするか）

【サイトコンテンツ】
${text}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    const analysis = data.content?.[0]?.text ?? '';
    const remaining = 3 - (count + 1);
    return res.status(200).json({ analysis, remaining });

  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'サイトの取得または分析に失敗しました。URLを確認してください。' });
  }
}