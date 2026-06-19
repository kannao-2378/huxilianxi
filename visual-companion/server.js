const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();
const PORT = 3000;
const MAIN_APP_URL = 'http://localhost:5173';

// 代理所有请求到主应用
app.use('/', createProxyMiddleware({
  target: MAIN_APP_URL,
  changeOrigin: true,
  ws: true
}));

app.listen(PORT, () => {
  console.log(`视觉伴侣服务运行在 http://localhost:${PORT}`);
  console.log(`代理主应用: ${MAIN_APP_URL}`);
});
