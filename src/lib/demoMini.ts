/**
 * Generates an original, shaded zenithal-primed miniature knight figurine on an
 * offscreen canvas (720x860) so users can test click-to-select, magic wand,
 * brush touch-ups, and real miniature paint matching immediately with zero
 * external network dependencies.
 */
export function createDemoMiniCanvas(): HTMLCanvasElement {
  const w = 720;
  const h = 860;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Neutral dark photography backdrop (subtle radial vignette)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 60, w * 0.5, h * 0.5, w * 0.85);
  bg.addColorStop(0, '#32353d');
  bg.addColorStop(0.65, '#212329');
  bg.addColorStop(1, '#17181d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Helper for zenithal-lit gradient (top-left bright white-gray -> bottom-right dark gray)
  const zenithal = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    hi = '#e6e8ec',
    mid = '#9ea3ad',
    lo = '#3d414a'
  ) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, hi);
    g.addColorStop(0.48, mid);
    g.addColorStop(1, lo);
    return g;
  };

  // Ground contact shadow under base
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(360, 775, 195, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Flowing Cloak (behind armor, distinct tone for crisp Magic Wand & SAM selection)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(235, 290);
  ctx.bezierCurveTo(165, 370, 140, 560, 125, 725);
  ctx.quadraticCurveTo(230, 745, 325, 718);
  ctx.lineTo(445, 720);
  ctx.quadraticCurveTo(530, 735, 575, 705);
  ctx.bezierCurveTo(555, 540, 530, 385, 480, 290);
  ctx.closePath();
  ctx.fillStyle = zenithal(220, 280, 480, 740, '#c8ccd4', '#7e838e', '#2d3038');
  ctx.fill();
  // Cloak folds (zenithal ridges & crevices)
  const folds = [
    [225, 340, 175, 715],
    [275, 370, 255, 710],
    [455, 360, 495, 705],
    [495, 350, 545, 695],
  ];
  for (const [fx0, fy0, fx1, fy1] of folds) {
    ctx.strokeStyle = 'rgba(20,22,26,0.45)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    ctx.quadraticCurveTo((fx0 + fx1) / 2 - 12, (fy0 + fy1) / 2, fx1, fy1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(235,238,244,0.28)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx0 + 7, fy0);
    ctx.quadraticCurveTo((fx0 + fx1) / 2 - 5, (fy0 + fy1) / 2, fx1 + 7, fy1);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Sculpted Miniature Round Base (classic 32mm beveled gaming base)
  ctx.save();
  // Beveled rim
  ctx.beginPath();
  ctx.moveTo(190, 738);
  ctx.lineTo(208, 700);
  ctx.lineTo(512, 700);
  ctx.lineTo(530, 738);
  ctx.ellipse(360, 738, 170, 32, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = zenithal(220, 700, 500, 770, '#7c818c', '#4a4e57', '#23262c');
  ctx.fill();
  // Top rocky texture surface
  ctx.beginPath();
  ctx.ellipse(360, 704, 154, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = zenithal(260, 676, 460, 732, '#c5c9d1', '#8b909b', '#4d515b');
  ctx.fill();
  // Small sculpted tactical rock
  ctx.beginPath();
  ctx.moveTo(240, 712);
  ctx.lineTo(268, 676);
  ctx.lineTo(318, 682);
  ctx.lineTo(335, 714);
  ctx.closePath();
  ctx.fillStyle = zenithal(265, 675, 315, 716, '#dadde3', '#969ba6', '#4a4e57');
  ctx.fill();
  ctx.restore();

  // 4. Armored Greaves & Boots
  ctx.save();
  // Left leg
  ctx.beginPath();
  ctx.moveTo(286, 518);
  ctx.lineTo(258, 675);
  ctx.lineTo(245, 704);
  ctx.lineTo(322, 704);
  ctx.lineTo(336, 525);
  ctx.closePath();
  ctx.fillStyle = zenithal(265, 518, 330, 704, '#e2e5eb', '#9fa5b0', '#41454f');
  ctx.fill();
  // Right leg
  ctx.beginPath();
  ctx.moveTo(384, 525);
  ctx.lineTo(398, 704);
  ctx.lineTo(476, 704);
  ctx.lineTo(460, 670);
  ctx.lineTo(434, 518);
  ctx.closePath();
  ctx.fillStyle = zenithal(390, 518, 470, 704, '#d8dce3', '#9297a3', '#383c45');
  ctx.fill();
  // Knee pads
  for (const [kx, ky] of [
    [295, 595],
    [426, 595],
  ]) {
    ctx.beginPath();
    ctx.ellipse(kx, ky, 30, 24, 0, 0, Math.PI * 2);
    ctx.fillStyle = zenithal(kx - 16, ky - 22, kx + 18, ky + 22, '#f1f3f7', '#adb3be', '#494e58');
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,26,0.5)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();

  // 5. Tabard / Loincloth (center cloth between legs)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(324, 480);
  ctx.lineTo(396, 480);
  ctx.lineTo(410, 668);
  ctx.lineTo(360, 692);
  ctx.lineTo(310, 668);
  ctx.closePath();
  ctx.fillStyle = zenithal(325, 480, 400, 688, '#eef0f4', '#b7bcc6', '#5e636e');
  ctx.fill();
  ctx.strokeStyle = 'rgba(28,31,38,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 6. Breastplate & Torso Armor
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(255, 290);
  ctx.quadraticCurveTo(360, 260, 465, 290);
  ctx.lineTo(445, 465);
  ctx.quadraticCurveTo(360, 495, 275, 465);
  ctx.closePath();
  ctx.fillStyle = zenithal(275, 265, 445, 485, '#eff1f5', '#aab0bc', '#464b55');
  ctx.fill();
  ctx.strokeStyle = 'rgba(24,26,32,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Chest center ridge & gorget highlight
  ctx.beginPath();
  ctx.moveTo(360, 278);
  ctx.lineTo(360, 476);
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Sculpted chest emblem (trim)
  ctx.beginPath();
  ctx.moveTo(360, 316);
  ctx.lineTo(392, 348);
  ctx.lineTo(360, 398);
  ctx.lineTo(328, 348);
  ctx.closePath();
  ctx.fillStyle = zenithal(332, 316, 388, 398, '#f8f9fb', '#c7ccd6', '#676c77');
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,27,34,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // 7. Leather Belt & Buckle
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(272, 448, 176, 36, 8);
  ctx.fillStyle = zenithal(272, 448, 448, 484, '#a2a7b2', '#6a6f7a', '#353840');
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,20,25,0.65)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Buckle
  ctx.beginPath();
  ctx.roundRect(338, 443, 44, 46, 6);
  ctx.fillStyle = zenithal(340, 443, 380, 488, '#f3f4f8', '#b8bec9', '#565b66');
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 8. Large Sculpted Pauldrons (Shoulder Armor) with Trim
  const drawPauldron = (cx: number, cy: number, flip: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);
    // Outer pauldron dome
    ctx.beginPath();
    ctx.moveTo(-18, -58);
    ctx.bezierCurveTo(68, -66, 98, 8, 72, 68);
    ctx.quadraticCurveTo(18, 78, -28, 44);
    ctx.quadraticCurveTo(-40, -10, -18, -58);
    ctx.closePath();
    ctx.fillStyle = zenithal(-20, -60, 78, 70, '#f4f6f9', '#b0b6c2', '#474c57');
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#d4d8e0';
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(20,22,28,0.65)';
    ctx.stroke();
    ctx.restore();
  };
  drawPauldron(232, 326, -1);
  drawPauldron(488, 326, 1);

  // 9. Arms & Gauntlets
  ctx.save();
  // Left arm (holding shield/resting)
  ctx.beginPath();
  ctx.moveTo(192, 378);
  ctx.lineTo(170, 495);
  ctx.lineTo(222, 510);
  ctx.lineTo(248, 392);
  ctx.closePath();
  ctx.fillStyle = zenithal(175, 380, 240, 505, '#dfe3ea', '#959ba7', '#40444e');
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,22,28,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Right arm (holding greatsword)
  ctx.beginPath();
  ctx.moveTo(474, 390);
  ctx.lineTo(506, 502);
  ctx.lineTo(558, 490);
  ctx.lineTo(526, 376);
  ctx.closePath();
  ctx.fillStyle = zenithal(478, 380, 550, 500, '#d8dce4', '#8e94a0', '#3b3f49');
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 10. Greatsword (Weapon — crisp metallic blade + crossguard + grip)
  ctx.save();
  ctx.translate(545, 488);
  ctx.rotate(-0.22);
  // Blade
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-14, -330);
  ctx.lineTo(0, -372);
  ctx.lineTo(14, -330);
  ctx.lineTo(16, -24);
  ctx.closePath();
  ctx.fillStyle = zenithal(-16, -365, 16, -24, '#f7f9fc', '#b9c0cc', '#525763');
  ctx.fill();
  ctx.strokeStyle = 'rgba(22,24,30,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fuller center line
  ctx.beginPath();
  ctx.moveTo(0, -330);
  ctx.lineTo(0, -32);
  ctx.strokeStyle = 'rgba(40,44,54,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Crossguard
  ctx.beginPath();
  ctx.roundRect(-52, -26, 104, 18, 6);
  ctx.fillStyle = zenithal(-48, -26, 48, -8, '#eef0f5', '#a9afb9', '#494e58');
  ctx.fill();
  ctx.stroke();
  // Grip & Pommel
  ctx.fillStyle = '#5f6470';
  ctx.fillRect(-9, -8, 18, 64);
  ctx.beginPath();
  ctx.arc(0, 66, 15, 0, Math.PI * 2);
  ctx.fillStyle = zenithal(-12, 54, 12, 78, '#f0f2f7', '#a6acb8', '#474c56');
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 11. Knight Head / Helmet + Exposed Face/Skin area + Plume Crest
  ctx.save();
  // Plume / Crest on top of helm
  ctx.beginPath();
  ctx.moveTo(352, 148);
  ctx.bezierCurveTo(320, 82, 415, 62, 452, 128);
  ctx.bezierCurveTo(420, 120, 392, 134, 378, 158);
  ctx.closePath();
  ctx.fillStyle = zenithal(340, 74, 440, 154, '#f2f4f8', '#adb3bf', '#505560');
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,22,28,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Helmet dome
  ctx.beginPath();
  ctx.moveTo(304, 246);
  ctx.quadraticCurveTo(298, 148, 360, 142);
  ctx.quadraticCurveTo(422, 148, 416, 246);
  ctx.quadraticCurveTo(360, 276, 304, 246);
  ctx.closePath();
  ctx.fillStyle = zenithal(312, 142, 408, 266, '#f6f8fb', '#b3b9c5', '#4c515c');
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,22,28,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Open-face visor opening showing sculpted miniature face (Skin part)
  ctx.beginPath();
  ctx.moveTo(325, 198);
  ctx.quadraticCurveTo(360, 186, 395, 198);
  ctx.lineTo(388, 244);
  ctx.quadraticCurveTo(360, 262, 332, 244);
  ctx.closePath();
  ctx.fillStyle = zenithal(332, 190, 388, 258, '#e3e6ec', '#a9aeb9', '#5a5f6a');
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,20,25,0.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle sculpted brow, nose bridge & jaw shadow
  ctx.strokeStyle = 'rgba(25,28,35,0.48)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(338, 212);
  ctx.lineTo(354, 214);
  ctx.moveTo(366, 214);
  ctx.lineTo(382, 212);
  ctx.moveTo(360, 214);
  ctx.lineTo(360, 232);
  ctx.moveTo(348, 242);
  ctx.quadraticCurveTo(360, 246, 372, 242);
  ctx.stroke();
  ctx.restore();

  // 12. Subtle primer grain across the whole mini for realistic primed-resin feel
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 6;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  return canvas;
}
