const { test, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.SQLITE_PATH = ':memory:';
delete process.env.DATABASE_URL;
process.env.PORT = '0';
const { start } = require('../server');
let server;
const ready = start().then(s => { server = s; return `http://127.0.0.1:${s.address().port}`; });
after(async () => { await ready; await new Promise(resolve => server.close(resolve)); });
test('account, workspace persistence and sign-in', async () => {
  const base = await ready;
  const request = (url, method='GET', body, cookie) => fetch(base+url, {method, headers:{...(body ? {'Content-Type':'application/json'} : {}), ...(cookie ? {Cookie:cookie} : {})}, body:body ? JSON.stringify(body) : undefined});
  assert.equal((await request('/health')).status, 200);
  const calendarModule = await request('/vendor/ical.js');
  assert.equal(calendarModule.status, 200);
  assert.match(await calendarModule.text(), /export\s*\{\s*ICALmodule as default/);
  assert.equal((await request('/calendar-import.mjs')).status, 200);
  assert.equal((await request('/flashcard-engine.js')).status, 200);
  assert.equal((await request('/api/me')).status, 401);
  const credentials = {name:'Student',email:'student@example.com',password:'test-password-123',classes:['Biology']};
  const registered = await request('/api/register','POST',credentials);
  assert.equal(registered.status, 200);
  const cookie = registered.headers.get('set-cookie').split(';')[0];
  const { state } = await registered.json();
  assert.equal(state.classes[0].name, 'Biology');
  state.tasks.push({id:'task-1',title:'Read chapter',date:'2027-01-01',classId:state.classes[0].id,done:false});
  state.settings.accent = 'teal';
  state.notebooks = [
    {id:'book-1',title:'Biology',pages:[{id:'page-1',title:'Cells',text:'Cell notes'}]},
    {id:'book-2',title:'History',pages:[{id:'page-2',title:'',text:'History notes'}]}
  ];
  state.notebookSelection = {bookId:'book-2',pageId:'page-2'};
  state.flashcardSets = [{id:'set-1',title:'Biology',classId:state.classes[0].id,
    cards:[{id:'card-1',front:'Cell',back:'Unit of life'}],progress:{},history:[]}];
  state.learningProgress = {apbio:{lastLesson:'cells:1',lessons:{'cells:1':{answers:[true,false]}}}};
  state.learningLast = {courseKey:'apbio',lessonId:'cells:1'};
  assert.equal((await request('/api/state','PUT',state,cookie)).status, 200);
  const loaded = await (await request('/api/me','GET',null,cookie)).json();
  assert.equal(loaded.state.tasks[0].title, 'Read chapter');
  assert.equal(loaded.state.settings.accent, 'teal');
  assert.equal(loaded.state.notebooks[1].pages[0].text, 'History notes');
  assert.equal(loaded.state.notebookSelection.bookId, 'book-2');
  assert.equal(loaded.state.flashcardSets[0].cards[0].back, 'Unit of life');
  assert.equal(loaded.state.learningProgress.apbio.lessons['cells:1'].answers[1], false);
  assert.equal(loaded.state.learningLast.courseKey, 'apbio');
  assert.equal((await request('/api/register','POST',credentials)).status, 409);
  assert.equal((await request('/api/logout','POST',null,cookie)).status, 200);
  assert.equal((await request('/api/me','GET',null,cookie)).status, 401);
  const login = await request('/api/login','POST',credentials);
  assert.equal(login.status, 200);
  assert.equal((await login.json()).state.tasks.length, 1);
});
