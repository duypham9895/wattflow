import { TOKENS } from '../design/tokens';
import type { Language } from '../types/wattflow';

export interface ShareCardPayload {
  lang: Language;
  seasonName: string;
  weekLabel: string;
  completionPercent: number;
  completedRides: number;
  totalRides: number;
  weeklyStreak: number;
  weightDeltaKg: number;
  currentWeightKg: number;
  ftpWatts: number | null;
  wPerKg: number | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderShareCardCanvas(payload: ShareCardPayload): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d')!;

  // Background gradient (dark sport atmosphere)
  const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
  bg.addColorStop(0, TOKENS.color.surface.app);
  bg.addColorStop(0.55, TOKENS.color.surface.card);
  bg.addColorStop(1, TOKENS.color.surface.app);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle top radial glow
  const glow = ctx.createRadialGradient(840, 260, 40, 840, 260, 560);
  glow.addColorStop(0, 'rgba(212, 243, 74, 0.14)');
  glow.addColorStop(1, 'rgba(212, 243, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Canonical WattFlow squircle mark (92x92 at x=88, y=120)
  ctx.save();
  ctx.translate(88, 120);
  ctx.scale(92 / 512, 92 / 512);

  drawRoundedRect(ctx, 0, 0, 512, 512, 112);
  ctx.fillStyle = TOKENS.color.surface.app;
  ctx.fill();

  drawRoundedRect(ctx, 20, 20, 472, 472, 96);
  ctx.strokeStyle = TOKENS.color.border.rule;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(126, 328);
  ctx.bezierCurveTo(96, 270, 104, 196, 150, 148);
  ctx.bezierCurveTo(198, 98, 274, 92, 332, 132);
  ctx.strokeStyle = TOKENS.color.brand.cadenceArc;
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(386, 184);
  ctx.bezierCurveTo(416, 242, 408, 316, 362, 364);
  ctx.bezierCurveTo(314, 414, 238, 420, 180, 380);
  ctx.strokeStyle = TOKENS.color.brand.cadenceTrack;
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(278, 134);
  ctx.lineTo(198, 266);
  ctx.lineTo(262, 266);
  ctx.lineTo(234, 378);
  ctx.lineTo(318, 242);
  ctx.lineTo(252, 242);
  ctx.closePath();
  ctx.fillStyle = TOKENS.color.brand.volt;
  ctx.strokeStyle = TOKENS.color.brand.volt;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = TOKENS.color.ink.primary;
  ctx.font = '700 46px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText(TOKENS.brand.name, 206, 182);

  // Season title
  ctx.fillStyle = TOKENS.color.ink.muted;
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText(payload.weekLabel.toUpperCase(), 88, 310);

  ctx.fillStyle = TOKENS.color.ink.primary;
  ctx.font = '700 54px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText(payload.seasonName.slice(0, 34), 88, 384, 904);

  // Hero completion metric
  ctx.fillStyle = TOKENS.color.brand.volt;
  ctx.font = '800 220px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText(`${payload.completionPercent}%`, 84, 650, 908);

  ctx.fillStyle = TOKENS.color.ink.secondary;
  ctx.font = '600 36px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  const completionSub =
    payload.lang === 'vi'
      ? `${payload.completedRides}/${payload.totalRides} buổi đạp đã hoàn thành`
      : `${payload.completedRides}/${payload.totalRides} rides completed`;
  ctx.fillText(completionSub, 90, 720, 900);

  // 2x2 Stat Tiles
  const isVi = payload.lang === 'vi';
  const cards = [
    {
      label: isVi ? 'Cân nặng hiện tại' : 'Current Weight',
      value: `${payload.currentWeightKg.toFixed(1)} kg`,
      accent: TOKENS.color.ink.primary,
    },
    {
      label: isVi ? 'Thay đổi cân nặng' : 'Weight Change',
      value:
        payload.weightDeltaKg <= 0
          ? `${payload.weightDeltaKg.toFixed(1)} kg`
          : `+${payload.weightDeltaKg.toFixed(1)} kg`,
      accent: TOKENS.color.mode.outdoor.base,
    },
    {
      label: isVi ? 'Chuỗi tuần (>=80%)' : 'Weekly Streak',
      value: `${payload.weeklyStreak} ${isVi ? 'tuần' : 'wks'}`,
      accent: TOKENS.color.mode.indoor.base,
    },
    {
      label: isVi ? 'Ngưỡng FTP & W/kg' : 'FTP & W/kg',
      value:
        payload.ftpWatts && payload.wPerKg
          ? `${payload.ftpWatts}W · ${payload.wPerKg.toFixed(2)}`
          : isVi
            ? 'Chưa đo'
            : 'Pending',
      accent: TOKENS.color.brand.volt,
    },
  ];

  const startY = 850;
  const tileW = 434;
  const tileH = 290;
  const gap = 36;

  cards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 88 + col * (tileW + gap);
    const y = startY + row * (tileH + gap);

    drawRoundedRect(ctx, x, y, tileW, tileH, 32);
    ctx.fillStyle = TOKENS.color.surface.card;
    ctx.fill();
    ctx.strokeStyle = TOKENS.color.border.rule;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = TOKENS.color.ink.muted;
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    ctx.fillText(card.label, x + 36, y + 72, tileW - 72);

    ctx.fillStyle = card.accent;
    ctx.font = '700 58px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
    ctx.fillText(card.value, x + 36, y + 188, tileW - 72);
  });

  // Footer
  ctx.fillStyle = TOKENS.color.border.rule;
  ctx.fillRect(88, 1660, 904, 2);

  ctx.fillStyle = TOKENS.color.ink.secondary;
  ctx.font = '500 30px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText(
    isVi ? TOKENS.brand.tagline.vi : TOKENS.brand.tagline.en,
    88,
    1735,
    904,
  );

  ctx.fillStyle = TOKENS.color.brand.volt;
  ctx.font = '700 30px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText(TOKENS.brand.domain, 88, 1790, 904);

  return canvas;
}

export function renderShareCardDataUrl(payload: ShareCardPayload): string {
  return renderShareCardCanvas(payload).toDataURL('image/png');
}

export function renderShareCardBlob(
  payload: ShareCardPayload,
): Promise<Blob | null> {
  const canvas = renderShareCardCanvas(payload);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
