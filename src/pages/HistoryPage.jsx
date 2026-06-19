import { useState, useEffect, useRef } from 'react';
import { analyzeBreathSessionStream } from '../services/aiService';

export default function HistoryPage({ sessions, settings, onUpdateSession, onClearAll, onDeleteSession }) {
  const [streamingId, setStreamingId] = useState(null);
  const [streamingText, setStreamingText] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const progressTimerRef = useRef(null);
  const startTimeRef = useRef(null);
  const streamingTextRef = useRef('');

  // On mount, check if any session was being analyzed (persisted in localStorage)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('analyzing-session') || '{}');
      if (saved.sessionId && saved.startedAt) {
        // If analysis was started more than 60s ago, clear it
        if (Date.now() - saved.startedAt > 60000) {
          localStorage.removeItem('analyzing-session');
        } else {
          // Resume the streaming state
          setStreamingId(saved.sessionId);
          setStreamingText(saved.text || '');
          setProgress(saved.progress || 0);
          startTimeRef.current = saved.startedAt;
          startProgressTimer();
        }
      }
    } catch {}
  }, []);

  const startProgressTimer = () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      setProgress(prev => {
        const next = prev + Math.random() * 3;
        return next >= 95 ? 95 : next;
      });
    }, 500);
  };

  const saveAnalyzingState = (sessionId, text, prog) => {
    localStorage.setItem('analyzing-session', JSON.stringify({
      sessionId,
      startedAt: startTimeRef.current || Date.now(),
      text,
      progress: prog
    }));
  };

  const clearAnalyzingState = () => {
    localStorage.removeItem('analyzing-session');
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
  };

  const handleAnalyze = (session) => {
    setStreamingId(session.id);
    setStreamingText('');
    streamingTextRef.current = '';
    setProgress(0);
    setError(null);
    startTimeRef.current = Date.now();
    startProgressTimer();

    analyzeBreathSessionStream(
      session,
      settings.prompt,
      (chunk) => {
        setStreamingText(prev => {
          const next = prev + chunk;
          streamingTextRef.current = next;
          return next;
        });
        // Bump progress when receiving chunks
        setProgress(prev => {
          const next = prev + 1;
          const capped = next >= 95 ? 95 : next;
          // Save state with latest values
          saveAnalyzingState(session.id, streamingTextRef.current, capped);
          return capped;
        });
      },
      () => {
        // Done
        setProgress(100);
        setStreamingId(null);
        clearAnalyzingState();

        // Save the final result
        onUpdateSession(session.id, {
          analysis: {
            timestamp: new Date().toISOString(),
            result: streamingTextRef.current
          }
        });
      },
      (err) => {
        setStreamingId(null);
        setProgress(0);
        clearAnalyzingState();
        setError(err.message);
      }
    );
  };

  const handleDelete = (session) => {
    if (deleteConfirmId === session.id) {
      onDeleteSession(session.id);
      setDeleteConfirmId(null);
    } else {
      setDeleteConfirmId(session.id);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins > 0 ? `${mins}分${secs}秒` : `${secs}秒`;
  };

  const calculateStats = (session) => {
    const totalRounds = session.rounds.length;
    const avgInhale = session.rounds.reduce((sum, r) => sum + (r.inhale || 0), 0) / totalRounds;
    const avgExhale = session.rounds.reduce((sum, r) => sum + (r.exhale || 0), 0) / totalRounds;
    const ratio = (avgExhale / avgInhale).toFixed(2);
    return { totalRounds, avgInhale, avgExhale, ratio };
  };

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen px-4">
        <div className="text-6xl mb-4">📊</div>
        <h2 className="text-xl text-gray-400 mb-2">暂无记录</h2>
        <p className="text-gray-500">完成一次呼吸练习后，记录会显示在这里</p>
      </div>
    );
  }

  return (
    <div className="h-screen px-4 pt-6 overflow-y-auto">
      <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">历史记录</h1>
        <button
          type="button"
          onClick={() => {
            if (deleteConfirmId === 'all') {
              onClearAll();
              setDeleteConfirmId(null);
            } else {
              setDeleteConfirmId('all');
            }
          }}
          className="px-3 py-1.5 text-sm bg-[#f87171]/20 text-[#f87171] rounded-lg hover:bg-[#f87171]/30 transition-colors"
        >
          {deleteConfirmId === 'all' ? '确认清空全部？' : '清空全部'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {sessions.slice().reverse().map((session) => {
          const stats = calculateStats(session);
          const isStreaming = streamingId === session.id;
          const isExpanded = expandedId === session.id;
          const displayText = isStreaming ? streamingText : (session.analysis?.result || '');

          return (
            <div
              key={session.id}
              className="bg-[#1a1a2e] rounded-lg overflow-hidden border border-[#2d2d4a]"
            >
              {/* Session info */}
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="text-sm text-gray-400">{formatDate(session.date)}</div>
                    <div className="text-lg font-semibold mt-1">
                      {stats.totalRounds} 轮 · {formatDuration(session.duration)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(session.id)}
                      className="px-2 py-1 text-xs bg-[#6c63ff]/20 text-[#6c63ff] rounded hover:bg-[#6c63ff]/30 transition-colors"
                    >
                      {isExpanded ? '收起' : '详情'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(session)}
                      className="px-2 py-1 text-xs bg-[#f87171]/20 text-[#f87171] rounded hover:bg-[#f87171]/30 transition-colors"
                    >
                      {deleteConfirmId === session.id ? '确认？' : '删除'}
                    </button>
                  </div>
                </div>
                <div className="text-sm mt-2">
                  <span className="text-[#6c63ff]">吸 {stats.avgInhale.toFixed(1)}s</span>
                  <span className="text-gray-500 mx-2">·</span>
                  <span className="text-[#00d2ff]">呼 {stats.avgExhale.toFixed(1)}s</span>
                  <span className="text-gray-500 mx-2">·</span>
                  <span className="text-gray-400">比 1:{stats.ratio}</span>
                </div>

                {/* Expandable detail */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[#2d2d4a]">
                    <h3 className="text-xs font-medium text-gray-500 mb-2">详细数据</h3>
                    <div className="space-y-1 text-sm">
                      {session.rounds.map((round, idx) => (
                        <div key={idx} className="flex justify-between text-gray-300">
                          <span>第 {round.round} 轮</span>
                          <span>
                            <span className="text-[#6c63ff]">吸 {round.inhale?.toFixed(1)}s</span>
                            {' · '}
                            <span className="text-[#00d2ff]">呼 {round.exhale?.toFixed(1)}s</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Analysis - below */}
              <div className="border-t border-[#2d2d4a] p-4">
                <h3 className="text-xs font-medium text-gray-500 mb-2">AI 分析</h3>
                {isStreaming ? (
                  <div>
                    {/* Progress bar */}
                    <div className="mb-2">
                      <div className="flex justify-between text-xs text-gray-400 mb-1">
                        <span>分析中...</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <div className="w-full bg-[#252540] rounded-full h-1.5">
                        <div
                          className="bg-[#6c63ff] h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    {/* Streaming text */}
                    <div className="bg-[#252540] rounded-lg p-3 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed min-h-[80px]">
                      {displayText || '正在连接...'}
                      <span className="inline-block w-1.5 h-3 bg-[#6c63ff] ml-0.5 animate-pulse" />
                    </div>
                  </div>
                ) : session.analysis ? (
                  <div>
                    <div className="bg-[#252540] rounded-lg p-3 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">
                      {session.analysis.result}
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {formatDate(session.analysis.timestamp)}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAnalyze(session)}
                    className="px-4 py-2 bg-[#6c63ff] hover:bg-[#5a52e0] rounded-lg text-white text-sm font-medium transition-colors"
                  >
                    AI 分析
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
