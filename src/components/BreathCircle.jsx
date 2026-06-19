import { useEffect, useState } from 'react';

export default function BreathCircle({ phase, duration, isRunning }) {
  const [glowScale, setGlowScale] = useState(1);

  useEffect(() => {
    if (!isRunning) {
      setGlowScale(1);
      return;
    }

    // Only the glow scales, not the circle itself
    if (phase === 'inhale') {
      const progress = Math.min(duration / 4, 1);
      setGlowScale(1 + progress * 0.6); // max 1.6x
    } else {
      const progress = Math.min(duration / 6, 1);
      setGlowScale(1.6 - progress * 0.6); // back to 1.0x
    }
  }, [phase, duration, isRunning]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins > 0 
      ? `${mins}:${secs.toString().padStart(2, '0')}`
      : `${secs}`;
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      {/* Breathing Circle */}
      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Outer glow - this is what scales */}
        <div 
          className="absolute inset-0 rounded-full blur-2xl transition-transform duration-300 ease-in-out"
          style={{
            transform: `scale(${glowScale})`,
            opacity: isRunning ? 0.3 : 0.1,
            background: phase === 'inhale' 
              ? 'radial-gradient(circle, #6c63ff 0%, transparent 70%)'
              : 'radial-gradient(circle, #00d2ff 0%, transparent 70%)'
          }}
        />
        
        {/* Main circle - fixed size, no scaling */}
        <div 
          className="relative w-full h-full rounded-full border-4 flex items-center justify-center transition-colors duration-300"
          style={{
            borderColor: phase === 'inhale' ? '#6c63ff' : '#00d2ff',
            boxShadow: `0 0 30px ${phase === 'inhale' ? '#6c63ff30' : '#00d2ff30'}`
          }}
        >
          {/* Inner content */}
          <div className="text-center">
            <div 
              className="text-4xl font-light mb-1 transition-colors duration-300"
              style={{ color: phase === 'inhale' ? '#6c63ff' : '#00d2ff' }}
            >
              {isRunning ? formatTime(duration) : '0'}
            </div>
            <div className="text-sm text-gray-400">
              {isRunning 
                ? (phase === 'inhale' ? '吸气...' : '呼气...')
                : '准备开始'
              }
            </div>
          </div>
        </div>
      </div>

      {/* Phase indicator */}
      <div className="flex gap-4 text-sm">
        <div 
          className="px-4 py-2 rounded-full transition-all"
          style={{
            background: phase === 'inhale' ? '#6c63ff20' : 'transparent',
            border: `2px solid ${phase === 'inhale' ? '#6c63ff' : '#2d2d4a'}`,
            color: phase === 'inhale' ? '#6c63ff' : '#8888aa'
          }}
        >
          吸气
        </div>
        <div 
          className="px-4 py-2 rounded-full transition-all"
          style={{
            background: phase === 'exhale' ? '#00d2ff20' : 'transparent',
            border: `2px solid ${phase === 'exhale' ? '#00d2ff' : '#2d2d4a'}`,
            color: phase === 'exhale' ? '#00d2ff' : '#8888aa'
          }}
        >
          呼气
        </div>
      </div>
    </div>
  );
}
