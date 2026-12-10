import React, { useEffect, useRef } from 'react';
import { getLandmarksForTrack } from '../game/constants';
import { GameState, Landmark } from '../game/types';

interface ChaseCanvasProps {
  gameState: GameState;
  trackLength: number;
  playerDistance: number;
  guardDistance: number;
  playerSpeed: number;
  guardSpeed: number;
  introProgress: number; // 0 to 1 during INTRO_GRAFFITI
  lastKeyPulse: number; // timestamp of last correct keystroke
  errorPulse: number; // timestamp of last typo
  previewMode: boolean;
  previewMeter: number;
}

const PIXELS_PER_METER = 26;

export const ChaseCanvas: React.FC<ChaseCanvasProps> = ({
  gameState,
  trackLength,
  playerDistance,
  guardDistance,
  playerSpeed,
  guardSpeed,
  introProgress,
  lastKeyPulse,
  errorPulse,
  previewMode,
  previewMeter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    gameState,
    trackLength,
    playerDistance,
    guardDistance,
    playerSpeed,
    guardSpeed,
    introProgress,
    lastKeyPulse,
    errorPulse,
    previewMode,
    previewMeter,
  });

  stateRef.current = {
    gameState,
    trackLength,
    playerDistance,
    guardDistance,
    playerSpeed,
    guardSpeed,
    introProgress,
    lastKeyPulse,
    errorPulse,
    previewMode,
    previewMeter,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const pillarImage = new Image();
    pillarImage.src = '/campus-pillar.png';
    const rockGardenImage = new Image();
    rockGardenImage.src = '/campus-rock-garden.png';
    const birdCageImage = new Image();
    birdCageImage.src = '/campus-bird-cages.png';
    const brickBenchImage = new Image();
    brickBenchImage.src = '/campus-brick-bench.png';
    const gardenBedImage = new Image();
    gardenBedImage.src = '/campus-garden-bed.png';
    const woodenSignGateImage = new Image();
    woodenSignGateImage.src = '/campus-wooden-sign-gate.png';
    const mainBuildingImage = new Image();
    mainBuildingImage.src = '/campus-main-building.png';
    const largeTreeImage = new Image();
    largeTreeImage.src = '/campus-large-tree.png';
    const waterfallPondImage = new Image();
    waterfallPondImage.src = '/campus-waterfall-pond.png';
    const signboardGateImage = new Image();
    signboardGateImage.src = '/campus-signboard-gate.png';
    const weLoveSignImage = new Image();
    weLoveSignImage.src = '/campus-we-love-sign.png';
    const palmRockFeatureImage = new Image();
    palmRockFeatureImage.src = '/campus-palm-rock-feature.png';
    const whiteBenchesImage = new Image();
    whiteBenchesImage.src = '/campus-white-benches.png';

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }
    };

    const drawGridBackground = (
      w: number,
      h: number,
      cameraX: number,
      groundY: number,
      trackLengthMeters: number
    ) => {
      // Morning sky
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#65B7E8');
      sky.addColorStop(0.55, '#A9D7EA');
      sky.addColorStop(1, '#F7D7A8');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const sunX = w * 0.78;
      const sunY = groundY * 0.17;
      const sunRadius = Math.min(26, Math.max(16, w * 0.027));
      const sunGlow = ctx.createRadialGradient(
        sunX, sunY, sunRadius * 0.35,
        sunX, sunY, sunRadius * 3.8
      );
      sunGlow.addColorStop(0, 'rgba(255, 241, 173, 0.75)');
      sunGlow.addColorStop(0.45, 'rgba(255, 211, 117, 0.28)');
      sunGlow.addColorStop(1, 'rgba(255, 211, 117, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(
        sunX - sunRadius * 3.8,
        sunY - sunRadius * 3.8,
        sunRadius * 7.6,
        sunRadius * 7.6
      );
      ctx.fillStyle = '#FFF1A6';
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
      ctx.fill();

      const cloudSpacing = 340;
      const cloudOffset = -(((cameraX * 0.12) % cloudSpacing + cloudSpacing) % cloudSpacing);
      ctx.fillStyle = 'rgba(255, 250, 235, 0.78)';
      let cloudIndex = 0;
      for (let x = cloudOffset - cloudSpacing; x < w + cloudSpacing; x += cloudSpacing) {
        const cloudY = groundY * (cloudIndex % 2 === 0 ? 0.24 : 0.32);
        ctx.beginPath();
        ctx.ellipse(x, cloudY, 35, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(x - 19, cloudY + 1, 19, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 16, cloudY - 5, 23, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        cloudIndex += 1;
      }

      const birdOffset = ((-cameraX * 0.16) % (w + 120) + (w + 120)) % (w + 120);
      ctx.strokeStyle = 'rgba(71, 92, 112, 0.72)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const birdX = (birdOffset + w * 0.22 + i * 22) % (w + 100) - 30;
        const birdY = groundY * (0.36 + i * 0.018);
        ctx.beginPath();
        ctx.moveTo(birdX - 7, birdY);
        ctx.quadraticCurveTo(birdX - 3, birdY - 5, birdX, birdY);
        ctx.quadraticCurveTo(birdX + 4, birdY - 5, birdX + 8, birdY);
        ctx.stroke();
      }

      // Subtle architectural blueprint grid
      const gridSize = 40;
      const offsetX = -((cameraX * 0.4) % gridSize);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = offsetX; x < w; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, groundY);
      }
      for (let y = groundY % gridSize; y < groundY; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Parallax distant campus roofline silhouettes
      const parallax = cameraX * 0.25;
      ctx.fillStyle = '#6F7F78';
      const blockW = 220;
      const startIdx = Math.floor(parallax / blockW) - 1;
      const count = Math.ceil(w / blockW) + 3;
      for (let i = startIdx; i < startIdx + count; i++) {
        const bx = i * blockW - parallax;
        const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const bh = 45 + hash * 65;
        ctx.fillRect(bx + 10, groundY - bh, blockW - 32, bh);
        // Simple pitched roof accent on every other block
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(bx + 4, groundY - bh);
          ctx.lineTo(bx + blockW / 2 - 6, groundY - bh - 22);
          ctx.lineTo(bx + blockW - 16, groundY - bh);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Dark asphalt road surface
      ctx.fillStyle = '#25282A';
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.strokeStyle = '#555B5E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Distance meter ticks along the road
      const startMeter = Math.floor((cameraX / PIXELS_PER_METER) / 10) * 10 - 10;
      const endMeter = startMeter + Math.ceil(w / PIXELS_PER_METER) + 30;
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let m = startMeter; m <= endMeter; m += 10) {
        if (m < -20 || m > trackLengthMeters + 20) continue;
        const sx = m * PIXELS_PER_METER - cameraX;
        const isMajor = m % 50 === 0 || m === trackLengthMeters;
        ctx.strokeStyle = isMajor ? 'rgba(226, 232, 240, 0.5)' : 'rgba(203, 213, 225, 0.24)';
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(sx, groundY);
        ctx.lineTo(sx, groundY + (isMajor ? 14 : 7));
        ctx.stroke();

        if (isMajor && m >= 0 && m <= trackLengthMeters) {
          ctx.fillStyle = m === trackLengthMeters ? '#FDA4AF' : '#E2E8F0';
          ctx.fillText(`${m}m`, sx, groundY + 28);
        }
      }
    };

    const drawPrincipalOffice = (w: number, h: number) => {
      ctx.fillStyle = '#172033';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.scale(w / 900, h / 560);

      ctx.fillStyle = '#D8C9AC';
      ctx.fillRect(0, 0, 900, 430);
      ctx.fillStyle = '#9B8061';
      ctx.fillRect(0, 430, 900, 130);
      ctx.fillStyle = '#725B46';
      ctx.fillRect(0, 422, 900, 12);
      ctx.strokeStyle = 'rgba(63, 48, 36, 0.3)';
      ctx.lineWidth = 2;
      for (let x = 0; x < 900; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 434);
        ctx.lineTo(x, 560);
        ctx.stroke();
      }

      // Office window and curtains
      ctx.fillStyle = '#493E35';
      ctx.fillRect(54, 72, 248, 176);
      ctx.fillStyle = '#8EC5D6';
      ctx.fillRect(63, 81, 230, 158);
      ctx.fillStyle = '#DCE8D7';
      ctx.beginPath();
      ctx.arc(245, 112, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78999A';
      ctx.fillRect(63, 185, 230, 54);
      ctx.fillStyle = '#658375';
      ctx.beginPath();
      ctx.moveTo(63, 203);
      ctx.lineTo(120, 157);
      ctx.lineTo(161, 197);
      ctx.lineTo(210, 163);
      ctx.lineTo(293, 207);
      ctx.lineTo(293, 239);
      ctx.lineTo(63, 239);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#493E35';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(178, 81);
      ctx.lineTo(178, 239);
      ctx.moveTo(63, 160);
      ctx.lineTo(293, 160);
      ctx.stroke();
      ctx.fillStyle = '#795F52';
      ctx.fillRect(42, 64, 272, 12);
      ctx.fillRect(42, 64, 16, 196);
      ctx.fillRect(298, 64, 16, 196);

      // Office sign
      ctx.fillStyle = '#5B392B';
      ctx.beginPath();
      ctx.roundRect(364, 48, 290, 72, 8);
      ctx.fill();
      ctx.strokeStyle = '#D6B978';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#FFF1C7';
      ctx.textAlign = 'center';
      ctx.font = '600 19px "Noto Sans Myanmar", sans-serif';
      ctx.fillText('ပါမောက္ခချုပ်ရုံးခန်း', 509, 79);
      ctx.fillStyle = '#E5D2A0';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("PRINCIPAL'S OFFICE", 509, 103);

      // Bookcase
      ctx.fillStyle = '#69452F';
      ctx.fillRect(734, 86, 126, 276);
      ctx.fillStyle = '#4A3025';
      ctx.fillRect(744, 98, 106, 250);
      const bookColors = ['#9E4B3F', '#456B62', '#D0A34D', '#536A91', '#815A83'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const shelfY = 162 + shelf * 76;
        ctx.fillStyle = '#A27A51';
        ctx.fillRect(744, shelfY, 106, 7);
        for (let book = 0; book < 6; book++) {
          ctx.fillStyle = bookColors[(book + shelf) % bookColors.length];
          ctx.fillRect(751 + book * 16, shelfY - 43, 12, 42);
        }
      }

      // Potted plant
      ctx.fillStyle = '#985B3B';
      ctx.beginPath();
      ctx.moveTo(72, 389);
      ctx.lineTo(120, 389);
      ctx.lineTo(112, 428);
      ctx.lineTo(80, 428);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3E7050';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (const [leafX, leafY, endX, endY] of [
        [96, 389, 76, 329], [97, 389, 113, 321], [96, 385, 58, 354],
        [99, 386, 137, 348], [97, 381, 96, 312],
      ]) {
        ctx.beginPath();
        ctx.moveTo(96, 392);
        ctx.quadraticCurveTo(leafX, leafY, endX, endY);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';

      const drawOfficePerson = (
        x: number,
        baseY: number,
        shirt: string,
        trousers: string,
        hair: string,
        pose: 'standing' | 'apologizing' | 'seated'
      ) => {
        ctx.save();
        ctx.translate(x, baseY);
        const isApologizing = pose === 'apologizing';
        const isSeated = pose === 'seated';
        if (isApologizing) {
          ctx.rotate(0.24);
        }

        ctx.strokeStyle = trousers;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, -25);
        ctx.lineTo(-9, isSeated ? -3 : 0);
        ctx.moveTo(6, -25);
        ctx.lineTo(10, isSeated ? -3 : 0);
        ctx.stroke();

        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.roundRect(-16, -69, 32, 45, 7);
        ctx.fill();

        ctx.strokeStyle = shirt;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-13, -60);
        ctx.lineTo(isApologizing ? 1 : -21, -43);
        ctx.moveTo(13, -60);
        ctx.lineTo(isApologizing ? 8 : 21, -43);
        ctx.stroke();

        if (isApologizing) {
          ctx.fillStyle = '#F1C7A5';
          ctx.beginPath();
          ctx.arc(4, -41, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#F1C7A5';
        ctx.beginPath();
        ctx.arc(0, -82, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(0, -87, 13, Math.PI, Math.PI * 2);
        ctx.fill();

        if (isSeated) {
          ctx.fillStyle = '#554638';
          ctx.fillRect(-21, -7, 42, 6);
          ctx.fillRect(-18, -1, 5, 23);
          ctx.fillRect(13, -1, 5, 23);
        }
        ctx.restore();
      };

      // Parents stand beside the student to apologize together.
      ctx.fillStyle = '#5D5146';
      ctx.fillRect(184, 389, 78, 8);
      ctx.fillRect(191, 397, 7, 45);
      ctx.fillRect(248, 397, 7, 45);
      ctx.fillRect(270, 389, 78, 8);
      ctx.fillRect(277, 397, 7, 45);
      ctx.fillRect(334, 397, 7, 45);
      drawOfficePerson(222, 388, '#7C5968', '#393A48', '#332A2A', 'seated');
      drawOfficePerson(308, 388, '#55776A', '#45433C', '#302A25', 'seated');

      // Principal seated behind the desk.
      drawOfficePerson(710, 337, '#6F8192', '#343D4B', '#34302B', 'seated');

      // Desk in front of the principal.
      ctx.fillStyle = '#704629';
      ctx.fillRect(548, 354, 330, 24);
      ctx.fillStyle = '#8A5B38';
      ctx.fillRect(560, 378, 306, 65);
      ctx.fillStyle = '#573A2A';
      ctx.fillRect(582, 438, 17, 69);
      ctx.fillRect(827, 438, 17, 69);
      ctx.fillStyle = '#D7C5A3';
      ctx.beginPath();
      ctx.roundRect(602, 389, 120, 34, 3);
      ctx.fill();
      ctx.fillStyle = '#5A4637';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STUDENT AFFAIRS', 662, 410);
      ctx.fillStyle = '#243246';
      ctx.fillRect(780, 344, 36, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(784, 340, 28, 8);

      // Student bows to apologize in front of the principal.
      drawOfficePerson(625, 463, '#F1F5F9', '#075E4B', '#171923', 'apologizing');
      ctx.fillStyle = 'rgba(255, 248, 220, 0.96)';
      ctx.beginPath();
      ctx.roundRect(548, 275, 166, 42, 10);
      ctx.fill();
      ctx.strokeStyle = '#A88C68';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#574331';
      ctx.textAlign = 'center';
      ctx.font = '600 13px "Noto Sans Myanmar", sans-serif';
      ctx.fillText('တောင်းပန်ပါတယ် ဆရာကြီး', 631, 302);
      ctx.beginPath();
      ctx.moveTo(612, 317);
      ctx.lineTo(623, 327);
      ctx.lineTo(630, 317);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawSignboard = (
      x: number,
      y: number,
      titleMy: string,
      titleEn: string,
      accent: string
    ) => {
      ctx.save();
      ctx.font = '600 12px "Noto Sans Myanmar", "Plus Jakarta Sans", sans-serif';
      const wMy = ctx.measureText(titleMy).width;
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      const wEn = ctx.measureText(titleEn).width;
      const boxW = Math.max(wMy, wEn) + 24;
      const boxH = 38;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - boxW / 2, y - boxH, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 12px "Noto Sans Myanmar", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(titleMy, x, y - 20);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(titleEn, x, y - 7);
      ctx.restore();
    };

    const drawLandmark = (
      lm: Landmark,
      screenX: number,
      groundY: number,
      w: number,
      introAmt: number,
      currentState: GameState
    ) => {
      if (screenX < -280 || screenX > w + 280) return;

      ctx.save();
      switch (lm.kind) {
        case 'entrance': {
          ctx.translate(screenX, groundY);
          ctx.scale(1.4, 1.4);
          ctx.translate(-screenX, -groundY);

          // Graffiti concrete wall + Entrance Gate pillars
          ctx.fillStyle = '#702722';
          ctx.strokeStyle = '#AB3A31';
          ctx.lineWidth = 2;
          // Left & right gate pillars
          ctx.fillRect(screenX - 108, groundY - 132, 28, 132);
          ctx.strokeRect(screenX - 108, groundY - 132, 28, 132);
          ctx.fillRect(screenX + 80, groundY - 132, 28, 132);
          ctx.strokeRect(screenX + 80, groundY - 132, 28, 132);

          // Arch lintel
          ctx.fillStyle = '#351513';
          ctx.fillRect(screenX - 116, groundY - 156, 232, 28);
          ctx.strokeStyle = '#AB3A31';
          ctx.strokeRect(screenX - 116, groundY - 156, 232, 28);

          ctx.fillStyle = '#E2E8F0';
          ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('YADANABON UNIVERSITY', screenX, groundY - 138);

          // Side graffiti wall
          ctx.fillStyle = '#49231F';
          ctx.fillRect(screenX - 84, groundY - 76, 168, 76);
          ctx.strokeRect(screenX - 84, groundY - 76, 168, 76);

          // Graffiti art strokes (animated reveal during intro)
          const reveal =
            currentState === 'INTRO_GRAFFITI'
              ? Math.min(1, introAmt * 1.8)
              : currentState === 'MAIN_MENU'
                ? Math.min(0.82, introAmt * 1.4)
                : 1;
          if (reveal > 0.05) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(screenX - 80, groundY - 72, 160 * reveal, 68);
            ctx.clip();

            // Spray circles
            ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
            ctx.beginPath();
            ctx.arc(screenX - 28, groundY - 40, 25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
            ctx.beginPath();
            ctx.arc(screenX + 28, groundY - 34, 22, 0, Math.PI * 2);
            ctx.fill();

            // Animated graffiti lettering
            ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#DF7466';
            ctx.fillText('We Love CS', screenX, groundY - 37);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(screenX - 62, groundY - 22);
            ctx.quadraticCurveTo(screenX, groundY - 12, screenX + 62, groundY - 24);
            ctx.stroke();
            ctx.restore();
          }

          drawSignboard(screenX, groundY - 172, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'department': {
          // Brick-red faculty block with a formal portico and repeated windows.
          const left = screenX - 108;
          ctx.fillStyle = '#702722';
          ctx.strokeStyle = '#AB3A31';
          ctx.lineWidth = 2;
          ctx.fillRect(left, groundY - 142, 216, 142);
          ctx.strokeRect(left, groundY - 142, 216, 142);

          ctx.fillStyle = '#8C2F28';
          ctx.fillRect(left - 8, groundY - 151, 232, 12);
          ctx.fillStyle = '#E5C8A3';
          ctx.fillRect(left - 12, groundY - 140, 240, 6);
          ctx.fillRect(left - 4, groundY - 76, 224, 5);
          ctx.fillRect(left - 4, groundY - 12, 224, 12);

          for (const x of [-82, -28, 28, 82]) {
            ctx.fillStyle = '#A74438';
            ctx.fillRect(screenX + x - 3, groundY - 135, 6, 125);
            for (const y of [groundY - 122, groundY - 61]) {
              ctx.fillStyle = '#26374A';
              ctx.beginPath();
              ctx.roundRect(screenX + x - 14, y, 28, 39, 10);
              ctx.fill();
              ctx.strokeStyle = '#E5C8A3';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(screenX + x, y + 3);
              ctx.lineTo(screenX + x, y + 36);
              ctx.stroke();
            }
          }

          ctx.fillStyle = '#351513';
          ctx.fillRect(screenX - 17, groundY - 51, 34, 51);
          ctx.strokeStyle = '#E5C8A3';
          ctx.lineWidth = 2;
          ctx.strokeRect(screenX - 17, groundY - 51, 34, 51);
          ctx.fillStyle = '#E5C8A3';
          ctx.beginPath();
          ctx.arc(screenX + 9, groundY - 25, 2, 0, Math.PI * 2);
          ctx.fill();
          drawSignboard(screenX, groundY - 160, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'classroom': {
          // Grand brick lecture hall with a central pediment and arched windows.
          ctx.fillStyle = '#702722';
          ctx.strokeStyle = '#AB3A31';
          ctx.lineWidth = 2;
          ctx.fillRect(screenX - 104, groundY - 128, 208, 128);
          ctx.strokeRect(screenX - 104, groundY - 128, 208, 128);

          ctx.fillStyle = '#4D1C19';
          ctx.beginPath();
          ctx.moveTo(screenX - 120, groundY - 128);
          ctx.lineTo(screenX, groundY - 170);
          ctx.lineTo(screenX + 120, groundY - 128);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#E5C8A3';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(screenX - 105, groundY - 126);
          ctx.lineTo(screenX, groundY - 162);
          ctx.lineTo(screenX + 105, groundY - 126);
          ctx.stroke();
          ctx.fillStyle = '#E5C8A3';
          ctx.fillRect(screenX - 111, groundY - 129, 222, 7);

          for (const x of [-68, 0, 68]) {
            const wx = screenX + x;
            ctx.fillStyle = '#1A2C3E';
            ctx.beginPath();
            ctx.roundRect(wx - 20, groundY - 112, 40, 54, 14);
            ctx.fill();
            ctx.strokeStyle = '#E5C8A3';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(wx, groundY - 109);
            ctx.lineTo(wx, groundY - 61);
            ctx.stroke();
          }
          ctx.fillStyle = '#351513';
          ctx.fillRect(screenX - 19, groundY - 51, 38, 51);
          ctx.strokeStyle = '#E5C8A3';
          ctx.strokeRect(screenX - 19, groundY - 51, 38, 51);
          ctx.fillStyle = '#E5C8A3';
          ctx.fillRect(screenX - 112, groundY - 6, 224, 6);
          drawSignboard(screenX, groundY - 166, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'library': {
          // Brick library tower with broad reading-room windows and visible shelves.
          ctx.fillStyle = '#702722';
          ctx.strokeStyle = '#AB3A31';
          ctx.lineWidth = 2;
          ctx.fillRect(screenX - 94, groundY - 150, 188, 150);
          ctx.strokeRect(screenX - 94, groundY - 150, 188, 150);
          ctx.fillStyle = '#E5C8A3';
          ctx.fillRect(screenX - 101, groundY - 151, 202, 9);
          ctx.fillRect(screenX - 98, groundY - 76, 196, 6);

          ctx.fillStyle = '#1A2C3E';
          ctx.fillRect(screenX - 70, groundY - 132, 140, 51);
          ctx.strokeStyle = '#E5C8A3';
          ctx.lineWidth = 3;
          ctx.strokeRect(screenX - 70, groundY - 132, 140, 51);

          const spineColors = ['#38BDF8', '#C65549', '#F59E0B', '#94A3B8', '#F43F5E'];
          for (let shelf = 0; shelf < 2; shelf++) {
            const sy = groundY - 111 + shelf * 25;
            for (let b = 0; b < 12; b++) {
              ctx.fillStyle = spineColors[(b + shelf * 2) % spineColors.length];
              ctx.fillRect(screenX - 65 + b * 11, sy, 8, 20);
            }
          }

          ctx.fillStyle = '#1A2C3E';
          ctx.fillRect(screenX - 75, groundY - 66, 150, 55);
          ctx.strokeStyle = '#E5C8A3';
          ctx.lineWidth = 2;
          ctx.strokeRect(screenX - 75, groundY - 66, 150, 55);
          for (const x of [-45, 0, 45]) {
            ctx.fillStyle = '#26374A';
            ctx.fillRect(screenX + x - 11, groundY - 61, 22, 46);
            ctx.strokeStyle = '#A74438';
            ctx.strokeRect(screenX + x - 11, groundY - 61, 22, 46);
          }
          drawSignboard(screenX, groundY - 164, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'canteen': {
          // Long, single-storey row of campus food shops with the G&G storefront.
          const shopLeft = screenX - 150;
          ctx.fillStyle = '#702722';
          ctx.strokeStyle = '#AB3A31';
          ctx.lineWidth = 2;
          ctx.fillRect(shopLeft, groundY - 91, 300, 91);
          ctx.strokeRect(shopLeft, groundY - 91, 300, 91);
          ctx.fillStyle = '#4D1C19';
          ctx.fillRect(shopLeft - 8, groundY - 101, 316, 12);
          ctx.fillStyle = '#E5C8A3';
          ctx.fillRect(shopLeft - 8, groundY - 89, 316, 5);

          const shopColors = ['#C65549', '#D6B978', '#A74438', '#8C2F28'];
          for (let i = 0; i < 4; i++) {
            const shopX = shopLeft + 8 + i * 73;
            ctx.fillStyle = '#1A2C3E';
            ctx.fillRect(shopX, groundY - 63, 59, 49);
            ctx.strokeStyle = '#E5C8A3';
            ctx.lineWidth = 2;
            ctx.strokeRect(shopX, groundY - 63, 59, 49);
            ctx.fillStyle = shopColors[i];
            ctx.fillRect(shopX, groundY - 73, 59, 10);
            ctx.fillStyle = '#351513';
            ctx.fillRect(shopX + 42, groundY - 33, 14, 19);
            ctx.strokeStyle = '#A74438';
            ctx.strokeRect(shopX + 42, groundY - 33, 14, 19);
          }

          ctx.fillStyle = '#F3E2C2';
          ctx.beginPath();
          ctx.roundRect(shopLeft + 10, groundY - 87, 64, 22, 4);
          ctx.fill();
          ctx.fillStyle = '#8C2F28';
          ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('G&G', shopLeft + 42, groundY - 71);

          for (const offset of [-100, -25, 55, 125]) {
            const tableX = screenX + offset;
            ctx.strokeStyle = '#D6B978';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(tableX, groundY + 1);
            ctx.lineTo(tableX, groundY - 17);
            ctx.moveTo(tableX - 16, groundY - 17);
            ctx.lineTo(tableX + 16, groundY - 17);
            ctx.moveTo(tableX - 10, groundY - 8);
            ctx.lineTo(tableX - 10, groundY + 1);
            ctx.moveTo(tableX + 10, groundY - 8);
            ctx.lineTo(tableX + 10, groundY + 1);
            ctx.stroke();
          }

          drawSignboard(screenX, groundY - 121, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'dhammaHall': {
          // Raised timber dhamma hall with layered Burmese roof tiers.
          ctx.fillStyle = '#5B392B';
          ctx.fillRect(screenX - 95, groundY - 65, 190, 60);
          ctx.strokeStyle = '#D6B978';
          ctx.lineWidth = 3;
          for (const x of [-78, -26, 26, 78]) {
            ctx.beginPath();
            ctx.moveTo(screenX + x, groundY - 65);
            ctx.lineTo(screenX + x, groundY);
            ctx.stroke();
          }
          ctx.fillStyle = '#D6B978';
          ctx.fillRect(screenX - 105, groundY - 8, 210, 8);
          ctx.fillStyle = '#702722';
          ctx.beginPath();
          ctx.moveTo(screenX - 122, groundY - 69);
          ctx.lineTo(screenX - 96, groundY - 116);
          ctx.lineTo(screenX + 96, groundY - 116);
          ctx.lineTo(screenX + 122, groundY - 69);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#D6B978';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(screenX - 108, groundY - 88);
          ctx.lineTo(screenX - 84, groundY - 128);
          ctx.lineTo(screenX + 84, groundY - 128);
          ctx.lineTo(screenX + 108, groundY - 88);
          ctx.closePath();
          ctx.fillStyle = '#8C2F28';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#D6B978';
          ctx.beginPath();
          ctx.moveTo(screenX, groundY - 151);
          ctx.lineTo(screenX - 11, groundY - 128);
          ctx.lineTo(screenX + 11, groundY - 128);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#F3E2C2';
          ctx.fillRect(screenX - 28, groundY - 54, 56, 22);
          ctx.fillStyle = '#5B392B';
          ctx.font = '600 11px "Noto Sans Myanmar", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('ဓမ္မာရုံ', screenX, groundY - 38);
          drawSignboard(screenX, groundY - 156, lm.titleMy, lm.titleEn, '#D6B978');
          break;
        }

        case 'pagoda': {
          // Golden campus stupa on a brick-red stepped base.
          ctx.fillStyle = '#702722';
          ctx.fillRect(screenX - 69, groundY - 14, 138, 14);
          ctx.fillStyle = '#AB3A31';
          ctx.fillRect(screenX - 78, groundY - 5, 156, 5);
          ctx.fillStyle = '#D6B978';
          ctx.fillRect(screenX - 57, groundY - 24, 114, 10);

          ctx.fillStyle = '#D6B978';
          ctx.beginPath();
          ctx.moveTo(screenX - 45, groundY - 24);
          ctx.lineTo(screenX - 35, groundY - 52);
          ctx.lineTo(screenX - 23, groundY - 70);
          ctx.quadraticCurveTo(screenX, groundY - 108, screenX + 23, groundY - 70);
          ctx.lineTo(screenX + 35, groundY - 52);
          ctx.lineTo(screenX + 45, groundY - 24);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#F3E2C2';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#E7C66A';
          ctx.beginPath();
          ctx.moveTo(screenX - 22, groundY - 70);
          ctx.lineTo(screenX, groundY - 119);
          ctx.lineTo(screenX + 22, groundY - 70);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#D6B978';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(screenX, groundY - 119);
          ctx.lineTo(screenX, groundY - 158);
          ctx.stroke();
          for (let ring = 0; ring < 4; ring++) {
            const y = groundY - 151 + ring * 7;
            ctx.beginPath();
            ctx.ellipse(screenX, y, 9 - ring, 2, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(screenX, groundY - 162, 4, 0, Math.PI * 2);
          ctx.fill();
          drawSignboard(screenX, groundY - 176, lm.titleMy, lm.titleEn, '#D6B978');
          break;
        }

        case 'sports': {
          // Sports field goalpost + floodlight tower + track turf strip
          ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
          ctx.fillRect(screenX - 110, groundY - 4, 220, 6);

          // Goalpost frame
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(screenX - 65, groundY);
          ctx.lineTo(screenX - 65, groundY - 68);
          ctx.lineTo(screenX + 65, groundY - 68);
          ctx.lineTo(screenX + 65, groundY);
          ctx.stroke();

          // Net grid lines
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
          ctx.lineWidth = 1;
          for (let nx = -55; nx <= 55; nx += 15) {
            ctx.beginPath();
            ctx.moveTo(screenX + nx, groundY - 68);
            ctx.lineTo(screenX + nx, groundY);
            ctx.stroke();
          }
          for (let ny = groundY - 54; ny < groundY; ny += 14) {
            ctx.beginPath();
            ctx.moveTo(screenX - 65, ny);
            ctx.lineTo(screenX + 65, ny);
            ctx.stroke();
          }

          // Stadium floodlight pole
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(screenX + 90, groundY);
          ctx.lineTo(screenX + 90, groundY - 130);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(screenX + 76, groundY - 136, 28, 10);

          drawSignboard(screenX, groundY - 150, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }

        case 'exit': {
          // Open Exit Gate archway + checkered finish strip + glowing green exit sign
          ctx.fillStyle = '#57211D';
          ctx.strokeStyle = '#C65549';
          ctx.lineWidth = 2.5;
          ctx.fillRect(screenX - 80, groundY - 140, 22, 140);
          ctx.strokeRect(screenX - 80, groundY - 140, 22, 140);
          ctx.fillRect(screenX + 58, groundY - 140, 22, 140);
          ctx.strokeRect(screenX + 58, groundY - 140, 22, 140);

          ctx.fillStyle = '#022C22';
          ctx.fillRect(screenX - 90, groundY - 166, 180, 30);
          ctx.strokeRect(screenX - 90, groundY - 166, 180, 30);

          ctx.fillStyle = '#F2A093';
          ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('EXIT GATE · FREEDOM', screenX, groundY - 146);

          // Checkered finish line on ground
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 6; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#AB3A31' : '#0F172A';
              ctx.fillRect(screenX - 18 + c * 6, groundY + r * 6, 6, 6);
            }
          }

          drawSignboard(screenX, groundY - 180, lm.titleMy, lm.titleEn, '#C65549');
          break;
        }
      }
      ctx.restore();
    };

    const drawTrainCrossing = (
      crossingScreenX: number,
      groundY: number,
      trainProgress: number,
      nowMs: number
    ) => {
      ctx.save();

      // Railway crossing at the halfway point.
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(crossingScreenX - 145, groundY - 6);
      ctx.lineTo(crossingScreenX - 145, groundY - 92);
      ctx.moveTo(crossingScreenX + 145, groundY - 6);
      ctx.lineTo(crossingScreenX + 145, groundY - 92);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(crossingScreenX - 150, groundY - 96, 10, 10);
      ctx.fillRect(crossingScreenX + 140, groundY - 96, 10, 10);

      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(crossingScreenX - 145, groundY - 86, 6, 0, Math.PI * 2);
      ctx.arc(crossingScreenX + 145, groundY - 86, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(crossingScreenX - 160, groundY - 12);
      ctx.lineTo(crossingScreenX + 160, groundY - 12);
      ctx.moveTo(crossingScreenX - 160, groundY - 26);
      ctx.lineTo(crossingScreenX + 160, groundY - 26);
      ctx.stroke();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      for (let x = crossingScreenX - 155; x <= crossingScreenX + 155; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x + 8, groundY - 32);
        ctx.stroke();
      }

      const gateSwing = Math.sin(trainProgress * Math.PI) * 0.22;
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(crossingScreenX - 145, groundY - 86);
      ctx.lineTo(
        crossingScreenX - 145 - Math.sin(gateSwing) * 118,
        groundY - 86 - Math.cos(gateSwing) * 118
      );
      ctx.moveTo(crossingScreenX + 145, groundY - 86);
      ctx.lineTo(
        crossingScreenX + 145 + Math.sin(gateSwing) * 118,
        groundY - 86 - Math.cos(gateSwing) * 118
      );
      ctx.stroke();

      // A full consist independent of the runner, moving right to left.
      // The locomotive leads the train on the left, as it does when travelling westbound.
      const trainWidth = 624;
      const cycle = (nowMs * 0.035) % 1500;
      const trainX = crossingScreenX + 820 - cycle - trainWidth;
      // Place the wheels on the railway bed (the crossing rails are at groundY - 12).
      const trainY = groundY - 30;
      const locomotiveWidth = 124;

      ctx.save();
      ctx.beginPath();
      ctx.rect(crossingScreenX - 420, groundY - 112, 840, 112);
      ctx.clip();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(trainX - 12, trainY - 52, trainWidth + 24, 52);

      ctx.fillStyle = '#334155';
      ctx.fillRect(trainX - 12, trainY - 56, trainWidth + 24, 8);

      // Locomotive at the front (left side for right-to-left travel).
      ctx.fillStyle = '#C65549';
      ctx.beginPath();
      ctx.roundRect(trainX, trainY - 44, locomotiveWidth, 44, [8, 4, 4, 8]);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(trainX, trainY);
      ctx.lineTo(trainX + 18, trainY - 44);
      ctx.lineTo(trainX + 52, trainY - 44);
      ctx.lineTo(trainX + 52, trainY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(trainX + 58, trainY - 36, 52, 24);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(trainX + 64, trainY - 30, 40, 12);

      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(trainX + 10, trainY - 8, 7, 0, Math.PI * 2);
      ctx.fill();

      // Five separate passenger/freight coaches behind the locomotive.
      for (let car = 0; car < 5; car++) {
        const carX = trainX + locomotiveWidth + car * 100;
        ctx.fillStyle = car % 2 === 0 ? '#A43F38' : '#B84D43';
        ctx.beginPath();
        ctx.roundRect(carX, trainY - 42, 92, 42, 5);
        ctx.fill();

        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(carX + 12, trainY - 34, 28, 18);
        ctx.fillRect(carX + 52, trainY - 34, 28, 18);

        ctx.fillStyle = '#1E293B';
        ctx.fillRect(carX + 44, trainY - 34, 4, 18);
        ctx.fillRect(carX + 88, trainY - 42, 4, 42);

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(carX + 24, trainY + 2, 9, 0, Math.PI * 2);
        ctx.arc(carX + 68, trainY + 2, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(trainX + 30, trainY + 2, 10, 0, Math.PI * 2);
      ctx.arc(trainX + 94, trainY + 2, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      ctx.restore();
    };

    const drawStudentRunner = (
      x: number,
      groundY: number,
      distance: number,
      speed: number,
      nowMs: number,
      isIntro: boolean,
      introAmt: number,
      isVictory: boolean,
      isCaught: boolean,
      isMenu: boolean
    ) => {
      ctx.save();
      ctx.translate(x, groundY);

      const isTypingActive = nowMs - lastKeyPulse < 260;
      const isError = nowMs - errorPulse < 220;
      const dancePhase = nowMs * 0.012;
      const takeoffProgress =
        isIntro && !isMenu
          ? Math.min(1, Math.max(0, (introAmt - 0.58) / 0.42))
          : 0;

      // Speed dust trail
      if (speed > 3 && !isIntro && !isVictory && !isCaught) {
        for (let i = 0; i < 3; i++) {
          const offset = ((nowMs * 0.08 + i * 19) % 36);
          ctx.fillStyle = `rgba(16, 185, 129, ${Math.max(0, 0.4 - offset / 90)})`;
          ctx.beginPath();
          ctx.arc(-16 - offset, -6 - (i % 2) * 5, 3 + (i % 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const lean = isVictory
        ? Math.sin(dancePhase) * 0.08
        : isCaught
          ? 0.12
          : isIntro
            ? 0.05 + takeoffProgress * 0.2
            : Math.min(0.28, speed * 0.032);
      const phase = isVictory
        ? dancePhase
        : isCaught
          ? 0
          : isIntro
            ? takeoffProgress * Math.PI * 4
            : distance * 1.9;
      const bounce = isVictory
        ? 5 + Math.sin(dancePhase * 2) * 4
        : isCaught
          ? Math.sin(dancePhase * 3) * 1.5
          : isIntro
            ? Math.sin(introAmt * 18) * 1.5 +
              takeoffProgress * Math.abs(Math.sin(phase)) * 4
            : Math.abs(Math.sin(phase)) * 4;

      ctx.translate(0, -bounce);
      ctx.rotate(lean);

      // Traditional woven Shan cloth shoulder bag (လွယ်အိတ်)
      ctx.fillStyle = '#B91C1C';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-14, -30, 11, 14, 2);
      ctx.fill();
      ctx.stroke();
      // Woven stripe detail on Shan bag
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-13, -24, 9, 2.5);
      // Bag strap across chest
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-2, -45);
      ctx.lineTo(-9, -28);
      ctx.stroke();

      // Feet & Burmese flip-flops (ညှပ်ဖိနပ်) stepping underneath the Paso
      const legSwing = isVictory
        ? Math.sin(dancePhase) * 0.62
        : isCaught
          ? 0
          : isIntro
            ? isMenu
              ? 0.12
              : (1 - takeoffProgress) * 0.12 +
                takeoffProgress * Math.sin(phase) * 0.62
            : Math.sin(phase) * 0.62;
      const strideX = isCaught || (isIntro && isMenu)
        ? 0
        : Math.sin(phase) * (isVictory ? 5 : 9) * (isIntro ? takeoffProgress : 1);
      const drawAnkleFoot = (offsetX: number, liftY: number, shade: string) => {
        ctx.save();
        // Lower leg / ankle
        ctx.strokeStyle = shade;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(offsetX * 0.4, -10);
        ctx.lineTo(offsetX, -2 - liftY);
        ctx.stroke();
        // Burmese slipper (ညှပ်ဖိနပ်)
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#DF7466';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(offsetX - 3, -3 - liftY, 9, 3, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      const backLift =
        isCaught || (isIntro && isMenu)
          ? 0
          : Math.max(0, -Math.cos(phase)) * 4 * (isIntro ? takeoffProgress : 1);
      const frontLift =
        isCaught || (isIntro && isMenu)
          ? 0
          : Math.max(0, Math.cos(phase)) * 4 * (isIntro ? takeoffProgress : 1);
      drawAnkleFoot(-strideX, backLift, '#D6B18D');
      drawAnkleFoot(strideX, frontLift, '#F3D2B3');

      // Traditional Myanmar Paso / Longyi (ပုဆိုး) with dynamic stride flare & plaid pattern
      const frontHemX = 6 + Math.max(3, Math.abs(strideX) * 0.75) * (isIntro ? takeoffProgress : 1);
      const backHemX = -7 - Math.max(2, Math.abs(strideX) * 0.65) * (isIntro ? takeoffProgress : 1);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6, -25);
      ctx.lineTo(6, -25);
      ctx.lineTo(frontHemX, -7);
      ctx.lineTo(backHemX, -7);
      ctx.closePath();
      ctx.fillStyle = isError ? '#9F1239' : '#065F46';
      ctx.fill();

      // Clip plaid/checkered Paso lines inside the Longyi silhouette
      ctx.clip();
      ctx.strokeStyle = isError ? '#FB7185' : '#34D399';
      ctx.lineWidth = 1;
      for (let py = -22; py <= -9; py += 5) {
        ctx.beginPath();
        ctx.moveTo(-16, py);
        ctx.lineTo(16, py);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      for (let px = -12; px <= 12; px += 5) {
        ctx.beginPath();
        ctx.moveTo(px, -26);
        ctx.lineTo(px, -6);
        ctx.stroke();
      }
      ctx.restore();

      // Paso outline & waist fold (ခါးပုံစ)
      ctx.strokeStyle = isError ? '#FDA4AF' : '#10B981';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6, -25);
      ctx.lineTo(6, -25);
      ctx.lineTo(frontHemX, -7);
      ctx.lineTo(backHemX, -7);
      ctx.closePath();
      ctx.stroke();

      // White Burmese student shirt / Taikpon (အင်္ကျီအဖြူ)
      ctx.fillStyle = isError ? '#FECDD3' : '#F8FAFC';
      ctx.strokeStyle = isError ? '#F43F5E' : '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-6.5, -46, 13, 21, 3);
      ctx.fill();
      ctx.stroke();

      // Mandarin collar + button placket
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-3.5, -48, 7, 3);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(1.5, -45);
      ctx.lineTo(1.5, -28);
      ctx.stroke();

      // Back arm swinging in white sleeve
      ctx.save();
      ctx.translate(-2, -43);
      ctx.rotate(
        isVictory || isCaught
          ? 1.95 + Math.sin(dancePhase) * 0.18
          : legSwing * 0.7
      );
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-4, 11);
      ctx.stroke();
      ctx.restore();

      // Head + neat dark Burmese student hair
      ctx.fillStyle = isError ? '#FDA4AF' : '#F3D2B3';
      ctx.beginPath();
      ctx.arc(1, -55, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Hair crown
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0.5, -56.5, 7.5, Math.PI * 0.92, Math.PI * 2.02);
      ctx.quadraticCurveTo(4, -60, -6.5, -55);
      ctx.fill();
      ctx.stroke();

      // Front arm in white sleeve holding spray can
      const armSwing = isVictory
        ? -1.48 + Math.sin(dancePhase) * 0.2
        : isCaught
          ? -1.25 + Math.sin(dancePhase) * 0.12
          : isIntro
            ? isMenu
              ? -0.9 + Math.sin(introAmt * 22) * 0.35
              : (1 - takeoffProgress) *
                  (-0.9 + Math.sin(introAmt * 22) * 0.35) -
                takeoffProgress * legSwing * 0.8
            : -legSwing * 0.8;
      ctx.save();
      ctx.translate(2, -43);
      ctx.rotate(armSwing);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(9, 8);
      ctx.stroke();
      // Hand
      ctx.fillStyle = '#F3D2B3';
      ctx.beginPath();
      ctx.arc(10, 9, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (!isVictory && !isCaught && (!isIntro || isMenu || takeoffProgress < 0.6)) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(9, 4, 5, 9);
        if (isIntro && (isMenu || takeoffProgress < 0.2)) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
          for (let p = 0; p < 5; p++) {
            ctx.beginPath();
            ctx.arc(16 + ((nowMs * 0.05 + p * 7) % 16), 2 + (p - 2) * 3, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // Active typing kinetic ring pulse
      if (isTypingActive && !isIntro && !isVictory && !isCaught) {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -34, 24, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      }

      // Label above student
      ctx.rotate(-lean);
      ctx.fillStyle = isVictory ? '#FDE68A' : isCaught ? '#FDA4AF' : '#F2A093';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isVictory ? 'FREE!' : isCaught ? 'CAUGHT!' : 'STUDENT', 0, -72);

      ctx.restore();
    };

    const drawSecurityGuard = (
      x: number,
      groundY: number,
      distance: number,
      speed: number,
      gap: number,
      isIntro: boolean,
      introAmt: number,
      isCatching = false
    ) => {
      ctx.save();
      ctx.translate(x, groundY);

      const lean = isCatching ? -0.12 : Math.min(0.24, speed * 0.028);
      const phase = isCatching ? 0 : distance * 1.75;
      const bounce = isCatching ? 0 : Math.abs(Math.sin(phase)) * 3.5;

      // Flashlight beam cone pointing toward the student
      if (!isCatching) {
        const coneAlpha = gap < 10 ? 0.24 : 0.14;
        const grad = ctx.createLinearGradient(12, -38, 175, -38);
        grad.addColorStop(0, `rgba(250, 204, 21, ${coneAlpha})`);
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(12, -38);
        ctx.lineTo(175, -82);
        ctx.lineTo(175, 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.translate(0, -bounce);
      ctx.rotate(lean);

      // Guard uniform trousers
      const legSwing = isCatching ? 0 : Math.sin(phase) * 0.6;
      const drawLeg = (swing: number, color: string) => {
        ctx.save();
        ctx.translate(0, -26);
        ctx.rotate(swing);
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(3, 13);
        ctx.lineTo(-2, 25);
        ctx.stroke();
        ctx.restore();
      };
      drawLeg(-legSwing, '#1E3A8A');
      drawLeg(legSwing, '#1D4ED8');

      // Blue security uniform shirt + utility belt
      ctx.fillStyle = '#2563EB';
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-7.5, -50, 15, 24, 3);
      ctx.fill();
      ctx.stroke();

      // Shoulder epaulette & chest badge
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(-6.5, -50, 5, 2.5);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(2, -45, 3.5, 4);

      // Belt & brass buckle
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-7.5, -30, 15, 3.5);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, -30.5, 4, 4.5);

      // Head + Blue Guard Peaked Cap
      ctx.fillStyle = '#F3D2B3';
      ctx.beginPath();
      ctx.arc(1, -58, 7.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E40AF';
      ctx.fillRect(-7, -67, 15, 6);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-1, -66, 3, 3);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(4, -63, 7, 2);

      // Flashlight arm in blue sleeve
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -45);
      ctx.lineTo(isCatching ? -16 : 14, -39);
      ctx.stroke();
      if (isCatching) {
        ctx.fillStyle = '#F3D2B3';
        ctx.beginPath();
        ctx.arc(-17, -39, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(12, -41, 7, 4);
      }

      ctx.rotate(-lean);

      // Alert badge if close or during intro whistle
      if (isCatching || (isIntro && introAmt > 0.55) || gap < 10) {
        ctx.fillStyle = '#EF4444';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          isCatching ? 'GOT YOU!' : isIntro ? '! HEY, STOP!' : '! CLOSING IN',
          0,
          -88
        );
      }

      ctx.fillStyle = isCatching ? '#FCA5A5' : '#60A5FA';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SECURITY', 0, -74);

      ctx.restore();
    };

    const drawCampusDecorations = (
      groundY: number,
      cameraX: number,
      canvasWidth: number
    ) => {
      const drawAsset = (
        image: HTMLImageElement,
        meter: number,
        height: number,
        bottomOffset = 36
      ) => {
        if (!image.complete || image.naturalWidth === 0) return;
        const width =
          height * (image.naturalWidth / image.naturalHeight);
        const screenX = meter * PIXELS_PER_METER - cameraX;
        if (screenX < -width || screenX > canvasWidth + width) return;
        ctx.save();
        ctx.drawImage(
          image,
          screenX - width / 2,
          groundY - height + bottomOffset,
          width,
          height
        );
        ctx.restore();
      };

      drawAsset(mainBuildingImage, 120, 1200, 450);

      const frontPillarHeight = 180;
      const frontPillarSpacing = 8;
      for (let i = -2; i <= 2; i++) {
        const meter = 120 + i * frontPillarSpacing;
        drawAsset(pillarImage, meter, frontPillarHeight, 36);
      }
      drawAsset(palmRockFeatureImage, 120, 450, 120);

      const pillarHeight = 315;
      const firstMeter = 6;
      const spacingMeters = 9.33;
      const treeHeight = pillarHeight * 2.00;
      drawAsset(waterfallPondImage, 151, pillarHeight * 1.00, 36);
      drawAsset(signboardGateImage, 158, pillarHeight * 0.75, 1);
      drawAsset(whiteBenchesImage, 167, 130, 36);
      drawAsset(whiteBenchesImage, 193, 130, 36);
      drawAsset(weLoveSignImage, 180, pillarHeight * 1.75, 200);
      drawAsset(largeTreeImage, 95, treeHeight, 80);
      drawAsset(largeTreeImage, 145, treeHeight, 80);

      for (let i = 0; i < 10; i++) {
        const meter = firstMeter + i * spacingMeters;
        drawAsset(pillarImage, meter, pillarHeight, 36);
      }

      drawAsset(rockGardenImage, firstMeter + 1.5 * spacingMeters, pillarHeight * 0.4, 12);
      drawAsset(birdCageImage, firstMeter + 3.5 * spacingMeters, pillarHeight * 0.55, 18);
      drawAsset(brickBenchImage, firstMeter + 5.5 * spacingMeters, pillarHeight * 0.25, 18);
      drawAsset(gardenBedImage, firstMeter + 7.5 * spacingMeters, pillarHeight * 0.45, 42);

      const lastPillarMeter = firstMeter + 9 * spacingMeters;
      drawAsset(woodenSignGateImage, lastPillarMeter - 2.5, pillarHeight * 0.75, 28);
    };

    let smoothedCameraX: number | null = null;
    let lastFrameAt = 0;

    const render = () => {
      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const nowMs = performance.now();
      const frameSeconds = lastFrameAt
        ? Math.min(0.05, (nowMs - lastFrameAt) / 1000)
        : 1 / 60;
      lastFrameAt = nowMs;

      ctx.save();
      ctx.scale(dpr, dpr);

      const s = stateRef.current;
      const groundY = Math.floor(h * 0.80);
      const isMenuBg =
        (s.gameState === 'MAIN_MENU' || s.gameState === 'LEVEL_SELECT') &&
        !s.previewMode;
      const isVictory = s.gameState === 'VICTORY';
      const isCaught = s.gameState === 'GAME_OVER';

      // Camera positions student around 58% of width so guard behind is visible when within ~20m
      const playerWorldX = s.playerDistance * PIXELS_PER_METER;
      const guardWorldX = s.guardDistance * PIXELS_PER_METER;
      const victoryStep = isVictory ? Math.min(8 * PIXELS_PER_METER, w * 0.18) : 0;
      const menuPaintProgress = ((nowMs % 5200) / 5200) * 0.64;
      const targetCameraX = s.previewMode
        ? s.previewMeter * PIXELS_PER_METER - w * 0.5
        : isMenuBg
          ? -w * 0.72
          : s.gameState === 'INTRO_GRAFFITI'
            ? -w * 0.72
            : playerWorldX + victoryStep - w * 0.58;
      if (smoothedCameraX === null) {
        smoothedCameraX = targetCameraX;
      } else {
        const easing = 1 - Math.exp(-frameSeconds * 5.5);
        smoothedCameraX += (targetCameraX - smoothedCameraX) * easing;
      }
      const cameraX = smoothedCameraX;

      drawGridBackground(w, h, cameraX, groundY, s.trackLength);
      drawCampusDecorations(groundY, cameraX, w);

      if (!isMenuBg) {
        const trainMidpoint = s.trackLength * 0.5;
        if (
          s.gameState === 'PLAYING' ||
          s.gameState === 'COUNTDOWN' ||
          s.gameState === 'INTRO_GRAFFITI' ||
          s.gameState === 'VICTORY'
        ) {
          const crossingWorldX = trainMidpoint * PIXELS_PER_METER;
          drawTrainCrossing(
            crossingWorldX - cameraX,
            groundY,
            0.5,
            nowMs
          );
        }
      }

      const landmarks = getLandmarksForTrack(s.trackLength);
      for (const lm of landmarks) {
        if (lm.kind !== 'entrance' && lm.kind !== 'exit') continue;
        const lmScreenX = lm.distance * PIXELS_PER_METER - cameraX;
        drawLandmark(
          lm,
          lmScreenX,
          groundY,
          w,
          isMenuBg ? menuPaintProgress : s.introProgress,
          s.gameState
        );
      }

      const victoryCameraProgress = isVictory
        ? Math.min(
            victoryStep,
            Math.max(0, cameraX - (playerWorldX - w * 0.58))
          )
        : 0;
      const playerScreenX =
        playerWorldX - cameraX + victoryCameraProgress;
      const guardScreenX = guardWorldX - cameraX;
      const gap = Math.max(0, s.playerDistance - s.guardDistance);

      // Draw Security Guard (if on screen, or draw off-screen edge indicator)
      if (!s.previewMode && !isMenuBg && !isCaught) {
        if (guardScreenX > -60) {
          drawSecurityGuard(
            guardScreenX,
            groundY,
            s.guardDistance,
            s.guardSpeed,
            gap,
            s.gameState === 'INTRO_GRAFFITI',
            s.introProgress
          );
        } else {
          // Off-screen left edge guard tracker
          ctx.save();
          const pulse = 0.7 + Math.sin(nowMs * 0.008) * 0.3;
          ctx.fillStyle = `rgba(239, 68, 68, ${0.85 * pulse})`;
          ctx.beginPath();
          ctx.roundRect(14, groundY - 62, 132, 32, 6);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`← GUARD -${gap.toFixed(1)}m`, 22, groundY - 42);
          ctx.restore();
        }
      }

      if (!s.previewMode) drawStudentRunner(
        playerScreenX,
        groundY + 40,
        s.playerDistance,
        s.playerSpeed,
        nowMs,
        isMenuBg || s.gameState === 'INTRO_GRAFFITI',
        isMenuBg ? menuPaintProgress : s.introProgress,
        isVictory,
        isCaught,
        isMenuBg
      );

      if (isCaught) {
        drawSecurityGuard(
          playerScreenX + 12,
          groundY,
          s.guardDistance,
          s.guardSpeed,
          gap,
          false,
          s.introProgress,
          true
        );
      }

      // Red vignette edge warning when guard is very close (< 8m)
      if (s.gameState === 'PLAYING' && gap < 8) {
        const danger = Math.max(0, (8 - gap) / 8);
        const vig = ctx.createLinearGradient(0, 0, w * 0.28, 0);
        vig.addColorStop(0, `rgba(239, 68, 68, ${0.32 * danger})`);
        vig.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w * 0.28, h);
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
      aria-label="Yadanabon campus chase viewport"
    />
  );
};
