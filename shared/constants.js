export const ANNIVERSARY_TYPES = {
  BIRTHDAY: 'birthday',
  MEMORIAL: 'memorial',
};

export const TYPE_LABELS = {
  [ANNIVERSARY_TYPES.BIRTHDAY]: '🎂 生日',
  [ANNIVERSARY_TYPES.MEMORIAL]: '🕯️ 祭祀',
};

export const TYPE_EMOJIS = {
  [ANNIVERSARY_TYPES.BIRTHDAY]: '🎂',
  [ANNIVERSARY_TYPES.MEMORIAL]: '🕯️',
};

export const STORAGE_KEYS = {
  ANNIVERSARIES: 'anniversaries',
  SETTINGS: 'settings',
};

export const DEFAULT_SETTINGS = {
  syncYears: 3,
  calendarName: '農曆紀念日',
  lastSyncTime: null,
  googleCalendarId: null,
};

export const SYNC_YEAR_OPTIONS = [1, 3, 5, 10];
export const REMIND_DAYS_OPTIONS = [0, 1, 2, 3, 5, 7, 14];

const LUNAR_MONTH_NAMES = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月',
];

const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

export function formatLunarMonth(month) {
  return LUNAR_MONTH_NAMES[month - 1] || `${month}月`;
}

export function formatLunarDay(day) {
  return LUNAR_DAY_NAMES[day - 1] || `${day}日`;
}

export function getLunarMonthOptions() {
  return LUNAR_MONTH_NAMES.map((name, i) => ({ value: i + 1, label: name }));
}

export function getLunarDayOptions() {
  return LUNAR_DAY_NAMES.map((name, i) => ({ value: i + 1, label: name }));
}
