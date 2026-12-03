import React from 'react';
import { getLandmarksForTrack } from '../game/constants';

interface CampusTrackBarProps {
  trackLength: number;
  playerDistance: number;
  guardDistance: number;
  playerSpeed: number;
  guardSpeed: number;
}

export const CampusTrackBar: React.FC<CampusTrackBarProps> = ({
  trackLength,
  playerDistance,
  guardDistance,
  playerSpeed,
  guardSpeed,
}) => {
  const landmarks = getLandmarksForTrack(trackLength);
  const playerPct = Math.max(
    0,
    Math.min(100, (playerDistance / trackLength) * 100)
  );
  const guardPct = Math.max(
    0,
    Math.min(100, (guardDistance / trackLength) * 100)
  );
  const gap = Math.max(0, playerDistance - guardDistance);

  const activeLandmark =
    [...landmarks]
      .reverse()
      .find((lm) => playerDistance >= lm.distance - 14) || landmarks[0];

  const isDanger = gap < 10;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-950/82 backdrop-blur-md px-4 py-2.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="font-semibold text-slate-100">{activeLandmark.titleMy}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400 hidden sm:inline">{activeLandmark.titleEn}</span>
        </div>

        <div className="flex items-center gap-3 font-mono-typing text-slate-400">
          <span>
            <strong className="text-slate-100">
              {Math.min(trackLength, Math.floor(playerDistance))}m
            </strong>{' '}
            / {trackLength}m
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>
            Gap:{' '}
            <strong className={isDanger ? 'text-rose-400' : 'text-brick-300'}>
              {gap.toFixed(1)}m
            </strong>
          </span>
          <span className="text-slate-600 hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline">
            Pace:{' '}
            <strong className="text-brick-300">{playerSpeed.toFixed(1)}</strong> vs{' '}
            <strong className="text-blue-400">{guardSpeed.toFixed(1)}</strong> m/s
          </span>
        </div>
      </div>

      {/* Horizontal track line */}
      <div className="relative h-6 flex items-center">
        <div className="w-full h-1.5 bg-slate-800 rounded-full relative overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-brick-500/45"
            style={{ width: `${playerPct}%` }}
          />
          {guardDistance >= 0 && (
            <div
              className="absolute inset-y-0 left-0 bg-blue-500/50"
              style={{ width: `${guardPct}%` }}
            />
          )}
        </div>

        {/* Landmark tick nodes */}
        {landmarks.map((lm) => {
          const pct = (lm.distance / trackLength) * 100;
          const passed = playerDistance >= lm.distance;
          return (
            <div
              key={lm.id}
              className="absolute -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${pct}%` }}
              title={`${lm.titleMy} (${lm.titleEn})`}
            >
              <div
                className={`w-2 h-2 rounded-full border ${
                  passed
                    ? 'bg-brick-400 border-brick-200'
                    : 'bg-slate-900 border-slate-500'
                }`}
              />
            </div>
          );
        })}

        {/* Guard live marker */}
        <div
          className="absolute -translate-x-1/2 -translate-y-3 text-[10px] font-mono-typing font-bold text-blue-400 whitespace-nowrap"
          style={{ left: `${guardPct}%` }}
        >
          {guardDistance < 0 ? `G (${guardDistance.toFixed(0)}m)` : 'G'}
        </div>

        {/* Player live marker */}
        <div
          className="absolute -translate-x-1/2 translate-y-3 text-[10px] font-mono-typing font-bold text-brick-300 whitespace-nowrap"
          style={{ left: `${playerPct}%` }}
        >
          YOU
        </div>
      </div>
    </div>
  );
};
