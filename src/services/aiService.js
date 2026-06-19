const API_BASE = '/api';

export async function analyzeBreathSessionStream(session, prompt, onChunk, onDone, onError) {
  try {
    const response = await fetch(`${API_BASE}/analyze-stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, session })
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `API请求失败: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;

        const data = trimmed.slice(5).trim();
        try {
          const parsed = JSON.parse(data);
          if (parsed.done) {
            onDone();
            return;
          }
          if (parsed.error) {
            onError(new Error(parsed.error));
            return;
          }
          if (parsed.content) {
            onChunk(parsed.content);
          }
        } catch (e) {
          // skip invalid JSON
        }
      }
    }

    onDone();
  } catch (error) {
    console.error('AI分析失败:', error);
    onError(error);
  }
}
