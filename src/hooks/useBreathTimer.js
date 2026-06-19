import { useState, useRef, useCallback } from 'react';

export function useBreathTimer() {
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState('inhale');
  const [currentRound, setCurrentRound] = useState(1);
  const [currentPhaseDuration, setCurrentPhaseDuration] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [rounds, setRounds] = useState([]);

  const startTimeRef = useRef(null);
  const phaseStartTimeRef = useRef(null);
  const intervalRef = useRef(null);

  const start = useCallback(() => {
    setIsRunning(true);
    setPhase('inhale');
    setCurrentRound(1);
    setRounds([]);
    setTotalDuration(0);
    setCurrentPhaseDuration(0);

    const now = Date.now();
    startTimeRef.current = now;
    phaseStartTimeRef.current = now;

    intervalRef.current = setInterval(() => {
      const now = Date.now();
      setTotalDuration((now - startTimeRef.current) / 1000);
      setCurrentPhaseDuration((now - phaseStartTimeRef.current) / 1000);
    }, 100);
  }, []);

  const switchPhase = useCallback(() => {
    const now = Date.now();
    const duration = (now - phaseStartTimeRef.current) / 1000;

    if (phase === 'inhale') {
      setRounds(prev => [...prev, { round: currentRound, inhale: duration, exhale: null }]);
      setPhase('exhale');
    } else {
      setRounds(prev => {
        const updated = [...prev];
        if (updated.length > 0) {
          updated[updated.length - 1].exhale = duration;
        }
        return updated;
      });
      setPhase('inhale');
      setCurrentRound(prev => prev + 1);
    }

    phaseStartTimeRef.current = now;
    setCurrentPhaseDuration(0);
  }, [phase, currentRound]);

  const stop = useCallback(() => {
    if (!isRunning) return null;

    clearInterval(intervalRef.current);
    setIsRunning(false);

    const now = Date.now();
    const finalDuration = (now - phaseStartTimeRef.current) / 1000;

    let finalRounds = [...rounds];
    if (phase === 'inhale') {
      finalRounds.push({ round: currentRound, inhale: finalDuration, exhale: null });
    } else {
      if (finalRounds.length > 0) {
        finalRounds[finalRounds.length - 1].exhale = finalDuration;
      }
    }

    setRounds(finalRounds);

    const session = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      duration: (now - startTimeRef.current) / 1000,
      rounds: finalRounds
    };

    setPhase('inhale');
    setCurrentRound(1);
    setTotalDuration(0);
    setCurrentPhaseDuration(0);
    phaseStartTimeRef.current = null;
    startTimeRef.current = null;

    return session;
  }, [isRunning, phase, currentRound, rounds]);

  const reset = useCallback(() => {
    clearInterval(intervalRef.current);
    setIsRunning(false);
    setPhase('inhale');
    setCurrentRound(1);
    setTotalDuration(0);
    setCurrentPhaseDuration(0);
    setRounds([]);
    phaseStartTimeRef.current = null;
    startTimeRef.current = null;
  }, []);

  return {
    isRunning,
    phase,
    currentRound,
    currentPhaseDuration,
    totalDuration,
    rounds,
    start,
    switchPhase,
    stop,
    reset
  };
}
