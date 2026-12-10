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
    <div className="rounded-xl border border-slate-400/70 bg-white/90 backdrop-blur-md px-4 py-2.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs">
        <div className="flex items-center gap-2 text-slate-700">
          <span className="font-semibold text-slate-950">{activeLandmark.titleMy}</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-slate-600 hidden sm:inline">{activeLandmark.titleEn}</span>
        </div>

        <div className="flex items-center gap-3 font-mono-typing text-slate-600">
          <span>
            <strong className="text-slate-950">
              {Math.min(trackLength, Math.floor(playerDistance))}m
            </strong>{' '}
            / {trackLength}m
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span>
            Gap:{' '}
            <strong className={isDanger ? 'text-rose-700' : 'text-brick-800'}>
              {gap.toFixed(1)}m
            </strong>
          </span>
          <span className="text-slate-500 hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline">
            Pace:{' '}
            <strong className="text-brick-800">{playerSpeed.toFixed(1)}</strong> vs{' '}
            <strong className="text-blue-400">{guardSpeed.toFixed(1)}</strong> m/s
          </span>
        </div>
      </div>

      {/* Horizontal track line */}
      <div className="relative h-6 flex items-center">
        <div className="w-full h-1.5 bg-slate-300 rounded-full relative overflow-hidden">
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
                    : 'bg-white border-slate-500'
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
          className="absolute -translate-x-1/2 translate-y-3 text-[10px] font-mono-typing font-bold text-brick-800 whitespace-nowrap"
          style={{ left: `${playerPct}%` }}
        >
          YOU
        </div>
      </div>
    </div>
  );
};
