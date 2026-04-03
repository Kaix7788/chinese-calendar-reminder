import { createLunarConverter } from '../shared/lunar-converter.js';
import { getAnniversaries, getSettings, updateSettings } from '../shared/storage.js';
import {
  getAuthToken, findOrCreateCalendar, clearEvents, batchCreateEvents, formatEventTitle,
} from '../shared/calendar-api.js';
import {
  TYPE_EMOJIS, DEFAULT_SETTINGS,
  formatLunarMonth, formatLunarDay,
} from '../shared/constants.js';

const converter = createLunarConverter({ Lunar: window.Lunar, Solar: window.Solar });

const upcomingList = document.getElementById('upcoming-list');
const emptyState = document.getElementById('empty-state');
const nextAnniversaryEl = document.getElementById('next-anniversary');
const btnSync = document.getElementById('btn-sync');
const btnSettings = document.getElementById('btn-settings');
const linkManage = document.getElementById('link-manage');
const toast = document.getElementById('toast');

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = isError ? 'toast error' : 'toast';
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 3000);
}

async function render() {
  const anniversaries = await getAnniversaries();
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
  const nextMonthYear = currentMonth === 12 ? currentYear + 1 : currentYear;

  const withSolar = anniversaries.map((a) => {
    const next = converter.getNextSolarDate(a.lunarMonth, a.lunarDay, a.isLeapMonth, now);
    let countdown = null;
    if (next) {
      const solarDate = new Date(next.year, next.month - 1, next.day);
      countdown = converter.getDaysUntil(solarDate, now);
    }
    return { ...a, nextSolar: next, countdown };
  });

  const upcoming = withSolar.filter((a) => {
    if (!a.nextSolar) return false;
    const m = a.nextSolar.month;
    const y = a.nextSolar.year;
    return (m === currentMonth && y === currentYear) || (m === nextMonth && y === nextMonthYear);
  });

  upcoming.sort((a, b) => {
    const da = new Date(a.nextSolar.year, a.nextSolar.month - 1, a.nextSolar.day);
    const db = new Date(b.nextSolar.year, b.nextSolar.month - 1, b.nextSolar.day);
    return da - db;
  });

  if (upcoming.length === 0) {
    upcomingList.innerHTML = '';
    emptyState.hidden = false;

    const allSorted = withSolar
      .filter((a) => a.nextSolar && a.countdown >= 0)
      .sort((a, b) => a.countdown - b.countdown);

    if (allSorted.length > 0) {
      const next = allSorted[0];
      const emoji = TYPE_EMOJIS[next.type] || '';
      nextAnniversaryEl.textContent =
        `下一個：${emoji} ${next.name} — ${next.nextSolar.month}/${next.nextSolar.day}（${formatLunarMonth(next.lunarMonth)}${formatLunarDay(next.lunarDay)}）`;
    } else {
      nextAnniversaryEl.textContent = '';
    }
    return;
  }

  emptyState.hidden = true;

  const monthLabel = `${currentMonth}-${nextMonth}月`;
  let html = `<div class="upcoming-label">近期紀念日（${monthLabel}）</div>`;

  for (const a of upcoming) {
    const emoji = TYPE_EMOJIS[a.type] || '';
    const weekday = WEEKDAYS[new Date(a.nextSolar.year, a.nextSolar.month - 1, a.nextSolar.day).getDay()];
    const lunarStr = `農曆${formatLunarMonth(a.lunarMonth)}${formatLunarDay(a.lunarDay)}`;

    let countdownClass = 'later';
    let countdownText = `${a.countdown}天後`;
    if (a.countdown === 0) { countdownClass = 'today'; countdownText = '今天！'; }
    else if (a.countdown <= 7) { countdownClass = 'soon'; }

    html += `
      <div class="upcoming-item" data-type="${a.type}">
        <div>
          <div class="name ${a.type}">${emoji} ${a.name}</div>
          <div class="date-info">${lunarStr} → ${a.nextSolar.month}/${a.nextSolar.day}（${weekday}）</div>
        </div>
        <div class="countdown ${countdownClass}">${countdownText}</div>
      </div>
    `;
  }

  upcomingList.innerHTML = html;
}

async function syncFromPopup() {
  btnSync.disabled = true;
  try {
    const token = await getAuthToken();
    const settings = await getSettings();
    const calendarId = await findOrCreateCalendar(token, settings.calendarName);
    await clearEvents(token, calendarId);

    const anniversaries = await getAnniversaries();
    const now = new Date();
    const events = [];

    for (const a of anniversaries) {
      const solarDates = converter.getSolarDatesForYears(a.lunarMonth, a.lunarDay, a.isLeapMonth, now.getFullYear(), settings.syncYears);
      const title = formatEventTitle(a);
      const lunarDateStr = `農曆${formatLunarMonth(a.lunarMonth)}${formatLunarDay(a.lunarDay)}`;
      const description = a.note ? `${lunarDateStr}\n備註：${a.note}` : lunarDateStr;

      for (const solar of solarDates) {
        const dateStr = `${solar.year}-${String(solar.month).padStart(2, '0')}-${String(solar.day).padStart(2, '0')}`;
        events.push({ summary: title, description, date: dateStr, remindDaysBefore: a.remindDaysBefore });
      }
    }

    await batchCreateEvents(token, calendarId, events);
    await updateSettings({
      lastSyncTime: new Date().toISOString(),
      googleCalendarId: calendarId,
    });
    showToast(`已同步 ${events.length} 個事件`);
  } catch (err) {
    showToast(`同步失敗：${err.message}`, true);
  } finally {
    btnSync.disabled = false;
  }
}

btnSync.addEventListener('click', syncFromPopup);
btnSettings.addEventListener('click', () => chrome.runtime.openOptionsPage());
linkManage.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

render();
