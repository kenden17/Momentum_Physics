// Convert iCalendar events into the workspace's calendar format.
export function parseCalendar(ICAL, text, sourceId, now = new Date()) {
  const root = new ICAL.Component(ICAL.parse(text));
  if (root.name !== 'vcalendar') throw new Error('Choose a valid .ics calendar file.');
  for (const zone of root.getAllSubcomponents('vtimezone')) {
    const tz = new ICAL.Timezone(zone);
    ICAL.TimezoneService.register(tz);
  }
  const startWindow = new Date(now.getFullYear()-1, now.getMonth(), now.getDate());
  const endWindow = new Date(now.getFullYear()+2, now.getMonth(), now.getDate()+1);
  const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const localTime = d => `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  const hash = s => { let h=2166136261; for (const c of s) { h ^= c.charCodeAt(0); h=Math.imul(h,16777619); } return (h>>>0).toString(36); };
  const result = [];
  for (const component of root.getAllSubcomponents('vevent')) {
    if (component.hasProperty('recurrence-id')) continue;
    const event = new ICAL.Event(component);
    if (!event.startDate || event.component.getFirstPropertyValue('status') === 'CANCELLED') continue;
    const add = (start, end, occurrenceKey, item) => {
      if (item.component.getFirstPropertyValue('status') === 'CANCELLED') return;
      const sd = start.toJSDate(), ed = end ? end.toJSDate() : sd;
      const allDay = start.isDate;
      let date = allDay ? start.toString().slice(0,10) : localDate(sd);
      let endDate = allDay && end ? localDate(new Date(ed.getFullYear(),ed.getMonth(),ed.getDate()-1)) : localDate(ed);
      if (endDate < date) endDate = date;
      result.push({id:`ics-${sourceId}-${hash(String(event.uid)+'|'+occurrenceKey)}`,sourceId,
        title:String(item.summary || 'Untitled event').slice(0,200), date, endDate,
        time:allDay?'':localTime(sd), endTime:allDay?'':localTime(ed),
        location:String(item.location || '').slice(0,500), description:String(item.description || '').slice(0,3000), classId:''});
      if (result.length > 5000) throw new Error('This calendar exceeds the 5,000-event import limit.');
    };
    if (!event.isRecurring()) { add(event.startDate,event.endDate,'single',event); continue; }
    const iterator = event.iterator();
    for (let n=0; n<100000; n++) {
      const occurrence = iterator.next();
      if (!occurrence) break;
      const date = occurrence.toJSDate();
      if (date >= endWindow) break;
      if (date >= startWindow) {
        const details = event.getOccurrenceDetails(occurrence);
        add(details.startDate,details.endDate,occurrence.toString(),details.item);
      }
      if (n===99999) throw new Error('This recurrence is too large to import.');
    }
  }
  return result;
}
