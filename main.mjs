import { getSchedule, nextDay } from "./schedule.mjs?v=2";
import { drawPoster, formats, loadArt, loadPrint } from "./poster.mjs?v=2";
import { encode, save } from "./download.mjs?v=2";

const $ = id => document.getElementById(id);
const form = $("form"), f = form.elements, canvas = $("poster"), button = $("download"), status = $("status"), error = $("error");
let art, data, busy = false, resumeTouched = false;

$("formats").innerHTML = Object.entries(formats).map(([key, v], i) =>
  `<label><input type="radio" name="format" value="${key}"${i ? "" : " checked"}><span><b>${v.label}</b><small>${v.ext.toUpperCase()} · ${v.size}</small></span></label>`).join("");
const current = () => formats[f.format.value];

function refresh() {
  if (!resumeTouched) f.resume.value = nextDay(f.end.value);
  data = getSchedule({ campus: f.campus.value, start: f.start.value, end: f.end.value, resume: f.resume.value });
  error.hidden = !data.error; error.textContent = data.error || "";
  for (const n of ["end", "resume"]) f[n].toggleAttribute("aria-invalid", data.field === n);
  const fmt = current(), ok = !data.error && !data.missing;
  button.textContent = busy ? "만드는 중입니다" : `${fmt.label} ${fmt.ext.toUpperCase()} 내려받기`;
  button.disabled = busy || !art || !ok || !data.campus;
  if (!busy) status.textContent = data.missing ? "날짜를 모두 입력해 주세요." : ok && !data.campus ? "캠퍼스명을 입력하면 내려받을 수 있습니다." : "";
  if (!art || !ok) return;
  const w = Math.min(1400, fmt.px[0]);
  drawPoster(canvas, fmt.layout, w, Math.round(w * fmt.px[1] / fmt.px[0]), data, art);
  canvas.dataset.shape = fmt.px[0] > fmt.px[1] ? "wide" : "tall";
  canvas.setAttribute("aria-label", `디랩AI학원 ${data.campus || "○○캠퍼스"} 겨울방학 안내. ${data.period} 휴강`);
}

form.addEventListener("submit", e => { e.preventDefault(); button.click(); });
form.addEventListener("input", e => {
  if (e.target === f.resume) resumeTouched = !!f.resume.value;
  if (e.target === f.end) resumeTouched = false;   // 종료일을 바꾸면 다음 날로 다시 맞춘다
  status.textContent = "";
  refresh();
});
button.addEventListener("click", async () => {
  if (button.disabled) return;
  const fmt = current(), d = data;
  busy = true; refresh();
  let message;
  try {
    const set = fmt.ext === "pdf" ? { ...art, print: await loadPrint() } : art;
    const out = drawPoster(document.createElement("canvas"), fmt.layout, ...fmt.px, d, set);
    const name = ["겨울방학안내", d.campus, fmt.label].join("_").replace(/[\\/:*?"<>|\s]+/g, "");
    save(await encode(out, fmt), `${name}.${fmt.ext}`);
    out.width = out.height = 0;
    message = "내려받기를 시작했습니다.";
  } catch {
    message = "파일을 만들지 못했습니다. 다시 눌러 주세요.";
  }
  busy = false; refresh(); status.textContent = message;
});

try { art = await loadArt(); refresh(); }
catch { status.textContent = "그림을 불러오지 못했습니다. 새로고침해 주세요."; }
