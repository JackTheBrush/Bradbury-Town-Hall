import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GAME_HEIGHT,
  GAME_STAGES,
  GAME_WIDTH,
  VICTORY_DISTANCE,
  createInitialWorld,
  getStageForDistance,
  stepGameWorld,
  type GamePhase,
  type GameWorld,
  type InputSnapshot,
} from '../game/engine';
import { renderGameWorld } from '../game/renderer';
import { gameSfx } from '../game/sound';

interface GameSectionProps {
  autostart?: boolean;
}

interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  hp: number;
  maxHp: number;
  shielded: boolean;
  combo: number;
  distance: number;
  dodgedCount: number;
  stageYear: string;
  stageName: string;
  dashReady: boolean;
}

const BEST_SCORE_KEY = 'bradbury_route_best_score_v1';

function readSavedBest(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
  } catch {
    return 0;
  }
}

function writeSavedBest(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.round(score)));
  } catch {
    // Ignore storage unavailability
  }
}

export function GameSection({ autostart = false }: GameSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<HTMLImageElement | null>(null);

  const initialBest = readSavedBest();
  const initialPhase: GamePhase = autostart ? 'playing' : 'title';
  const worldRef = useRef<GameWorld>(createInitialWorld(initialBest, initialPhase));

  const heldKeysRef = useRef<Set<string>>(new Set());
  const jumpJustPressedRef = useRef(false);
  const jumpJustReleasedRef = useRef(false);
  const dashJustPressedRef = useRef(false);
  const touchInputRef = useRef({ left: false, right: false });

  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const w = worldRef.current;
    const stage = getStageForDistance(w.distance);
    return {
      phase: w.phase,
      score: Math.round(w.score),
      bestScore: w.bestScore,
      hp: w.player.hp,
      maxHp: w.player.maxHp,
      shielded: w.player.shielded,
      combo: w.combo,
      distance: Math.round(w.distance),
      dodgedCount: w.dodgedCount,
      stageYear: stage.year,
      stageName: stage.name,
      dashReady: true,
    };
  });

  const syncBodyDataset = useCallback((phase: GamePhase) => {
    if (typeof document === 'undefined') return;
    const mapped =
      phase === 'victory' ? 'gameover' : phase;
    document.body.dataset.state = mapped;
  }, []);

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    const stage = getStageForDistance(w.distance);
    syncBodyDataset(w.phase);
    setHud((prev) => {
      const nextScore = Math.round(w.score);
      const nextDist = Math.round(w.distance);
      const nextDashReady = w.player.dashCooldown <= 0;
      if (
        prev.phase === w.phase &&
        prev.score === nextScore &&
        prev.bestScore === w.bestScore &&
        prev.hp === w.player.hp &&
        prev.shielded === w.player.shielded &&
        prev.combo === w.combo &&
        prev.distance === nextDist &&
        prev.dodgedCount === w.dodgedCount &&
        prev.stageYear === stage.year &&
        prev.dashReady === nextDashReady
      ) {
        return prev;
      }
      return {
        phase: w.phase,
        score: nextScore,
        bestScore: w.bestScore,
        hp: w.player.hp,
        maxHp: w.player.maxHp,
        shielded: w.player.shielded,
        combo: w.combo,
        distance: nextDist,
        dodgedCount: w.dodgedCount,
        stageYear: stage.year,
        stageName: stage.name,
        dashReady: nextDashReady,
      };
    });
  }, [syncBodyDataset]);

  const clearInputs = useCallback(() => {
    heldKeysRef.current.clear();
    jumpJustPressedRef.current = false;
    jumpJustReleasedRef.current = false;
    dashJustPressedRef.current = false;
    touchInputRef.current.left = false;
    touchInputRef.current.right = false;
  }, []);

  const startGame = useCallback(() => {
    const best = Math.max(readSavedBest(), worldRef.current.bestScore);
    worldRef.current = createInitialWorld(best, 'playing');
    clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
    syncHudFromWorld();
  }, [clearInputs, syncHudFromWorld]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      clearInputs();
      syncHudFromWorld();
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      clearInputs();
      canvasRef.current?.focus();
      syncHudFromWorld();
    }
  }, [clearInputs, syncHudFromWorld]);

  const returnToTitle = useCallback(() => {
    const best = Math.max(readSavedBest(), worldRef.current.bestScore);
    worldRef.current = createInitialWorld(best, 'title');
    clearInputs();
    syncHudFromWorld();
  }, [clearInputs, syncHudFromWorld]);

  const toggleMute = useCallback(() => {
    gameSfx.muted = !gameSfx.muted;
    setMuted(gameSfx.muted);
  }, []);

  useEffect(() => {
    const img = new Image();
    img.src = '/src/assets/images/game_backdrop_route_1796473353569.jpg';
    backdropRef.current = img;
    syncBodyDataset(worldRef.current.phase);

    return () => {
      delete document.body.dataset.state;
    };
  }, [syncBodyDataset]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const code = e.code;
      const w = worldRef.current;

      if (w.phase === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (w.phase === 'playing' || w.phase === 'paused') {
          e.preventDefault();
          togglePause();
          return;
        }
      }

      if (code === 'KeyR' && (w.phase === 'playing' || w.phase === 'paused' || w.phase === 'gameover' || w.phase === 'victory')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (w.phase !== 'playing') return;

      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (!heldKeysRef.current.has(code)) {
        if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
          jumpJustPressedRef.current = true;
        }
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
          dashJustPressedRef.current = true;
        }
      }
      heldKeysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      heldKeysRef.current.delete(code);
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        jumpJustReleasedRef.current = true;
      }
    };

    const onWindowBlur = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onWindowBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onWindowBlur);
    };
  }, [clearInputs, startGame, toggleMute, togglePause]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const w = worldRef.current;
      const held = heldKeysRef.current;
      const snapshot: InputSnapshot = {
        left: held.has('ArrowLeft') || held.has('KeyA') || touchInputRef.current.left,
        right: held.has('ArrowRight') || held.has('KeyD') || touchInputRef.current.right,
        jumpHeld: held.has('Space') || held.has('ArrowUp') || held.has('KeyW'),
        jumpJustPressed: jumpJustPressedRef.current,
        jumpJustReleased: jumpJustReleasedRef.current,
        dashJustPressed: dashJustPressedRef.current,
      };

      jumpJustPressedRef.current = false;
      jumpJustReleasedRef.current = false;
      dashJustPressedRef.current = false;

      if (w.phase === 'playing') {
        stepGameWorld(w, rawDt, snapshot);
        if (w.lastEvent === 'jump') gameSfx.playJump();
        else if (w.lastEvent === 'dash') gameSfx.playDash();
        else if (w.lastEvent === 'pickup') gameSfx.playPickup();
        else if (w.lastEvent === 'shield_break') gameSfx.playShieldBreak();
        else if (w.lastEvent === 'hurt') gameSfx.playHurt();
        else if (w.lastEvent === 'victory') {
          gameSfx.playVictory();
          writeSavedBest(w.bestScore);
        } else if (w.lastEvent === 'gameover') {
          gameSfx.playGameOver();
          writeSavedBest(w.bestScore);
        }
        syncHudFromWorld();
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGameWorld(ctx, w, backdropRef.current);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudFromWorld]);

  const progressPct = Math.min(100, Math.round((hud.distance / VICTORY_DISTANCE) * 100));

  return (
    <section className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#DCE3EE] pb-4">
        <div>
          <p className="text-xs font-medium text-[#00539F]">
            Arcade Challenge · 2017 to 2026 Political Timeline
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2240]">
            Jack’s Route to The Right Wing
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[#475569]">
          Best Score: <span className="font-mono-tabular font-semibold text-[#0B2240]">{hud.bestScore}</span>
        </p>
      </div>

      {/* Dedicated Game Shell */}
      <div className="relative w-full max-w-[960px] mx-auto aspect-[16/9] rounded-xl overflow-hidden bg-[#07162B] border border-[#1E3A5F] shadow-lg select-none">
        <canvas
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="Jack's Route to The Right Wing 2D Game Canvas"
          className="w-full h-full block outline-none"
        />

        {/* World-matched Playing HUD (pointer-events: none wrapper, no backdrop-blur) */}
        {hud.phase !== 'title' && (
          <div className="absolute inset-0 pointer-events-none p-3 sm:p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              {/* Top-left: Vitality Sockets & Score */}
              <div className="bg-[#07162B]/90 border border-[#1E4976] rounded-lg px-3 py-2 text-white flex items-center gap-4">
                <div>
                  <div className="text-[10px] tracking-wider uppercase text-[#93C5FD]">
                    Stamina
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
                    {Array.from({ length: hud.maxHp }).map((_, idx) => {
                      const full = idx < hud.hp;
                      return (
                        <svg
                          key={idx}
                          viewBox="0 0 24 24"
                          className="w-5 h-5"
                          aria-hidden="true"
                        >
                          <path
                            d="M12 2L4 5.5v6.2c0 5.1 3.4 9.6 8 10.8 4.6-1.2 8-5.7 8-10.8V5.5L12 2z"
                            fill={full ? '#00539F' : '#1E293B'}
                            stroke={full ? '#93C5FD' : '#475569'}
                            strokeWidth="2"
                          />
                        </svg>
                      );
                    })}
                    {hud.shielded && (
                      <span className="font-mono-tabular text-[11px] font-semibold text-[#60A5FA] ml-1">
                        +SHIELD
                      </span>
                    )}
                  </div>
                </div>

                <div className="h-7 w-px bg-[#1E4976]" aria-hidden="true" />

                <div>
                  <div className="text-[10px] tracking-wider uppercase text-[#93C5FD]">
                    Score · x{hud.combo}
                  </div>
                  <div
                    data-testid="hud-score"
                    className="font-mono-tabular text-lg font-bold leading-tight"
                  >
                    {hud.score}
                  </div>
                </div>
              </div>

              {/* Top-center: Political Shift Milestone */}
              <div className="hidden sm:flex flex-col items-center bg-[#07162B]/90 border border-[#1E4976] rounded-lg px-4 py-2 text-white min-w-[230px]">
                <div className="text-[11px] font-semibold text-[#E2E8F0] whitespace-nowrap">
                  {hud.stageYear} · {hud.stageName}
                </div>
                <div className="w-full h-1.5 bg-[#1E293B] rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#3B82F6] transition-transform duration-150 origin-left"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="font-mono-tabular text-[11px] text-[#93C5FD] mt-1">
                  {hud.distance}m / {VICTORY_DISTANCE}m
                </div>
              </div>

              {/* Top-right: Utility Icon Buttons */}
              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleMute();
                  }}
                  aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
                  title={muted ? 'Unmute (M)' : 'Mute (M)'}
                  className="w-9 h-9 flex items-center justify-center bg-[#07162B]/90 border border-[#1E4976] hover:border-[#60A5FA] text-white rounded-lg transition-colors"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    togglePause();
                  }}
                  aria-label={hud.phase === 'paused' ? 'Resume game (P)' : 'Pause game (P)'}
                  title="Pause (P / Esc)"
                  className="w-9 h-9 flex items-center justify-center bg-[#07162B]/90 border border-[#1E4976] hover:border-[#60A5FA] text-white rounded-lg transition-colors"
                >
                  {hud.phase === 'paused' ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startGame();
                  }}
                  aria-label="Restart game (R)"
                  title="Restart (R)"
                  className="w-9 h-9 flex items-center justify-center bg-[#07162B]/90 border border-[#1E4976] hover:border-[#60A5FA] text-white rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#CBD5E1]/90">
              <span>Dash: {hud.dashReady ? 'Ready [Shift]' : 'Recharging'}</span>
              <span>Avoid: Labour · Green · SNP · Lib Dem</span>
            </div>
          </div>
        )}

        {/* Title Screen Overlay */}
        {hud.phase === 'title' && (
          <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 bg-gradient-to-r from-[#07162B]/95 via-[#07162B]/75 to-[#07162B]/30 text-white">
            <div className="flex items-center justify-between">
              {/* Custom inline SVG Crest Lockup */}
              <div className="flex items-center gap-3">
                <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
                  <path
                    d="M22 3L6 9.5v11.8c0 9.6 6.8 17.7 16 20 9.2-2.3 16-10.4 16-20V9.5L22 3z"
                    fill="#00539F"
                    stroke="#93C5FD"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M14 23l6 6 11-12"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-mono-tabular text-xs font-semibold tracking-wider text-[#93C5FD]">
                  2017 — 2026
                </span>
              </div>

              {hud.bestScore > 0 && (
                <span className="font-mono-tabular text-xs text-[#CBD5E1]">
                  HIGH SCORE: {hud.bestScore}
                </span>
              )}
            </div>

            <div className="max-w-lg space-y-4">
              <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-balance">
                Jack’s Route to The Right Wing
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1]">
                Dodge Labour marchers, Green Party barricades, and SNP/Lib Dem flyers on the road
                from 2017 to Restore Britain in 2026.
              </p>
              <div className="pt-1 flex items-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={startGame}
                  className="px-6 py-3 text-sm sm:text-base font-semibold text-white bg-[#00539F] hover:bg-[#0264BE] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Start Route
                </button>
              </div>
            </div>

            <p className="text-xs text-[#94A3B8]">
              A/D or Arrows Move · Space/W Jump · Shift Dash · P/Esc Pause · M Mute
            </p>
          </div>
        )}

        {/* Paused Modal */}
        {hud.phase === 'paused' && (
          <div className="absolute inset-0 bg-[#07162B]/85 flex items-center justify-center p-4">
            <div className="bg-[#0B2240] border border-[#1E4976] rounded-xl p-6 w-full max-w-sm text-white space-y-5 text-center">
              <h2 className="font-display text-2xl font-bold">Route Paused</h2>
              <div className="grid grid-cols-2 gap-3 text-left bg-[#07162B] p-3 rounded-lg border border-[#1E3A5F]">
                <div>
                  <div className="text-[11px] text-[#93C5FD]">SCORE</div>
                  <div className="font-mono-tabular text-lg font-bold">{hud.score}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#93C5FD]">DISTANCE</div>
                  <div className="font-mono-tabular text-lg font-bold">{hud.distance}m</div>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="w-full py-2.5 text-sm font-semibold bg-[#00539F] hover:bg-[#0264BE] rounded-lg transition-colors"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="w-full py-2.5 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#2A4D7A] rounded-lg transition-colors"
                >
                  Restart Route
                </button>
                <button
                  type="button"
                  onClick={returnToTitle}
                  className="w-full py-2 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors"
                >
                  Back to Title
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory / Game Over Modal */}
        {(hud.phase === 'gameover' || hud.phase === 'victory') && (
          <div className="absolute inset-0 bg-[#07162B]/88 flex items-center justify-center p-4">
            <div className="bg-[#0B2240] border border-[#1E4976] rounded-xl p-6 w-full max-w-md text-white space-y-5 text-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#93C5FD]">
                  {hud.phase === 'victory'
                    ? '2026 · RESTORE BRITAIN REACHED'
                    : `STOPPED AT ${hud.stageYear} · ${hud.stageName.toUpperCase()}`}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  {hud.phase === 'victory' ? 'Route Complete' : 'Blocked on the Route'}
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-[#07162B] p-3.5 rounded-lg border border-[#1E3A5F]">
                <div>
                  <div className="text-[11px] text-[#93C5FD]">SCORE</div>
                  <div className="font-mono-tabular text-lg font-bold">{hud.score}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#93C5FD]">BEST</div>
                  <div className="font-mono-tabular text-lg font-bold">{hud.bestScore}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#93C5FD]">DODGED</div>
                  <div className="font-mono-tabular text-lg font-bold">{hud.dodgedCount}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={startGame}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold bg-[#00539F] hover:bg-[#0264BE] rounded-lg transition-colors"
                >
                  {hud.phase === 'victory' ? 'Play Again' : 'Try Again'}
                </button>
                <button
                  type="button"
                  onClick={returnToTitle}
                  className="py-2.5 px-4 text-sm font-semibold bg-[#1E3A5F] hover:bg-[#2A4D7A] rounded-lg transition-colors"
                >
                  Title Screen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Touch / Mobile Controls + Milestone Legend */}
      <div className="max-w-[960px] mx-auto space-y-4">
        <div className="flex sm:hidden items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={() => {
                touchInputRef.current.left = true;
              }}
              onTouchEnd={() => {
                touchInputRef.current.left = false;
              }}
              onMouseDown={() => {
                touchInputRef.current.left = true;
              }}
              onMouseUp={() => {
                touchInputRef.current.left = false;
              }}
              className="px-4 py-3 text-sm font-semibold bg-white border border-[#DCE3EE] rounded-lg text-[#0B2240] active:bg-[#EAF1FA]"
            >
              Left
            </button>
            <button
              type="button"
              onTouchStart={() => {
                touchInputRef.current.right = true;
              }}
              onTouchEnd={() => {
                touchInputRef.current.right = false;
              }}
              onMouseDown={() => {
                touchInputRef.current.right = true;
              }}
              onMouseUp={() => {
                touchInputRef.current.right = false;
              }}
              className="px-4 py-3 text-sm font-semibold bg-white border border-[#DCE3EE] rounded-lg text-[#0B2240] active:bg-[#EAF1FA]"
            >
              Right
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dashJustPressedRef.current = true;
              }}
              className="px-4 py-3 text-sm font-semibold bg-[#EAF1FA] text-[#00539F] rounded-lg"
            >
              Dash
            </button>
            <button
              type="button"
              onClick={() => {
                jumpJustPressedRef.current = true;
              }}
              className="px-5 py-3 text-sm font-semibold bg-[#00539F] text-white rounded-lg"
            >
              Jump
            </button>
          </div>
        </div>

        {/* Route Milestones Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {GAME_STAGES.map((stage) => {
            const reached = hud.distance >= stage.minDistance && hud.phase !== 'title';
            return (
              <div
                key={stage.year}
                className={`p-3.5 rounded-xl border ${
                  reached
                    ? 'bg-[#EAF1FA] border-[#00539F]/40'
                    : 'bg-white border-[#DCE3EE]'
                }`}
              >
                <div className="font-mono-tabular text-xs font-semibold text-[#00539F]">
                  {stage.year} · {stage.minDistance}m
                </div>
                <div className="text-sm font-semibold text-[#0B2240] mt-0.5">
                  {stage.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
