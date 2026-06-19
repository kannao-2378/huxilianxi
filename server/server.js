const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'breath-data.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 初始化数据文件
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ sessions: [], settings: null }, null, 2));
}

// 读取数据
function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  } catch {
    return { sessions: [], settings: null };
  }
}

// 写入数据
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 获取所有会话
app.get('/api/sessions', (req, res) => {
  const data = readData();
  res.json(data.sessions);
});

// 保存新会话
app.post('/api/sessions', (req, res) => {
  const data = readData();
  data.sessions.push(req.body);
  writeData(data);
  res.json(req.body);
});

// 更新会话
app.put('/api/sessions/:id', (req, res) => {
  const data = readData();
  const idx = data.sessions.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.sessions[idx] = { ...data.sessions[idx], ...req.body };
  writeData(data);
  res.json(data.sessions[idx]);
});

// 删除会话
app.delete('/api/sessions/:id', (req, res) => {
  const data = readData();
  data.sessions = data.sessions.filter(s => s.id !== req.params.id);
  writeData(data);
  res.json({ ok: true });
});

// 清空所有会话
app.delete('/api/sessions', (req, res) => {
  const data = readData();
  data.sessions = [];
  writeData(data);
  res.json({ ok: true });
});

// 获取设置
app.get('/api/settings', (req, res) => {
  const data = readData();
  res.json(data.settings);
});

// 保存设置
app.put('/api/settings', (req, res) => {
  const data = readData();
  data.settings = req.body;
  writeData(data);
  res.json(req.body);
});

// AI 分析代理 - SSE 流式输出
app.post('/api/analyze-stream', async (req, res) => {
  const { prompt, session } = req.body;

  const apiKey = process.env.VOLCANO_API_KEY;
  const model = process.env.VOLCANO_MODEL || 'deepseek-v4-pro-260425';

  if (!apiKey) {
    return res.status(500).json({ error: '服务器未配置 API Key' });
  }

  const VOLCANO_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

  const totalRounds = session.rounds.length;
  const avgInhale = session.rounds.reduce((sum, r) => sum + (r.inhale || 0), 0) / totalRounds;
  const avgExhale = session.rounds.reduce((sum, r) => sum + (r.exhale || 0), 0) / totalRounds;
  const ratio = (avgExhale / avgInhale).toFixed(2);

  let summary = `呼吸记录数据：
- 总时长: ${session.duration.toFixed(1)}秒
- 总轮次: ${totalRounds}轮
- 平均吸气: ${avgInhale.toFixed(1)}秒
- 平均呼气: ${avgExhale.toFixed(1)}秒
- 吸呼比: 1:${ratio}

详细数据：
`;

  session.rounds.forEach((round, index) => {
    summary += `第${index + 1}轮: 吸气${round.inhale?.toFixed(1)}秒, 呼气${round.exhale?.toFixed(1)}秒\n`;
  });

  const fullPrompt = prompt.replace('{breath_data}', summary);

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    console.log('=== AI 流式代理请求 ===');
    console.log('Model:', model);

    const response = await fetch(VOLCANO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'user', content: fullPrompt }],
        temperature: 0.7,
        max_tokens: 2000,
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      res.write(`data: ${JSON.stringify({ error: error.error?.message || `API请求失败: ${response.status}` })}\n\n`);
      res.end();
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // keep incomplete line

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;

        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content || '';
          if (content) {
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }
        } catch (e) {
          // skip invalid JSON
        }
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('AI 流式代理请求失败:', error);
    res.write(`data: ${JSON.stringify({ error: 'AI 服务请求失败: ' + error.message })}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`后端 API 服务运行在 http://localhost:${PORT}`);
});
