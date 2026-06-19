import { useEffect, useRef } from 'react';
import { useBreathTimer } from '../hooks/useBreathTimer';
import BreathCircle from '../components/BreathCircle';

export default function TimerPage({ onSaveSession }) {
  const {
    isRunning,
    phase,
    currentRound,
    currentPhaseDuration,
    totalDuration,
    rounds,
    start,
    switchPhase,
    stop
  } = useBreathTimer();

  const wasRunningRef = useRef(false);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Only fire when isRunning transitions from true → false
  useEffect(() => {
    if (wasRunningRef.current && !isRunning && rounds.length > 0) {
      const session = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        duration: totalDuration,
        rounds: rounds
      };
      if (onSaveSession) onSaveSession(session);
    }
    wasRunningRef.current = isRunning;
  }, [isRunning]);

  return (
    <div className="flex flex-col items-center h-screen px-4 pb-16 overflow-y-auto">
      {/* Title */}
      <h1 className="text-2xl font-bold mt-6 mb-4 text-[#e0e0f0] shrink-0">
        呼吸秒表
      </h1>

      {/* Breath Circle */}
      <div className="shrink-0">
        <BreathCircle 
          phase={phase} 
          duration={currentPhaseDuration}
          isRunning={isRunning}
        />
      </div>

      {/* Stats */}
      <div className="flex gap-8 text-center mt-6 shrink-0">
        <div>
          <div className="text-2xl font-bold text-[#6c63ff]">{currentRound}</div>
          <div className="text-sm text-[#8888aa]">当前轮次</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-[#00d2ff]">{formatTime(totalDuration)}</div>
          <div className="text-sm text-[#8888aa]">总时长</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-4 mt-6 shrink-0">
        {!isRunning ? (
          <button
            type="button"
            onClick={start}
            className="px-8 py-4 bg-[#6c63ff] text-white rounded-full text-lg font-medium hover:bg-[#5a52e0] transition-all shadow-lg shadow-[#6c63ff40]"
          >
            开始
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={switchPhase}
              className="px-8 py-4 bg-[#00d2ff] text-white rounded-full text-lg font-medium hover:bg-[#00b8e0] transition-all shadow-lg shadow-[#00d2ff40]"
            >
              {phase === 'inhale' ? '切换呼气' : '下一轮'}
            </button>
            <button
              type="button"
              onClick={stop}
              className="px-8 py-4 bg-[#f87171] text-white rounded-full text-lg font-medium hover:bg-[#e05555] transition-all shadow-lg shadow-[#f8717140]"
            >
              结束
            </button>
          </>
        )}
      </div>

      {/* Round history */}
      {rounds.length > 0 && (
        <div className="w-full max-w-md mt-6 shrink-0">
          <h3 className="text-sm font-medium text-[#e0e0f0] mb-2 text-center">本轮记录</h3>
          <div className="bg-[#1a1a2e] rounded-lg p-3 space-y-1">
            {rounds.map((round, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-[#8888aa]">第 {round.round} 轮</span>
                <div className="flex gap-4">
                  <span className="text-[#6c63ff]">吸 {round.inhale?.toFixed(1)}s</span>
                  <span className="text-[#00d2ff]">呼 {round.exhale?.toFixed(1) || '-'}s</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
