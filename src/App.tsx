import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CampusTrackBar } from './components/CampusTrackBar';
import { ChaseCanvas } from './components/ChaseCanvas';
import { TypingConsole } from './components/TypingConsole';
import {
  DIFFICULTY_CONFIGS,
  INITIAL_GUARD_GAP_METERS,
  INTRO_DURATION_SECONDS,
  PASSAGES,
} from './game/constants';
import { soundEngine } from './game/sound';
import {
  Difficulty,
  GameState,
  GameStats,
  PassageLanguage,
} from './game/types';

const createInitialStats = (
  initialGuardGapMeters = INITIAL_GUARD_GAP_METERS
): GameStats => ({
  elapsedSeconds: 0,
  playerDistance: 0,
  guardDistance: -initialGuardGapMeters,
  playerSpeed: 0,
  guardSpeed: 0,
  wpm: 0,
  peakWpm: 0,
  accuracy: 100,
  totalKeystrokes: 0,
  correctKeystrokes: 0,
  combo: 0,
  maxCombo: 0,
  passagesCleared: 0,
  closestGap: initialGuardGapMeters,
});

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MAIN_MENU');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [language, setLanguage] = useState<PassageLanguage>('en');
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapPreviewMode, setMapPreviewMode] = useState(false);
  const [previewMeter, setPreviewMeter] = useState(0);

  const [stats, setStats] = useState<GameStats>(createInitialStats);
  const [introProgress, setIntroProgress] = useState(0);
  const [countdownValue, setCountdownValue] = useState(3);
  const [passageIndex, setPassageIndex] = useState(0);
  const [typedIndex, setTypedIndex] = useState(0);
  const [lastKeyPulse, setLastKeyPulse] = useState(0);
  const [errorPulse, setErrorPulse] = useState(0);
  const [boostNotice, setBoostNotice] = useState(false);

  const simRef = useRef({
    stats: createInitialStats(),
    introElapsed: 0,
    sprayPlayed: false,
    lastProximityBeepAt: 0,
    recentKeyTimestamps: [] as number[],
  });

  const activeConfig = DIFFICULTY_CONFIGS[difficulty];
  const trackLength = activeConfig.trackLength;
  const passages = PASSAGES[language];
  const currentPassage = passages[passageIndex % passages.length];
  const paragraphNumber = (passageIndex % passages.length) + 1;

  const resetRunState = useCallback(() => {
    const initial = createInitialStats(
      DIFFICULTY_CONFIGS[difficulty].initialGuardGapMeters
    );
    simRef.current = {
      stats: initial,
      introElapsed: 0,
      sprayPlayed: false,
      lastProximityBeepAt: 0,
      recentKeyTimestamps: [],
    };
    setStats(initial);
    setIntroProgress(0);
    setCountdownValue(3);
    setPassageIndex(0);
    setTypedIndex(0);
    setLastKeyPulse(0);
    setErrorPulse(0);
    setBoostNotice(false);
  }, [difficulty]);

  const startEscape = useCallback(() => {
    resetRunState();
    setGameState('INTRO_GRAFFITI');
  }, [resetRunState]);

  const skipIntro = useCallback(() => {
    const cfg = DIFFICULTY_CONFIGS[difficulty];
    simRef.current.stats.guardDistance = -cfg.initialGuardGapMeters;
    simRef.current.stats.guardSpeed = cfg.guardBaseSpeed;
    setIntroProgress(1);
    setStats({ ...simRef.current.stats });
    setGameState('COUNTDOWN');
  }, [difficulty]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is restricted by embed environment
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!mapPreviewMode) return;
    const onPreviewScroll = (event: WheelEvent) => {
      event.preventDefault();
      setPreviewMeter((current) =>
        Math.max(0, Math.min(trackLength, current + ((event.deltaY || event.deltaX) * 0.025)))
      );
    };
    const onPreviewKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMapPreviewMode(false);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setPreviewMeter((current) =>
          Math.max(0, Math.min(trackLength, current + (event.key === 'ArrowLeft' ? -8 : 8)))
        );
      }
    };
    window.addEventListener('wheel', onPreviewScroll, { passive: false });
    window.addEventListener('keydown', onPreviewKey);
    return () => {
      window.removeEventListener('wheel', onPreviewScroll);
      window.removeEventListener('keydown', onPreviewKey);
    };
  }, [mapPreviewMode, trackLength]);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          e.preventDefault();
          togglePause();
        } else if (gameState === 'LEVEL_SELECT') {
          e.preventDefault();
          setGameState('MAIN_MENU');
        }
      } else if (e.key === 'Enter') {
        if (gameState === 'MAIN_MENU') {
          e.preventDefault();
          setGameState('LEVEL_SELECT');
        } else if (gameState === 'LEVEL_SELECT') {
          e.preventDefault();
          startEscape();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, startEscape, togglePause]);

  useEffect(() => {
    if (gameState !== 'COUNTDOWN') return;

    setCountdownValue(3);
    const timers = [
      window.setTimeout(() => setCountdownValue(2), 1000),
      window.setTimeout(() => setCountdownValue(1), 2000),
      window.setTimeout(() => {
        setCountdownValue(0);
        soundEngine.playWhistle();
      }, 3000),
      window.setTimeout(() => setGameState('PLAYING'), 3700),
    ];

    return () => timers.forEach(window.clearTimeout);
  }, [gameState]);

  // Main 60fps simulation loop
  useEffect(() => {
    if (gameState !== 'INTRO_GRAFFITI' && gameState !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;
      const cfg = DIFFICULTY_CONFIGS[difficulty];

      if (gameState === 'INTRO_GRAFFITI') {
        sim.introElapsed += dt;
        const progress = Math.min(1, sim.introElapsed / INTRO_DURATION_SECONDS);
        setIntroProgress(progress);

        if (!sim.sprayPlayed && progress >= 0.08) {
          sim.sprayPlayed = true;
          soundEngine.playSpray();
        }

        if (progress > 0.35) {
          const walkRatio = (progress - 0.35) / 0.65;
          sim.stats.guardDistance =
            -cfg.initialGuardGapMeters - 6 + walkRatio * 6;
        } else {
          sim.stats.guardDistance = -cfg.initialGuardGapMeters - 6;
        }

        setStats({ ...sim.stats });

        if (progress >= 1) {
          sim.stats.guardDistance = -cfg.initialGuardGapMeters;
          sim.stats.guardSpeed = cfg.guardBaseSpeed;
          setStats({ ...sim.stats });
          setGameState('COUNTDOWN');
          return;
        }

        rafId = requestAnimationFrame(tick);
        return;
      }

      sim.stats.elapsedSeconds += dt;

      const cutoff = now - 4000;
      sim.recentKeyTimestamps = sim.recentKeyTimestamps.filter((t) => t >= cutoff);

      const recentCharsPerSec = sim.recentKeyTimestamps.length / 4;
      const rollingWpm = Math.round((recentCharsPerSec * 60) / 5);
      const overallWpm =
        sim.stats.elapsedSeconds > 1.5
          ? Math.round(
              (sim.stats.correctKeystrokes / 5) / (sim.stats.elapsedSeconds / 60)
            )
          : rollingWpm;

      const currentWpm =
        sim.recentKeyTimestamps.length > 0
          ? Math.round(rollingWpm * 0.7 + overallWpm * 0.3)
          : Math.max(0, Math.round(sim.stats.playerSpeed * 7.2));

      sim.stats.wpm = currentWpm;
      if (currentWpm > sim.stats.peakWpm) {
        sim.stats.peakWpm = currentWpm;
      }

      const targetSpeed = Math.min(11.5, recentCharsPerSec * 1.65);

      if (sim.stats.playerSpeed < targetSpeed) {
        sim.stats.playerSpeed +=
          (targetSpeed - sim.stats.playerSpeed) * Math.min(1, dt * 6);
      } else {
        sim.stats.playerSpeed *= Math.exp(-1.75 * dt);
        if (sim.stats.playerSpeed < 0.05) sim.stats.playerSpeed = 0;
      }

      sim.stats.guardSpeed = Math.min(
        cfg.guardMaxSpeed,
        cfg.guardBaseSpeed + cfg.guardAccel * sim.stats.elapsedSeconds
      );

      sim.stats.playerDistance += sim.stats.playerSpeed * dt;
      sim.stats.guardDistance += sim.stats.guardSpeed * dt;

      const gap = sim.stats.playerDistance - sim.stats.guardDistance;
      if (gap < sim.stats.closestGap) {
        sim.stats.closestGap = Math.max(0, gap);
      }

      if (gap > 0 && gap < 8 && now - sim.lastProximityBeepAt > 900) {
        sim.lastProximityBeepAt = now;
        soundEngine.playProximityBeep();
      }

      if (sim.stats.playerDistance >= cfg.trackLength) {
        sim.stats.playerDistance = cfg.trackLength;
        setStats({ ...sim.stats });
        soundEngine.playWin();
        setGameState('VICTORY');
        return;
      }

      if (sim.stats.guardDistance >= sim.stats.playerDistance) {
        sim.stats.guardDistance = sim.stats.playerDistance;
        setStats({ ...sim.stats });
        soundEngine.playCaught();
        setGameState('GAME_OVER');
        return;
      }

      setStats({ ...sim.stats });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [difficulty, gameState]);

  const handleValidChar = useCallback(
    (count: number) => {
      if (gameState !== 'PLAYING') return;
      const now = performance.now();
      const sim = simRef.current;

      for (let i = 0; i < count; i++) {
        sim.recentKeyTimestamps.push(now);
      }
      sim.stats.correctKeystrokes += count;
      sim.stats.totalKeystrokes += count;
      sim.stats.combo += count;
      if (sim.stats.combo > sim.stats.maxCombo) {
        sim.stats.maxCombo = sim.stats.combo;
      }
      sim.stats.accuracy = Math.round(
        (sim.stats.correctKeystrokes / sim.stats.totalKeystrokes) * 100
      );

      sim.stats.playerSpeed = Math.min(11.8, sim.stats.playerSpeed + 0.48 * count);

      soundEngine.playKeyClick(sim.stats.combo);
      setLastKeyPulse(now);

      setTypedIndex((prev) => {
        const next = prev + count;
        if (next >= currentPassage.length) {
          sim.stats.passagesCleared += 1;
          sim.stats.playerSpeed = Math.min(12.2, sim.stats.playerSpeed + 1.9);
          soundEngine.playPassageClear();
          setBoostNotice(true);
          window.setTimeout(() => setBoostNotice(false), 1200);
          setPassageIndex((idx) => idx + 1);
          return 0;
        }
        return next;
      });
    },
    [currentPassage.length, gameState]
  );

  const handleTypo = useCallback(() => {
    if (gameState !== 'PLAYING') return;
    const now = performance.now();
    const sim = simRef.current;

    sim.stats.totalKeystrokes += 1;
    sim.stats.combo = 0;
    sim.stats.accuracy =
      sim.stats.totalKeystrokes > 0
        ? Math.round(
            (sim.stats.correctKeystrokes / sim.stats.totalKeystrokes) * 100
          )
        : 100;
    sim.stats.playerSpeed = Math.max(0, sim.stats.playerSpeed * 0.85);

    soundEngine.playError();
    setErrorPulse(now);
  }, [gameState]);

  const gapMeters = Math.max(0, stats.playerDistance - stats.guardDistance);
  const isGameScreen =
    gameState === 'INTRO_GRAFFITI' ||
    gameState === 'COUNTDOWN' ||
    gameState === 'PLAYING' ||
    gameState === 'PAUSED' ||
    gameState === 'VICTORY' ||
    gameState === 'GAME_OVER';

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-100 text-slate-900">
      {/* Full-bleed 100vw x 100vh 2D Game Stage */}
      <div className="absolute inset-0">
        <ChaseCanvas
          gameState={gameState}
          trackLength={trackLength}
          playerDistance={stats.playerDistance}
          guardDistance={stats.guardDistance}
          playerSpeed={stats.playerSpeed}
          guardSpeed={stats.guardSpeed}
          introProgress={introProgress}
          lastKeyPulse={lastKeyPulse}
          errorPulse={errorPulse}
          previewMode={mapPreviewMode}
          previewMeter={previewMeter}
        />
      </div>

      {mapPreviewMode && (
        <>
          <div className="absolute left-1/2 top-3 z-50 -translate-x-1/2 rounded-lg border border-slate-400/70 bg-white/95 px-4 py-2 text-xs font-bold text-slate-900 shadow-md backdrop-blur-md">
            Map Preview · {previewMeter.toFixed(0)}m / {trackLength}m
          </div>
          <button
            type="button"
            onClick={() => setMapPreviewMode(false)}
            className="absolute right-3 bottom-3 z-50 rounded-lg border border-slate-400/70 bg-white/95 px-3 py-2 text-xs font-bold text-slate-900 shadow-md backdrop-blur-md"
          >
            Exit Preview
          </button>
        </>
      )}

      {/* ================================================================== */}
      {/* SCREEN 1: MAIN MENU SCREEN                                         */}
      {/* ================================================================== */}
      {gameState === 'MAIN_MENU' && !mapPreviewMode && (
        <div className="relative z-20 h-full w-full flex flex-col justify-between p-6 sm:p-10">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-mono-typing text-slate-900 tracking-wide">
              YADANABON CAMPUS · 2D TYPING ESCAPE
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPreviewMeter(0);
                  setMapPreviewMode(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400/70 bg-white/85 text-xs font-medium text-slate-800 shadow-sm hover:bg-white hover:border-slate-500 transition-colors whitespace-nowrap"
              >
                Map Preview
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400/70 bg-white/85 text-xs font-medium text-slate-800 shadow-sm hover:bg-white hover:border-slate-500 transition-colors whitespace-nowrap"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Muted' : 'Sound'}</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400/70 bg-white/85 text-xs font-medium text-slate-800 shadow-sm hover:bg-white hover:border-slate-500 transition-colors whitespace-nowrap"
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                </span>
              </button>
            </div>
          </div>

          {/* Center Hero Menu */}
          <div className="max-w-xl my-auto">
            <p className="text-sm font-medium text-brick-800 mb-2">
              ရတနာပုံကျောင်း ရှေ့ပြေးစာရိုက်ပြေးဂိမ်း
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 text-balance leading-tight">
              Yadanabon Graffiti Escape
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-800 leading-relaxed max-w-lg">
              ကျောင်းဝင်ပေါက်နံရံမှာ Graffiti ဆွဲနေတုန်း နောက်က အပြာရောင်ယူနီဖောင်းဝတ်
              လုံခြုံရေး ရောက်လာပြီ။ စာသားတွေကို မြန်မြန်ရိုက်ပြီး ကျောင်းအထွက်ပေါက်ဆီ
              အရောက်ပြေးပါ။
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setGameState('LEVEL_SELECT')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-brick-500 hover:bg-brick-400 text-white font-bold text-base transition-colors whitespace-nowrap shadow-lg shadow-brick-950/50"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Game · ကစားမည်</span>
              </button>
            </div>
          </div>

          {/* Bottom quiet game instructions */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-900 font-medium border-t border-slate-700/30 pt-4 max-w-2xl">
            <span>01. Type continuously to sprint forward</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>02. Guard starts slow and accelerates over time</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>03. Reach the exit gate before being caught</span>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SCREEN 2: LEVEL & LANGUAGE SELECTION SCREEN                        */}
      {/* ================================================================== */}
      {gameState === 'LEVEL_SELECT' && !mapPreviewMode && (
        <div className="relative z-20 h-full w-full flex flex-col justify-between p-6 sm:p-10 overflow-y-auto bg-white/35 backdrop-blur-[2px]">
          {/* Top navigation */}
          <div className="flex items-center justify-between gap-4 w-full">
            <button
              type="button"
              onClick={() => setGameState('MAIN_MENU')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-400/70 bg-white/90 text-xs sm:text-sm font-medium text-slate-800 shadow-sm hover:bg-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Main Menu</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400/70 bg-white/90 text-xs font-medium text-slate-800 shadow-sm hover:bg-white transition-colors whitespace-nowrap"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Muted' : 'Sound'}</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-400/70 bg-white/90 text-xs font-medium text-slate-800 shadow-sm hover:bg-white transition-colors whitespace-nowrap"
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Center Selection Grid */}
          <div className="max-w-2xl w-full mr-auto my-auto py-5 flex flex-col gap-5">
            <div>
              <p className="text-xs font-medium text-brick-800 mb-1">
                Mission Setup · အဆင့်နှင့် ဘာသာစကား ရွေးချယ်ပါ
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                Select Level &amp; Typing Language
              </h2>
            </div>

            {/* Level Selection */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-3">
                01. Choose Chase Level
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['beginner', 'easy', 'normal', 'hard'] as Difficulty[]).map((d) => {
                  const cfg = DIFFICULTY_CONFIGS[d];
                  const selected = difficulty === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`text-left rounded-xl border p-4 transition-colors ${
                        selected
                          ? 'border-brick-500 bg-white/95 shadow-md'
                          : 'border-slate-300/80 bg-white/80 hover:border-slate-500 hover:bg-white/95'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-slate-950">
                          {cfg.label}
                        </span>
                        <span className="font-mono-typing text-xs text-brick-800">
                          {cfg.trackLength}m
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-700">{cfg.labelMy}</p>
                      <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                        {cfg.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language Selection */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-3">
                02. Choose Typing Language
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('en');
                    setTypedIndex(0);
                    setPassageIndex(0);
                  }}
                  className={`text-left rounded-xl border p-4 transition-colors ${
                    language === 'en'
                      ? 'border-brick-500 bg-white/95 shadow-md'
                      : 'border-slate-300/80 bg-white/80 hover:border-slate-500 hover:bg-white/95'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-slate-950">
                      English Passages
                    </span>
                    <span className="text-xs font-mono-typing text-slate-600">
                      QWERTY · Fast
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-mono-typing text-slate-600 truncate">
                    {PASSAGES.en[0]}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLanguage('my');
                    setTypedIndex(0);
                    setPassageIndex(0);
                  }}
                  className={`text-left rounded-xl border p-4 transition-colors ${
                    language === 'my'
                      ? 'border-brick-500 bg-white/95 shadow-md'
                      : 'border-slate-300/80 bg-white/80 hover:border-slate-500 hover:bg-white/95'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-slate-950">
                      မြန်မာစာပိုဒ်များ (Myanmar)
                    </span>
                    <span className="text-xs font-mono-typing text-slate-600">
                      Unicode IME
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-mono-typing text-slate-600 truncate">
                    {PASSAGES.my[0]}
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom launch bar */}
          <div className="max-w-2xl w-full mr-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-400/50 pt-4">
            <div className="text-xs text-slate-700">
              Selected:{' '}
              <strong className="text-slate-950">{activeConfig.label}</strong>
              <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
              <strong className="text-slate-950">
                {language === 'en' ? 'English' : 'မြန်မာစာ'}
              </strong>
            </div>

            <button
              type="button"
              onClick={startEscape}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brick-500 hover:bg-brick-400 text-white font-bold text-sm transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Escape · စတင်ပြေးမည်</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SCREEN 3: FULL-SCREEN GAME SCREEN                                  */}
      {/* ================================================================== */}
      {isGameScreen && (
        <>
          {/* Top Floating HUD Bar */}
          <div className="absolute top-3 inset-x-3 sm:inset-x-6 z-20 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <CampusTrackBar
                trackLength={trackLength}
                playerDistance={stats.playerDistance}
                guardDistance={stats.guardDistance}
                playerSpeed={stats.playerSpeed}
                guardSpeed={stats.guardSpeed}
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                className="p-2.5 rounded-lg border border-slate-400/70 bg-white/90 backdrop-blur-md text-slate-800 shadow-sm hover:bg-white transition-colors"
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2.5 rounded-lg border border-slate-400/70 bg-white/90 backdrop-blur-md text-slate-800 shadow-sm hover:bg-white transition-colors"
                aria-label="Toggle fullscreen"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="p-2.5 rounded-lg border border-slate-400/70 bg-white/90 backdrop-blur-md text-slate-800 shadow-sm hover:bg-white transition-colors"
                  aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                  title={gameState === 'PAUSED' ? 'Resume' : 'Pause (Esc)'}
                >
                  {gameState === 'PAUSED' ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={startEscape}
                className="p-2.5 rounded-lg border border-slate-400/70 bg-white/90 backdrop-blur-md text-slate-800 shadow-sm hover:bg-white transition-colors"
                aria-label="Restart level"
                title="Restart"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Typing prompt and telemetry stay anchored to the player and screen edge */}
          {(gameState === 'PLAYING' ||
            gameState === 'INTRO_GRAFFITI' ||
            gameState === 'COUNTDOWN') && (
            <div className="absolute inset-0 z-10 pointer-events-none">
              <TypingConsole
                gameState={gameState}
                passage={currentPassage}
                paragraphNumber={paragraphNumber}
                totalParagraphs={passages.length}
                typedIndex={typedIndex}
                wpm={stats.wpm}
                accuracy={stats.accuracy}
                combo={stats.combo}
                passagesCleared={stats.passagesCleared}
                language={language}
                errorPulse={errorPulse}
                onValidChar={handleValidChar}
                onTypo={handleTypo}
              />
            </div>
          )}

          {gameState === 'COUNTDOWN' && (
            <div
              className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none"
              role="status"
              aria-live="assertive"
            >
              <p className="mb-2 rounded-full border border-white/90 bg-white/95 px-4 py-4 text-sm font-semibold leading-[2.8] text-slate-900 shadow-lg backdrop-blur-sm">
                {countdownValue === 0 ? 'အခု စရိုက်ပါ!' : 'ရိုက်ဖို့ အသင့်ပြင်ပါ'}
              </p>
              <span
                key={countdownValue}
                className="animate-countdown-pop py-4 font-mono-typing text-8xl font-black leading-[1.7] text-brick-800 drop-shadow-[0_4px_10px_rgba(255,255,255,0.95)] sm:text-9xl"
              >
                {countdownValue === 0 ? 'စပါ!' : ['၀', '၁', '၂', '၃'][countdownValue]}
              </span>
            </div>
          )}

          {/* Paragraph cleared transient boost banner */}
          {boostNotice && gameState === 'PLAYING' && (
            <div className="absolute top-[198px] left-1/2 -translate-x-1/2 z-10 px-3.5 py-1 rounded-md bg-white/95 border border-brick-500/50 text-brick-800 text-xs font-semibold shadow-md pointer-events-none">
              Paragraph Cleared · Speed Boost
            </div>
          )}

          {/* Intro sequence caption + Skip button */}
          {gameState === 'INTRO_GRAFFITI' && (
            <div className="absolute inset-x-4 sm:inset-x-8 top-[98px] z-10 flex items-center justify-between gap-4">
              <div className="typing-ground-text text-xs sm:text-sm text-slate-950">
                {introProgress < 0.55
                  ? 'ရတနာပုံကျောင်းဝင်ပေါက်မှာ Graffiti ဆွဲနေတုန်း...'
                  : 'လုံခြုံရေး ဝီစီမှုတ်ပြီး လိုက်လာပြီ! ပြေးဖို့ အသင့်ပြင်ပါ!'}
              </div>
              <button
                type="button"
                onClick={skipIntro}
                className="px-4 py-2.5 rounded-lg bg-white/95 border border-slate-400 text-xs font-medium text-slate-900 shadow-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                Skip Intro
              </button>
            </div>
          )}

          {/* PAUSED SCREEN */}
          {gameState === 'PAUSED' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-white/95 via-white/75 to-transparent px-4 pb-4 pt-12 sm:px-8 sm:pb-6">
              <div className="pointer-events-auto mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div>
                  <p className="text-xs font-semibold text-brick-800">
                    GAME PAUSED · {activeConfig.label}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-950 sm:text-2xl">
                    ဂိမ်းကို ခေတ္တရပ်ထားသည်
                  </h2>
                  <p className="mt-1 text-xs text-slate-700 sm:text-sm">
                    {Math.floor(stats.playerDistance)}m / {trackLength}m · Gap:{' '}
                    {gapMeters.toFixed(1)}m · {stats.wpm} WPM · {stats.accuracy}% accuracy
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="rounded-lg bg-brick-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brick-400"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={startEscape}
                    className="rounded-lg border border-slate-400 bg-white/90 px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-white"
                  >
                    Restart Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('LEVEL_SELECT');
                    }}
                    className="rounded-lg border border-slate-400 bg-white/90 px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-white"
                  >
                    Level &amp; Language
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('MAIN_MENU');
                    }}
                    className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'VICTORY' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-white/95 via-white/75 to-transparent px-4 pb-4 pt-12 sm:px-8 sm:pb-6">
              <div className="pointer-events-auto mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div>
                  <p className="text-xs font-semibold text-brick-800">
                    {activeConfig.label} Cleared · Escaped!
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-950 sm:text-2xl">
                    ကျောင်းအထွက်ပေါက်သို့ လွတ်မြောက်သွားပါပြီ!
                  </h2>
                  <p className="mt-1 text-xs text-slate-700 sm:text-sm">
                    {stats.elapsedSeconds.toFixed(1)}s · {stats.wpm} WPM · {stats.accuracy}% accuracy
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('MAIN_MENU');
                    }}
                    className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
                  >
                    Main Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('LEVEL_SELECT');
                    }}
                    className="rounded-lg border border-slate-400 bg-white/90 px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-white"
                  >
                    Change Level
                  </button>
                  <button
                    type="button"
                    onClick={startEscape}
                    className="rounded-lg bg-brick-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brick-400"
                  >
                    Play Again
                  </button>
                </div>
              </div>
            </div>
          )}

          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-sky-950/20 p-3 backdrop-blur-[3px] sm:p-6">
              <div className="my-auto w-full max-w-3xl rounded-2xl border border-white/90 bg-white/95 p-4 shadow-2xl shadow-slate-900/20 sm:p-7">
                <p className="text-xs font-semibold uppercase tracking-wide text-brick-800">
                  {activeConfig.label} · Game Over
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-950 sm:text-2xl">
                  ပါမောက္ခချုပ်ရုံးခန်းမှာ တောင်းပန်နေရပါပြီ
                </h2>

                <div className="mt-4 overflow-hidden rounded-xl border border-amber-100/15 bg-[#d8c9ac] shadow-inner">
                  <svg
                    viewBox="0 0 800 320"
                    className="block h-auto max-h-[42vh] min-h-44 w-full"
                    role="img"
                    aria-label="ကျောင်းသားက မိဘနှစ်ပါးနှင့်အတူ ပါမောက္ခချုပ်ကို တောင်းပန်နေသည်"
                  >
                    <defs>
                      <linearGradient id="office-wall" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#e7d8bd" />
                        <stop offset="1" stopColor="#c5ae8d" />
                      </linearGradient>
                      <linearGradient id="office-window" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#527b91" />
                        <stop offset="1" stopColor="#b5c8ae" />
                      </linearGradient>
                    </defs>
                    <rect width="800" height="270" fill="url(#office-wall)" />
                    <rect y="270" width="800" height="50" fill="#80644a" />
                    <path d="M0 276H800M100 278V320M300 278V320M520 278V320M720 278V320" stroke="#674e3b" strokeWidth="3" opacity=".55" />

                    <rect x="28" y="34" width="184" height="132" rx="4" fill="#563f32" />
                    <rect x="36" y="42" width="168" height="116" fill="url(#office-window)" />
                    <circle cx="174" cy="69" r="13" fill="#fff0bd" />
                    <path d="M36 129 82 90l33 30 33-38 56 48v28H36Z" fill="#647b65" />
                    <path d="M120 42v116M36 100h168" stroke="#725744" strokeWidth="7" />

                    <rect x="527" y="20" width="252" height="58" rx="7" fill="#63442f" stroke="#d7bb7f" strokeWidth="3" />
                    <text x="653" y="46" textAnchor="middle" fill="#fff1cd" fontSize="18" fontFamily="Noto Sans Myanmar, sans-serif">
                      ပါမောက္ခချုပ်ရုံးခန်း
                    </text>
                    <text x="653" y="66" textAnchor="middle" fill="#e2c99a" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                      PRINCIPAL&apos;S OFFICE
                    </text>

                    <g className="game-over-parent-nod">
                      <path d="M180 257v-36q0-24 24-24h70q24 0 24 24v36" fill="#765e51" />
                      <path d="M190 238h98v18h-98Z" fill="#4a3b33" />
                      <path d="M211 252v17m57-17v17" stroke="#4a3b33" strokeWidth="7" />
                      <circle cx="221" cy="157" r="19" fill="#e8b995" />
                      <path d="M202 155q2-24 21-21 17 2 18 20l-8-7-22 2Z" fill="#302926" />
                      <path d="M196 184q25-14 50 0l11 54h-71Z" fill="#875c69" />
                      <path d="m199 194-18 29m57-29 17 22" fill="none" stroke="#875c69" strokeWidth="10" strokeLinecap="round" />
                    </g>
                    <g className="game-over-parent-nod" style={{ animationDelay: '-1.2s' }}>
                      <path d="M286 257v-36q0-24 24-24h66q24 0 24 24v36" fill="#765e51" />
                      <path d="M295 238h96v18h-96Z" fill="#4a3b33" />
                      <path d="M311 252v17m57-17v17" stroke="#4a3b33" strokeWidth="7" />
                      <circle cx="326" cy="157" r="19" fill="#f0c4a0" />
                      <path d="M307 155q2-23 20-21 20 1 19 24l-9-9-27 4Z" fill="#211e1d" />
                      <path d="M301 184q25-14 50 0l10 54h-70Z" fill="#55786c" />
                      <path d="m304 194-17 25m57-25 16 24" fill="none" stroke="#55786c" strokeWidth="10" strokeLinecap="round" />
                    </g>

                    <g className="game-over-principal-nod">
                      <circle cx="653" cy="137" r="20" fill="#e8ba98" />
                      <path d="M633 136q1-23 20-22 20 1 21 24l-8-7-8-13-6 10-17 8Z" fill="#30272f" />
                      <circle cx="672" cy="119" r="9" fill="#30272f" />
                      <path d="M634 139q-3 8 2 15" fill="none" stroke="#30272f" strokeWidth="5" strokeLinecap="round" />
                      <circle cx="636" cy="148" r="2" fill="#f3d48b" />
                      <path d="M618 170q34-17 69 0l13 42h-96Z" fill="#8B5AA8" />
                      <path d="m625 177-23 18m78-18 19 17" fill="none" stroke="#8B5AA8" strokeWidth="11" strokeLinecap="round" />
                      <path d="m645 158 8 10 8-10" fill="#E9D5F5" />
                      <path d="M653 168v23" stroke="#D8B4E8" strokeWidth="2" />
                    </g>

                    <rect x="500" y="199" width="272" height="18" rx="3" fill="#704629" />
                    <path d="M515 217h244v55H515Zm15 55h13v37h-13Zm202 0h13v37h-13Z" fill="#895a38" />
                    <rect x="582" y="225" width="104" height="29" rx="3" fill="#e1d1b3" />
                    <text x="634" y="244" textAnchor="middle" fill="#66503a" fontSize="9" fontFamily="Plus Jakarta Sans, sans-serif">
                      STUDENT AFFAIRS
                    </text>

                    <g transform="translate(407 270)">
                      <path d="M-8-14v8m16-8v8" stroke="#efc4a2" strokeWidth="6" strokeLinecap="round" />
                      <path d="M-15-57h30l6 48h-42Z" fill="#065f46" stroke="#10b981" strokeWidth="2" />
                      <path d="M-13-43h26M-12-29h24M-10-15h20M-7-55v39M2-55v42" stroke="#34d399" strokeWidth="1.5" opacity=".8" />
                      <path d="M-15-6h13m4 0h13" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
                      <path d="M-16-3h14m4 0h14" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" />
                      <g transform="translate(0 -57)">
                        <g className="game-over-bow">
                          <path d="M-15-45q15-9 30 0l4 42h-38Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                          <path d="m-11-42 14 28 9-5" fill="none" stroke="#b91c1c" strokeWidth="3" />
                          <path d="M-13-40q-10 14 3 22m23-22q10 14-3 22" fill="none" stroke="#f8fafc" strokeWidth="8" strokeLinecap="round" />
                          <path d="M-3-18q3-5 6 0l-3 4Z" fill="#efc4a2" />
                          <g transform="translate(0 -62)">
                            <g className="game-over-head-bow">
                              <circle cy="0" r="14" fill="#efc4a2" />
                              <path d="M-14-2q1-18 15-17 14 1 14 18l-9-7-20 5Z" fill="#171923" />
                              <path d="M-13-3q-3 8 1 14" fill="none" stroke="#171923" strokeWidth="4" strokeLinecap="round" />
                            </g>
                          </g>
                        </g>
                      </g>
                    </g>
                    <g className="game-over-speech">
                      <path d="M330 78h188a10 10 0 0 1 10 10v35a10 10 0 0 1-10 10h-83l-17 16-5-16h-83a10 10 0 0 1-10-10V88a10 10 0 0 1 10-10Z" fill="#fff8e6" stroke="#ab8d62" strokeWidth="2" />
                      <text x="424" y="108" textAnchor="middle" fill="#574331" fontSize="14" fontFamily="Noto Sans Myanmar, sans-serif">
                        တောင်းပန်ပါတယ် ဆရာမကြီး
                      </text>
                    </g>
                  </svg>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  မိဘနှစ်ပါးနဲ့အတူ ဆရာမကြီးကို တောင်းပန်ပြီး နောက်တစ်ခါ
                  မလုပ်တော့ကြောင်း ကတိပေးလိုက်ပါ။
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-300 py-3 text-center text-xs">
                  <div>
                    <span className="block text-slate-600">Distance</span>
                    <strong className="mt-1 block font-mono-typing text-slate-950">
                      {Math.floor(stats.playerDistance)}m / {trackLength}m
                    </strong>
                  </div>
                  <div>
                    <span className="block text-slate-600">Speed</span>
                    <strong className="mt-1 block font-mono-typing text-slate-950">
                      {stats.wpm} WPM
                    </strong>
                  </div>
                  <div>
                    <span className="block text-slate-600">Accuracy</span>
                    <strong className="mt-1 block font-mono-typing text-slate-950">
                      {stats.accuracy}%
                    </strong>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('MAIN_MENU');
                    }}
                    className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
                  >
                    Main Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetRunState();
                      setGameState('LEVEL_SELECT');
                    }}
                    className="rounded-lg border border-slate-400 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50"
                  >
                    Change Level
                  </button>
                  <button
                    type="button"
                    onClick={startEscape}
                    className="rounded-lg bg-brick-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brick-400"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
