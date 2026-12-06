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
  bg.addColorStop(0, '#0B0E11');
  bg.addColorStop(0.55, '#11171E');
  bg.addColorStop(1, '#090C0F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle top radial glow
  const glow = ctx.createRadialGradient(840, 260, 40, 840, 260, 560);
  glow.addColorStop(0, 'rgba(212, 243, 74, 0.14)');
  glow.addColorStop(1, 'rgba(212, 243, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Brand emblem + WattFlow wordmark
  drawRoundedRect(ctx, 88, 120, 92, 92, 24);
  ctx.fillStyle = '#14191F';
  ctx.fill();
  ctx.strokeStyle = '#242D38';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Lightning bolt inside badge
  ctx.fillStyle = '#D4F34A';
  ctx.beginPath();
  ctx.moveTo(143, 138);
  ctx.lineTo(116, 174);
  ctx.lineTo(136, 174);
  ctx.lineTo(126, 198);
  ctx.lineTo(154, 162);
  ctx.lineTo(134, 162);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F2F5F8';
  ctx.font = '700 46px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText('WattFlow', 206, 182);

  // Season title
  ctx.fillStyle = '#8999AC';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText(payload.weekLabel.toUpperCase(), 88, 310);

  ctx.fillStyle = '#F2F5F8';
  ctx.font = '700 54px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText(payload.seasonName.slice(0, 34), 88, 384);

  // Hero completion metric
  ctx.fillStyle = '#D4F34A';
  ctx.font = '800 220px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  ctx.fillText(`${payload.completionPercent}%`, 84, 650);

  ctx.fillStyle = '#A6B4C4';
  ctx.font = '600 36px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  const completionSub =
    payload.lang === 'vi'
      ? `${payload.completedRides}/${payload.totalRides} buổi đạp đã hoàn thành`
      : `${payload.completedRides}/${payload.totalRides} rides completed`;
  ctx.fillText(completionSub, 90, 720);

  // 2x2 Stat Tiles
  const isVi = payload.lang === 'vi';
  const cards = [
    {
      label: isVi ? 'Cân nặng hiện tại' : 'Current Weight',
      value: `${payload.currentWeightKg.toFixed(1)} kg`,
      accent: '#F2F5F8',
    },
    {
      label: isVi ? 'Thay đổi cân nặng' : 'Weight Change',
      value:
        payload.weightDeltaKg <= 0
          ? `${payload.weightDeltaKg.toFixed(1)} kg`
          : `+${payload.weightDeltaKg.toFixed(1)} kg`,
      accent: '#34D399',
    },
    {
      label: isVi ? 'Chuỗi tuần (>=80%)' : 'Weekly Streak',
      value: `${payload.weeklyStreak} ${isVi ? 'tuần' : 'wks'}`,
      accent: '#38BDF8',
    },
    {
      label: isVi ? 'Ngưỡng FTP & W/kg' : 'FTP & W/kg',
      value:
        payload.ftpWatts && payload.wPerKg
          ? `${payload.ftpWatts}W · ${payload.wPerKg.toFixed(2)}`
          : isVi
            ? 'Chưa đo'
            : 'Pending',
      accent: '#D4F34A',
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
    ctx.fillStyle = '#14191F';
    ctx.fill();
    ctx.strokeStyle = '#242D38';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#8999AC';
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    ctx.fillText(card.label, x + 36, y + 72);

    ctx.fillStyle = card.accent;
    ctx.font = '700 58px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
    ctx.fillText(card.value, x + 36, y + 188);
  });

  // Footer
  ctx.fillStyle = '#5C6B7E';
  ctx.fillRect(88, 1660, 904, 2);

  ctx.fillStyle = '#A6B4C4';
  ctx.font = '500 30px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText(
    isVi ? 'Lộ trình Đạp xe & Giảm cân Bền vững' : 'Structured Indoor + Outdoor Cycling PWA',
    88,
    1735,
  );

  ctx.fillStyle = '#D4F34A';
  ctx.font = '700 30px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
  ctx.fillText('wattflow.duypham.me', 88, 1790);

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
