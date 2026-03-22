import { useState } from 'react';

export default function App() {
  const [url,       setUrl]       = useState('');
  const [analysis,  setAnalysis]  = useState('');
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [remaining, setRemaining] = useState(3);
  const [copied,    setCopied]    = useState(false);

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError('URLを入力してください');
      return;
    }
    if (!url.startsWith('http')) {
      setError('https:// から始まるURLを入力してください');
      return;
    }
    setLoading(true);
    setError('');
    setAnalysis('');

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? '分析に失敗しました');
      setAnalysis(data.analysis);
      setRemaining(data.remaining);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(analysis);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '2rem 1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>
        競合サイト分析ツール
      </h1>
      <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
        URLを入れるだけでAIが競合サイトを自動分析します
      </p>
      <p style={{
        fontSize: 12,
        color: remaining <= 1 ? '#e74c3c' : '#999',
        marginBottom: 24,
      }}>
        今日の残り回数：{remaining} / 3回
      </p>

      {/* URL入力 */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', fontSize: 12, color: '#666', marginBottom: 8 }}>
          分析したいサイトのURL
        </label>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
          placeholder="https://example.com"
          style={{
            width: '100%', boxSizing: 'border-box',
            padding: '10px 12px', fontSize: 14,
            border: '1px solid #ddd', borderRadius: 8,
            fontFamily: 'inherit',
          }}
        />
      </div>

      {/* 分析ボタン */}
      <button
        onClick={handleAnalyze}
        disabled={loading || !url.trim()}
        style={{
          width: '100%', padding: '12px 0',
          background: loading || !url.trim() ? '#ccc' : '#2d2d2d',
          color: '#fff', border: 'none', borderRadius: 8,
          fontSize: 14, fontWeight: 500,
          cursor: loading || !url.trim() ? 'not-allowed' : 'pointer',
          marginBottom: 8,
        }}
      >
        {loading ? '分析中...（30秒ほどかかります）' : '競合分析する'}
      </button>

      <p style={{ fontSize: 11, color: '#bbb', textAlign: 'center', margin: '0 0 16px' }}>
        ※ サイトによっては取得できない場合があります
      </p>

      {error && (
        <p style={{ color: '#c0392b', fontSize: 13, marginTop: 12 }}>{error}</p>
      )}

      {/* 結果表示 */}
      {analysis && (
        <div style={{
          marginTop: 24, border: '1px solid #eee',
          borderRadius: 10, padding: '20px', background: '#fff',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 13, color: '#666' }}>分析結果</span>
            <button
              onClick={handleCopy}
              style={{
                padding: '4px 14px', fontSize: 12,
                border: '1px solid #ddd', borderRadius: 12,
                background: copied ? '#e8f5e9' : '#fff',
                color: copied ? '#2e7d32' : '#666',
                cursor: 'pointer',
              }}
            >
              {copied ? 'コピー済み' : 'コピー'}
            </button>
          </div>
          <div style={{
            fontSize: 14, lineHeight: 1.8,
            whiteSpace: 'pre-wrap', color: '#333',
          }}>
            {analysis}
          </div>
        </div>
      )}
    </div>
  );
}