import { weekdays } from "./schedule.mjs";

export const formats = Object.freeze({
  kakao: { label: "카카오캐러셀", width: 2400, height: 3200, extension: "png" },
  square: { label: "정사각형", width: 2400, height: 2400, extension: "png" },
  a4: { label: "A4", width: 2480, height: 3508, extension: "pdf", mm: [210, 297] },
  a3: { label: "A3", width: 3508, height: 4961, extension: "pdf", mm: [297, 420] }
});

const palette = {
  ink: "#142848", sky: "#BDE8FF", red: "#FFD5D7", sun: "#A63046", sat: "#225D9F",
  navy: "#0B1833", rule: "#B4CBE8", subtitle: "#40587C", yellow: "#FFE382"
};
const fontFamily = '"DLAB Noto", "Malgun Gothic", sans-serif';

function image(url) {
  const img = new Image();
  img.src = new URL(url, import.meta.url).href;
  return img.decode().then(() => img);
}

export async function loadArtwork() {
  const [title, scene, logo] = await Promise.all([
    image("./pixel-title.png"), image("./winter-scene.webp"), image("./logo.png"),
    document.fonts.load('750 24px "DLAB Noto"', "정규수업대치캠퍼스12/25(금)")
  ]);
  return { title, scene, logo };
}

function rect(ctx, x, y, width, height, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
}

function text(ctx, content, x, y, size, options = {}) {
  const { color = palette.ink, weight = 600, align = "left", maxWidth = 550 } = options;
  ctx.font = weight + " " + size + "px " + fontFamily;
  const ratio = Math.min(1, maxWidth / Math.max(ctx.measureText(content).width, 1));
  if (ratio < 1) ctx.font = weight + " " + (size * ratio) + "px " + fontFamily;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(content, x, y);
}

function drawNight(ctx, height, visibleStars) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#0B162E");
  gradient.addColorStop(1, "#0A1939");
  rect(ctx, 0, 0, 600, height, gradient);
  for (let i = 0; i < 58; i++) {
    const x = (i * 131 + 59) % 596;
    const y = (i * 59 + 31) % height;
    if (x > 58 && x < 538 && y > 11 && y < visibleStars) continue;
    rect(ctx, x, y, i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2, i % 3 ? "#6C94D0" : "#E9F5FF");
  }
}

function drawHeader(ctx, schedule, art, stretch) {
  const sceneTop = 149 + 85 * stretch;
  const titleWidth = 354 + 58 * stretch;
  const titleHeight = titleWidth * art.title.height / art.title.width;
  drawNight(ctx, sceneTop, 140 + 65 * stretch);
  const moonX = 535;
  const moonY = 29 + 7 * stretch;
  const pixel = 2.5;
  for (let y = -12; y <= 12; y++) {
    for (let x = -12; x <= 12; x++) {
      const r = Math.hypot(x, y);
      if (r > 12 || (r > 8.7 && (x - y) % 2 !== 0)) continue;
      const hue = r > 9 ? "#153461" : r > 7.5 ? "#234777" : r > 6.3 ? "#FFE182" : "#FFF3B2";
      rect(ctx, moonX+x*pixel, moonY+y*pixel, pixel+.1, pixel+.1, hue);
    }
  }
  for (const [x, y] of [[-3, 1], [1, -3], [3, 3], [-1, 4]]) {
    rect(ctx, moonX+x*pixel, moonY+y*pixel, pixel*2, pixel*2, "#FFE590");
  }
  text(ctx, schedule.brand, 300, 28 + 18 * stretch, 16.7 + 3.9 * stretch, {
    color: "#FFFFFF", weight: 750, align: "center", maxWidth: 425
  });
  ctx.drawImage(art.title, (600 - titleWidth) / 2, 36 + 24 * stretch, titleWidth, titleHeight);
  text(ctx, schedule.period, 300, 115 + 64 * stretch, 30 + 10 * stretch, {
    color: "#FFFFFF", weight: 900, align: "center", maxWidth: 516
  });
  text(ctx, "방학 기간에는 정규수업이 진행되지 않습니다.", 300, 138 + 70 * stretch, 14.9 + 2.4 * stretch, {
    color: "#FFDF77", weight: 750, align: "center"
  });
  const cut = art.scene.height * 304 / 630;
  ctx.drawImage(art.scene, 0, cut, art.scene.width, art.scene.height - cut, 0, sceneTop, 600, 163);
  return sceneTop + 163;
}

function drawCalendar(ctx, schedule, top, stretch) {
  const left = 42;
  const width = 516;
  const cell = width / 7;
  const barY = top + 30;
  const barH = 26 + 4 * stretch;
  const rowUnits = schedule.calendar.reduce((sum, row) => sum + (row ? 1 : .58), 0);
  const rowH = Math.min(37 + 11 * stretch, ((37 + 11 * stretch) * 2) / rowUnits);
  const chartBottom = barY + barH + rowH * rowUnits;
  text(ctx, schedule.month, left, top + 16, 13.8 + stretch, { color: palette.subtitle, weight: 730, maxWidth: 325 });
  rect(ctx, 407, top + 4, 12, 12, palette.red);
  text(ctx, "휴강", 425, top + 15, 12.5, { color: palette.subtitle });
  rect(ctx, 468, top + 4, 12, 12, palette.sky);
  text(ctx, "정상 수업", 486, top + 15, 12.5, { color: palette.subtitle });
  rect(ctx, left, barY, width, barH, "#E7EEF9");
  weekdays.forEach((weekday, index) => {
    const color = index === 0 ? palette.sun : index === 6 ? palette.sat : palette.ink;
    text(ctx, weekday, left+cell*(index+.5), barY+barH*.72, 17+stretch, { color, weight: 780, align: "center" });
  });
  let y = barY + barH;
  schedule.calendar.forEach(row => {
    if (!row) {
      rect(ctx, left, y, width, rowH*.58, "#F2F6FD");
      text(ctx, "중간 휴강 주간 생략", 300, y+rowH*.43, 13, { color: palette.subtitle, align: "center" });
      y += rowH*.58;
    } else {
      row.forEach((entry, index) => {
        const x = left+index*cell;
        const ink = entry.status !== "regular" ? palette.ink : index===0 ? palette.sun : index===6 ? palette.sat : palette.ink;
        if (entry.status === "break") rect(ctx, x, y, cell, rowH, palette.red);
        if (entry.status === "resume") rect(ctx, x, y, cell, rowH, palette.sky);
        text(ctx, entry.label, x+cell/2, y+rowH*.69, Math.min(22+3*stretch, rowH*.65), {
          color: ink, weight: entry.status === "regular" ? 550 : 850, align: "center", maxWidth: cell-5
        });
        rect(ctx, x, y, .8, rowH, palette.rule);
      });
      rect(ctx, left+width, y, .8, rowH, palette.rule);
      y += rowH;
    }
    rect(ctx, left, y, width, .75, palette.rule);
  });
  rect(ctx, left, barY+barH, width, .75, palette.rule);
  return chartBottom;
}

export function drawPoster(canvas, width, height, schedule, art) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  const scale = width / 600;
  const normalizedHeight = height / scale;
  const stretch = (normalizedHeight - 600) / 200;
  ctx.scale(scale, scale);
  rect(ctx, 0, 0, 600, normalizedHeight, "#FFFFFF");
  const top = drawHeader(ctx, schedule, art, stretch) + 11 + 13 * stretch;
  const bandTop = drawCalendar(ctx, schedule, top, stretch) + 12 + 11 * stretch;
  const bandH = 41 + 9 * stretch;
  rect(ctx, 42, bandTop, 516, bandH, palette.navy);
  text(ctx, schedule.resume, 300, bandTop+bandH*.67, 19+2.8*stretch, {
    color: palette.yellow, weight: 900, align: "center", maxWidth: 500
  });
  text(ctx, "기존 수업 요일과 시간에 등원해 주세요.", 300, bandTop+bandH+26+6*stretch, 13+stretch, {
    color: palette.subtitle, align: "center"
  });
  const logoW = 74 + 10 * stretch;
  ctx.drawImage(art.logo, (600-logoW)/2, bandTop+bandH+39+13*stretch, logoW, logoW*art.logo.height/art.logo.width);
  return canvas;
}
