import { useState } from 'react';

const DEFAULT_PROMPT = `你是一位专业的呼吸分析顾问。以下是用户的呼吸记录数据，请进行全面分析：

{breath_data}

请从以下维度进行分析：
1. 呼吸状态评估（放松程度、冥想深度）
2. 呼吸模式分析（频率、吸呼比、规律性）
3. 改善建议（针对性的呼吸练习建议）

请用简洁易懂的中文回复。`;

export default function SettingsPage({ settings, onSaveSettings, sessions, onClearSessions }) {
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [prompt, setPrompt] = useState(settings.prompt || DEFAULT_PROMPT);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = () => {
    onSaveSettings({ apiKey, prompt });
    setMessage('设置已保存');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleResetPrompt = () => {
    setPrompt(DEFAULT_PROMPT);
  };

  const handleExportJSON = () => {
    const data = {
      sessions,
      settings: {
        prompt
      },
      exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `breath-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('JSON 导出成功');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleExportCSV = () => {
    const headers = ['日期', '总时长(秒)', '轮数', '平均吸气(秒)', '平均呼气(秒)', '吸呼比'];
    const rows = sessions.map(session => {
      const avgInhale = session.rounds.reduce((sum, r) => sum + r.inhale, 0) / session.rounds.length;
      const avgExhale = session.rounds.reduce((sum, r) => sum + r.exhale, 0) / session.rounds.length;
      const ratio = avgExhale / avgInhale;
      
      return [
        new Date(session.date).toLocaleString('zh-CN'),
        session.duration.toFixed(1),
        session.rounds.length,
        avgInhale.toFixed(1),
        avgExhale.toFixed(1),
        `1:${ratio.toFixed(2)}`
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `breath-data-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('CSV 导出成功');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleClearData = () => {
    onClearSessions();
    setShowClearConfirm(false);
    setMessage('数据已清空');
    setTimeout(() => setMessage(''), 2000);
  };

  return (
    <div className="min-h-screen px-4 pb-20 pt-6">
      <h1 className="text-2xl font-bold mb-6 text-center">设置</h1>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* API Key 配置 */}
        <div className="bg-[#1a1a2e] rounded-lg p-4 border border-[#2d2d4a]">
          <label className="block text-sm font-medium mb-2">
            火山方舟 API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="请输入你的 API Key"
            className="w-full px-3 py-2 bg-[#252540] border border-[#2d2d4a] rounded-lg focus:outline-none focus:border-[#6c63ff]"
          />
          <p className="text-xs text-gray-400 mt-2">
            API Key 和提示词将保存到服务器，所有浏览器共享
          </p>
        </div>

        {/* 提示词编辑 */}
        <div className="bg-[#1a1a2e] rounded-lg p-4 border border-[#2d2d4a]">
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium">
              AI 分析提示词
            </label>
            <button
              onClick={handleResetPrompt}
              className="text-xs text-[#6c63ff] hover:text-[#5a52e0]"
            >
              重置为默认
            </button>
          </div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={12}
            className="w-full px-3 py-2 bg-[#252540] border border-[#2d2d4a] rounded-lg focus:outline-none focus:border-[#6c63ff] font-mono text-sm"
          />
          <p className="text-xs text-gray-400 mt-2">
            使用 {'{breath_data}'} 作为数据占位符，系统会自动替换为实际的呼吸数据
          </p>
        </div>

        {/* 保存按钮 */}
        <button
          onClick={handleSave}
          className="w-full py-3 bg-[#6c63ff] hover:bg-[#5a52e0] rounded-lg font-medium transition-colors"
        >
          保存设置
        </button>

        {/* 数据导出 */}
        <div className="bg-[#1a1a2e] rounded-lg p-4 border border-[#2d2d4a]">
          <h2 className="text-lg font-semibold mb-3">数据导出</h2>
          <div className="space-y-2">
            <button
              onClick={handleExportJSON}
              disabled={sessions.length === 0}
              className="w-full py-2 bg-[#252540] hover:bg-[#2d2d4a] border border-[#2d2d4a] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              导出为 JSON
            </button>
            <button
              onClick={handleExportCSV}
              disabled={sessions.length === 0}
              className="w-full py-2 bg-[#252540] hover:bg-[#2d2d4a] border border-[#2d2d4a] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              导出为 CSV
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            当前共有 {sessions.length} 条记录
          </p>
        </div>

        {/* 清空数据 */}
        <div className="bg-[#1a1a2e] rounded-lg p-4 border border-red-500/30">
          <h2 className="text-lg font-semibold mb-3 text-red-400">危险区域</h2>
          {!showClearConfirm ? (
            <button
              onClick={() => setShowClearConfirm(true)}
              disabled={sessions.length === 0}
              className="w-full py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-lg text-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              清空所有数据
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-center mb-3">
                确定要清空所有 {sessions.length} 条记录吗？此操作不可撤销。
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2 bg-[#252540] hover:bg-[#2d2d4a] rounded-lg transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleClearData}
                  className="flex-1 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
                >
                  确认清空
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 提示信息 */}
        {message && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 bg-[#6c63ff] rounded-lg shadow-lg animate-fade-in">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
