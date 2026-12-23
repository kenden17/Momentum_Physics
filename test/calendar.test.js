const { test } = require('node:test');
const assert = require('node:assert/strict');
test('imports calendar events and expands recurring dates', async () => {
  const { default: ICAL } = await import('ical.js');
  const { parseCalendar } = await import('../calendar-import.mjs');
  const ics = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Momentum//Test//EN',
    'BEGIN:VEVENT','UID:class-1','DTSTART;VALUE=DATE:20261222','DTEND;VALUE=DATE:20261223',
    'RRULE:FREQ=DAILY;COUNT=3','SUMMARY:Study group','END:VEVENT',
    'BEGIN:VEVENT','UID:exam-1','DTSTART:20261228T150000Z','DTEND:20261228T160000Z',
    'SUMMARY:Exam','LOCATION:Room 2','END:VEVENT','END:VCALENDAR'
  ].join('\r\n');
  const events = parseCalendar(ICAL,ics,'source-1',new Date(2026,11,22));
  assert.equal(events.length,4);
  assert.deepEqual(events.slice(0,3).map(e=>e.date),['2026-12-22','2026-12-23','2026-12-24']);
  assert.equal(events[0].endDate,'2026-12-22');
  assert.equal(events[3].location,'Room 2');
  assert.equal(new Set(events.map(e=>e.id)).size,4);
  assert.deepEqual(parseCalendar(ICAL,ics,'source-1',new Date(2026,11,22)).map(e=>e.id),events.map(e=>e.id));
});
