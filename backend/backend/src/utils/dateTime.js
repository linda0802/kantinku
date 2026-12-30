'use strict';

const TIMEZONE = 'Asia/Jakarta';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const HARI_LABELS = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

function getJakartaParts(date = new Date()) {
  const dtf = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const map = {};
  for (const part of dtf.formatToParts(date)) {
    map[part.type] = part.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute}`,
    secondStr: map.second,
    dateTimeSql: `${map.year}-${map.month}-${map.day} ${hour}:${map.minute}:${map.second}`,
    weekdayShort: map.weekday,
  };
}

function getTodayJakarta() {
  return getJakartaParts().dateStr;
}

function getNowTimeJakarta() {
  return getJakartaParts().timeStr;
}

function getNowDateTimeSqlJakarta() {
  return getJakartaParts().dateTimeSql;
}

function getIsoDayOfWeekJakarta(date = new Date()) {
  const short = getJakartaParts(date).weekdayShort;
  const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return map[short] || 1;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidTimeString(value) {
  return typeof value === 'string' && TIME_REGEX.test(value);
}

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getLastNDaysRange(endDateStr, n = 7) {
  const endDate = isValidDateString(endDateStr) ? endDateStr : getTodayJakarta();
  const startDate = addDays(endDate, -(n - 1));
  const dates = [];
  for (let i = 0; i < n; i += 1) {
    dates.push(addDays(startDate, i));
  }
  return { startDate, endDate, dates };
}

function getPeriodRange(periode = 'harian', refDateStr = null) {
  const ref = isValidDateString(refDateStr) ? refDateStr : getTodayJakarta();
  const [y, m, d] = ref.split('-').map(Number);

  if (periode === 'harian') {
    return { periode, refDate: ref, startDate: ref, endDate: ref };
  }

  if (periode === 'mingguan') {
    const dt = new Date(Date.UTC(y, m - 1, d));
    const day = dt.getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const startDate = addDays(ref, diffToMonday);
    const endDate = addDays(startDate, 6);
    return { periode, refDate: ref, startDate, endDate };
  }

  if (periode === 'bulanan') {
    const mm = String(m).padStart(2, '0');
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      periode,
      refDate: ref,
      startDate: `${y}-${mm}-01`,
      endDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
    };
  }

  if (periode === 'tahunan') {
    return {
      periode,
      refDate: ref,
      startDate: `${y}-01-01`,
      endDate: `${y}-12-31`,
    };
  }

  return { periode: 'harian', refDate: ref, startDate: ref, endDate: ref };
}

function formatCompactDate(dateStr) {
  return dateStr.replace(/-/g, '');
}

module.exports = {
  TIMEZONE,
  HARI_LABELS,
  getTodayJakarta,
  getNowTimeJakarta,
  getNowDateTimeSqlJakarta,
  getIsoDayOfWeekJakarta,
  isValidDateString,
  isValidTimeString,
  timeToMinutes,
  addDays,
  getLastNDaysRange,
  getPeriodRange,
  formatCompactDate,
};
