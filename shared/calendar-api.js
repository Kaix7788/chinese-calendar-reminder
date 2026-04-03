import { TYPE_EMOJIS } from './constants.js';
import { formatLunarMonth, formatLunarDay } from './constants.js';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

export async function getAuthToken() {
  const result = await chrome.identity.getAuthToken({ interactive: true });
  return result.token;
}

async function apiRequest(token, url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Google Calendar API error: ${response.status} ${error}`);
  }
  if (options.method === 'DELETE') return null;
  return response.json();
}

export async function listCalendars(token) {
  const data = await apiRequest(token, `${CALENDAR_API}/users/me/calendarList`);
  return data.items || [];
}

export async function createCalendar(token, name) {
  const data = await apiRequest(token, `${CALENDAR_API}/calendars`, {
    method: 'POST',
    body: JSON.stringify({ summary: name }),
  });
  return data.id;
}

export async function findOrCreateCalendar(token, name) {
  const calendars = await listCalendars(token);
  const existing = calendars.find((c) => c.summary === name && c.accessRole === 'owner');
  if (existing) return existing.id;
  return createCalendar(token, name);
}

export async function clearEvents(token, calendarId) {
  const data = await apiRequest(
    token,
    `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events?maxResults=2500`
  );
  const events = data.items || [];
  for (const event of events) {
    await apiRequest(
      token,
      `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events/${event.id}`,
      { method: 'DELETE' }
    );
  }
}

export async function createEvent(token, calendarId, { summary, description, date, remindDaysBefore }) {
  const [year, month, day] = date.split('-').map(Number);
  const endDate = new Date(year, month - 1, day + 1);
  const endDateStr = [
    endDate.getFullYear(),
    String(endDate.getMonth() + 1).padStart(2, '0'),
    String(endDate.getDate()).padStart(2, '0'),
  ].join('-');

  return apiRequest(
    token,
    `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      body: JSON.stringify({
        summary, description,
        start: { date },
        end: { date: endDateStr },
        reminders: {
          useDefault: false,
          overrides: remindDaysBefore > 0
            ? [{ method: 'popup', minutes: remindDaysBefore * 24 * 60 }]
            : [],
        },
      }),
    }
  );
}

export async function batchCreateEvents(token, calendarId, events) {
  const results = [];
  for (const event of events) {
    const result = await createEvent(token, calendarId, event);
    results.push(result);
  }
  return results;
}

export async function deleteEventsByTitle(token, calendarId, title) {
  const q = encodeURIComponent(title);
  const data = await apiRequest(
    token,
    `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events?q=${q}&maxResults=2500`
  );
  const events = (data.items || []).filter((e) => e.summary === title);
  for (const event of events) {
    await apiRequest(
      token,
      `${CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events/${event.id}`,
      { method: 'DELETE' }
    );
  }
  return events.length;
}

export function formatEventTitle(anniversary) {
  const emoji = TYPE_EMOJIS[anniversary.type] || '';
  const lunarDate = `農曆${formatLunarMonth(anniversary.lunarMonth)}${formatLunarDay(anniversary.lunarDay)}`;
  return `${emoji} ${anniversary.name}（${lunarDate}）`;
}
