import { cleanCampus, getSchedule } from "./schedule.mjs";
import { drawPoster, formats, loadArtwork } from "./poster.mjs";
import { encodePoster, saveDownload } from "./download.mjs";

const form = document.getElementById("schedule-form");
const inputs = form.elements;
const preview = document.getElementById("poster");
const empty = document.getElementById("poster-empty");
const error = document.getElementById("field-error");
const sample = document.getElementById("sample");
const downloadStatus = document.getElementById("download-status");
const previewStatus = document.getElementById("preview-status");
const buttons = [...document.querySelectorAll("button[data-format]")];
let artwork;
let ready = null;
let saving = false;

function updateButtons() {
  for (const button of buttons) button.disabled = saving || !ready;
}

function refresh() {
  const input = getSchedule(inputs.campus.value, inputs.start.value, inputs.end.value);
  error.hidden = !input.error;
  error.textContent = input.error ?? "";
  if (input.error) inputs.end.setAttribute("aria-invalid", "true");
  else inputs.end.removeAttribute("aria-invalid");
  ready = input.campus && artwork ? input : null;
  updateButtons();
  if (!artwork) return;
  const chosen = input.missing ?
    getSchedule(cleanCampus(inputs.campus.value), "2026-12-25", "2026-12-31") : input;
  preview.hidden = !!chosen.error;
  empty.hidden = !chosen.error;
  sample.hidden = !input.missing;
  if (!chosen.error) {
    drawPoster(preview, 1200, 1600, chosen, artwork);
    previewStatus.textContent = chosen.brand + ". " + chosen.period + " 휴강. " + chosen.resume + ".";
  }
  if (!saving) downloadStatus.textContent = ready ? "" : "안내 정보를 모두 입력하면 다운로드할 수 있습니다.";
}

function downloadName(value, format) {
  const campus = value.campus.replace(/[\\/:*?"<>|]/g, "-").trim();
  return ["디랩", "겨울방학안내", campus, value.startValue, value.endValue, format.label].join("-") + "." + format.extension;
}

form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", refresh);
form.addEventListener("change", refresh);
buttons.forEach(button => button.addEventListener("click", async () => {
  if (!ready || saving) return;
  const schedule = ready;
  const format = formats[button.dataset.format];
  saving = true;
  updateButtons();
  downloadStatus.textContent = "안내문을 만드는 중입니다.";
  try {
    const output = drawPoster(document.createElement("canvas"), format.width, format.height, schedule, artwork);
    const data = await encodePoster(output, format);
    saveDownload(data, downloadName(schedule, format));
    downloadStatus.textContent = "다운로드를 시작했습니다.";
  } catch {
    downloadStatus.textContent = "파일을 만들지 못했습니다. 다시 시도해 주세요.";
  } finally {
    saving = false;
    updateButtons();
  }
}));

try {
  artwork = await loadArtwork();
  refresh();
} catch {
  preview.hidden = true;
  empty.hidden = false;
  empty.textContent = "미리보기를 불러오지 못했습니다. 페이지를 새로고침해 주세요.";
}
