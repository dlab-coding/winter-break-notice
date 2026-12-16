// 캠퍼스명과 날짜를 안내문에 들어갈 값으로 바꾼다. 화면 코드와 분리해 두어 따로 시험할 수 있다
const DAY = 86_400_000;
export const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

export function parseISO(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const t = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(t) && iso(t) === value ? t : null;
}
export const iso = t => new Date(t).toISOString().slice(0, 10);
export function nextDay(value) {
  const t = parseISO(value);
  return t === null ? "" : iso(t + DAY);
}
const month = t => new Date(t).getUTCMonth() + 1;
const date = t => new Date(t).getUTCDate();
const day = t => new Date(t).getUTCDay();
const short = t => `${month(t)}.${date(t)}(${weekdays[day(t)]})`;

// "대치", "대치캠퍼스", "디랩AI학원 대치캠퍼스" 모두 "대치캠퍼스"가 된다
export function cleanCampus(value) {
  const name = value.replace(/\s+/g, " ").trim().replace(/^(디랩\s*(AI|코딩)?\s*학원|디랩|D\.?LAB)\s*/i, "").trim();
  return name && (/(캠퍼스|센터|본원|지점)$/.test(name) ? name : name + "캠퍼스");
}

export function getSchedule({ campus, start, end, resume }) {
  const s = parseISO(start), e = parseISO(end), r = resume ? parseISO(resume) : e === null ? null : e + DAY;
  if (s === null || e === null || r === null) return { missing: true };
  if (e < s) return { error: "휴강 종료일은 시작일과 같거나 그 뒤여야 합니다.", field: "end" };
  if (r <= e) return { error: "정상수업 시작일은 휴강 종료일보다 뒤여야 합니다.", field: "resume" };
  if (e - s > 92 * DAY) return { error: "휴강 기간이 석 달을 넘습니다. 연도를 확인해 주세요.", field: "end" };
  if (r - e > 14 * DAY) return { error: "정상수업 시작일이 종료일과 2주 넘게 떨어져 있습니다. 날짜를 확인해 주세요.", field: "resume" };
  // "정상수업일" 글자가 달력 맨 아래에 붙으므로 마지막 줄은 항상 수업을 다시 시작하는 주다
  let first = s - day(s) * DAY, weeks = Math.floor((r - first) / (7 * DAY)) + 1;
  if (weeks < 2) { first -= 7 * DAY; weeks = 2; }
  const last = first + (weeks - 1) * 7 * DAY;
  // 5주 이상이면 첫 주·마지막 주만 보여 주고 가운데는 한 줄로 줄인다
  const starts = weeks > 4 ? [first, null, last] : Array.from({ length: weeks }, (_, i) => first + i * 7 * DAY);
  const rows = starts.map(w => w === null ? null : weekdays.map((_, i) => {
    const t = w + i * DAY;
    return {
      label: month(t) === month(s) ? String(date(t)) : `${month(t)}/${date(t)}`,
      status: t >= s && t <= e ? "off" : t > e && t < r ? "gap" : t >= r && t < r + (7 - day(r)) * DAY ? "on" : "plain"
    };
  }));
  return { campus: cleanCampus(campus), period: s === e ? short(s) : `${short(s)}~${short(e)}`, rows, start, end };
}
