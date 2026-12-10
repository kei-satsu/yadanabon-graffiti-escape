import React, { useEffect, useRef, useState } from 'react';
import { GameState, PassageLanguage } from '../game/types';

interface TypingConsoleProps {
  gameState: GameState;
  passage: string;
  paragraphNumber: number;
  totalParagraphs: number;
  typedIndex: number;
  wpm: number;
  accuracy: number;
  combo: number;
  passagesCleared: number;
  language: PassageLanguage;
  errorPulse: number;
  onValidChar: (count: number) => void;
  onTypo: () => void;
}

export const TypingConsole: React.FC<TypingConsoleProps> = ({
  gameState,
  passage,
  paragraphNumber,
  totalParagraphs,
  typedIndex,
  wpm,
  accuracy,
  combo,
  passagesCleared,
  language,
  errorPulse,
  onValidChar,
  onTypo,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isFocused, setIsFocused] = useState(true);
  const [shaking, setShaking] = useState(false);
  const [composingText, setComposingText] = useState('');

  // Auto-focus input whenever game enters PLAYING
  useEffect(() => {
    if (gameState === 'PLAYING') {
      inputRef.current?.focus();
      setIsFocused(true);
    }
  }, [gameState, passage]);

  // Refocus if user presses any key on the page during PLAYING
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (
        document.activeElement !== inputRef.current &&
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [gameState]);

  // Trigger brief horizontal shake when errorPulse changes
  useEffect(() => {
    if (errorPulse === 0) return;
    setShaking(true);
    const timer = window.setTimeout(() => setShaking(false), 180);
    return () => window.clearTimeout(timer);
  }, [errorPulse]);

  const processCommittedInput = (value: string) => {
    if (gameState !== 'PLAYING' || !value) return;

    let matched = 0;
    let cursor = typedIndex;
    let hadError = false;

    for (let i = 0; i < value.length; i++) {
      if (cursor >= passage.length) break;
      if (value[i] === passage[cursor]) {
        matched++;
        cursor++;
      } else {
        hadError = true;
        break;
      }
    }

    if (matched > 0) {
      onValidChar(matched);
    }
    if (hadError) {
      onTypo();
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setComposingText('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nativeEvent = e.nativeEvent as InputEvent;
    if (nativeEvent.isComposing) {
      setComposingText(e.target.value);
      return;
    }
    processCommittedInput(e.target.value);
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    processCommittedInput(e.data || e.currentTarget.value);
  };

  // Slice trailing typed text and upcoming text so the single-line ticker stays locked at the active character
  const typedWindow = passage.slice(Math.max(0, typedIndex - 48), typedIndex);
  const currentChar = passage.slice(typedIndex, typedIndex + 1);
  const upcomingWindow = passage.slice(typedIndex + 1, typedIndex + 120);

  const isPlaying = gameState === 'PLAYING';
  const isIntro = gameState === 'INTRO_GRAFFITI';
  const progressPct =
    passage.length > 0 ? Math.round((typedIndex / passage.length) * 100) : 0;

  return (
    <div className="typing-ground-text pointer-events-none absolute inset-0">
      {/* Hidden accessible input capturing both desktop & IME/mobile keystrokes */}
      <input
        ref={inputRef}
        type="text"
        aria-label="Type the escape paragraph here"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={!isPlaying}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onChange={handleChange}
        onCompositionEnd={handleCompositionEnd}
        className="sr-only"
      />

      {/* Compact inline telemetry row */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="pointer-events-auto absolute inset-x-3 sm:inset-x-8 lg:inset-x-20 bottom-3 sm:bottom-5 flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-950"
      >
        <div className="flex items-center gap-2.5 font-mono-typing">
          <span className="text-brick-800 font-semibold">{wpm} WPM</span>
          <span aria-hidden="true">·</span>
          <span>{accuracy}% Accuracy</span>
          <span aria-hidden="true">·</span>
          <span className={combo >= 15 ? 'text-brick-800 font-semibold' : ''}>
            {combo} Streak
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{passagesCleared} Cleared</span>
        </div>

        <div className="flex items-center gap-2">
          {!isFocused && isPlaying ? (
            <span className="rounded-md bg-white/90 px-2 py-1 text-amber-800 font-medium shadow-sm">
              Click here to focus keyboard
            </span>
          ) : (
            <span className="text-slate-900 font-mono-typing">
              {language === 'my'
                ? `စာပိုဒ် ${paragraphNumber}/${totalParagraphs}`
                : `Paragraph ${paragraphNumber}/${totalParagraphs}`}{' '}
              · {progressPct}%
            </span>
          )}
        </div>
      </div>

      {/* Single-line horizontal scrolling paragraph tape anchored at active character */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`typing-line-on-ground pointer-events-auto absolute inset-x-3 sm:inset-x-8 lg:inset-x-20 flex items-center w-auto overflow-hidden whitespace-nowrap select-none font-mono-typing cursor-text ${
          shaking ? 'animate-typing-shake' : ''
        } ${
          language === 'my' ? 'text-lg sm:text-xl leading-9' : 'text-lg sm:text-xl leading-8'
        }`}
      >
        {/* Left typed segment (right-aligned to stay glued to focal cursor) */}
        <div
          className={`relative ${
            isIntro ? 'w-[72%]' : 'w-[58%]'
          } flex justify-end overflow-hidden shrink-0 transition-[width] duration-500 ease-out`}
        >
          <span className="shrink-0 whitespace-pre text-red-500">
            {typedWindow}
          </span>
        </div>

        {/* Fixed focal active character */}
        {currentChar && (
          <span
            className={`shrink-0 whitespace-pre px-0.5 font-semibold underline underline-offset-4 ${
              shaking
                ? 'text-rose-100 decoration-rose-400 decoration-2'
                : 'text-white decoration-white decoration-2'
            }`}
          >
            {composingText || (currentChar === ' ' ? '\u00A0' : currentChar)}
          </span>
        )}

        {/* Right upcoming paragraph segment */}
        <div className="relative flex-1 flex justify-start overflow-hidden">
          <span className="shrink-0 whitespace-pre text-white">
            {upcomingWindow}
          </span>
        </div>
      </div>
    </div>
  );
};
