import { createLunarConverter } from '../shared/lunar-converter.js';
import {
  getAnniversaries, addAnniversary, updateAnniversary, deleteAnniversary,
  getSettings, updateSettings, getAllData, importData,
} from '../shared/storage.js';
import {
  getAuthToken, findOrCreateCalendar, clearEvents, batchCreateEvents, formatEventTitle,
  deleteEventsByTitle,
} from '../shared/calendar-api.js';
import {
  ANNIVERSARY_TYPES, TYPE_EMOJIS, DEFAULT_SETTINGS,
  SYNC_YEAR_OPTIONS, REMIND_DAYS_OPTIONS,
  getLunarMonthOptions, getLunarDayOptions,
  formatLunarMonth, formatLunarDay,
} from '../shared/constants.js';

const converter = createLunarConverter({ Lunar: window.Lunar, Solar: window.Solar });

let currentFilter = 'all';
let editingId = null;

const anniversaryList = document.getElementById('anniversary-list');
const form = document.getElementById('anniversary-form');
const formTitle = document.getElementById('form-title');
const editIdInput = document.getElementById('edit-id');
const nameInput = document.getElementById('input-name');
const monthSelect = document.getElementById('select-month');
const daySelect = document.getElementById('select-day');
const leapCheckbox = document.getElementById('check-leap');
const remindSelect = document.getElementById('select-remind');
const noteInput = document.getElementById('input-note');
const solarPreview = document.getElementById('solar-preview');
const btnSave = document.getElementById('btn-save');
const btnCancel = document.getElementById('btn-cancel');
const btnAdd = document.getElementById('btn-add');
const btnSync = document.getElementById('btn-sync');
const btnExport = document.getElementById('btn-export');
const btnImport = document.getElementById('btn-import');
const fileImport = document.getElementById('file-import');
const importModal = document.getElementById('import-modal');
const deleteModal = document.getElementById('delete-modal');
const deleteModalText = document.getElementById('delete-modal-text');
const syncStatus = document.getElementById('sync-status');
const calendarNameInput = document.getElementById('input-calendar-name');
const syncYearsContainer = document.getElementById('sync-years');
const toast = document.getElementById('toast');

function initDropdowns() {
  getLunarMonthOptions().forEach(({ value, label }) => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    monthSelect.appendChild(opt);
  });

  getLunarDayOptions().forEach(({ value, label }) => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    daySelect.appendChild(opt);
  });

  REMIND_DAYS_OPTIONS.forEach((days) => {
    const opt = document.createElement('option');
    opt.value = days;
    opt.textContent = days === 0 ? '不提醒' : `提前 ${days} 天`;
    remindSelect.appendChild(opt);
  });
  remindSelect.value = '3';

  SYNC_YEAR_OPTIONS.forEach((years) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sync-year-btn';
    btn.dataset.years = years;
    btn.textContent = `${years}年`;
    syncYearsContainer.appendChild(btn);
  });
}

function updateSolarPreview() {
  const month = parseInt(monthSelect.value);
  const day = parseInt(daySelect.value);
  const isLeap = leapCheckbox.checked;
  const now = new Date();
  const solar = converter.lunarToSolar(now.getFullYear(), month, day, isLeap);
  if (solar) {
    solarPreview.textContent = `→ 今年西曆：${solar.year}/${solar.month}/${solar.day}`;
  } else {
    solarPreview.textContent = '→ 此日期不存在';
  }
}

async function renderList() {
  const anniversaries = await getAnniversaries();
  const now = new Date();

  const withSolar = anniversaries.map((a) => {
    const next = converter.getNextSolarDate(a.lunarMonth, a.lunarDay, a.isLeapMonth, now);
    return { ...a, nextSolar: next };
  });

  withSolar.sort((a, b) => {
    if (!a.nextSolar) return 1;
    if (!b.nextSolar) return -1;
    const da = new Date(a.nextSolar.year, a.nextSolar.month - 1, a.nextSolar.day);
    const db = new Date(b.nextSolar.year, b.nextSolar.month - 1, b.nextSolar.day);
    return da - db;
  });

  const filtered = currentFilter === 'all'
    ? withSolar
    : withSolar.filter((a) => a.type === currentFilter);

  document.getElementById('count-all').textContent = anniversaries.length;
  document.getElementById('count-birthday').textContent = anniversaries.filter((a) => a.type === 'birthday').length;
  document.getElementById('count-memorial').textContent = anniversaries.filter((a) => a.type === 'memorial').length;

  if (filtered.length === 0) {
    anniversaryList.innerHTML = '<div class="empty-list">尚無紀念日，點擊「+ 新增」開始新增</div>';
    return;
  }

  anniversaryList.innerHTML = filtered.map((a) => {
    const emoji = TYPE_EMOJIS[a.type] || '';
    const lunarStr = `農曆${formatLunarMonth(a.lunarMonth)}${formatLunarDay(a.lunarDay)}`;
    const solarStr = a.nextSolar ? `${a.nextSolar.year}/${a.nextSolar.month}/${a.nextSolar.day}` : '—';
    const remindStr = a.remindDaysBefore > 0 ? `提前 ${a.remindDaysBefore} 天提醒` : '不提醒';
    return `
      <div class="anniversary-item" data-type="${a.type}">
        <div>
          <div class="name ${a.type}">${emoji} ${a.name}</div>
          <div class="date-info">${lunarStr} → ${solarStr}</div>
          <div class="remind-info">${remindStr}${a.note ? ` · ${a.note}` : ''}</div>
        </div>
        <div class="item-actions">
          <button data-edit="${a.id}" title="編輯">✏️</button>
          <button data-delete="${a.id}" title="刪除">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

function resetForm() {
  editingId = null;
  editIdInput.value = '';
  form.reset();
  formTitle.textContent = '新增紀念日';
  btnSave.textContent = '儲存';
  btnCancel.hidden = true;
  remindSelect.value = '3';
  updateSolarPreview();
}

async function startEdit(id) {
  const a = (await getAnniversaries()).find((x) => x.id === id);
  if (!a) return;
  editingId = id;
  editIdInput.value = id;
  nameInput.value = a.name;
  form.querySelector(`input[name="type"][value="${a.type}"]`).checked = true;
  monthSelect.value = a.lunarMonth;
  daySelect.value = a.lunarDay;
  leapCheckbox.checked = a.isLeapMonth;
  remindSelect.value = a.remindDaysBefore;
  noteInput.value = a.note || '';
  formTitle.textContent = '編輯紀念日';
  btnSave.textContent = '更新';
  btnCancel.hidden = false;
  updateSolarPreview();
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = isError ? 'toast error' : 'toast';
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 3000);
}

async function syncToGoogle() {
  btnSync.disabled = true;
  btnSync.textContent = '同步中...';
  try {
    const token = await getAuthToken();
    const settings = await getSettings();
    const calendarName = calendarNameInput.value || DEFAULT_SETTINGS.calendarName;
    const calendarId = await findOrCreateCalendar(token, calendarName);

    await clearEvents(token, calendarId);

    const anniversaries = await getAnniversaries();
    const now = new Date();
    const startYear = now.getFullYear();
    const years = settings.syncYears;

    const events = [];
    for (const a of anniversaries) {
      const solarDates = converter.getSolarDatesForYears(a.lunarMonth, a.lunarDay, a.isLeapMonth, startYear, years);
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
      calendarName,
      lastSyncTime: new Date().toISOString(),
      googleCalendarId: calendarId,
    });
    updateSyncStatus();
    showToast(`同步成功！已建立 ${events.length} 個事件`);
  } catch (err) {
    showToast(`同步失敗：${err.message}`, true);
  } finally {
    btnSync.disabled = false;
    btnSync.textContent = '📅 同步到 Google 日曆';
  }
}

async function updateSyncStatus() {
  const settings = await getSettings();
  if (settings.lastSyncTime) {
    const d = new Date(settings.lastSyncTime);
    syncStatus.textContent = `上次同步：${d.toLocaleString('zh-TW')}`;
  } else {
    syncStatus.textContent = '尚未同步';
  }
}

async function exportData() {
  const data = await getAllData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lunar-calendar-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('匯出成功！');
}

let pendingImportData = null;
let pendingDeleteId = null;

function showDeleteModal(anniversary) {
  pendingDeleteId = anniversary.id;
  const emoji = TYPE_EMOJIS[anniversary.type] || '';
  deleteModalText.textContent = `確定要刪除「${emoji} ${anniversary.name}」嗎？`;
  deleteModal.classList.add('active');
}

async function executeDelete(alsoDeleteCalendar) {
  if (!pendingDeleteId) return;
  const id = pendingDeleteId;
  try {
    const anniversaries = await getAnniversaries();
    const anniversary = anniversaries.find((a) => a.id === id);

    if (alsoDeleteCalendar && anniversary) {
      const settings = await getSettings();
      if (settings.googleCalendarId) {
        const token = await getAuthToken();
        const title = formatEventTitle(anniversary);
        const deleted = await deleteEventsByTitle(token, settings.googleCalendarId, title);
        showToast(`已刪除本地紀念日及 ${deleted} 個日曆事件`);
      } else {
        showToast('尚未同步過日曆，僅刪除本地紀念日');
      }
    }

    await deleteAnniversary(id);
    if (!alsoDeleteCalendar) showToast('已刪除');
    renderList();
  } catch (err) {
    showToast(`刪除失敗：${err.message}`, true);
  } finally {
    pendingDeleteId = null;
    deleteModal.classList.remove('active');
  }
}

function handleImportFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data.anniversaries) || !data.settings) {
        showToast('檔案格式不正確', true);
        return;
      }
      pendingImportData = data;
      importModal.classList.add('active');
    } catch {
      showToast('無法解析 JSON 檔案', true);
    }
  };
  reader.readAsText(file);
}

async function executeImport(mode) {
  if (!pendingImportData) return;
  try {
    await importData(pendingImportData, mode);
    pendingImportData = null;
    importModal.classList.remove('active');
    await renderList();
    await updateSyncStatus();
    showToast(mode === 'overwrite' ? '已覆蓋全部資料' : '已合併資料');
  } catch (err) {
    showToast(`匯入失敗：${err.message}`, true);
  }
}

function setupEventListeners() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderList();
    });
  });

  monthSelect.addEventListener('change', updateSolarPreview);
  daySelect.addEventListener('change', updateSolarPreview);
  leapCheckbox.addEventListener('change', updateSolarPreview);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: nameInput.value.trim(),
      type: form.querySelector('input[name="type"]:checked').value,
      lunarMonth: parseInt(monthSelect.value),
      lunarDay: parseInt(daySelect.value),
      isLeapMonth: leapCheckbox.checked,
      remindDaysBefore: parseInt(remindSelect.value),
      note: noteInput.value.trim(),
    };
    if (!data.name) { showToast('請輸入名稱', true); return; }

    if (editingId) {
      await updateAnniversary(editingId, data);
      showToast('已更新');
    } else {
      await addAnniversary(data);
      showToast('已新增');
    }
    resetForm();
    renderList();
  });

  btnCancel.addEventListener('click', resetForm);
  btnAdd.addEventListener('click', resetForm);

  anniversaryList.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      startEdit(editBtn.dataset.edit);
      return;
    }
    const deleteBtn = e.target.closest('[data-delete]');
    if (deleteBtn) {
      const anniversaries = await getAnniversaries();
      const anniversary = anniversaries.find((a) => a.id === deleteBtn.dataset.delete);
      if (anniversary) showDeleteModal(anniversary);
    }
  });

  btnSync.addEventListener('click', syncToGoogle);

  syncYearsContainer.addEventListener('click', async (e) => {
    const btn = e.target.closest('.sync-year-btn');
    if (!btn) return;
    syncYearsContainer.querySelectorAll('.sync-year-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    await updateSettings({ syncYears: parseInt(btn.dataset.years) });
  });

  btnExport.addEventListener('click', exportData);
  btnImport.addEventListener('click', () => fileImport.click());
  fileImport.addEventListener('change', (e) => {
    if (e.target.files[0]) handleImportFile(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('btn-import-merge').addEventListener('click', () => executeImport('merge'));
  document.getElementById('btn-import-overwrite').addEventListener('click', () => executeImport('overwrite'));
  document.getElementById('btn-import-cancel').addEventListener('click', () => {
    pendingImportData = null;
    importModal.classList.remove('active');
  });

  // Delete modal buttons
  document.getElementById('btn-delete-local').addEventListener('click', () => executeDelete(false));
  document.getElementById('btn-delete-both').addEventListener('click', () => executeDelete(true));
  document.getElementById('btn-delete-cancel').addEventListener('click', () => {
    pendingDeleteId = null;
    deleteModal.classList.remove('active');
  });
}

async function init() {
  initDropdowns();
  setupEventListeners();
  updateSolarPreview();

  const settings = await getSettings();
  calendarNameInput.value = settings.calendarName;

  const activeYearBtn = syncYearsContainer.querySelector(`[data-years="${settings.syncYears}"]`);
  if (activeYearBtn) activeYearBtn.classList.add('active');

  await renderList();
  await updateSyncStatus();
}

init();
