(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const defaults = () => ({ classes: [], tasks: [], events: [], notes: '', settings: { name: '', accent: 'indigo', widgets: ['tasks','events','classes'] } });
  const uid = () => crypto.randomUUID();
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const dateLabel = d => { if (!d) return ''; const date = new Date(d+'T12:00:00'); return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString(undefined,{ month:'short', day:'numeric', year:'numeric' }); };
  let state = defaults(), email = '', saveChain = Promise.resolve(), revision = 0, savedRevision = 0, noteTimer;
  try { const local = JSON.parse(localStorage.getItem('momentum_guest') || 'null'); if (local?.settings && Array.isArray(local.classes) && Array.isArray(local.tasks) && Array.isArray(local.events)) state = local; } catch (_) {}
  async function api(url, method = 'GET', body) {
    const response = await fetch(url, { method, headers: body ? {'Content-Type':'application/json'} : {}, body: body ? JSON.stringify(body) : undefined });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    return data;
  }
  function status(message) { const el = $('hub-status'); if (el) el.textContent = message; }
  function save() {
    const current = ++revision;
    if (!email) {
      try { localStorage.setItem('momentum_guest', JSON.stringify(state)); savedRevision = current; status('Saved on this device'); } catch (_) { status('Device storage is unavailable'); }
      return;
    }
    const snapshot = JSON.parse(JSON.stringify(state));
    status('Saving…');
    saveChain = saveChain.catch(() => {}).then(async () => {
      await api('/api/state','PUT',snapshot); savedRevision = current;
      if (current === revision) status('Saved to your account');
    }).catch(() => { status('Could not save. Use Retry save.'); });
  }
  const tools = [
    ['practice','Practice','Questions and topic practice'], ['formulas','Formulas','Quick reference'],
    ['classes','Course library','Study resources by subject'], ['timer','Focus timer','Timed study sessions'],
    ['gpa','GPA calculator','Estimate your GPA'], ['converter','Converter','Convert common units'],
    ['countdown','Exam countdown','Track exam dates'], ['printables','Printables','Printable study materials'],
    ['simulations','Simulations','Explore interactive labs'], ['hotline','Tutoring resources','Find study support'],
    ['todo','Original to-do list','Open the existing task tool'], ['notes','Scratch pad','Open the existing notes tool']
  ];
  const nav = document.createElement('header');
  nav.className = 'hub-header';
  nav.innerHTML = `<div class="hub-header-inner"><button class="hub-brand" data-go="home" aria-label="Momentum dashboard"><span class="hub-mark">M</span><span class="hub-brand-name">Momentum</span></button>
    <nav class="hub-desktop-nav" aria-label="Workspace navigation">${[['home','Dashboard'],['workspace','Classes'],['planner','Planner'],['journal','Notes'],['tools','Tools']].map(([id,label])=>`<button data-go="${id}">${label}</button>`).join('')}</nav>
    <div class="hub-account-actions"><button class="hub-account" id="hub-account">Sign in</button><button class="hub-create-account" id="hub-create-account">Create account</button></div><button class="hub-menu-toggle" id="hub-menu-toggle" aria-expanded="false" aria-controls="hub-menu">Menu</button></div>
    <nav class="hub-menu" id="hub-menu" aria-label="Mobile navigation" hidden>${[['home','Dashboard'],['workspace','Classes'],['planner','Planner'],['journal','Notes'],['tools','Tools'],['settings','Customize']].map(([id,label])=>`<button data-go="${id}">${label}</button>`).join('')}</nav>`;
  document.body.prepend(nav);
  const home = $('panel-home');
  const searchArea = document.createElement('section'); searchArea.className = 'hub-search-area'; searchArea.setAttribute('aria-label','Search study resources');
  for (const element of [document.querySelector('.sh-search-wrap'), $('shMathResult'), $('shTopicResults')]) if (element) searchArea.append(element);
  for (const id of ['workspace','planner','journal','tools','settings']) {
    const p = document.createElement('section'); p.id = 'panel-'+id; p.className = 'page-panel';
    p.innerHTML = `<div class="hub-wrap" id="hub-${id}"></div>`; home.before(p);
  }
  const dialog = document.createElement('dialog'); dialog.className = 'hub-dialog'; dialog.id = 'hub-dialog'; document.body.append(dialog);
  function closeMenu() { $('hub-menu').hidden = true; $('hub-menu-toggle').setAttribute('aria-expanded','false'); }
  $('hub-menu-toggle').onclick = () => { const open = $('hub-menu').hidden; $('hub-menu').hidden = !open; $('hub-menu-toggle').setAttribute('aria-expanded',String(open)); };
  function go(id) {
    if (!document.getElementById('panel-'+id)) id = 'home';
    window.showPanel(id); closeMenu();
    nav.querySelectorAll('[data-go]').forEach(b => { b.classList.toggle('selected', b.dataset.go === id); if (b.dataset.go === id) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    if (id === 'home') renderHome();
    if (id === 'workspace') renderClasses();
    if (id === 'planner') renderPlanner();
    if (id === 'journal') renderJournal();
    if (id === 'tools') renderTools();
    if (id === 'settings') renderSettings();
  }
  const originalShow = window.showPanel;
  window.showPanel = function(id) {
    const valid = document.getElementById('panel-'+id) ? id : 'home';
    originalShow(valid);
    nav.querySelectorAll('[data-go]').forEach(b => { b.classList.toggle('selected',b.dataset.go === valid); if (b.dataset.go === valid) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    closeMenu();
  };
  nav.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  function modal(title, content, submit) {
    dialog.innerHTML = `<form id="hub-form"><div class="hub-dialog-head"><h2>${escape(title)}</h2><button type="button" class="hub-secondary" id="hub-close">Close</button></div>${content}<p class="hub-error" id="hub-error" role="alert"></p><button class="hub-primary" type="submit">Save</button></form>`;
    $('hub-close').onclick = () => dialog.close();
    $('hub-form').onsubmit = async e => { e.preventDefault(); const button = e.submitter || dialog.querySelector('[type=submit]'); button.disabled = true; try { await submit(new FormData(e.currentTarget)); dialog.close(); } catch (err) { $('hub-error').textContent = err.message; } finally { button.disabled = false; } };
    dialog.showModal();
  }
  function account() {
    if (email) {
      modal('Your account', `<p>${escape(email)}</p><p>Your workspace is saved to your account.</p>`, async () => {
        clearTimeout(noteTimer); await saveChain; await api('/api/logout','POST'); email = ''; state = defaults();
        try { const guest = JSON.parse(localStorage.getItem('momentum_guest') || 'null'); if (guest?.settings) state = guest; } catch (_) {}
        refresh(); go('home');
      });
      dialog.querySelector('[type=submit]').textContent = 'Sign out'; return;
    }
    auth(false);
  }
  function auth(register) {
    if (dialog.open) dialog.close();
    modal(register ? 'Create an account' : 'Sign in', `${register ? '<label>Your name<input name="name" maxlength="80" required autocomplete="name"></label>' : ''}
      <label>Email<input name="email" type="email" required autocomplete="email"></label>
      <label>Password<input name="password" type="password" minlength="8" maxlength="128" required autocomplete="${register?'new-password':'current-password'}"></label>
      ${register ? `<label>Classes <small>One per line. You can edit these later.</small><textarea name="classes" rows="3" placeholder="Biology&#10;Algebra II">${escape(state.classes.map(c=>c.name).join('\n'))}</textarea></label>` : ''}
      <button type="button" class="hub-link" id="hub-switch">${register?'Already have an account? Sign in':'New here? Create an account'}</button>`, async form => {
      const payload = Object.fromEntries(form); if (register) payload.classes = String(payload.classes || '').split('\n').map(s=>s.trim()).filter(Boolean);
      const guest = state; const result = await api(register?'/api/register':'/api/login','POST',payload);
      email = result.email; state = result.state;
      if (register) { state.tasks = guest.tasks; state.events = guest.events; state.notes = guest.notes; state.settings.accent = guest.settings.accent; state.settings.widgets = guest.settings.widgets; save(); }
      refresh(); go('home');
    });
    dialog.querySelector('[type=submit]').textContent = register ? 'Create account' : 'Sign in';
    $('hub-switch').onclick = () => auth(!register);
  }
  $('hub-account').onclick = account;
  $('hub-create-account').onclick = () => auth(true);
  function refresh() {
    $('hub-account').textContent = email ? (state.settings.name || 'Account') : 'Sign in';
    $('hub-create-account').hidden = Boolean(email);
    document.documentElement.dataset.hubAccent = state.settings.accent;
    renderHome(); renderClasses(); renderPlanner(); renderJournal(); renderTools(); renderSettings();
  }
  const className = id => state.classes.find(c=>c.id===id)?.name || 'General';
  const classSelect = selected => `<label>Class<select name="classId"><option value="">General</option>${state.classes.map(c=>`<option value="${escape(c.id)}" ${selected===c.id?'selected':''}>${escape(c.name)}</option>`).join('')}</select></label>`;
  function addClass(existing) {
    modal(existing ? 'Edit class' : 'Add a class', `<label>Class name<input name="name" maxlength="100" required value="${escape(existing?.name || '')}"></label>`, async f => {
      const name = String(f.get('name')).trim(); if (!name) throw new Error('Enter a class name.');
      if (existing) existing.name = name; else { if (state.classes.length >= 30) throw new Error('You can add up to 30 classes.'); state.classes.push({id:uid(),name,color:'indigo'}); }
      save(); refresh();
    });
  }
  function removeClass(c) {
    modal('Remove class', `<p>Remove ${escape(c.name)}? Its tasks and events will move to General.</p>`, async () => {
      state.classes = state.classes.filter(x=>x.id!==c.id); [...state.tasks,...state.events].forEach(t=>{ if(t.classId===c.id) t.classId=''; }); save(); refresh();
    }); dialog.querySelector('[type=submit]').textContent = 'Remove class';
  }
  function itemModal(type, existing) {
    const label = type === 'tasks' ? 'task' : 'event';
    modal(`${existing?'Edit':'Add'} ${label}`, `<label>Title<input name="title" maxlength="200" required value="${escape(existing?.title || '')}"></label>
      <label>${type==='tasks'?'Due date':'Date'}<input type="date" name="date" required value="${escape(existing?.date || today())}"></label>${classSelect(existing?.classId)}`, async f => {
      const title = String(f.get('title')).trim(); if (!title) throw new Error('Enter a title.');
      const values = {title,date:String(f.get('date')),classId:String(f.get('classId') || '')};
      if (existing) Object.assign(existing,values); else { if (state[type].length >= 500) throw new Error('Workspace limit reached.'); state[type].push({id:uid(),...values,done:false}); }
      save(); refresh();
    });
    if (existing) {
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'hub-link'; remove.textContent = `Delete ${label}`;
      remove.onclick = () => {
        modal(`Delete ${label}`, `<p>Delete ${escape(existing.title)}?</p>`, async () => {
          state[type] = state[type].filter(t => t.id !== existing.id); save(); refresh();
        });
        dialog.querySelector('[type=submit]').textContent = `Delete ${label}`;
      };
      dialog.querySelector('form').append(remove);
    }
  }
  const sorted = type => [...state[type]].sort((a,b)=>a.date.localeCompare(b.date));
  function itemList(type, limit) {
    let items = sorted(type); if (limit && type === 'tasks') items = items.filter(t=>!t.done); if (limit && type === 'events') items = items.filter(t=>t.date >= today()); if (limit) items = items.slice(0,limit);
    if (!items.length) return `<p class="hub-empty">${type==='tasks'?'No tasks yet. Add an assignment or reminder.':'No events yet. Add an exam or school date.'}</p>`;
    return items.map(t=>`<div class="hub-item"><div>${type==='tasks'?`<input aria-label="Mark ${escape(t.title)} complete" type="checkbox" data-check="${escape(t.id)}" ${t.done?'checked':''}>`:''}<span class="${t.done?'hub-done':''}">${escape(t.title)}</span><small>${escape(className(t.classId))} · ${escape(dateLabel(t.date))}</small></div>
      <button class="hub-link" data-edit="${type}" data-id="${escape(t.id)}">Edit</button></div>`).join('');
  }
  function card(title, body, action) { return `<section class="hub-card"><div class="hub-card-head"><h2>${title}</h2>${action || ''}</div>${body}</section>`; }
  function renderHome() {
    const widgets = state.settings.widgets;
    const sections = {tasks:card('Upcoming tasks',itemList('tasks',5),'<button class="hub-link" data-add="tasks">Add task</button>'),
      events:card('School calendar',itemList('events',5),'<button class="hub-link" data-add="events">Add event</button>'),
      classes:card('Your classes',state.classes.length ? state.classes.map(c=>`<button class="hub-class-chip" data-go="workspace">${escape(c.name)}</button>`).join('') : '<p class="hub-empty">Add your classes to personalize your workspace.</p>','<button class="hub-link" data-add="class">Add class</button>')};
    $('hub-dashboard').innerHTML = `<div class="hub-eyebrow">STUDENT WORKSPACE</div><div class="hub-title-row"><div><h1>${state.settings.name?'Welcome, '+escape(state.settings.name):'Your school dashboard'}</h1><p>Plan your week, organize classes, and open your study tools.</p></div><button class="hub-secondary" data-go="settings">Customize</button></div>
      <div class="hub-grid">${widgets.map(w=>sections[w] || '').join('')}</div>
      ${card('Study tools',`<div class="hub-tool-grid">${tools.slice(0,6).map(([id,name,desc])=>`<button class="hub-tool" data-go="${id}"><strong>${name}</strong><small>${desc}</small></button>`).join('')}</div>`,'<button class="hub-link" data-go="tools">All tools</button>')}
      <div class="hub-status-row"><span id="hub-status" role="status">${email?'Account workspace':'Local workspace'}</span><button class="hub-link" id="hub-retry">Retry save</button></div>`;
    $('hub-dashboard').querySelector('.hub-title-row').after(searchArea);
    $('hub-retry').onclick = save;
  }
  function renderClasses() {
    $('hub-workspace').innerHTML = `<div class="hub-eyebrow">WORKSPACE</div><div class="hub-title-row"><div><h1>Classes</h1><p>Manage the courses connected to your planner.</p></div><button class="hub-primary" data-add="class">Add class</button></div>
      <div class="hub-grid">${state.classes.length ? state.classes.map(c=>card(escape(c.name),`<p class="hub-empty">${state.tasks.filter(t=>t.classId===c.id&&!t.done).length} open tasks · ${state.events.filter(t=>t.classId===c.id).length} events</p><div class="hub-actions"><button class="hub-link" data-class-edit="${escape(c.id)}">Edit</button><button class="hub-link" data-class-remove="${escape(c.id)}">Remove</button></div>`)).join('') : '<p class="hub-empty">No classes yet. Add your first class to get started.</p>'}</div>
      <button class="hub-secondary" data-go="classes">Browse course library</button>`;
  }
  function renderPlanner() {
    $('hub-planner').innerHTML = `<div class="hub-eyebrow">WORKSPACE</div><div class="hub-title-row"><div><h1>Planner</h1><p>Track assignments, exams, and school dates.</p></div></div><div class="hub-grid">${card('Tasks',itemList('tasks'),'<button class="hub-link" data-add="tasks">Add task</button>')}${card('Calendar',itemList('events'),'<button class="hub-link" data-add="events">Add event</button>')}</div>`;
  }
  function renderJournal() {
    $('hub-journal').innerHTML = `<div class="hub-eyebrow">WORKSPACE</div><h1>Notes</h1><p>Keep a shared notebook for your classes and ideas.</p>${card('Notebook','<label class="hub-note-label">Your notes<textarea id="hub-note" rows="16" maxlength="50000" placeholder="Write your notes here…"></textarea></label>')}`;
    $('hub-note').value = state.notes;
    $('hub-note').oninput = e => { state.notes = e.target.value; clearTimeout(noteTimer); noteTimer = setTimeout(save,400); };
  }
  function renderTools() {
    $('hub-tools').innerHTML = `<div class="hub-eyebrow">STUDY LIBRARY</div><h1>Tools</h1><p>Open your study resources and calculators.</p><label>Find a tool<input id="hub-tool-search" type="search" placeholder="Search tools"></label><div class="hub-tool-grid" id="hub-tool-results"></div>`;
    const draw = () => { const q = $('hub-tool-search').value.toLowerCase(); $('hub-tool-results').innerHTML = tools.filter(t=>t.join(' ').toLowerCase().includes(q)).map(([id,name,desc])=>`<button class="hub-tool" data-go="${id}"><strong>${name}</strong><small>${desc}</small></button>`).join('') || '<p class="hub-empty">No tools found.</p>'; };
    $('hub-tool-search').oninput = draw; draw();
  }
  function renderSettings() {
    const widgetNames = {tasks:'Upcoming tasks',events:'School calendar',classes:'Your classes'};
    const order = [...new Set([...state.settings.widgets,'tasks','events','classes'])];
    $('hub-settings').innerHTML = `<div class="hub-eyebrow">PREFERENCES</div><h1>Customize dashboard</h1><p>Choose your name, accent, and dashboard sections.</p>
      <form id="hub-settings-form" class="hub-card"><label>Display name<input name="name" maxlength="80" value="${escape(state.settings.name)}"></label><label>Accent<select name="accent">${[['indigo','Indigo'],['teal','Teal'],['rose','Rose']].map(([v,n])=>`<option value="${v}" ${state.settings.accent===v?'selected':''}>${n}</option>`).join('')}</select></label>
      <fieldset id="hub-widget-order"><legend>Dashboard sections</legend>${order.map(v=>`<div class="hub-order-row"><label class="hub-check"><input type="checkbox" name="widgets" value="${v}" ${state.settings.widgets.includes(v)?'checked':''}>${widgetNames[v]}</label><button type="button" class="hub-link" data-move="up" aria-label="Move ${widgetNames[v]} up">Up</button><button type="button" class="hub-link" data-move="down" aria-label="Move ${widgetNames[v]} down">Down</button></div>`).join('')}</fieldset>
      <label>Appearance on this device<select id="hub-theme"><option value="light">Light</option><option value="dark">Dark</option></select></label><button class="hub-primary" type="submit">Save preferences</button></form>`;
    $('hub-theme').value = document.documentElement.dataset.theme || 'light';
    $('hub-theme').onchange = e => { document.documentElement.dataset.theme = e.target.value; try { localStorage.setItem('momentum_theme',e.target.value); } catch (_) {} };
    $('hub-widget-order').onclick = e => { const b=e.target.closest('[data-move]'); if (!b) return; const row=b.parentElement; if (b.dataset.move==='up' && row.previousElementSibling?.classList.contains('hub-order-row')) row.previousElementSibling.before(row); if (b.dataset.move==='down' && row.nextElementSibling) row.nextElementSibling.after(row); b.focus(); };
    $('hub-settings-form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.currentTarget); state.settings = {name:String(f.get('name')).trim(),accent:String(f.get('accent')),widgets:f.getAll('widgets')}; save(); refresh(); go('home'); };
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.hub-wrap button'); if (!b) return;
    if (b.dataset.go) { go(b.dataset.go); return; }
    if (b.dataset.add === 'class') addClass(); else if (b.dataset.add) itemModal(b.dataset.add);
    if (b.dataset.edit) itemModal(b.dataset.edit,state[b.dataset.edit].find(t=>t.id===b.dataset.id));
    if (b.dataset.classEdit) addClass(state.classes.find(c=>c.id===b.dataset.classEdit));
    if (b.dataset.classRemove) removeClass(state.classes.find(c=>c.id===b.dataset.classRemove));
  });
  document.addEventListener('change', e => { if (!e.target.dataset.check) return; const task = state.tasks.find(t=>t.id===e.target.dataset.check); if (task) { task.done=e.target.checked; save(); refresh(); } });
  window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'home'));
  try { const theme=localStorage.getItem('momentum_theme'); if (theme==='light'||theme==='dark') document.documentElement.dataset.theme=theme; } catch (_) {}
  refresh(); go(location.hash.slice(1) || 'home');
  api('/api/me').then(result => { email=result.email; state=result.state; refresh(); }).catch(() => {});
})();
