# 呼吸秒表 (huxilianxi)

一个呼吸练习计时应用，支持记录呼吸时长、AI 分析呼吸阶段。

## 功能特性

- 呼吸计时器（区分吸气和呼气）
- 历史记录管理
- AI 分析（火山方舟 DeepSeek）
- 后端数据存储

## 技术栈

- React 18 + Vite
- TailwindCSS
- Express 后端
- LocalStorage + 后端存储

## 快速开始

```bash
# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 填入你的火山方舟 API Key

# 启动后端
cd server && npm install && npm start

# 启动前端（新终端）
npm run dev
```

## 环境变量

在 `.env` 文件中配置：

```
VOLCANO_API_KEY=your_api_key_here
VOLCANO_MODEL=deepseek-v4-pro-260425
PORT=3001
```

## 部署

前端构建：
```bash
npm run build
```
