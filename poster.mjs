// 안내문을 그린다. 좌표는 Figma "V2" 다섯 장에서 읽은 값 그대로다 (단위: Figma px)
import { weekdays } from "./schedule.mjs?v=2";
import { title, flakes } from "./art-data.mjs?v=2";

const C = { sky: "#84D2FE", snow: "#F7F4EE", ink: "#071E48", brand: "#2A5C9E", off: "#FF5225", on: "#1466F2", rule: "#9DA8B4" };
const BRAND = "디랩AI학원";

/* art: 곰 그림(1500×842 기준)의 위치와 폭 · cal: 달력 왼쪽, 배율, 기간 글자 y, 구분선 y
   bottom: 줄이 늘었을 때 내려갈 수 있는 끝 · lift: 줄이 늘었을 때 달력을 위로 올릴 수 있는 폭 */
const L = {
  kakao: { w: 960, h: 1280, sky: 500, art: [-240, 168, 1200], brand: [65, 89, 51.14], title: [65, 188, 165.02], logo: [687, 62, 197], cal: { x: 38, s: 1, period: 941, rule: 1047 }, bottom: 1250, lift: 66 },
  square: { w: 1080, h: 1080, sky: 372, art: [-120, 52, 1200], brand: [57, 77, 51.14], title: [57, 158, 178.22], logo: [857, 58, 177.3], cal: { x: 42.75, s: 1.125, period: 727, rule: 845.6 }, bottom: 1066, lift: 0 },
  story: { w: 1080, h: 1920, sky: 790, art: [-675, 310, 1800], brand: [65, 236, 57.53], title: [65, 330, 206.27], logo: [793, 210, 221.6], cal: { x: 42.75, s: 1.125, period: 1345, rule: 1466.6 }, bottom: 1790, lift: 0, cover: [[377.4, 673.6, 86.4], [469.8, 341.2, 86.4]] },
  wide: { w: 1920, h: 1080, sky: 1080, art: [45, 28, 1875], brand: [80, 113, 73.33], title: [80, 220, 210.6, true], logo: [1556, 81, 291], cal: { x: 80, s: 1.15, period: 645, rule: 767.8 }, bottom: 1040, lift: 0, hill: [0, 570.2] },
  a4: { w: 1240, h: 1754, sky: 671, art: [-740.4, 132, 2023.4], brand: [84, 128, 66.06], title: [84, 262, 213.15], logo: [901, 111, 254.5], cal: { x: 49, s: 1.2917, period: 1290, rule: 1430.1 }, bottom: 1700, lift: 0, cover: [[442.6, 540.7, 97.1]], print: true }
};
const HILL = "M0 35.796C200-14.204 420-4.204 620 19.796C800 41.796 960-4.204 1060 69.796C1150 137.796 1120 309.796 1190 399.796C1225 441.796 1270 455.796 1330 463.796V509.796H0Z";

export const formats = {
  kakao: { label: "카카오 캐러셀", size: "3:4", layout: "kakao", px: [1920, 2560], ext: "png" },
  square: { label: "정사각형", size: "1:1", layout: "square", px: [2160, 2160], ext: "png" },
  story: { label: "스토리", size: "9:16", layout: "story", px: [1080, 1920], ext: "png" },
  wide: { label: "가로 화면", size: "16:9", layout: "wide", px: [1920, 1080], ext: "png" },
  a4: { label: "A4 인쇄용", size: "210×297mm", layout: "a4", px: [2480, 3508], ext: "pdf", mm: [210, 297] },
  // 아이폰 사파리의 캔버스 한도(1,677만 화소)에 걸리지 않는 가장 큰 크기. 약 291dpi
  a3: { label: "A3 인쇄용", size: "297×420mm", layout: "a4", px: [3400, 4809], ext: "pdf", mm: [297, 420] }
};

async function image(file) {
  const img = new Image();
  img.src = new URL("./assets/" + file, import.meta.url).href;
  await img.decode();
  return img;
}
let print;
export async function loadArt() {
  const [wide, logo, hill] = await Promise.all([
    image("bear-wide.webp"), image("logo.svg"), image("hill.webp"),
    document.fonts.load('600 40px "Paperlogy"', BRAND), document.fonts.load('700 40px "Pretendard"', "정상수업일0"),
    document.fonts.load('900 40px "Pretendard"', "일월화"), document.fonts.load('800 40px "Barlow Condensed"', "0123/")
  ]);
  return { wide, logo, hill };
}
// 인쇄용 큰 그림은 A4·A3를 저장할 때만 받는다
export function loadPrint() {
  print ??= image("bear-print.webp").catch(error => { print = null; throw error; });
  return print;
}

const TILDE = 0.07;   // 숫자 사이 물결표를 올리는 폭. 글꼴의 자동 대체가 글자를 하나씩 그릴 때는 빠져서 직접 올린다
const F = { brand: ["600", '"Paperlogy", sans-serif'], bold: ["700", '"Pretendard", sans-serif'], black: ["900", '"Pretendard", sans-serif'], num: ["800", '"Barlow Condensed", sans-serif'] };

/* Figma 글상자처럼 위쪽 y와 줄높이로 놓는다 */
function text(ctx, s, x, y, size, font, color, o = {}) {
  const set = v => { ctx.font = `${F[font][0]} ${v}px ${F[font][1]}`; };
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = color;
  set(size);
  let m = ctx.measureText(s);
  const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
  const lh = o.auto ? asc + desc : size * 1.04;
  const base = y + (lh - asc - desc) / 2 + asc;
  const ls = (o.spacing || 0) * size;
  let w = m.width + ls * s.length, r = 1;
  if (o.max && w > o.max) { r = o.max / w; set(size * r); w = o.max; }
  const left = o.center ? x - w / 2 : x;
  // 글꼴을 줄이면 세로 가운데를 유지한다
  const by = base - size * (1 - r) * 0.36;
  if (!ls) ctx.fillText(s, left, by);
  else [...s].forEach((ch, i) => ctx.fillText(ch, left + ctx.measureText(s.slice(0, i + 1)).width - ctx.measureText(ch).width + ls * r * i, ch === "~" ? by - size * r * TILDE : by));
  return { x: left, w, y, h: lh };
}

function drawTitle(ctx, [x, y, size, one]) {
  const k = size / title.upm, lh = size * 1.2, box = (title.ascent + title.descent) * k;
  (one ? ["겨울방학 안내"] : ["겨울방학", "안내"]).forEach((line, i) => {
    ctx.save();
    ctx.translate(x, y + lh * i + (lh - box) / 2 + title.ascent * k);
    ctx.scale(k, -k);
    ctx.fillStyle = C.ink;
    for (const [dx, d] of title.lines[line]) { ctx.save(); ctx.translate(dx, 0); ctx.fill(new Path2D(d)); ctx.restore(); }
    ctx.restore();
  });
}

function pill(ctx, x, y, w, h, color) {
  const r = h * 0.4643 > w / 2 ? w / 2 : h * 0.4643;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.fill();
}

function drawCalendar(ctx, lay, data) {
  const { x, s, period, rule } = lay.cal, cell = 126.286 * s;
  const units = data.rows.reduce((n, r) => n + (r ? 1 : 0.6), 0);
  const need = (80 * units - 10) * s, label = 40 * s;
  const room = lay.bottom - label - (rule + 6 * s);
  const up = units > 2 ? Math.min(lay.lift, Math.max(0, need - room)) : 0;
  const k = units > 2 ? Math.min(1, (room + up) / need) : 1;
  text(ctx, data.period, x + 12.1 * s, period - up, 43 * s, "bold", C.ink, { spacing: -0.02 });
  weekdays.forEach((d, i) => text(ctx, d, x + cell * (i + .5), rule - up - 45 * s, 31 * s, "black", C.ink, { center: true }));
  ctx.fillStyle = C.rule;
  ctx.fillRect(x, rule - up, cell * 7, s);
  let y = rule - up + 6 * s, n = 0;
  for (const row of data.rows) {
    if (!row) {
      pill(ctx, x, y, cell * 7 - 3 * s, 38 * s * k, C.off);
      text(ctx, "중간 휴강 주간 생략", x + cell * 3.5, y + 38 * s * k / 2 - 12.5 * s * k, 24 * s * k, "bold", "#FFF", { center: true });
      y += 48 * s * k; n++;
      continue;
    }
    const h = (n ? 70 : 69) * s * k;
    for (const kind of ["off", "on"]) for (let i = 0; i < 7; i++) {
      if (row[i].status !== kind) continue;
      let j = i; while (j < 6 && row[j + 1].status === kind) j++;
      const x1 = x + cell * i + (i ? 3 * s : 0), x2 = x + cell * (j + 1) - (j === 6 ? 3 : 7) * s;
      pill(ctx, x1, y, x2 - x1, h, C[kind]);
      if (kind === "on") text(ctx, "정상수업일", (x1 + x2) / 2, y + h + 6.2 * s, 27.9 * s, "bold", C.on, { center: true, auto: true });
      i = j;
    }
    row.forEach((d, i) => {
      ctx.globalAlpha = d.status === "gap" ? .4 : 1;
      text(ctx, d.label, x + cell * (i + .5), y + (n ? 7 : 5) * s * k, 50 * s * k, "num", d.status === "off" || d.status === "on" ? "#FFF" : C.ink, { center: true, max: cell - 12 * s });
      ctx.globalAlpha = 1;
    });
    y += 80 * s * k; n++;
  }
}

export function drawPoster(canvas, layoutName, width, height, data, art) {
  const lay = L[layoutName], ctx = canvas.getContext("2d", { alpha: false });
  canvas.width = width; canvas.height = height;
  ctx.scale(width / lay.w, height / lay.h);
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = C.snow; ctx.fillRect(0, 0, lay.w, lay.h);
  ctx.fillStyle = C.sky; ctx.fillRect(0, 0, lay.w, lay.sky);
  const [ax, ay, aw] = lay.art, u = aw / 1500;
  if (lay.print && art.print) ctx.drawImage(art.print, ax + 540 * u, ay, 960 * u, 842 * u);
  else ctx.drawImage(art.wide, ax, ay, aw, 842 * u);
  ctx.fillStyle = C.sky;
  for (const [x, y, w] of lay.cover || []) ctx.fillRect(x, y, w, w);
  if (lay.hill) {
    // 왼쪽은 거친 가장자리가 든 그림으로, 곰과 만나는 오른쪽 끝은 도형으로 그린다
    ctx.drawImage(art.hill, 0, 564);
    ctx.save(); ctx.beginPath(); ctx.rect(1184, 560, 160, 520); ctx.clip();
    ctx.translate(...lay.hill); ctx.fillStyle = C.snow; ctx.fill(new Path2D(HILL)); ctx.restore();
  }
  // 캠퍼스명은 로고 앞까지만 쓰고, 길면 글자를 줄인다
  const brand = BRAND + " " + (data.campus || "○○캠퍼스"), [bx, by, bs] = lay.brand;
  const max = lay.logo[0] - bx - bs * .6;
  ctx.font = `600 ${bs}px "Paperlogy", sans-serif`;
  const bw = Math.min(max, ctx.measureText(brand).width);
  ctx.fillStyle = C.sky;
  for (const [fx, fy, fw, fh] of flakes) {   // 캠퍼스명과 겹치는 눈송이는 가린다
    const x = ax + fx * u - 2, y = ay + fy * u - 2, w = fw * u + 4, h = fh * u + 4;
    if (x < bx + bw + 10 && x + w > bx && y < by + bs * 1.04 + 4 && y + h > by - 4) ctx.fillRect(x, y, w, h);
  }
  text(ctx, brand, bx, by, bs, "brand", C.brand, { max });
  drawTitle(ctx, lay.title);
  const [lx, ly, lw] = lay.logo;
  ctx.drawImage(art.logo, lx, ly, lw, lw * 80 / 197);
  drawCalendar(ctx, lay, data);
  return canvas;
}
