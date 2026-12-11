const DAY = 86_400_000;
export const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

function parseISO(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const stamp = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value ? stamp : null;
}

function parts(stamp) {
  const date = new Date(stamp);
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCDay()];
}

function monthLabel(stamp) {
  const [year, month] = parts(stamp);
  return year + "년 " + month + "월";
}

function shortDate(stamp) {
  const [, month, day, weekday] = parts(stamp);
  return month + "/" + day + "(" + weekdays[weekday] + ")";
}

export function cleanCampus(value) {
  const name = value.trim().replace(/^디랩코딩학원\s*/, "").trim();
  return name && (name.endsWith("캠퍼스") ? name : name + "캠퍼스");
}

export function getSchedule(campusValue, startValue, endValue) {
  const start = parseISO(startValue);
  const end = parseISO(endValue);
  if (start === null || end === null) return { missing: true };
  if (end < start) return { error: "휴강 종료일은 시작일과 같거나 이후여야 합니다." };
  const resume = end + DAY;
  const [year, month, date, weekday] = parts(resume);
  const startWeek = start - parts(start)[3] * DAY;
  const entireWeeks = Math.max(2, Math.floor((resume - startWeek) / (7 * DAY)) + 1);
  const endWeek = startWeek + (entireWeeks - 1) * 7 * DAY;
  const omit = entireWeeks > 4;
  const rows = omit ? [startWeek, null, endWeek] :
    Array.from({ length: entireWeeks }, (_, i) => startWeek + i * 7 * DAY);
  const anchor = monthLabel(start);
  const leading = monthLabel(startWeek);
  const trailing = monthLabel(endWeek + 6 * DAY);
  const calendar = rows.map(row => row === null ? null : Array.from({ length: 7 }, (_, col) => {
    const stamp = row + col * DAY;
    const [, month, day] = parts(stamp);
    return {
      label: monthLabel(stamp) === anchor ? String(day) : month + "/" + day,
      status: stamp === resume ? "resume" : stamp >= start && stamp <= end ? "break" : "regular",
      weekday: col
    };
  }));
  const campus = cleanCampus(campusValue);
  const special = month === 1 && date === 1 ? "·신정" : "";
  return {
    campus,
    brand: "디랩코딩학원 " + (campus || "○○캠퍼스"),
    period: shortDate(start) + " ~ " + shortDate(end),
    resume: year + "년 " + month + "월 " + date + "일(" + weekdays[weekday] + special + ") 정상 수업",
    month: leading === trailing ? leading : leading + (omit ? " ~ " : " · ") + trailing,
    startValue, endValue, calendar
  };
}
