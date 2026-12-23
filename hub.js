(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const defaults = () => ({ classes: [], tasks: [], events: [], notes: '', settings: { name: '', accent: 'indigo', widgets: ['events','classes'] } });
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
  function status(message) { for (const id of ['hub-status','notebook-status']) { const el=$(id); if (el) el.textContent=message; } }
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
    ['catalog','Course library','Browse and add courses by subject'], ['timer','Focus timer','Timed study sessions'],
    ['flashcards','Flashcards','Learn and test yourself with saved sets'],
    ['gpa','GPA calculator','Estimate your GPA'], ['converter','Converter','Convert common units'],
    ['countdown','Exam countdown','Track exam dates'], ['printables','Printables','Printable study materials'],
    ['simulations','Simulations','Explore interactive labs'], ['hotline','Tutoring resources','Find study support'],
    ['todo','Original to-do list','Open the existing task tool'], ['notes','Scratch pad','Open the existing notes tool']
  ];
  const navigationItems=[
    ['home','Dashboard','Home','workspace'],['workspace','Class learning','Courses','workspace'],
    ['calendar','Calendar','Schedule and deadlines','workspace'],
    ['journal','Notes','Notebooks and writing','study'],['flashcards','Flashcards','Sets and reviews','study'],
    ['tools','Study tools','Practice and calculators','study'],['settings','Customize','Appearance and preferences','preferences']
  ];
  const navPaths={
    home:'<path d="m3 10 9-7 9 7v10H3z M9 20v-7h6v7"/>',
    workspace:'<path d="M3 5c4-2 7-2 9 0 2-2 5-2 9 0v14c-4-2-7-2-9 0-2-2-5-2-9 0z M12 5v14"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    journal:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M8 3v18m3-13h6m-6 4h6"/>',
    flashcards:'<rect x="6" y="5" width="15" height="15" rx="2"/><path d="M3 16V4a2 2 0 0 1 2-2h12 M10 10h7m-7 4h5"/>',
    tools:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    settings:'<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const navIcon=id=>`<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${navPaths[id] || navPaths.tools}</svg>`;
  const navButton=([id,label])=>`<button data-go="${id}">${navIcon(id)}<span>${label}</span></button>`;
  const nav = document.createElement('header');
  nav.className = 'hub-header';
  nav.innerHTML = `<div class="hub-header-inner"><button class="hub-brand" data-go="home" aria-label="Momentum dashboard"><span class="hub-mark">M</span><span class="hub-brand-name">Momentum</span></button>
    <nav class="hub-desktop-nav" aria-label="Workspace navigation">${[['workspace','Workspace'],['study','Study materials'],['preferences','Preferences']].map(([group,label])=>
      `<div class="nav-group"><div class="nav-group-label">${label}</div>${navigationItems.filter(x=>x[3]===group).map(navButton).join('')}</div>`).join('')}</nav>
    <div class="hub-account-actions"><button class="hub-account" id="hub-account">Sign in</button><button class="hub-create-account" id="hub-create-account">Create account</button></div><button class="hub-menu-toggle" id="hub-menu-toggle" aria-expanded="false" aria-controls="hub-menu">Menu</button></div>
    <nav class="hub-menu" id="hub-menu" aria-label="More navigation" hidden>${navigationItems.map(navButton).join('')}</nav>`;
  document.body.prepend(nav);
  const moreMenu=nav.querySelector('#hub-menu');
  document.body.append(moreMenu);
  const mobileDock=document.createElement('nav'); mobileDock.className='hub-mobile-dock'; mobileDock.setAttribute('aria-label','Quick navigation');
  mobileDock.innerHTML=navigationItems.slice(0,3).map(navButton).join('')+
    `<button id="hub-dock-more" aria-expanded="false" aria-controls="hub-menu">${navIcon('more')}<span>More</span></button>`;
  document.body.append(mobileDock);
  const contextBar=document.createElement('div'); contextBar.className='hub-context-bar';
  contextBar.innerHTML=`<div class="hub-location"><button class="hub-back" aria-label="Go back"><span aria-hidden="true">←</span><span class="back-label">Back</span></button>
    <nav class="hub-breadcrumbs" aria-label="Breadcrumb"></nav>
    <nav class="hub-mobile-location" aria-label="Current location"></nav></div>
    <button class="hub-find-trigger" aria-label="Find anything" aria-haspopup="dialog">${navIcon('search')}<span>Find anything</span><kbd>Ctrl K</kbd></button>`;
  nav.after(contextBar);
  const measureHeader=()=>document.documentElement.style.setProperty('--hub-header-height',nav.getBoundingClientRect().height+'px');
  if (typeof ResizeObserver!=='undefined') new ResizeObserver(measureHeader).observe(nav);
  window.addEventListener('resize',measureHeader);
  measureHeader();
  const finder=document.createElement('dialog'); finder.className='hub-dialog hub-finder'; finder.setAttribute('aria-label','Find anything');
  finder.innerHTML=`<div class="finder-input-row">${navIcon('search')}<input type="search" aria-label="Search workspace" placeholder="Find a class, page, or tool…" autocomplete="off">
    <button class="finder-close" aria-label="Close search">Esc</button></div><div class="finder-results" role="listbox" aria-label="Quick find results"></div>
    <div class="finder-hint">↑ ↓ Navigate · Enter to open</div>`;
  document.body.append(finder);
  const home = $('panel-home');
  const searchArea = document.createElement('section'); searchArea.className = 'hub-search-area'; searchArea.setAttribute('aria-label','Search study resources');
  for (const element of [document.querySelector('.sh-search-wrap'), $('shMathResult'), $('shTopicResults')]) if (element) searchArea.append(element);
  const workspaceResults = document.createElement('div');
  workspaceResults.className = 'hub-search-results'; workspaceResults.id='workspace-search-results'; workspaceResults.hidden=true;
  workspaceResults.setAttribute('role','listbox'); workspaceResults.setAttribute('aria-label','Search results');
  searchArea.querySelector('.sh-search-wrap').after(workspaceResults);
  const searchInput=searchArea.querySelector('#homeSearch');
  searchInput.setAttribute('role','combobox'); searchInput.setAttribute('aria-autocomplete','list');
  searchInput.setAttribute('aria-controls',workspaceResults.id); searchInput.setAttribute('aria-expanded','false');
  let searchIndex=-1, searchMatches=[];
  const searchWords=s=>String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g) || [];
  function wordMatch(q,w) {
    if (q===w) return 10;
    if (w.startsWith(q)) return 7;
    if (q.length<4 || Math.abs(q.length-w.length)>1) return 0;
    let i=0,j=0,edits=0;
    while (i<q.length && j<w.length) {
      if (q[i]===w[j]) { i++; j++; continue; }
      if (++edits>1) return 0;
      if (q.length>w.length) i++;
      else if (w.length>q.length) j++;
      else { i++; j++; }
    }
    edits+=q.length-i+w.length-j;
    return edits<=1?4:0;
  }
  function hideWorkspaceResults() {
    workspaceResults.hidden=true; searchIndex=-1;
    searchInput.setAttribute('aria-expanded','false'); searchInput.removeAttribute('aria-activedescendant');
  }
  function selectSearchResult(index) {
    const options=[...workspaceResults.querySelectorAll('[role="option"]')];
    if (!options.length) return;
    searchIndex=(index+options.length)%options.length;
    options.forEach((el,i)=>el.setAttribute('aria-selected',String(i===searchIndex)));
    searchInput.setAttribute('aria-activedescendant',options[searchIndex].id);
    options[searchIndex].scrollIntoView({block:'nearest'});
  }
  function drawWorkspaceResults() {
    const q=searchInput.value.trim().slice(0,160), terms=searchWords(q).slice(0,8);
    searchIndex=-1; searchInput.removeAttribute('aria-activedescendant');
    if (!terms.length) { workspaceResults.innerHTML=''; hideWorkspaceResults(); return; }
    const classEntries=state.classes.map(c=>{
      const course=catalogMatch(c.name) || {id:'personal:'+c.id,name:c.name,dept:'Your class'};
      const profile=courseProfile(course), topics=courseTopics(course,profile);
      const profileName=Object.keys(courseMeta.subjects).find(k=>courseMeta.subjects[k]===profile);
      const areas=[...(courseMeta.studyPlans[profileName] || []),...topics.map(t=>t.name)];
      const related=terms.every(t=>searchWords(c.name).some(w=>wordMatch(t,w)>=7))?null:
        areas.find(a=>terms.some(t=>searchWords(a).some(w=>wordMatch(t,w)>=7)));
      return {title:courseDisplayName(c.name),kind:'Class',group:'Your classes',personalId:c.id,
        description:related?related:course.dept+' · '+topics.length+' practice topics',
        keywords:[c.name,course.id,course.dept,profileName,...areas,...topics.flatMap(t=>t.tags || []),...profile.prompts.map(p=>p[0])].join(' ')};
    });
    const entries = [
      ...classEntries,
      ...state.tasks.map(t=>({title:t.title,kind:'Task',group:'Schedule',taskId:t.id,description:dateLabel(t.date)+' · '+className(t.classId)})),
      ...state.events.map(t=>({title:t.title,kind:'Event',group:'Schedule',eventId:t.id,description:dateLabel(t.date)+' · '+className(t.classId)})),
      ...tools.map(([page,title,description])=>({title,kind:'Tool',group:'Tools',page,description})),
      ...[['journal','Notes','Notebooks and writing'],['calendar','Calendar','Schedule and deadlines'],
        ['workspace','Classes','Your courses and subjects']].map(([page,title,description])=>({title,kind:'Workspace',group:'Workspace',page,description})),
      ...(typeof practiceTopics!=='undefined'?practiceTopics:[]).filter(t=>t && t.name).map(t=>({title:t.name,kind:'Topic',group:'Practice topics',
        topic:t.name,description:t.subject,keywords:Array.isArray(t.tags)?t.tags.join(' '):String(t.tags || '')})),
      ...(state.notebooks || []).map(n=>({title:n.title,kind:'Notebook',group:'Study materials',page:'journal',notebookId:n.id,description:n.pages.map(p=>p.title+' '+p.text).join(' ')})),
      ...(state.flashcardSets || []).map(s=>({title:s.title,kind:'Flashcard set',group:'Study materials',page:'flashcards',flashSetId:s.id,description:className(s.classId),keywords:s.cards.map(c=>c.front+' '+c.back).join(' ')})),
      ...catalog.filter(c=>!state.classes.some(s=>sameCourse(s.name,c.name))).map(c=>({title:c.name,kind:'Course',group:'Course library',courseId:c.id,description:c.dept,keywords:c.id}))
    ];
    if (!(state.notebooks || []).length && state.notes) entries.push({title:'Notebook',kind:'Note',group:'Study materials',page:'journal',description:state.notes});
    searchMatches=entries.map(e=>{
      const titleWords=searchWords(e.title), extraWords=searchWords([e.kind,e.description,e.keywords].join(' '));
      const scores=terms.map(t=>{
        let best=0;
        for (const w of titleWords) best=Math.max(best,wordMatch(t,w)*2);
        if (best<10) for (const w of extraWords) { best=Math.max(best,wordMatch(t,w)); if (best>=10) break; }
        return best;
      });
      return {...e,score:scores.reduce((sum,n)=>sum+n,0),
        full:scores.every(Boolean),
        titleHit:normalizeCourse(e.title).includes(normalizeCourse(q))};
    }).filter(e=>e.full).sort((a,b)=>Number(Boolean(b.personalId))-Number(Boolean(a.personalId)) ||
      Number(b.titleHit)-Number(a.titleHit) || b.score-a.score ||
      Number(b.kind==='Course')-Number(a.kind==='Course'));
    const groupCounts=new Map();
    searchMatches=searchMatches.filter(e=>{
      const count=groupCounts.get(e.group) || 0;
      if (count>=4) return false;
      groupCounts.set(e.group,count+1); return true;
    }).slice(0,12);
    const mathResult=searchArea.querySelector('#shMathResult');
    const solved=Boolean(mathResult?.textContent.includes('This is a math answer'));
    mathResult?.classList.toggle('search-math-solved',solved);
    if (solved && !searchMatches.length) { workspaceResults.innerHTML=''; hideWorkspaceResults(); return; }
    let index=0;
    const groups=[...new Set(searchMatches.map(e=>e.group))];
    workspaceResults.innerHTML=searchMatches.length?groups.map(group=>`<div class="search-result-group" role="group" aria-label="${escape(group)}"><div class="search-group-title">${escape(group)}</div>
      ${searchMatches.filter(e=>e.group===group).map(e=>{
        const i=index++; const action=e.personalId?`data-personal-course="${escape(e.personalId)}"`:e.courseId?`data-course="${escape(e.courseId)}"`:
          e.taskId?`data-edit="tasks" data-id="${escape(e.taskId)}"`:e.eventId?`data-cal-event="${escape(e.eventId)}"`:
          e.topic?`data-search-topic="${escape(e.topic)}"`:
          `${e.page?`data-go="${escape(e.page)}"`:''} ${e.notebookId?`data-notebook-id="${escape(e.notebookId)}"`:''} ${e.flashSetId?`data-flash-open="${escape(e.flashSetId)}"`:''}`;
        const detail=e.group==='Study materials' && e.kind==='Notebook'?e.kind:e.description;
        return `<button type="button" role="option" aria-selected="false" id="search-option-${i}" class="search-result" ${action}>
          <span class="search-result-icon" aria-hidden="true">${escape(e.kind.slice(0,1))}</span><span><strong>${escape(e.title)}</strong>
          ${detail?`<small>${escape(String(detail).slice(0,110))}</small>`:''}</span><span class="search-result-kind">${escape(e.kind)}</span></button>`;
      }).join('')}</div>`).join(''):`<div class="search-no-results"><strong>No matches for “${escape(q)}”</strong><p>Try a class name, topic, or tool.</p><button class="hub-link" data-search-practice>Search practice topics →</button></div>`;
    workspaceResults.hidden=false; searchInput.setAttribute('aria-expanded','true');
  }
  searchArea.querySelector('#homeSearch').addEventListener('input',drawWorkspaceResults);
  searchInput.addEventListener('keydown',e=>{
    if (e.key==='Enter' && searchArea.querySelector('.search-math-solved')) {
      e.preventDefault(); e.stopImmediatePropagation(); hideWorkspaceResults();
    } else if (e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault(); if (workspaceResults.hidden) drawWorkspaceResults();
      const next=searchIndex<0?(e.key==='ArrowDown'?0:-1):searchIndex+(e.key==='ArrowDown'?1:-1);
      selectSearchResult(next); e.stopImmediatePropagation();
    } else if (e.key==='Enter' && !workspaceResults.hidden) {
      e.preventDefault(); e.stopImmediatePropagation();
      const options=[...workspaceResults.querySelectorAll('[role="option"]')];
      if (options.length) options[Math.max(0,searchIndex)].click(); else openPractice(searchInput.value.trim());
      hideWorkspaceResults();
    } else if (e.key==='Escape') {
      e.preventDefault(); e.stopImmediatePropagation(); hideWorkspaceResults();
    }
  },true);
  searchInput.addEventListener('focus',()=>{ if (searchInput.value.trim()) drawWorkspaceResults(); });
  document.addEventListener('click',e=>{ if (!searchArea.contains(e.target) || e.target.closest('.search-result')) hideWorkspaceResults(); });
  searchArea.querySelector('#shClear').addEventListener('click', drawWorkspaceResults);
  for (const id of ['workspace','calendar','journal','flashcards','flashcard-set','tools','settings','catalog','course-detail','learning-lesson']) {
    const p = document.createElement('section'); p.id = 'panel-'+id; p.className = 'page-panel';
    p.innerHTML = `<div class="hub-wrap" id="hub-${id}"></div>`; home.before(p);
  }
  const dialog = document.createElement('dialog'); dialog.className = 'hub-dialog'; dialog.id = 'hub-dialog'; document.body.append(dialog);
  function closeMenu() {
    $('hub-menu').hidden=true;
    for (const id of ['hub-menu-toggle','hub-dock-more']) $(id).setAttribute('aria-expanded','false');
  }
  function toggleMenu() {
    const open=$('hub-menu').hidden;
    $('hub-menu').hidden=!open;
    for (const id of ['hub-menu-toggle','hub-dock-more']) $(id).setAttribute('aria-expanded',String(open));
  }
  $('hub-menu-toggle').onclick=toggleMenu;
  $('hub-dock-more').onclick=toggleMenu;
  let currentPanel=null, historyNavigating=false, courseOrigin='';
  function panelLabel(id) {
    return navigationItems.find(n=>n[0]===id)?.[1] ||
      ({catalog:'Course library','course-detail':'Course path','learning-lesson':'Lesson','flashcard-set':'Flashcard set'}[id]) ||
      tools.find(t=>t[0]===id)?.[1] || 'Study resource';
  }
  function routeSnapshot(id) {
    return {
      momentumPanel:id,
      courseKey:['course-detail','learning-lesson'].includes(id)?activeCourseKey:'',
      courseOrigin:['course-detail','learning-lesson'].includes(id)?courseOrigin:'',
      lesson:id==='learning-lesson' && learningSession?JSON.parse(JSON.stringify(learningSession)):null,
      flashId:id==='flashcard-set'?flashSetId:'',
      flashMode:id==='flashcard-set'?flashMode:'overview',
      flashSession:id==='flashcard-set' && flashSession?JSON.parse(JSON.stringify(flashSession)):null
    };
  }
  function restoreRoute(snapshot) {
    if (!snapshot) return;
    if (snapshot.courseKey) activeCourseKey=snapshot.courseKey;
    if (snapshot.courseKey) courseOrigin=snapshot.courseOrigin || '';
    if (snapshot.lesson) learningSession=snapshot.lesson;
    if (snapshot.flashId) {
      flashSetId=snapshot.flashId; flashMode=snapshot.flashMode || 'overview'; flashSession=snapshot.flashSession;
    }
  }
  function recordRoute(id) {
    const snapshot=routeSnapshot(id), previous=history.state;
    const changed=currentPanel!==id || (snapshot.courseKey && snapshot.courseKey!==previous?.courseKey) ||
      (snapshot.flashId && snapshot.flashId!==previous?.flashId);
    try {
      if (currentPanel===null || historyNavigating) {
        const existing=previous?.momentumPanel===id?previous:null;
        history.replaceState({...snapshot,depth:existing?.depth || 0,
          previousLabel:existing?.previousLabel || ''},'', '#'+id);
      } else if (changed) {
        history.pushState({...snapshot,depth:(previous?.depth || 0)+1,previousLabel:panelLabel(currentPanel)},'', '#'+id);
      }
    } catch (_) {}
    currentPanel=id;
  }
  function goBack() {
    if (history.state?.depth>0) { history.back(); return; }
    if (currentPanel==='learning-lesson' && activeCourseKey) { openCourse(activeCourseKey); return; }
    const parent=({'course-detail':'workspace',catalog:'workspace','flashcard-set':'flashcards',
      'class-portal':'workspace'})[currentPanel] || (tools.some(t=>t[0]===currentPanel)?'tools':null);
    if (parent) go(parent); else if (currentPanel!=='home') go('home');
  }
  function syncNavigation(id) {
    const navId=id==='flashcard-set'?'flashcards':['course-detail','learning-lesson','catalog','class-portal'].includes(id)?'workspace':
      tools.some(t=>t[0]===id) && !navigationItems.some(n=>n[0]===id)?'tools':id;
    for (const root of [nav,mobileDock]) root.querySelectorAll('[data-go]').forEach(b=>{
      b.classList.toggle('selected',b.dataset.go===navId);
      if (b.dataset.go===navId) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
    moreMenu.querySelectorAll('[data-go]').forEach(b=>{
      b.classList.toggle('selected',b.dataset.go===navId);
      if (b.dataset.go===navId) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
    $('hub-dock-more').classList.toggle('selected',!['home','workspace','calendar'].includes(navId));
    const item=navigationItems.find(n=>n[0]===navId) || ['tools','Study tools','','study'];
    contextBar.dataset.section=item[0];
    let detail='';
    if (id==='catalog') detail='Course library';
    if (id==='course-detail') detail=resolveCourse(activeCourseKey)?.name || 'Course';
    if (id==='learning-lesson') detail='Lesson';
    if (id==='flashcard-set') detail=currentFlashSet()?.title || 'Set';
    if (id==='class-portal') detail='Class overview';
    if (id!==navId && !detail) detail=tools.find(t=>t[0]===id)?.[1] || 'Study resource';
    const crumb=contextBar.querySelector('.hub-breadcrumbs');
    const divider='<span class="crumb-separator" aria-hidden="true">/</span>';
    const libraryParent=['course-detail','learning-lesson'].includes(id) && courseOrigin==='catalog'?
      `<button data-context-go="catalog">Course library</button>${divider}`:'';
    const courseParent=id==='learning-lesson' && activeCourseKey? `<button data-context-course>${escape(resolveCourse(activeCourseKey)?.name || 'Course path')}</button>${divider}`:'';
    crumb.innerHTML=(navId==='home'?'':`<button data-context-go="home">Dashboard</button>${divider}`)+
      (detail?`<button data-context-go="${item[0]}">${item[1]}</button>${divider}${libraryParent}${courseParent}<span aria-current="page">${escape(detail)}</span>`:
      `<span class="crumb-current" aria-current="page">${navIcon(item[0])}${item[1]}</span>`);
    const mobileLocation=contextBar.querySelector('.hub-mobile-location');
    const parent=id==='learning-lesson' && activeCourseKey?{course:true,label:resolveCourse(activeCourseKey)?.name || 'Course path'}:
      libraryParent?{id:'catalog',label:'Course library'}:detail?{id:navId,label:item[1]}:
      navId==='home'?null:{id:'home',label:'Dashboard'};
    const locationName=detail || item[1];
    mobileLocation.innerHTML=`${parent?`<button ${parent.course?'data-context-course':`data-context-go="${parent.id}"`}>${escape(parent.label)}</button>`:'<span>Workspace</span>'}
      <span class="mobile-location-current" aria-current="page" title="${escape(locationName)}">${escape(locationName)}</span>`;
    const back=contextBar.querySelector('.hub-back');
    back.hidden=id==='home' && !(history.state?.depth>0);
    back.title=history.state?.previousLabel? 'Back to '+history.state.previousLabel:'Back to parent page';
  }
  function go(id) {
    window.showPanel(id);
  }
  const originalShow = window.showPanel;
  window.showPanel = function(id) {
    if (id==='planner') id='calendar';
    if (id==='classes') id='workspace';
    if (!document.getElementById('panel-'+id)) id='home';
    if (id!=='home') hideWorkspaceResults();
    const prior=currentPanel;
    if (prior==='journal' && id!=='journal') flushNotes();
    originalShow(id);
    recordRoute(id);
    syncNavigation(id);
    closeMenu();
    if (id === 'home') renderHome();
    if (id === 'workspace') renderClasses();
    if (id === 'calendar') { renderCalendar(); syncCalendars(); }
    if (id === 'journal') renderJournal();
    if (id === 'tools') renderTools();
    if (id === 'settings') renderSettings();
    if (id === 'catalog') renderCatalog();
    if (id === 'course-detail') renderCourse();
    if (id === 'learning-lesson') renderLearningLesson();
    if (id === 'flashcards') renderFlashcards();
    if (id === 'flashcard-set') renderFlashcardSet();
    if (prior && prior!==id) {
      const heading=document.querySelector('.page-panel.active h1');
      if (heading) { heading.setAttribute('tabindex','-1'); heading.focus({preventScroll:true}); }
    }
  };
  nav.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  moreMenu.addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  mobileDock.addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  contextBar.addEventListener('click',e=>{
    if (e.target.closest('.hub-back')) { goBack(); return; }
    if (e.target.closest('[data-context-course]')) { openCourse(activeCourseKey); return; }
    const b=e.target.closest('[data-context-go]'); if (b) go(b.dataset.contextGo);
  });
  document.addEventListener('click',e=>{ if (!$('hub-menu').hidden && !moreMenu.contains(e.target) && !nav.contains(e.target) && !mobileDock.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown',e=>{ if (e.key==='Escape') closeMenu(); });
  function modal(title, content, submit) {
    dialog.innerHTML = `<form id="hub-form"><div class="hub-dialog-head"><h2>${escape(title)}</h2><button type="button" class="hub-secondary" id="hub-close">Close</button></div>${content}<p class="hub-error" id="hub-error" role="alert"></p><button class="hub-primary" type="submit">Save</button></form>`;
    $('hub-close').onclick = () => dialog.close();
    $('hub-form').onsubmit = async e => { e.preventDefault(); const button = e.submitter || dialog.querySelector('[type=submit]'); button.disabled = true; try { await submit(new FormData(e.currentTarget)); dialog.close(); } catch (err) { $('hub-error').textContent = err.message; } finally { button.disabled = false; } };
    dialog.showModal();
  }
  function account() {
    if (email) {
      modal('Your account', `<p>${escape(email)}</p><p>Your workspace is saved to your account.</p>`, async () => {
        flushNotes(); await saveChain; await api('/api/logout','POST'); email = ''; state = defaults();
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
      flushNotes(); await saveChain;
      const guest = state; const result = await api(register?'/api/register':'/api/login','POST',payload);
      email = result.email; state = result.state;
      if (register) { state.tasks = guest.tasks; state.events = guest.events; state.notes = guest.notes; state.notebooks=guest.notebooks; state.notebookSelection=guest.notebookSelection; state.calendarSources=guest.calendarSources; state.settings.accent = guest.settings.accent; state.settings.widgets = guest.settings.widgets; save(); }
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
    renderHome(); renderClasses(); renderCalendar(); renderJournal(); renderFlashcards(); renderFlashcardSet(); renderTools(); renderSettings();
    if (remindersReady) checkDueReminders();
  }
  const className = id => { const c=state.classes.find(c=>c.id===id); return c?courseDisplayName(c.name):'General'; };
  const classSelect = selected => `<label>Class<select name="classId"><option value="">General</option>${state.classes.map(c=>`<option value="${escape(c.id)}" ${selected===c.id?'selected':''}>${escape(courseDisplayName(c.name))}</option>`).join('')}</select></label>`;
  function addClass(existing) {
    modal(existing ? 'Edit class' : 'Add a class', `<label>Class name<input name="name" maxlength="100" required value="${escape(existing?.name || '')}"></label>`, async f => {
      const name = String(f.get('name')).trim(); if (!name) throw new Error('Enter a class name.');
      if (existing) existing.name = name; else { if (state.classes.length >= 30) throw new Error('You can add up to 30 classes.'); state.classes.push({id:uid(),name,color:'indigo'}); }
      save(); refresh(); if (!existing) go('catalog');
    });
  }
  function removeClass(c) {
    modal('Remove class', `<p>Remove ${escape(c.name)}? Its tasks and events will move to General.</p>`, async () => {
      const key=catalogMatch(c.name)?.id || 'personal:'+c.id;
      if (state.learningLast?.courseKey===key) delete state.learningLast;
      state.classes = state.classes.filter(x=>x.id!==c.id); [...state.tasks,...state.events,...(state.flashcardSets || [])].forEach(t=>{ if(t.classId===c.id) t.classId=''; }); save(); refresh();
    }); dialog.querySelector('[type=submit]').textContent = 'Remove class';
  }
  function itemModal(type, existing, selectedDate, selectedTime) {
    if (type==='events' && existing?.sourceId) { viewCalendarEvent(existing.id); return; }
    const label = type === 'tasks' ? 'task' : 'event';
    modal(`${existing?'Edit':'Add'} ${label}`, `<label>Title<input name="title" maxlength="200" required value="${escape(existing?.title || '')}"></label>
      <label>${type==='tasks'?'Due date':'Date'}<input type="date" name="date" required value="${escape(existing?.date || selectedDate || today())}"></label>
      ${type==='events'?`<div class="hub-event-fields"><label>Start time<input type="time" name="time" value="${escape(existing?.time || selectedTime || '')}"></label><label>End time<input type="time" name="endTime" value="${escape(existing?.endTime || '')}"></label></div>
      <label>End date<input type="date" name="endDate" value="${escape(existing?.endDate || '')}"></label>
      <label>Location<input name="location" maxlength="500" value="${escape(existing?.location || '')}"></label>
      <label>Details<textarea name="description" maxlength="3000" rows="3">${escape(existing?.description || '')}</textarea></label>`:''}${classSelect(existing?.classId)}`, async f => {
      const title = String(f.get('title')).trim(); if (!title) throw new Error('Enter a title.');
      const values = {title,date:String(f.get('date')),classId:String(f.get('classId') || '')};
      if (type==='events') {
        for (const key of ['time','endTime','endDate','location','description']) values[key]=String(f.get(key) || '');
        if (values.endDate && values.endDate < values.date) throw new Error('End date must follow the start date.');
        if ((!values.endDate || values.endDate===values.date) && values.time && values.endTime && values.endTime < values.time) throw new Error('End time must follow the start time.');
      }
      if (existing) Object.assign(existing,values); else { if (state[type].length >= (type==='events'?5000:500)) throw new Error('Workspace limit reached.'); state[type].push({id:uid(),...values,done:false}); }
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
  const cardIcons = {
    'Upcoming tasks':'<path d="m4 12 4 4L20 5M4 21h16"/>',
    'School calendar':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    'Your classes':'<path d="M3 6c4-2 7-2 9 0 2-2 5-2 9 0v13c-4-2-7-2-9 0-2-2-5-2-9 0zM12 6v13"/>',
    'Study tools':'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
    'Tasks':'<path d="m4 12 4 4L20 5M4 21h16"/>',
    'Calendar':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    'Notebook':'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M8 3v18m3-13h6m-6 4h6"/>'
  };
  function card(title, body, action) {
    const icon = Object.hasOwn(cardIcons,title) ? cardIcons[title] : '';
    const tones = {'Upcoming tasks':'mint','Tasks':'mint','School calendar':'coral','Calendar':'coral','Your classes':'violet','Study tools':'blue','Notebook':'violet'};
    const tone = Object.hasOwn(tones,title) ? tones[title] : 'violet';
    return `<section class="hub-card hub-tone-${tone}"><div class="hub-card-head"><h2>${icon?`<span class="hub-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span>`:''}${title}</h2>${action || ''}</div>${body}</section>`;
  }
  function renderHome() {
    const ticks=Array.from({length:180},(_,i)=>`<path d="M220 35v-${i%5===0?11:4}" transform="rotate(${i*2} 220 220)" opacity="${i%5===0?'.95':'.48'}"/>`).join('');
    const rays=Array.from({length:32},(_,i)=>`<path d="M220 97v25" transform="rotate(${i*11.25} 220 220)" opacity=".35"/>`).join('');
    const petals=Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45} 220 220)">
      <path d="m220 112 14 87-14 21z" fill="url(#dial-bright)"/>
      <path d="m220 112-14 87 14 21z" fill="url(#dial-shade)"/></g>`).join('');
    const artwork=`<div class="dashboard-art" aria-hidden="true"><svg viewBox="0 0 440 440" fill="none">
      <defs>
        <linearGradient id="dial-metal" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#68461d"/><stop offset=".19" stop-color="#e6c888"/><stop offset=".35" stop-color="#fff0c2"/>
          <stop offset=".52" stop-color="#9c7030"/><stop offset=".73" stop-color="#d3ad64"/><stop offset="1" stop-color="#563719"/>
        </linearGradient>
        <linearGradient id="dial-bright" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6df9e"/><stop offset="1" stop-color="#9c702e"/></linearGradient>
        <linearGradient id="dial-shade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9a7136"/><stop offset="1" stop-color="#49301b"/></linearGradient>
        <radialGradient id="dial-face"><stop stop-color="#40321d"/><stop offset=".56" stop-color="#211b12"/><stop offset="1" stop-color="#100f0c"/></radialGradient>
        <filter id="dial-shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      <ellipse cx="225" cy="365" rx="160" ry="24" fill="#000" opacity=".55" filter="url(#dial-shadow)"/>
      <g class="dial-instrument" transform="rotate(-13 220 220) translate(0 17) scale(1 .92)">
        <circle cx="220" cy="224" r="195" fill="#493016" stroke="#21160c" stroke-width="6"/>
        <circle cx="220" cy="220" r="195" fill="url(#dial-face)" stroke="url(#dial-metal)" stroke-width="7"/>
        <circle cx="220" cy="220" r="186" stroke="#edca81" stroke-width="1" opacity=".8"/>
        <g class="dashboard-dial" stroke="url(#dial-metal)" stroke-width="1.4">${ticks}</g>
        <circle cx="220" cy="220" r="169" stroke="url(#dial-metal)" stroke-width="2.5"/>
        <circle cx="220" cy="220" r="163" stroke="#a47b3b" stroke-width=".8"/>
        <circle cx="220" cy="220" r="145" stroke="#8b6934" stroke-width=".8"/>
        <g stroke="#c19a50" stroke-width="1">${rays}</g>
        <circle cx="220" cy="220" r="119" stroke="url(#dial-metal)" stroke-width="2"/>
        <circle cx="220" cy="220" r="110" stroke="#8c6936" stroke-width=".8"/>
        <g stroke="#b18c4c" opacity=".5" stroke-width=".8"><path d="M220 74v292M74 220h292M116 116l208 208M324 116 116 324"/></g>
        <g class="dial-rose">${petals}</g>
        <circle cx="220" cy="220" r="15" fill="url(#dial-metal)" stroke="#f6d994" stroke-width="1.5"/>
        <circle cx="220" cy="220" r="5" fill="#4a3318"/>
        <g fill="#dfbb73" font-family="Georgia,serif" font-size="12" text-anchor="middle">
          <text x="220" y="70">N</text><text x="373" y="224">E</text><text x="220" y="380">S</text><text x="67" y="224">W</text>
        </g>
      </g>
      <path d="M32 278C-4 200 80 102 224 72c133-28 205 17 191 71" stroke="url(#dial-metal)" stroke-width="1.5" opacity=".7"/>
      <path d="M408 162c-23 65-115 132-228 151C96 328 46 307 32 278" stroke="url(#dial-metal)" stroke-width="2" opacity=".8"/>
      <circle cx="32" cy="278" r="3" fill="#e5c483"/><circle cx="415" cy="143" r="3" fill="#e5c483"/>
      </svg><span class="dial-caption">MOMENTUM <i></i> STUDY INSTRUMENT 01</span></div>`;
    const upcoming=state.events.filter(e=>visibleEvent(e) && (e.endDate || e.date)>=today())
      .sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')).slice(0,4);
    const calendarSection=`<section class="dashboard-section"><div class="dashboard-section-head"><div><div class="hub-eyebrow">SCHEDULE</div><h2>School calendar</h2></div>
      <button class="hub-link" data-go="calendar">Open calendar →</button></div>
      ${upcoming.length?`<div class="dashboard-list">${upcoming.map(e=>`<button class="dashboard-row" data-cal-event="${escape(e.id)}">
        <span class="dashboard-date"><strong>${asDate(e.date).getDate()}</strong><small>${escape(asDate(e.date).toLocaleDateString(undefined,{month:'short'}))}</small></span>
        <span class="dashboard-row-text"><strong>${escape(e.title)}</strong><small>${escape(e.time?clockLabel(e.time):'All day')} · ${escape(sourceName(e.sourceId))}</small></span><span class="dashboard-arrow">→</span></button>`).join('')}</div>`:
        '<p class="dashboard-empty">Your upcoming events will appear here.</p><button class="hub-link" data-add="events">+ Add an event</button>'}</section>`;
    const classSection=`<section class="dashboard-section"><div class="dashboard-section-head"><div><div class="hub-eyebrow">COURSES</div><h2>Your classes</h2></div>
      <button class="hub-link" data-go="workspace">View classes →</button></div>
      ${state.classes.length?`<div class="dashboard-list">${state.classes.map((c,i)=>`<button class="dashboard-row" data-personal-course="${escape(c.id)}">
        <span class="dashboard-class-mark">${String(i+1).padStart(2,'0')}</span><span class="dashboard-row-text"><strong>${escape(courseDisplayName(c.name))}</strong><small>Course workspace</small></span><span class="dashboard-arrow">→</span></button>`).join('')}</div>`:
        '<p class="dashboard-empty">Add a class to personalize your workspace.</p><button class="hub-link" data-add="class">+ Add a class</button>'}</section>`;
    const sections={events:calendarSection,classes:classSection};
    const widgets=[...new Set(state.settings.widgets)].filter(w=>sections[w]);
    const quick=[['flashcards','Flashcards','Learn and test','Notebook'],['journal','Notebooks','Write and organize','Notebook'],
      ['calendar','Calendar','View your schedule','Calendar'],['tools','Study tools','Explore resources','Study tools']];
    $('hub-dashboard').innerHTML = `<div class="hub-dashboard-hero dashboard-hero">${artwork}
      <div class="dashboard-hero-content"><div class="hub-eyebrow">STUDENT WORKSPACE · ${escape(asDate(today()).toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}))}</div>
      <div class="hub-title-row"><div><h1>${state.settings.name?'Welcome, <em>'+escape(state.settings.name)+'</em>':'Your learning <em>hub</em>'}</h1>
      <p>Explore class lessons, practice recall, and track your progress.</p>
      <div class="dashboard-actions"><button class="hub-primary learning-hero-action" data-go="workspace">Open class learning →</button>
      <button class="dashboard-customize" data-go="settings">Customize</button></div></div></div><div class="dashboard-search"></div></div></div>
      ${learningSpotlight(true)}
      <div class="dashboard-sections">${widgets.map(w=>sections[w]).join('')}</div>
      <section class="dashboard-quick"><div class="dashboard-section-head"><div><div class="hub-eyebrow">STUDY SPACE</div><h2>Quick access</h2></div></div>
      <div class="dashboard-quick-links">${quick.map(([id,name,desc,icon])=>`<button class="dashboard-quick-link" data-go="${id}">
        <span class="quick-icon">${navIcon(id)}</span>
        <span><strong>${name}</strong><small>${desc}</small></span><span class="dashboard-arrow">→</span></button>`).join('')}</div></section>
      <div class="hub-status-row"><span id="hub-status" role="status">${email?'Account workspace':'Local workspace'}</span><button class="hub-link" id="hub-retry">Retry save</button></div>`;
    $('hub-dashboard').querySelector('.dashboard-search').append(searchArea);
    drawWorkspaceResults();
    $('hub-retry').onclick = save;
  }
  function renderClasses() {
    const courses=state.classes.map(c=>({saved:c,context:learningContext(catalogMatch(c.name)?.id || 'personal:'+c.id)})).filter(x=>x.context);
    const completed=courses.reduce((n,x)=>n+x.context.stats.completed,0), total=courses.reduce((n,x)=>n+x.context.stats.total,0);
    $('hub-workspace').innerHTML=`<div class="learning-heading"><div><div class="hub-eyebrow">CLASS LEARNING</div>
      <h1>Your learning studio</h1><p>Follow a course path, review concepts, and track your progress.</p></div>
      <button class="hub-primary" data-go="catalog">Explore courses</button></div>
      <div class="learning-summary"><span><strong>${courses.length}</strong> classes</span><span><strong>${completed}</strong> lessons reviewed</span>
      <span><strong>${total}</strong> lessons available</span></div>
      ${learningSpotlight()}
      <div class="dashboard-section-head"><div><div class="hub-eyebrow">YOUR COURSES</div><h2>Learning paths</h2></div></div>
      ${courses.length?`<div class="learning-course-grid">${courses.map(({saved:c,context:x})=>`<article class="learning-course-card">
        <div class="learning-card-top"><span class="learning-subject">${escape(x.course.dept)}</span><span>${x.stats.percent}%</span></div>
        <h2>${escape(courseDisplayName(c.name))}</h2><p>${x.stats.completed} of ${x.stats.total} lessons reviewed · ${x.stats.correct} prompts understood</p>
        <div class="learning-meter"><span style="width:${x.stats.percent}%"></span></div>
        <div class="learning-card-actions"><button class="hub-primary" data-learn-course="${escape(x.key)}" data-learn-start="${escape(x.stats.next.id)}">Continue</button>
        <button class="hub-link" data-personal-course="${escape(c.id)}">View path →</button></div>
        <div class="learning-card-manage"><button class="hub-link" data-class-edit="${escape(c.id)}">Edit class</button><button class="hub-link" data-class-remove="${escape(c.id)}">Remove</button></div>
      </article>`).join('')}</div>`:`<div class="learning-empty"><h2>Start your first learning path</h2>
        <p>Choose a course from the library or add a class of your own.</p><div class="hub-actions">
        <button class="hub-primary" data-go="catalog">Browse library</button><button class="hub-secondary" data-add="class">Add class</button></div></div>`}
      <button class="hub-link" data-go="catalog">Browse full course library →</button>`;
  }
  const courseMeta = window.MOMENTUM_COURSES;
  const learningEngine=window.MOMENTUM_LEARNING;
  const extraCourses = [
    {id:'apphysicsc',name:'AP Physics C',dept:'Science'},
    {id:'aphug',name:'AP Human Geography',dept:'Social Studies'}
  ];
  const rawCatalog = [
    ...(typeof classPortalData !== 'undefined' ? classPortalData.flatMap(d=>d.classes.map(c=>({id:c.id,name:c.name,dept:d.dept}))) : []),
    ...extraCourses
  ];
  const normalizeCourse = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const regularHonorsNames={
    honalg1:'Regular/Honors Algebra 1',alg2:'Regular/Honors Algebra II',precalc:'Regular/Honors Pre-Calculus',
    hongeo:'Regular/Honors Geometry',geo:'Regular/Honors Geometry',
    honphys:'Regular/Honors Physics',regphys:'Regular/Honors Physics',
    honbio:'Regular/Honors Biology',regbio:'Regular/Honors Biology',
    honchem:'Regular/Honors Chemistry',regchem:'Regular/Honors Chemistry',
    honeng:'Regular/Honors English 9/10/11',regeng:'Regular/Honors English 9/10/11',
    honush:'Regular/Honors U.S. History',wh:'Regular/Honors World History',
    usgov:'Regular/Honors U.S. Government',globalstudies:'Regular/Honors Global Studies',
    honspanish:'Regular/Honors Spanish'
  };
  const catalog=[];
  for (const c of rawCatalog) {
    const name=regularHonorsNames[c.id] || c.name;
    if (!catalog.some(x=>normalizeCourse(x.name)===normalizeCourse(name))) catalog.push({...c,name});
  }
  const courseAliases=new Map(rawCatalog.map(c=>[normalizeCourse(c.name),normalizeCourse(regularHonorsNames[c.id] || c.name)]));
  for (const [id,name] of Object.entries(regularHonorsNames)) {
    const base=name.replace('Regular/Honors ','');
    for (const prefix of ['','Regular ','Honors ']) courseAliases.set(normalizeCourse(prefix+base),normalizeCourse(name));
  }
  for (const [short,full] of [['AP Spanish','AP Spanish Language'],['AP French','AP French Language'],['AP German','AP German Language']]) {
    courseAliases.set(normalizeCourse(short),normalizeCourse(full));
  }
  for (const name of ['Algebra I','Honors Algebra I','Regular Algebra I']) {
    courseAliases.set(normalizeCourse(name),normalizeCourse(regularHonorsNames.honalg1));
  }
  const catalogMatch = name => {
    const key=normalizeCourse(name), canonical=courseAliases.get(key) || key;
    return catalog.find(c=>normalizeCourse(c.name)===canonical);
  };
  const sameCourse=(a,b)=>normalizeCourse(a)===normalizeCourse(b) || Boolean(catalogMatch(a) && catalogMatch(a)?.id===catalogMatch(b)?.id);
  const courseDisplayName=name=>catalogMatch(name)?.name || name;
  function courseProfile(course) {
    const profiles = Object.values(courseMeta.subjects);
    const direct = profiles.find(p=>p.ids.includes(course.id));
    if (direct) return direct;
    const name = normalizeCourse(course.name);
    const guesses = [['physics','physics'],['chemistry','chemistry'],['biology','biology'],['environmental','biology'],['calculus','calculus'],['pre calculus','calculus'],['algebra','math'],['geometry','math'],['statistics','statistics'],['history','history'],['government','government'],['politics','government'],['english','english'],['literature','english'],['psychology','psychology'],['computer','computing'],['spanish','language'],['french','language'],['german','language']];
    const guess = guesses.find(([word])=>name.includes(word));
    return guess ? courseMeta.subjects[guess[1]] : {tools:[],prompts:[]};
  }
  const topicOverrides = {apcalcbc:'ap-calc-bc',apcalcab:'ap-calc-ab',apworld:'ap-world',apgov:'ap-gov',aplit:'',apphysicsc:'ap-physics-c',apes:'',apcsa:'',apcsps:''};
  function courseTopics(course, profile) {
    const topic = Object.hasOwn(topicOverrides,course.id) ? topicOverrides[course.id] : profile.topic;
    if (!topic || typeof practiceTopics === 'undefined') return [];
    return practiceTopics.filter(t=>t.subject===topic && Array.isArray(t.questions));
  }
  let catalogQuery = '', catalogDept = 'All', activeCourseKey = '', dailyIndex = 0, dailyRevealed = false, showAllTopics = false;
  const dayNumber = () => Math.floor(Date.parse(today()+'T00:00:00Z')/86400000);
  try { activeCourseKey = sessionStorage.getItem('momentum_course') || ''; } catch (_) {}
  function resolveCourse(key) {
    if (!key) return null;
    if (key.startsWith('personal:')) {
      const c = state.classes.find(x=>x.id===key.slice(9));
      if (c) return catalogMatch(c.name) || {id:key,name:c.name,dept:'Your class'};
    }
    return catalog.find(c=>c.id===key) || catalogMatch(rawCatalog.find(c=>c.id===key)?.name || '');
  }
  function openCourse(key) {
    if (!resolveCourse(key)) return;
    if (currentPanel!=='learning-lesson' && currentPanel!=='course-detail')
      courseOrigin=currentPanel==='catalog'?'catalog':'';
    activeCourseKey = key; dailyIndex = 0; dailyRevealed = false; showAllTopics = false; learningShowAll=false;
    try { sessionStorage.setItem('momentum_course',key); } catch (_) {}
    go('course-detail');
  }
  function addCatalogCourse(id) {
    const c = catalog.find(x=>x.id===id); if (!c) return;
    if (state.classes.some(x=>sameCourse(x.name,c.name))) { openCourse(c.id); return; }
    if (state.classes.length >= 30) { const msg=$('hub-catalog-status'); if(msg) msg.textContent='You can add up to 30 classes.'; return; }
    state.classes.push({id:uid(),name:c.name,color:'indigo'}); save(); refresh();
    if ($('panel-catalog').classList.contains('active')) { renderCatalog(); $('hub-catalog-status').textContent = `${c.name} added to your classes.`; }
    else renderCourse();
  }
  function renderCatalog() {
    const depts = [...new Set(catalog.map(c=>c.dept))];
    $('hub-catalog').innerHTML = `<div class="hub-eyebrow">COURSE LIBRARY</div><div class="hub-title-row"><div><h1>Add a course</h1><p>Choose a course to personalize your tools and daily practice.</p></div><button class="hub-secondary" data-custom-class>Add custom class</button></div>
      <div class="hub-catalog-filters"><label>Search courses<input id="hub-catalog-search" type="search" placeholder="Search by course name" value="${escape(catalogQuery)}"></label><label>Subject<select id="hub-catalog-dept"><option>All</option>${depts.map(d=>`<option ${d===catalogDept?'selected':''}>${escape(d)}</option>`).join('')}</select></label></div>
      <p id="hub-catalog-status" class="hub-catalog-status" role="status"></p><div id="hub-catalog-list"></div>`;
    const draw = () => {
      const terms=normalizeCourse(catalogQuery).split(/\s+/).filter(Boolean);
      const list = catalog.filter(c=>(catalogDept==='All'||c.dept===catalogDept) &&
        terms.every(t=>normalizeCourse(c.name+' '+c.dept+' '+c.id).includes(t)));
      $('hub-catalog-list').innerHTML = list.length ? depts.filter(d=>list.some(c=>c.dept===d)).map(d=>`<section class="hub-catalog-section"><h2>${escape(d)}</h2><div class="hub-catalog-grid">${list.filter(c=>c.dept===d).map(c=>{
        const selected=state.classes.some(x=>sameCourse(x.name,c.name));
        const topics=courseTopics(c,courseProfile(c));
        return `<article class="hub-catalog-card"><h3>${escape(c.name)}</h3><p>${topics.length ? `${topics.length} practice topics` : 'Daily review and study tools'}</p><div class="hub-actions"><button class="hub-link" data-course="${c.id}">Preview</button><button class="${selected?'hub-secondary':'hub-primary'}" data-catalog-add="${c.id}">${selected?'Open course':'Add course'}</button></div></article>`;
      }).join('')}</div></section>`).join('') : '<p class="hub-empty">No courses match. Try another search or add a custom class.</p>';
    };
    $('hub-catalog-search').oninput = e=>{ catalogQuery=e.target.value; draw(); };
    $('hub-catalog-dept').onchange = e=>{ catalogDept=e.target.value; draw(); }; draw();
  }
  function plainAnswer(html) {
    const doc = new DOMParser().parseFromString(String(html || '').replace(/<br\s*\/?\s*>/gi,'\n'),'text/html');
    return doc.body.textContent || '';
  }
  const lessonCache=new Map();
  let learningSession=null, learningShowAll=false;
  function learningContext(key) {
    const course=resolveCourse(key); if (!course) return null;
    const profile=courseProfile(course), cacheKey=course.id+'|'+course.name;
    if (!lessonCache.has(cacheKey)) lessonCache.set(cacheKey,learningEngine.lessons(course,profile,courseTopics(course,profile),courseMeta.reflection));
    const lessons=lessonCache.get(cacheKey), record=state.learningProgress?.[course.id];
    return {key:course.id,course,lessons,record,stats:learningEngine.courseStats(lessons,record)};
  }
  function learningSpotlight(inStudio=false) {
    const last=state.learningLast;
    let x=last?.courseKey?learningContext(last.courseKey):null;
    if (!x && state.classes.length) {
      const c=state.classes[0]; x=learningContext(catalogMatch(c.name)?.id || 'personal:'+c.id);
    }
    const lesson=x?.stats.next;
    return `<section class="learning-spotlight"><div class="learning-spotlight-art" aria-hidden="true">✦</div>
      <div class="learning-spotlight-content"><div class="hub-eyebrow">CLASS LEARNING</div>
      <h2>${x?escape(x.course.name):'Start a learning path'}</h2>
      <p>${x?escape(lesson.title)+' · '+x.stats.completed+'/'+x.stats.total+' lessons reviewed':'Choose a class and work through focused lessons, recall practice, and review.'}</p>
      <div class="learning-spotlight-actions">${x?`<button class="hub-primary" data-learn-course="${escape(x.key)}" data-learn-start="${escape(lesson.id)}">${x.stats.percent===100?'Review learning path':'Continue learning'} →</button>`:
        (inStudio?'<button class="hub-primary" data-go="catalog">Browse course library →</button>':'<button class="hub-primary" data-go="workspace">Explore class learning →</button>')}
      ${inStudio?'':'<button class="hub-link" data-go="workspace">Learning studio</button>'}</div></div>
      ${x?`<div class="learning-spotlight-progress"><strong>${x.stats.percent}%</strong><span>Path progress</span></div>`:''}</section>`;
  }
  function learningPath(x) {
    const next=x.stats.next;
    return `<section class="learning-path"><div class="learning-path-head"><div><div class="hub-eyebrow">LEARNING PATH</div>
      <h2>Course lessons</h2><p>${x.stats.completed} of ${x.stats.total} lessons reviewed · ${x.stats.correct} prompts understood</p></div>
      <button class="hub-primary" data-learn-course="${escape(x.key)}" data-learn-start="${escape(next.id)}">Continue path →</button></div>
      <div class="learning-meter"><span style="width:${x.stats.percent}%"></span></div>
      <div class="learning-lesson-list">${(learningShowAll?x.lessons:x.lessons.slice(0,10)).map((l,i)=>{
        const r=x.stats.rows[i];
        return `<button class="learning-lesson-row" data-learn-course="${escape(x.key)}" data-learn-start="${escape(l.id)}">
          <span class="learning-lesson-number">${r.complete?'✓':String(i+1).padStart(2,'0')}</span>
          <span><strong>${escape(l.title)}</strong><small>${r.reviewed}/${r.total} prompts reviewed</small></span>
          <span class="learning-lesson-status">${r.complete?'Review':r.reviewed?'Resume':'Start'} →</span></button>`;
      }).join('')}</div>
      <div class="hub-actions">${x.lessons.length>10?`<button class="hub-link" data-learn-show-all>${learningShowAll?'Show fewer':'Show all '+x.lessons.length+' lessons'}</button>`:''}
      ${x.record?`<button class="hub-link" data-learn-reset="${escape(x.key)}">Reset path progress</button>`:''}</div></section>`;
  }
  function resetLearning(key) {
    const x=learningContext(key); if (!x) return;
    modal('Reset learning progress',`<p>Clear your lesson results for ${escape(x.course.name)}?</p>`,async ()=>{
      delete state.learningProgress?.[x.key];
      if (state.learningLast?.courseKey===x.key) delete state.learningLast;
      learningSession=null; save(); renderCourse();
    });
    dialog.querySelector('[type=submit]').textContent='Reset progress';
  }
  function startLearning(key,lessonId,missedOnly=false) {
    const x=learningContext(key), lesson=x?.lessons.find(l=>l.id===lessonId) || x?.stats.next;
    if (!x || !lesson) return;
    if (currentPanel!=='course-detail' && currentPanel!=='learning-lesson') courseOrigin='';
    activeCourseKey=x.key;
    learningSession=createLearningSession(x,lesson,missedOnly);
    state.learningProgress ||= {}; state.learningProgress[x.key] ||= {lessons:{}};
    state.learningProgress[x.key].lastLesson=lesson.id;
    state.learningLast={courseKey:x.key,lessonId:lesson.id}; save(); go('learning-lesson');
  }
  function createLearningSession(x,lesson,missedOnly=false) {
    const record=x.record?.lessons?.[lesson.id], stats=learningEngine.lessonStats(lesson,record);
    let indices=lesson.questions.map((_,i)=>i);
    if (missedOnly) indices=indices.filter(i=>record?.answers?.[i]===false);
    else if (!stats.complete) indices=indices.filter(i=>typeof record?.answers?.[i]!=='boolean');
    if (!indices.length) indices=lesson.questions.map((_,i)=>i);
    return {key:x.key,lessonId:lesson.id,indices,position:0,revealed:false,answer:'',correct:0,finished:false};
  }
  function restoreLearningSession() {
    if (location.hash!=='#learning-lesson') return;
    const last=state.learningLast, x=last?.courseKey?learningContext(last.courseKey):null;
    const lesson=x?.lessons.find(l=>l.id===last.lessonId);
    if (x) activeCourseKey=x.key;
    learningSession=lesson?createLearningSession(x,lesson):null;
  }
  function renderLearningLesson() {
    const root=$('hub-learning-lesson'), s=learningSession, x=s?learningContext(s.key):null;
    const lesson=x?.lessons.find(l=>l.id===s.lessonId);
    if (!s || !x || !lesson) {
      root.innerHTML='<h1>Learning studio</h1><p>Choose a lesson to continue.</p><button class="hub-primary" data-go="workspace">Open learning studio</button>'; return;
    }
    const back=`<button class="hub-link" data-learning-back="${escape(x.key)}">← Course path</button>`;
    if (s.finished) {
      const next=x.stats.next, missed=(x.record?.lessons?.[lesson.id]?.answers || []).some(a=>a===false);
      root.innerHTML=`${back}<section class="learning-session-card"><div class="hub-eyebrow">SESSION COMPLETE</div>
        <h1>Review complete</h1><p>You marked ${s.correct} of ${s.indices.length} prompts understood.</p>
        <div class="learning-meter"><span style="width:100%"></span></div><div class="hub-actions">
        ${next.id!==lesson.id?`<button class="hub-primary" data-learn-course="${escape(x.key)}" data-learn-start="${escape(next.id)}">Next lesson →</button>`:''}
        ${missed?`<button class="hub-secondary" data-learn-course="${escape(x.key)}" data-learn-missed="${escape(lesson.id)}">Review missed</button>`:''}
        <button class="hub-secondary" data-learn-course="${escape(x.key)}" data-learn-start="${escape(lesson.id)}">Review lesson</button></div></section>`; return;
    }
    const index=s.indices[s.position], q=lesson.questions[index];
    if (!q) { s.finished=true; renderLearningLesson(); return; }
    root.innerHTML=`${back}<div class="learning-session-heading"><div class="hub-eyebrow">${escape(x.course.name)}</div>
      <h1>${escape(lesson.title)}</h1><p>Recall the answer, reveal the explanation, then assess your understanding.</p></div>
      <section class="learning-session-card"><div class="learning-card-top"><span>Prompt ${s.position+1} of ${s.indices.length}</span><span>Active recall</span></div>
      <div class="learning-meter"><span style="width:${s.position/s.indices.length*100}%"></span></div>
      <h2 class="learning-question">${escape(plainAnswer(q.q))}</h2>
      ${s.revealed?`<div class="learning-answer" tabindex="-1" role="status"><div class="hub-eyebrow">EXPLANATION</div>
        ${s.answer?`<p class="learning-your-answer">Your response · ${escape(s.answer)}</p>`:''}
        <p>${escape(plainAnswer(q.a))}</p></div>
        <div class="learning-grade"><button class="flash-grade-wrong" data-learn-grade="again">Review again</button>
        <button class="flash-grade-right" data-learn-grade="got">✓ Understood</button></div>`:
        `<form data-learning-answer><label>Your response <small>Optional. Write what you remember.</small>
        <textarea name="answer" rows="3" maxlength="2000" placeholder="Think through your answer…"></textarea></label>
        <button class="hub-primary" type="submit">Reveal explanation</button></form>`}
      </section>`;
  }
  function gradeLearning(correct) {
    const s=learningSession, x=s?learningContext(s.key):null, lesson=x?.lessons.find(l=>l.id===s.lessonId);
    if (!s?.revealed || !lesson || s.finished) return;
    const index=s.indices[s.position], record=state.learningProgress?.[s.key];
    if (!record) return;
    record.lessons ||= {}; record.lessons[lesson.id] ||= {answers:[]};
    record.lessons[lesson.id].answers[index]=correct;
    record.updatedAt=Date.now(); s.correct+=correct?1:0; s.position++; s.revealed=false; s.answer='';
    if (s.position>=s.indices.length) s.finished=true;
    save(); renderLearningLesson();
  }
  function renderCourse() {
    const course = resolveCourse(activeCourseKey);
    if (!course) { $('hub-course-detail').innerHTML = '<h1>Course unavailable</h1><button class="hub-secondary" data-go="catalog">Browse courses</button>'; return; }
    const profile = courseProfile(course), topics = courseTopics(course,profile);
    const profileName = Object.keys(courseMeta.subjects).find(k=>courseMeta.subjects[k]===profile);
    const plan = courseMeta.studyPlans[profileName] || [];
    const day = dayNumber();
    const prompts = profile.prompts.length ? profile.prompts : courseMeta.reflection.map(([q,a])=>[q.replace('{course}',course.name),a]);
    const bank = topics.flatMap(t=>t.questions.filter(q=>q && typeof q.q==='string' && typeof q.a==='string').map(q=>[q.q,plainAnswer(q.a)]));
    const daily = [prompts[day % prompts.length]];
    if (bank.length) { daily.push(bank[day % bank.length]); if (bank.length>1) daily.push(bank[(day+1) % bank.length]); }
    for (let i=1;daily.length<3;i++) daily.push(prompts[(day+i) % prompts.length]);
    dailyIndex %= daily.length;
    const progressKey = `momentum_daily_${course.id}_${day}`;
    let reviewed=[]; try { reviewed=JSON.parse(localStorage.getItem(progressKey) || '[]'); } catch (_) {}
    if (!Array.isArray(reviewed)) reviewed=[];
    const selected = state.classes.some(c=>sameCourse(c.name,course.name));
    const toolIds = [...new Set(['practice','flashcards',...profile.tools,'timer','journal','calendar'])];
    const toolHtml = toolIds.map(id=>{const [name,desc]=courseMeta.tools[id]; const action=id==='practice' && topics.length ? `data-course-practice="${escape(topics[0].subject)}"` : id==='practice' ? 'data-go="practice"' : `data-go="${id}"`; return `<button class="hub-tool" ${action}><strong>${escape(name)}</strong><small>${escape(desc)}</small></button>`;}).join('');
    const learning=learningContext(activeCourseKey);
    $('hub-course-detail').innerHTML = `<button class="hub-link" data-go="workspace">← Learning studio</button>
      <div class="learning-heading"><div><div class="hub-eyebrow">${escape(course.dept)} · COURSE LEARNING</div>
      <h1>${escape(course.name)}</h1><p>Work through lessons, then use the tools and daily review below.</p></div>
      ${selected?'':`<button class="hub-secondary" data-catalog-add="${escape(course.id)}">Add to my classes</button>`}</div>
      ${learning?learningPath(learning):''}
      <div class="learning-support-heading"><div class="hub-eyebrow">STUDY SUPPORT</div><h2>Daily review & tools</h2></div>
      <div class="hub-course-layout"><section class="hub-card hub-tone-mint"><div class="hub-card-head"><h2>Daily practice</h2><span class="hub-daily-count">${reviewed.length}/3 reviewed</span></div><p class="hub-eyebrow">QUESTION ${dailyIndex+1} OF 3</p><p class="hub-daily-question">${escape(daily[dailyIndex][0])}</p>
      ${dailyRevealed?`<div class="hub-answer">${escape(daily[dailyIndex][1])}</div>`:''}<div class="hub-actions"><button class="hub-secondary" data-daily-reveal>${dailyRevealed?'Hide answer':'Show answer'}</button><button class="hub-link" data-daily-review>${reviewed.includes(dailyIndex)?'Reviewed ✓':'Mark reviewed'}</button><button class="hub-link" data-daily-next>Next →</button></div></section>
      <section class="hub-card hub-tone-blue"><h2>Recommended tools</h2><div class="hub-tool-grid hub-course-tools">${toolHtml}</div></section></div>
      ${plan.length?`<section class="hub-card hub-tone-violet hub-course-topics"><h2>Suggested study areas</h2><div class="hub-plan-list">${plan.map(t=>`<span>${escape(t)}</span>`).join('')}</div></section>`:''}
      <section class="hub-card hub-tone-violet hub-course-topics"><h2>Practice topics</h2>${topics.length?`<div class="hub-topic-list">${(showAllTopics?topics:topics.slice(0,12)).map(t=>`<button class="hub-tool" data-course-topic="${escape(t.name)}"><strong>${escape(t.name)}</strong><small>${t.questions.length} questions</small></button>`).join('')}</div>${topics.length>12?`<button class="hub-link" data-topics-toggle>${showAllTopics?'Show fewer':`Show all ${topics.length} topics`}</button>`:''}`:'<p class="hub-empty">Use daily review to reflect on your current unit, then keep notes in your notebook.</p>'}</section>`;
  }
  function openPractice(query) {
    go('practice');
    const input=$('practiceSearch'); if (input) {
      input.value=query;
      if (typeof practiceSetFilter==='function') practiceSetFilter('all',document.querySelector('#practiceFilters .pf-btn'));
      else if (typeof practiceFilter==='function') practiceFilter();
    }
  }
  const dateString = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const asDate = s => new Date(s+'T12:00:00');
  const shiftDate = (s,n) => { const d=asDate(s); d.setDate(d.getDate()+n); return dateString(d); };
  const weekStart = s => shiftDate(s,-asDate(s).getDay());
  let calendarDate=today(), calendarView=matchMedia('(max-width:600px)').matches?'agenda':'month', showTasks=true;
  let connectionsOpen=matchMedia('(min-width:951px)').matches;
  let calendarSyncing=false, lastCalendarAttempts=new Map(), calendarNotice='';
  const sources = () => Array.isArray(state.calendarSources) ? state.calendarSources : [];
  const sourceName = id => sources().find(s=>s.id===id)?.name || 'Momentum';
  const visibleEvent = e => !e.sourceId || sources().some(s=>s.id===e.sourceId && s.visible!==false);
  const onDate = (e,d) => e.date<=d && (e.endDate || e.date)>=d;
  const dateEvents = d => state.events.filter(e=>visibleEvent(e)&&onDate(e,d)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  const dateTasks = d => showTasks ? state.tasks.filter(t=>t.date===d) : [];
  const clockLabel = time => {
    if (!time) return '';
    const [h,m]=time.split(':').map(Number);
    return new Date(2000,0,1,h,m).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  };
  function calendarShift(step) {
    if (calendarView==='month') {
      const d=asDate(calendarDate); d.setDate(1); d.setMonth(d.getMonth()+step); calendarDate=dateString(d);
    } else calendarDate=shiftDate(calendarDate,step*(calendarView==='week'||calendarView==='agenda'?7:1));
    renderCalendar();
  }
  function eventChip(e, task=false, compact=false) {
    const time=!task && e.time ? clockLabel(e.time)+' · ' : '';
    return `<button class="cal-event ${task?'cal-task':e.sourceId?'cal-imported':''} ${compact?'cal-compact':''}" ${task?'data-cal-task':'data-cal-event'}="${escape(e.id)}" title="${escape(time+e.title)}">${escape(time+e.title)}</button>`;
  }
  function monthCalendar() {
    const d=asDate(calendarDate); d.setDate(1);
    const first=weekStart(dateString(d));
    const days=Array.from({length:42},(_,i)=>shiftDate(first,i));
    const headings=Array.from({length:7},(_,i)=>asDate(shiftDate(first,i)).toLocaleDateString(undefined,{weekday:'short'}));
    return `<div class="cal-month"><div class="cal-weekdays">${headings.map(h=>`<span>${escape(h)}</span>`).join('')}</div><div class="cal-month-grid">${days.map(day=>{
      const items=[...dateEvents(day).map(e=>[e,false]),...dateTasks(day).map(e=>[e,true])];
      return `<div class="cal-cell ${day.slice(0,7)!==calendarDate.slice(0,7)?'cal-outside':''} ${day===calendarDate?'cal-selected':''}"><button class="cal-date ${day===today()?'cal-today':''}" data-cal-date="${day}" aria-label="Open ${escape(dateLabel(day))}">${asDate(day).getDate()}</button>
        <div class="cal-cell-events">${items.slice(0,3).map(([e,t])=>eventChip(e,t,true)).join('')}${items.length>3?`<button class="cal-more" data-cal-date="${day}">+${items.length-3} more</button>`:''}</div></div>`;
    }).join('')}</div></div>`;
  }
  function timeCalendar() {
    const first=calendarView==='week'?weekStart(calendarDate):calendarDate;
    const days=Array.from({length:calendarView==='week'?7:1},(_,i)=>shiftDate(first,i));
    const minutes=t=>{const [h,m]=t.split(':').map(Number); return h*60+m;};
    const timed=days.map(day=>dateEvents(day).filter(e=>e.time && e.date===day && (!e.endDate || e.endDate===day)).map(e=>{
      const start=minutes(e.time), end=e.endTime?Math.max(start+15,minutes(e.endTime)):start+45;
      return {e,start,end};
    }).sort((a,b)=>a.start-b.start));
    const layout=items=>{
      const groups=[]; let group=[], max=-1, lanes=[];
      const finish=()=>{for(const x of group) x.total=lanes.length; groups.push(...group); group=[]; lanes=[]; max=-1;};
      for(const x of items) {
        if(group.length && x.start>=max) finish();
        let lane=lanes.findIndex(end=>end<=x.start); if(lane<0) lane=lanes.length;
        lanes[lane]=x.end; x.lane=lane; group.push(x); max=Math.max(max,x.end);
      }
      if(group.length) finish(); return groups;
    };
    return `<div class="cal-time-scroll"><div class="cal-time-view" style="--days:${days.length}">
      <div class="cal-time-head"><span></span>${days.map(d=>`<button class="${d===today()?'cal-today-label':''}" data-cal-date="${d}">${escape(asDate(d).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</button>`).join('')}</div>
      <div class="cal-all-day"><span>All day</span>${days.map(d=>`<div>${[...dateEvents(d).filter(e=>!e.time || e.date!==d || (e.endDate && e.endDate!==e.date)).map(e=>eventChip(e)),...dateTasks(d).map(t=>eventChip(t,true))].join('')}</div>`).join('')}</div>
      <div class="cal-hours"><div class="cal-hour-labels">${Array.from({length:24},(_,h)=>`<span>${escape(clockLabel(String(h).padStart(2,'0')+':00'))}</span>`).join('')}</div>
      ${days.map((d,i)=>`<div class="cal-time-column">${Array.from({length:24},(_,h)=>`<button class="cal-slot" data-cal-slot="${d}|${String(h).padStart(2,'0')}:00" aria-label="Add event ${d} ${h}:00"></button>`).join('')}
      ${layout(timed[i]).map(({e,start,end,lane,total})=>`<button class="cal-timed-event ${e.sourceId?'cal-imported':''}" data-cal-event="${escape(e.id)}" style="top:${start/60*48}px;height:${Math.max(20,(Math.min(1440,end)-start)/60*48)}px;left:calc(${lane/total*100}% + 2px);width:calc(${100/total}% - 4px)"><strong>${escape(e.title)}</strong><small>${escape(clockLabel(e.time))}</small></button>`).join('')}</div>`).join('')}</div></div></div>`;
  }
  function agendaCalendar(days) {
    return `<div class="cal-agenda">${days.map(day=>{
      const items=[...dateEvents(day).map(e=>({e,task:false})),...dateTasks(day).map(e=>({e,task:true}))];
      return `<section class="cal-agenda-day"><div class="cal-agenda-heading"><div><small>${day===today()?'Today':escape(asDate(day).toLocaleDateString(undefined,{weekday:'long'}))}</small>
        <h3>${escape(asDate(day).toLocaleDateString(undefined,{month:'short',day:'numeric'}))}</h3></div>
        <button class="cal-add-small" data-cal-add-date="${day}" aria-label="Add event on ${escape(dateLabel(day))}">+ Add</button></div>
        ${items.length?items.map(({e,task})=>`<button class="cal-agenda-item ${task?'cal-agenda-task':e.sourceId?'cal-agenda-imported':''}" ${task?'data-cal-task':'data-cal-event'}="${escape(e.id)}">
          <span class="cal-agenda-time">${task?'Deadline':e.time?escape(clockLabel(e.time)):'All day'}</span>
          <span><strong>${escape(e.title)}</strong><small>${escape(task?'Task':sourceName(e.sourceId))}</small></span></button>`).join(''):'<p class="cal-agenda-empty">Nothing scheduled.</p>'}</section>`;
    }).join('')}</div>`;
  }
  function renderCalendar() {
    const previousScroll=$('hub-calendar').querySelector('.cal-time-scroll')?.scrollTop;
    const label=calendarView==='agenda'
      ? `${dateLabel(calendarDate)} – ${dateLabel(shiftDate(calendarDate,6))}`
      : calendarView==='week'
      ? `${dateLabel(weekStart(calendarDate))} – ${dateLabel(shiftDate(weekStart(calendarDate),6))}`
      : asDate(calendarDate).toLocaleDateString(undefined,calendarView==='month'?{month:'long',year:'numeric'}:{month:'long',day:'numeric',year:'numeric'});
    $('hub-calendar').innerHTML=`<div class="hub-eyebrow">SCHOOL SCHEDULE</div><div class="hub-title-row"><div><h1>Calendar</h1><p>Your schedule, deadlines, and connected calendars.</p></div><div class="hub-actions"><button class="hub-secondary" data-cal-add-task>Add task</button><button class="hub-primary" data-cal-add>Add event</button></div></div>
      <div class="cal-shell"><main class="cal-main"><div class="cal-toolbar"><div class="cal-nav"><button class="hub-secondary" data-cal-today>Today</button><button class="cal-arrow" data-cal-step="-1" aria-label="Previous period">‹</button><button class="cal-arrow" data-cal-step="1" aria-label="Next period">›</button></div>
      <h2 aria-live="polite">${escape(label)}</h2><div class="cal-views" aria-label="Calendar view">${['month','week','day','agenda'].map(v=>`<button class="${calendarView===v?'selected':''}" data-cal-view="${v}" aria-pressed="${calendarView===v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join('')}</div></div>
      ${calendarView==='month'?monthCalendar()+`<div class="cal-selected-agenda"><div class="hub-eyebrow">SELECTED DAY</div>${agendaCalendar([calendarDate])}</div>`:calendarView==='agenda'?agendaCalendar(Array.from({length:7},(_,i)=>shiftDate(calendarDate,i))):timeCalendar()}</main>
      <aside class="cal-sidebar"><h2>Quick jump</h2><label class="cal-jump">Go to date<input type="date" id="cal-jump-date" value="${calendarDate}"></label><h2>My calendars</h2><div class="cal-source"><span class="cal-dot"></span><span>Momentum events</span></div>
      <label class="cal-source"><input type="checkbox" data-cal-tasks ${showTasks?'checked':''}> Tasks & deadlines</label>
      <details class="cal-connections" ${connectionsOpen?'open':''}><summary>Connected calendars</summary>
      ${sources().length?sources().map(s=>`<div class="cal-source"><label><input type="checkbox" data-cal-source="${escape(s.id)}" ${s.visible!==false?'checked':''}> ${escape(s.name)}</label><button class="hub-link" data-cal-remove="${escape(s.id)}" aria-label="Remove ${escape(s.name)}">Remove</button></div>`).join(''):'<p class="hub-empty">No connected calendars yet.</p>'}
      <button class="hub-secondary" data-cal-import>Import .ics file</button><button class="hub-secondary" data-cal-subscribe>Subscribe by link</button>
      ${sources().some(s=>s.url)?'<button class="hub-link" data-cal-sync>Refresh subscriptions</button>':''}
      <p class="hub-catalog-status" role="status">${escape(calendarNotice)}</p></details></aside></div>`;
    const scroller=$('hub-calendar').querySelector('.cal-time-scroll');
    if (scroller) scroller.scrollTop=previousScroll ?? 7*48;
    $('cal-jump-date').onchange=e=>{ if(e.target.value) { calendarDate=e.target.value; renderCalendar(); } };
    const connections=$('hub-calendar').querySelector('.cal-connections');
    connections.ontoggle=()=>{ if(connections.isConnected) connectionsOpen=connections.open; };
  }
  let calendarImporter;
  async function parseIcs(text, sourceId) {
    if (!calendarImporter) calendarImporter=Promise.all([import('/vendor/ical.js'),import('/calendar-import.mjs')]);
    const [ical,parser]=await calendarImporter;
    return parser.parseCalendar(ical.default,text,sourceId);
  }
  function replaceSourceEvents(source, events) {
    const remaining=state.events.filter(e=>e.sourceId!==source.id);
    if (remaining.length+events.length>5000) throw new Error('Your workspace can hold up to 5,000 events.');
    state.events=[...remaining,...events];
  }
  async function fetchCalendar(url) {
    const data=await api('/api/calendar/feed','POST',{url});
    return data.text;
  }
  function importCalendar() {
    modal('Import calendar file',`<p>Choose an iCalendar (.ics) export. Recurring events are expanded from one year ago through two years ahead.</p>
      <label>Calendar file<input type="file" name="file" accept=".ics,text/calendar" required></label>
      <label>Calendar name <small>Optional. Defaults to the file name.</small><input name="name" maxlength="100"></label>`,async f=>{
      const file=f.get('file');
      if (!(file instanceof File) || !file.size || file.size>4*1024*1024) throw new Error('Choose an .ics file up to 4 MB.');
      const list=sources(), previous=list.find(s=>s.kind==='file' && s.filename===file.name);
      if (!previous && list.length>=10) throw new Error('You can add up to 10 calendars.');
      const source=previous || {id:uid(),kind:'file',filename:file.name,visible:true};
      const events=await parseIcs(await file.text(),source.id);
      replaceSourceEvents(source,events);
      source.name=(String(f.get('name')).trim() || file.name.replace(/\.ics$/i,'')).slice(0,100);
      if (!previous) state.calendarSources=[...list,source];
      calendarNotice=`Imported ${events.length} events from ${source.name}.`; save(); refresh();
    });
    dialog.querySelector('[type=submit]').textContent='Import events';
  }
  function subscribeCalendar() {
    modal('Subscribe to a calendar',`<p>Add a Google Calendar or Outlook iCal address for read-only updates. Momentum refreshes it every 15 minutes while open. The link is saved with your workspace.</p>
      <label>Calendar name<input name="name" maxlength="100" required placeholder="School calendar"></label>
      <label>iCal address<input name="url" type="url" required placeholder="https://calendar.google.com/…"></label>
      <p>Some iCal addresses are private. Only use a link you intend to connect to Momentum.</p>`,async f=>{
      const url=String(f.get('url')).trim(), name=String(f.get('name')).trim(), list=sources();
      if (!name) throw new Error('Enter a calendar name.');
      if (list.length>=10) throw new Error('You can add up to 10 calendars.');
      if (list.some(s=>s.url===url)) throw new Error('This calendar is already connected.');
      const source={id:uid(),kind:'subscription',name,url,visible:true,lastSync:Date.now()};
      const events=await parseIcs(await fetchCalendar(url),source.id);
      replaceSourceEvents(source,events); state.calendarSources=[...list,source];
      calendarNotice=`Connected ${name} · ${events.length} events.`; save(); refresh();
    });
    dialog.querySelector('[type=submit]').textContent='Connect calendar';
  }
  async function syncCalendars(force=false) {
    if (calendarSyncing) return;
    const workspace=state, interval=15*60*1000;
    const due=sources().filter(s=>s.url && (force || Date.now()-Math.max(s.lastSync||0,lastCalendarAttempts.get(s.id)||0)>=interval));
    if (!due.length) return;
    calendarSyncing=true; let changed=false, failed=0;
    try {
      for (const source of due) {
        lastCalendarAttempts.set(source.id,Date.now());
        try {
          const events=await parseIcs(await fetchCalendar(source.url),source.id);
          if (state!==workspace || !sources().some(s=>s.id===source.id)) return;
          replaceSourceEvents(source,events); source.lastSync=Date.now(); changed=true;
        } catch (_) { failed++; }
      }
      if (state!==workspace) return;
      calendarNotice=failed?`${failed} calendar update(s) failed. Existing events were kept.`:'Calendars are up to date.';
      if (changed) save();
      if ($('panel-calendar')?.classList.contains('active')) renderCalendar();
    } finally { calendarSyncing=false; }
  }
  function removeCalendar(id) {
    const source=sources().find(s=>s.id===id); if (!source) return;
    modal('Remove calendar',`<p>Remove ${escape(source.name)} and its imported events from Momentum?</p>`,async ()=>{
      state.calendarSources=sources().filter(s=>s.id!==id);
      state.events=state.events.filter(e=>e.sourceId!==id); save(); refresh();
    });
    dialog.querySelector('[type=submit]').textContent='Remove calendar';
  }
  function viewCalendarEvent(id) {
    const e=state.events.find(x=>x.id===id); if (!e) return;
    const when=[dateLabel(e.date),e.time?clockLabel(e.time):'All day',e.endTime?'– '+clockLabel(e.endTime):''].filter(Boolean).join(' · ');
    modal(e.title,`<p>${escape(when)}</p>${e.endDate && e.endDate!==e.date?`<p>Through ${escape(dateLabel(e.endDate))}</p>`:''}
      <p>${escape(sourceName(e.sourceId))}</p>${e.location?`<p>Location: ${escape(e.location)}</p>`:''}
      ${e.description?`<p class="cal-description">${escape(e.description)}</p>`:''}`,async ()=>{});
    dialog.querySelector('[type=submit]').textContent='Done';
    if (!e.sourceId) {
      const edit=document.createElement('button'); edit.type='button'; edit.className='hub-link'; edit.textContent='Edit event';
      edit.onclick=()=>itemModal('events',e); dialog.querySelector('form').append(edit);
    }
  }
  function ensureNotebooks() {
    if (!Array.isArray(state.notebooks) || !state.notebooks.length) {
      state.notebooks=[{id:uid(),title:'School notebook',pages:[{id:uid(),title:'',text:state.notes || ''}]}];
    }
    const book=state.notebooks.find(n=>n.id===state.notebookSelection?.bookId) || state.notebooks[0];
    const page=book.pages.find(p=>p.id===state.notebookSelection?.pageId) || book.pages[0];
    state.notebookSelection={bookId:book.id,pageId:page.id};
    return {book,page,index:book.pages.indexOf(page)};
  }
  function persistNotebook() {
    clearTimeout(noteTimer); noteTimer=null;
    state.notes=state.notebooks?.[0]?.pages?.[0]?.text || '';
    save();
  }
  function flushNotes() { if (noteTimer) persistNotebook(); }
  function scheduleNotebookSave() {
    status('Saving…');
    clearTimeout(noteTimer);
    noteTimer=setTimeout(()=>{ noteTimer=null; persistNotebook(); },400);
  }
  function renderJournal() {
    const {book,page,index}=ensureNotebooks();
    $('hub-journal').innerHTML=`<div class="hub-eyebrow">WORKSPACE</div><div class="hub-title-row"><div><h1>Notebooks</h1><p>Keep separate pages for every subject and idea.</p></div><button class="hub-primary" data-note-new>New notebook</button></div>
      <div class="notebook-layout"><aside class="notebook-sidebar"><h2>Your notebooks</h2><label class="notebook-search">Find a notebook<input id="notebook-search" type="search" placeholder="Search titles"></label><div class="notebook-list">
      ${state.notebooks.map(n=>`<button class="notebook-choice ${n.id===book.id?'selected':''}" data-note-book="${escape(n.id)}" aria-pressed="${n.id===book.id}"><strong>${escape(n.title)}</strong><small>${n.pages.length} ${n.pages.length===1?'page':'pages'}</small></button>`).join('')}</div></aside>
      <section class="notebook-workspace"><div class="notebook-toolbar"><div><h2>${escape(book.title)}</h2><span>Page ${index+1} of ${book.pages.length}</span></div>
      <div class="notebook-tools"><button class="hub-secondary" data-note-add-page>Add page</button><button class="hub-link" data-note-rename>Rename</button><button class="hub-link" data-note-delete-book>Delete notebook</button></div></div>
      <div class="notebook-book"><div class="notebook-sheet">
        <input class="notebook-page-title" id="notebook-page-title" aria-label="Page title" maxlength="100" placeholder="Page title" value="${escape(page.title)}">
        <textarea class="notebook-writing" id="notebook-writing" aria-label="Page notes" maxlength="50000" placeholder="Start writing on this page…"></textarea>
        <div class="notebook-page-number">Page ${index+1}</div>
      </div></div>
      <div class="notebook-navigation"><button class="hub-secondary" data-note-prev ${index===0?'disabled':''}>‹ Previous</button>
        <label class="notebook-page-select">Page <select id="notebook-page-select" aria-label="Select page">${book.pages.map((p,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}${p.title?' · '+escape(p.title):''}</option>`).join('')}</select></label>
        <button class="hub-secondary" data-note-next ${index===book.pages.length-1?'disabled':''}>Next ›</button>
        <button class="hub-link" data-note-delete-page ${book.pages.length===1?'disabled':''}>Delete page</button></div>
      <div class="notebook-status-row"><p class="notebook-status" id="notebook-status" role="status">${email?'Saved to your account':'Saved on this device'}</p><button class="hub-link" data-note-save>Save now</button></div></section></div>`;
    $('notebook-writing').value=page.text;
    const writing=$('notebook-writing');
    const fitWriting=()=>{ if (!writing.isConnected) return; writing.style.height='auto'; writing.style.height=Math.max(384,writing.scrollHeight)+'px'; };
    requestAnimationFrame(fitWriting);
    writing.oninput=e=>{ page.text=e.target.value; fitWriting(); scheduleNotebookSave(); };
    $('notebook-search').oninput=e=>{
      const query=e.target.value.trim().toLowerCase();
      $('hub-journal').querySelectorAll('.notebook-choice').forEach(b=>{ b.hidden=!b.textContent.toLowerCase().includes(query); });
    };
    $('notebook-page-title').oninput=e=>{ page.title=e.target.value; scheduleNotebookSave(); };
    $('notebook-page-select').onchange=e=>turnNotebookPage(Number(e.target.value));
  }
  function selectNotebook(id) {
    const book=state.notebooks.find(n=>n.id===id); if (!book) return;
    const previous=book.pages.find(p=>p.id===book.lastPageId) || book.pages[0];
    state.notebookSelection={bookId:id,pageId:previous.id};
    persistNotebook(); renderJournal();
  }
  function turnNotebookPage(index) {
    const {book,index:current}=ensureNotebooks();
    if (index<0 || index>=book.pages.length || index===current) return;
    const sheet=$('hub-journal').querySelector('.notebook-sheet');
    const leaf=sheet?.cloneNode(true);
    if (leaf) {
      const oldText=leaf.querySelector('textarea'); if(oldText) oldText.value=$('notebook-writing').value;
      const oldTitle=leaf.querySelector('input'); if(oldTitle) oldTitle.value=$('notebook-page-title').value;
      leaf.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      leaf.querySelectorAll('input,textarea').forEach(el=>{
        const copy=document.createElement('div'); copy.className=el.className+' notebook-flip-text';
        copy.textContent=el.value || el.placeholder || ''; el.replaceWith(copy);
      });
    }
    state.notebookSelection.pageId=book.pages[index].id; book.lastPageId=book.pages[index].id;
    persistNotebook(); renderJournal();
    if (leaf && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      leaf.classList.add('notebook-flip-leaf',index>current?'flip-forward':'flip-back');
      leaf.setAttribute('aria-hidden','true'); leaf.inert=true;
      $('hub-journal').querySelector('.notebook-book').append(leaf);
      leaf.addEventListener('animationend',()=>leaf.remove(),{once:true});
      setTimeout(()=>leaf.remove(),800);
    }
  }
  function newNotebook(rename=false) {
    const current=ensureNotebooks().book;
    modal(rename?'Rename notebook':'New notebook',`<label>Notebook title<input name="title" required maxlength="100" value="${rename?escape(current.title):''}" placeholder="e.g. Biology"></label>`,async f=>{
      const title=String(f.get('title')).trim(); if (!title) throw new Error('Enter a notebook title.');
      if (rename) current.title=title;
      else {
        const book={id:uid(),title,pages:[{id:uid(),title:'',text:''}]};
        state.notebooks.push(book); state.notebookSelection={bookId:book.id,pageId:book.pages[0].id};
      }
      persistNotebook(); renderJournal();
    });
    dialog.querySelector('[type=submit]').textContent=rename?'Save title':'Create notebook';
  }
  function addNotebookPage() {
    const {book}=ensureNotebooks(), page={id:uid(),title:'',text:''};
    book.pages.push(page); book.lastPageId=page.id; state.notebookSelection.pageId=page.id;
    persistNotebook(); renderJournal(); $('notebook-writing').focus();
  }
  function deleteNotebookPart(deleteBook) {
    const {book,index}=ensureNotebooks();
    modal(deleteBook?'Delete notebook':'Delete page',`<p>Delete ${deleteBook?escape(book.title):'page '+(index+1)}? This removes its contents.</p>`,async ()=>{
      if (deleteBook) {
        state.notebooks=state.notebooks.filter(n=>n.id!==book.id);
        if (!state.notebooks.length) state.notes='';
        state.notebookSelection={};
      } else if (book.pages.length>1) {
        book.pages.splice(index,1); state.notebookSelection.pageId=book.pages[Math.min(index,book.pages.length-1)].id;
      }
      ensureNotebooks(); persistNotebook(); renderJournal();
    });
    dialog.querySelector('[type=submit]').textContent=deleteBook?'Delete notebook':'Delete page';
  }
  const flashEngine=window.MomentumFlashcards;
  let flashSetId='', flashMode='overview', flashSession=null, flashQuery='';
  try { flashSetId=sessionStorage.getItem('momentum_flash_set') || ''; } catch (_) {}
  const flashSets=()=>Array.isArray(state.flashcardSets)?state.flashcardSets:[];
  const currentFlashSet=()=>flashSets().find(s=>s.id===flashSetId);
  const ensureFlashSets=()=>{ if (!Array.isArray(state.flashcardSets)) state.flashcardSets=[]; return state.flashcardSets; };
  function openFlashSet(id) {
    if (!flashSets().some(s=>s.id===id)) return;
    flashSetId=id; flashMode='overview'; flashSession=null;
    try { sessionStorage.setItem('momentum_flash_set',id); } catch (_) {}
    go('flashcard-set');
  }
  function renderFlashcards() {
    $('hub-flashcards').innerHTML=`<div class="hub-eyebrow">STUDY WORKSPACE</div><div class="hub-title-row"><div><h1>Flashcards</h1><p>Build sets, practice recall, and create self-tests.</p></div><button class="hub-primary" data-flash-action="new-set">New set</button></div>
      <label class="flash-search">Search your sets<input id="flash-search" type="search" placeholder="Search titles or classes" value="${escape(flashQuery)}"></label><div id="flash-set-list" class="flash-set-grid"></div>`;
    const draw=()=>{
      const q=flashQuery.trim().toLowerCase();
      const sets=flashSets().filter(s=>(s.title+' '+className(s.classId)).toLowerCase().includes(q));
      $('flash-set-list').innerHTML=sets.length?sets.map(s=>{
        const st=flashEngine.stats(s);
        return `<article class="hub-card flash-set-card"><div class="hub-eyebrow">${escape(className(s.classId))}</div><h2>${escape(s.title)}</h2>
          <p>${st.total} cards · ${st.due} ready to review</p><div class="flash-progress"><span style="width:${st.total?st.mastered/st.total*100:0}%"></span></div>
          <button class="hub-secondary" data-flash-open="${escape(s.id)}">Open set</button></article>`;
      }).join(''):`<p class="hub-empty">${q?'No matching sets.':'No flashcard sets yet. Create a set to start studying.'}</p>`;
    };
    $('flash-search').oninput=e=>{ flashQuery=e.target.value; draw(); }; draw();
  }
  function parseCardLines(text) {
    const lines=String(text || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if (lines.length>500) throw new Error('A set can hold up to 500 cards.');
    return lines.map((line,i)=>{
      const parts=line.split(/\s*::\s*|\t|\s*\|\s*/);
      const front=parts.shift()?.trim(), back=parts.join(' :: ').trim();
      if (!front || !back || front.length>2000 || back.length>2000) throw new Error(`Check line ${i+1}. Use term :: definition.`);
      return {id:uid(),front,back};
    });
  }
  function flashSetModal(existing) {
    modal(existing?'Edit set':'Create a flashcard set',`<label>Set title<input name="title" required maxlength="100" value="${escape(existing?.title || '')}" placeholder="e.g. Biology chapter 4"></label>
      ${classSelect(existing?.classId)}${!existing?'<label>Cards <small>Optional. Enter one term :: definition per line.</small><textarea name="cards" rows="5" placeholder="Mitosis :: Cell division"></textarea></label>':''}`,async f=>{
      const title=String(f.get('title')).trim(), classId=String(f.get('classId') || '');
      if (!title) throw new Error('Enter a set title.');
      if (existing) { existing.title=title; existing.classId=classId; save(); renderFlashcardSet(); renderFlashcards(); }
      else {
        const set={id:uid(),title,classId,cards:parseCardLines(f.get('cards')),progress:{},history:[]};
        ensureFlashSets().push(set); save(); renderFlashcards(); openFlashSet(set.id);
      }
    });
    dialog.querySelector('[type=submit]').textContent=existing?'Save set':'Create set';
  }
  function flashCardModal(card) {
    const set=currentFlashSet(); if (!set) return;
    modal(card?'Edit card':'Add a card',`<label>Front<textarea name="front" required maxlength="2000" rows="3">${escape(card?.front || '')}</textarea></label>
      <label>Back<textarea name="back" required maxlength="2000" rows="3">${escape(card?.back || '')}</textarea></label>`,async f=>{
      const front=String(f.get('front')).trim(), back=String(f.get('back')).trim();
      if (!front || !back) throw new Error('Both sides need text.');
      if (card) { card.front=front; card.back=back; delete set.progress?.[card.id]; }
      else { if (set.cards.length>=500) throw new Error('A set can hold up to 500 cards.'); set.cards.push({id:uid(),front,back}); }
      save(); renderFlashcardSet(); renderFlashcards();
    });
    if (card) {
      const del=document.createElement('button'); del.type='button'; del.className='hub-link'; del.textContent='Delete card';
      del.onclick=()=>{
        modal('Delete card','<p>Remove this card from the set?</p>',async ()=>{
          set.cards=set.cards.filter(c=>c.id!==card.id); delete set.progress?.[card.id]; save(); renderFlashcardSet(); renderFlashcards();
        });
        dialog.querySelector('[type=submit]').textContent='Delete card';
      };
      dialog.querySelector('form').append(del);
    }
  }
  function bulkFlashCards() {
    const set=currentFlashSet(); if (!set) return;
    modal('Add multiple cards','<label>Cards <small>One term :: definition per line.</small><textarea name="cards" required rows="8" placeholder="Term :: Definition"></textarea></label>',async f=>{
      const cards=parseCardLines(f.get('cards'));
      if (!cards.length || cards.length+set.cards.length>500) throw new Error('Add at least one card, up to 500 per set.');
      set.cards.push(...cards); save(); renderFlashcardSet(); renderFlashcards();
    });
    dialog.querySelector('[type=submit]').textContent='Add cards';
  }
  function deleteFlashSet() {
    const set=currentFlashSet(); if (!set) return;
    modal('Delete set',`<p>Delete ${escape(set.title)} and all its cards and study history?</p>`,async ()=>{
      state.flashcardSets=flashSets().filter(s=>s.id!==set.id); flashSession=null; save(); refresh(); go('flashcards');
    });
    dialog.querySelector('[type=submit]').textContent='Delete set';
  }
  function renderFlashcardSet() {
    const set=currentFlashSet(), root=$('hub-flashcard-set');
    if (!set) { root.innerHTML='<h1>Flashcard set unavailable</h1><button class="hub-secondary" data-go="flashcards">Browse sets</button>'; return; }
    if (flashMode==='learn' && flashSession) { renderFlashLearn(set); return; }
    if (flashMode==='test' && flashSession) { renderFlashTest(set); return; }
    if (flashMode==='results' && flashSession) { renderFlashResults(set); return; }
    const st=flashEngine.stats(set);
    root.innerHTML=`<button class="hub-link" data-go="flashcards">← All flashcard sets</button><div class="hub-eyebrow">${escape(className(set.classId))}</div>
      <div class="hub-title-row"><div><h1>${escape(set.title)}</h1><p>${st.total} cards · ${st.due} due · ${st.mastered} mastered</p></div>
      <div class="hub-actions"><button class="hub-secondary" data-flash-action="edit-set">Edit set</button><button class="hub-link" data-flash-action="delete-set">Delete set</button></div></div>
      <div class="flash-study-options">
        <section class="hub-card hub-tone-mint"><h2>Learn</h2><p>Practice recall. Missed cards return to the queue.</p>
          <button class="hub-primary" data-flash-action="learn" ${st.total?'':'disabled'}>Start learning</button>
          ${st.due && st.due<st.total?`<button class="hub-link" data-flash-action="due">Review ${st.due} due</button>`:''}</section>
        <section class="hub-card hub-tone-blue"><h2>Test</h2><p>Generate a scored quiz from this set.</p>
          <div class="flash-test-options"><label>Questions<select id="flash-test-length"><option value="0">All cards</option><option value="5">Up to 5</option><option value="10">Up to 10</option><option value="20">Up to 20</option></select></label>
          <label>Format<select id="flash-test-format"><option value="mixed">Mixed</option><option value="choice">Multiple choice</option><option value="written">Written</option></select></label></div>
          <button class="hub-primary" data-flash-action="test" ${st.total?'':'disabled'}>Start test</button></section>
      </div>
      <section class="hub-card flash-cards-section"><div class="hub-card-head"><h2>Cards</h2><div class="hub-actions"><button class="hub-link" data-flash-action="bulk">Add multiple</button><button class="hub-primary" data-flash-action="add-card">Add card</button></div></div>
      <div class="flash-card-list">${set.cards.length?set.cards.map((c,i)=>`<button class="flash-list-card" data-flash-card="${escape(c.id)}"><small>Card ${i+1}</small><strong>${escape(c.front)}</strong><span>${escape(c.back)}</span></button>`).join(''):'<p class="hub-empty">Add your first card to start studying.</p>'}</div></section>
      ${(set.history || []).length?`<section class="hub-card flash-cards-section"><h2>Recent tests</h2>${[...set.history].reverse().slice(0,5).map(h=>`<div class="hub-item"><span>${escape(new Date(h.date).toLocaleDateString())}</span><strong>${h.score}/${h.total}</strong></div>`).join('')}</section>`:''}`;
  }
  function startFlashLearn(ids) {
    const set=currentFlashSet(); if (!set) return;
    const allowed=ids?new Set(ids):null;
    const cards=set.cards.filter(c=>!allowed || allowed.has(c.id));
    if (!cards.length) return;
    const shuffled=flashEngine.shuffle(cards);
    shuffled.sort((a,b)=>(set.progress?.[a.id]?.dueAt || 0)-(set.progress?.[b.id]?.dueAt || 0));
    flashMode='learn'; flashSession={queue:shuffled.map(c=>c.id),total:cards.length,completed:0,attempts:0,revealed:false,style:'write',match:null};
    renderFlashcardSet();
  }
  function flashProgress(done,total) {
    return `<div class="flash-session-progress"><span>${done} of ${total} complete</span><div class="flash-progress"><span style="width:${total?done/total*100:0}%"></span></div></div>`;
  }
  function renderFlashLearn(set) {
    const s=flashSession, root=$('hub-flashcard-set');
    if (!s.queue.length) {
      root.innerHTML=`<button class="hub-link" data-flash-action="overview">← Back to set</button><div class="hub-card flash-session"><div class="hub-eyebrow">LEARN COMPLETE</div><h1>Session finished</h1><p>Reviewed ${s.total} cards in ${s.attempts} attempts.</p><button class="hub-primary" data-flash-action="learn">Practice again</button></div>`; return;
    }
    const card=set.cards.find(c=>c.id===s.queue[0]); if (!card) { flashMode='overview'; renderFlashcardSet(); return; }
    root.innerHTML=`<button class="hub-link" data-flash-action="overview">← Back to set</button><div class="hub-eyebrow">LEARN · ${escape(set.title)}</div><h1>Recall practice</h1>
      <div class="flash-session">${flashProgress(s.completed,s.total)}
      <div class="flash-style-toggle"><button class="hub-secondary ${s.style==='write'?'selected':''}" data-flash-action="learn-write">Write</button><button class="hub-secondary ${s.style==='flip'?'selected':''}" data-flash-action="learn-flip">Flip cards</button></div>
      ${s.style==='flip'?`<button class="flash-flip-card ${s.revealed?'is-flipped':''}" data-flash-action="flip-card" aria-pressed="${s.revealed}"><span class="flash-flip-inner"><span class="flash-face"><small>Front</small><strong>${escape(card.front)}</strong><em>Tap to flip</em></span><span class="flash-face flash-back"><small>Back</small><strong>${escape(card.back)}</strong><em>Tap to flip back</em></span></span></button>`:
        `<div class="flash-prompt"><small>Term</small><h2>${escape(card.front)}</h2></div>
        ${!s.revealed?'<form data-flash-answer="learn"><label>Your answer<textarea name="answer" rows="3" maxlength="2000" required></textarea></label><button class="hub-primary" type="submit">Check answer</button><button class="hub-link" type="button" data-flash-action="reveal">Show answer</button></form>':
          `<div class="flash-feedback flash-learn-feedback ${s.match===true?'is-correct':s.match===false?'is-incorrect':''}" role="status" tabindex="-1">
            <strong>${s.match===true?'✓ Correct':s.match===false?'✕ Incorrect':'Answer revealed'}</strong>
            ${s.match===false?'<p>Compare your answer: '+escape(s.answer || '')+'</p>':''}
            <small>Expected answer</small><p>${escape(card.back)}</p></div>`}`}
      <div id="flash-learn-actions" class="flash-grade-actions" ${s.revealed?'':'hidden'}>
        <button class="flash-grade-wrong" data-flash-action="again">✕ Repeat card</button>
        <button class="flash-grade-right" data-flash-action="got-it">✓ Got it</button></div></div>`;
  }
  function gradeFlashLearn(correct) {
    const set=currentFlashSet(), s=flashSession; if (!set || !s?.revealed || !s.queue.length) return;
    const id=s.queue.shift(); set.progress ||= {};
    set.progress[id]=flashEngine.review(set.progress[id],correct); s.attempts++;
    if (correct) s.completed++; else s.queue.push(id);
    s.revealed=false; s.match=null; s.answer=''; save(); renderFlashcardSet();
  }
  function startFlashTest() {
    const set=currentFlashSet(); if (!set?.cards.length) return;
    const limit=Number($('flash-test-length').value), format=$('flash-test-format').value;
    const questions=flashEngine.buildTest(set.cards,limit,Math.random,format);
    flashMode='test'; flashSession={questions,index:0,answers:[],feedback:null}; renderFlashcardSet();
  }
  function renderFlashTest(set) {
    const s=flashSession, q=s.questions[s.index], card=set.cards.find(c=>c.id===q.cardId);
    if (!card) { flashMode='overview'; renderFlashcardSet(); return; }
    $('hub-flashcard-set').innerHTML=`<button class="hub-link" data-flash-action="overview">← Back to set</button><div class="hub-eyebrow">TEST · ${escape(set.title)}</div><h1>Practice test</h1>
      <div class="flash-session">${flashProgress(s.index,s.questions.length)}<div class="flash-prompt"><small>Question ${s.index+1}</small><h2>${escape(card.front)}</h2></div>
      ${s.feedback?`<div class="flash-feedback"><strong>${s.feedback.correct?'Correct':'Review this answer'}</strong><p>${escape(card.back)}</p>
        ${q.type==='written'?`<button class="hub-link" data-flash-action="override">Mark ${s.feedback.correct?'incorrect':'correct'} instead</button>`:''}</div>
        <button class="hub-primary" data-flash-action="test-next">${s.index===s.questions.length-1?'See results':'Next question'}</button>`:
        q.type==='choice'?`<div class="flash-choices">${q.choices.map((v,i)=>`<button class="flash-choice" data-flash-choice="${i}">${escape(v)}</button>`).join('')}</div>`:
        '<form data-flash-answer="test"><label>Your answer<textarea name="answer" required maxlength="2000" rows="3"></textarea></label><button class="hub-primary" type="submit">Submit answer</button></form>'}
      </div>`;
  }
  function answerFlashTest(answer) {
    const set=currentFlashSet(), s=flashSession; if (!set || !s || s.feedback) return;
    const card=set.cards.find(c=>c.id===s.questions[s.index].cardId); if (!card) return;
    const correct=flashEngine.normalize(answer)===flashEngine.normalize(card.back);
    const result={cardId:card.id,correct}; s.answers.push(result); s.feedback=result; renderFlashcardSet();
  }
  function nextFlashTest() {
    const set=currentFlashSet(), s=flashSession; if (!set || !s?.feedback) return;
    s.index++; s.feedback=null;
    if (s.index<s.questions.length) { renderFlashcardSet(); return; }
    set.progress ||= {};
    for (const a of s.answers) set.progress[a.cardId]=flashEngine.review(set.progress[a.cardId],a.correct);
    const score=s.answers.filter(a=>a.correct).length;
    set.history=[...(set.history || []),{date:new Date().toISOString(),score,total:s.answers.length}].slice(-20);
    flashMode='results'; save(); renderFlashcardSet(); renderFlashcards();
  }
  function renderFlashResults(set) {
    const s=flashSession, missed=s.answers.filter(a=>!a.correct), score=s.answers.length-missed.length;
    $('hub-flashcard-set').innerHTML=`<button class="hub-link" data-flash-action="overview">← Back to set</button><div class="flash-session hub-card">
      <div class="hub-eyebrow">TEST RESULTS</div><h1>${score}/${s.answers.length}</h1><p>${Math.round(score/s.answers.length*100)}% correct</p>
      ${missed.length?`<h2>Review missed cards</h2>${missed.map(a=>set.cards.find(c=>c.id===a.cardId)).filter(Boolean).map(c=>`<div class="hub-item"><div><strong>${escape(c.front)}</strong><small>${escape(c.back)}</small></div></div>`).join('')}`:''}
      <div class="hub-actions">${missed.length?'<button class="hub-primary" data-flash-action="learn-missed">Learn missed cards</button>':''}<button class="hub-secondary" data-flash-action="overview">Done</button></div></div>`;
  }
  function renderTools() {
    $('hub-tools').innerHTML = `<div class="hub-eyebrow">STUDY LIBRARY</div><h1>Tools</h1><p>Open your study resources and calculators.</p><label>Find a tool<input id="hub-tool-search" type="search" placeholder="Search tools"></label><div class="hub-tool-grid" id="hub-tool-results"></div>`;
    const draw = () => { const q = $('hub-tool-search').value.toLowerCase(); $('hub-tool-results').innerHTML = tools.filter(t=>t.join(' ').toLowerCase().includes(q)).map(([id,name,desc])=>`<button class="hub-tool" data-go="${id}"><strong>${name}</strong><small>${desc}</small></button>`).join('') || '<p class="hub-empty">No tools found.</p>'; };
    $('hub-tool-search').oninput = draw; draw();
  }
  function renderSettings() {
    const widgetNames = {events:'School calendar',classes:'Your classes'};
    const order = [...new Set([...state.settings.widgets,'events','classes'])].filter(v=>Object.hasOwn(widgetNames,v));
    $('hub-settings').innerHTML = `<div class="hub-eyebrow">PREFERENCES</div><h1>Customize dashboard</h1><p>Make your workspace feel like yours.</p>
      <form id="hub-settings-form" class="hub-card settings-studio"><label>Display name<input name="name" maxlength="80" value="${escape(state.settings.name)}"></label>
      <fieldset><legend>Gold finish</legend><div class="settings-choices">${[['indigo','Champagne gold'],['teal','Antique gold'],['rose','Rose gold']].map(([v,n])=>`
        <label class="settings-choice"><input type="radio" name="accent" value="${v}" ${state.settings.accent===v?'checked':''}>
        <span class="settings-swatch swatch-${v}"></span><strong>${n}</strong></label>`).join('')}</div></fieldset>
      <fieldset id="hub-widget-order"><legend>Dashboard sections</legend>${order.map(v=>`<div class="hub-order-row"><label class="hub-check"><input type="checkbox" name="widgets" value="${v}" ${state.settings.widgets.includes(v)?'checked':''}>${widgetNames[v]}</label><button type="button" class="hub-link" data-move="up" aria-label="Move ${widgetNames[v]} up">Up</button><button type="button" class="hub-link" data-move="down" aria-label="Move ${widgetNames[v]} down">Down</button></div>`).join('')}</fieldset>
      <fieldset><legend>Appearance on this device</legend><div class="settings-choices">${[['dark','Dark','☾'],['light','Light','☼']].map(([v,n,icon])=>`
        <label class="settings-choice theme-choice"><input type="radio" name="appearance" value="${v}" ${document.documentElement.dataset.theme===v?'checked':''}>
        <span class="settings-theme-icon" aria-hidden="true">${icon}</span><strong>${n}</strong></label>`).join('')}</div></fieldset>
      <button class="hub-primary" type="submit">Save preferences</button></form>`;
    $('hub-settings-form').querySelectorAll('[name="appearance"]').forEach(input=>input.onchange=e=>{
      document.documentElement.dataset.theme=e.target.value;
      try { localStorage.setItem('momentum_theme',e.target.value); } catch (_) {}
    });
    $('hub-widget-order').onclick = e => { const b=e.target.closest('[data-move]'); if (!b) return; const row=b.parentElement; if (b.dataset.move==='up' && row.previousElementSibling?.classList.contains('hub-order-row')) row.previousElementSibling.before(row); if (b.dataset.move==='down' && row.nextElementSibling) row.nextElementSibling.after(row); b.focus(); };
    $('hub-settings-form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.currentTarget); state.settings = {name:String(f.get('name')).trim(),accent:String(f.get('accent')),widgets:f.getAll('widgets')}; save(); refresh(); go('home'); };
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.hub-wrap button'); if (!b) return;
    if (b.hasAttribute('data-learn-start') || b.hasAttribute('data-learn-missed')) {
      startLearning(b.dataset.learnCourse,b.dataset.learnStart || b.dataset.learnMissed,b.hasAttribute('data-learn-missed')); return;
    }
    if (b.dataset.learningBack) { openCourse(b.dataset.learningBack); return; }
    if (b.hasAttribute('data-learn-show-all')) { learningShowAll=!learningShowAll; renderCourse(); return; }
    if (b.dataset.learnReset) { resetLearning(b.dataset.learnReset); return; }
    if (b.dataset.learnGrade) { gradeLearning(b.dataset.learnGrade==='got'); return; }
    if (b.hasAttribute('data-search-practice')) { hideWorkspaceResults(); openPractice(searchInput.value.trim()); return; }
    if (b.dataset.searchTopic) { hideWorkspaceResults(); openPractice(b.dataset.searchTopic); return; }
    if (b.dataset.flashOpen) { openFlashSet(b.dataset.flashOpen); return; }
    if (b.dataset.flashCard) { flashCardModal(currentFlashSet()?.cards.find(c=>c.id===b.dataset.flashCard)); return; }
    if (b.dataset.flashChoice !== undefined) {
      const q=flashSession?.questions[flashSession.index];
      if (q) answerFlashTest(q.choices[Number(b.dataset.flashChoice)]);
      return;
    }
    if (b.dataset.flashAction) {
      const set=currentFlashSet(), s=flashSession;
      switch (b.dataset.flashAction) {
        case 'new-set': flashSetModal(); break;
        case 'edit-set': if (set) flashSetModal(set); break;
        case 'delete-set': deleteFlashSet(); break;
        case 'add-card': flashCardModal(); break;
        case 'bulk': bulkFlashCards(); break;
        case 'learn': startFlashLearn(); break;
        case 'due': if (set) startFlashLearn(set.cards.filter(c=>!set.progress?.[c.id] || set.progress[c.id].dueAt<=Date.now()).map(c=>c.id)); break;
        case 'learn-missed': if (s) startFlashLearn(s.answers.filter(a=>!a.correct).map(a=>a.cardId)); break;
        case 'overview': flashMode='overview'; flashSession=null; renderFlashcardSet(); break;
        case 'test': startFlashTest(); break;
        case 'test-next': nextFlashTest(); break;
        case 'override': if (s?.feedback) { s.feedback.correct=!s.feedback.correct; renderFlashcardSet(); } break;
        case 'learn-write':
        case 'learn-flip':
          if (s) { s.style=b.dataset.flashAction==='learn-write'?'write':'flip'; s.revealed=false; s.match=null; s.answer=''; renderFlashcardSet(); }
          break;
        case 'reveal': if (s) { s.revealed=true; s.match=null; renderFlashcardSet(); } break;
        case 'flip-card':
          if (s) { s.revealed=!s.revealed; b.classList.toggle('is-flipped',s.revealed); b.setAttribute('aria-pressed',String(s.revealed)); $('flash-learn-actions').hidden=!s.revealed; }
          break;
        case 'again': gradeFlashLearn(false); break;
        case 'got-it': gradeFlashLearn(true); break;
      }
      return;
    }
    if (b.dataset.notebookId) { selectNotebook(b.dataset.notebookId); go('journal'); return; }
    if (b.dataset.go) { go(b.dataset.go); return; }
    if (b.hasAttribute('data-note-new')) { newNotebook(); return; }
    if (b.hasAttribute('data-note-rename')) { newNotebook(true); return; }
    if (b.dataset.noteBook) { selectNotebook(b.dataset.noteBook); return; }
    if (b.hasAttribute('data-note-prev')) { turnNotebookPage(ensureNotebooks().index-1); return; }
    if (b.hasAttribute('data-note-next')) { turnNotebookPage(ensureNotebooks().index+1); return; }
    if (b.hasAttribute('data-note-add-page')) { addNotebookPage(); return; }
    if (b.hasAttribute('data-note-save')) { persistNotebook(); return; }
    if (b.hasAttribute('data-note-delete-book')) { deleteNotebookPart(true); return; }
    if (b.hasAttribute('data-note-delete-page')) { deleteNotebookPart(false); return; }
    if (b.hasAttribute('data-cal-today')) { calendarDate=today(); renderCalendar(); return; }
    if (b.dataset.calStep) { calendarShift(Number(b.dataset.calStep)); return; }
    if (b.dataset.calView) { calendarView=b.dataset.calView; renderCalendar(); return; }
    if (b.dataset.calDate) { calendarDate=b.dataset.calDate; calendarView='day'; renderCalendar(); return; }
    if (b.dataset.calSlot) { const [d,t]=b.dataset.calSlot.split('|'); itemModal('events',null,d,t); return; }
    if (b.dataset.calEvent) { viewCalendarEvent(b.dataset.calEvent); return; }
    if (b.dataset.calTask) { itemModal('tasks',state.tasks.find(t=>t.id===b.dataset.calTask)); return; }
    if (b.hasAttribute('data-cal-add')) { itemModal('events',null,calendarDate); return; }
    if (b.hasAttribute('data-cal-add-task')) { itemModal('tasks',null,calendarDate); return; }
    if (b.dataset.calAddDate) { itemModal('events',null,b.dataset.calAddDate); return; }
    if (b.hasAttribute('data-cal-import')) { importCalendar(); return; }
    if (b.hasAttribute('data-cal-subscribe')) { subscribeCalendar(); return; }
    if (b.hasAttribute('data-cal-sync')) { syncCalendars(true); return; }
    if (b.dataset.calRemove) { removeCalendar(b.dataset.calRemove); return; }
    if (b.hasAttribute('data-custom-class')) { addClass(); return; }
    if (b.dataset.personalCourse) { openCourse('personal:'+b.dataset.personalCourse); return; }
    if (b.dataset.course) { openCourse(b.dataset.course); return; }
    if (b.dataset.catalogAdd) { addCatalogCourse(b.dataset.catalogAdd); return; }
    if (b.dataset.coursePractice || b.dataset.courseTopic) { openPractice(b.dataset.courseTopic || b.dataset.coursePractice.replace(/-/g,' ')); return; }
    if (b.hasAttribute('data-topics-toggle')) { showAllTopics=!showAllTopics; renderCourse(); return; }
    if (b.hasAttribute('data-daily-reveal')) { dailyRevealed=!dailyRevealed; renderCourse(); return; }
    if (b.hasAttribute('data-daily-next')) { dailyIndex++; dailyRevealed=false; renderCourse(); return; }
    if (b.hasAttribute('data-daily-review')) {
      const c=resolveCourse(activeCourseKey), key=`momentum_daily_${c.id}_${dayNumber()}`;
      let done=[]; try { done=JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) {}
      if (!Array.isArray(done)) done=[];
      if (!done.includes(dailyIndex)) done.push(dailyIndex);
      try { localStorage.setItem(key,JSON.stringify(done)); } catch (_) {}
      renderCourse(); return;
    }
    if (b.dataset.add === 'class') go('catalog'); else if (b.dataset.add) itemModal(b.dataset.add);
    if (b.dataset.edit) itemModal(b.dataset.edit,state[b.dataset.edit].find(t=>t.id===b.dataset.id));
    if (b.dataset.classEdit) addClass(state.classes.find(c=>c.id===b.dataset.classEdit));
    if (b.dataset.classRemove) removeClass(state.classes.find(c=>c.id===b.dataset.classRemove));
  });
  document.addEventListener('submit', e => {
    const learningForm=e.target.closest('form[data-learning-answer]');
    if (learningForm) {
      e.preventDefault();
      if (learningSession) {
        learningSession.answer=String(new FormData(learningForm).get('answer') || '').trim();
        learningSession.revealed=true; renderLearningLesson();
        $('hub-learning-lesson').querySelector('.learning-answer')?.focus();
      }
      return;
    }
    const form=e.target.closest('form[data-flash-answer]'); if (!form) return;
    e.preventDefault();
    const answer=new FormData(form).get('answer');
    if (form.dataset.flashAnswer==='test') { answerFlashTest(answer); return; }
    const s=flashSession, card=currentFlashSet()?.cards.find(c=>c.id===s?.queue[0]);
    if (s && card) {
      s.answer=String(answer || ''); s.match=flashEngine.normalize(answer)===flashEngine.normalize(card.back);
      s.revealed=true; renderFlashcardSet(); $('hub-flashcard-set').querySelector('.flash-learn-feedback')?.focus();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.hasAttribute('data-cal-tasks')) { showTasks=e.target.checked; renderCalendar(); return; }
    if (e.target.dataset.calSource) {
      const source=sources().find(s=>s.id===e.target.dataset.calSource);
      if (source) { source.visible=e.target.checked; save(); renderCalendar(); renderHome(); }
      return;
    }
    if (!e.target.dataset.check) return;
    const task = state.tasks.find(t=>t.id===e.target.dataset.check); if (task) { task.done=e.target.checked; save(); refresh(); }
  });
  function navigateFromLocation(snapshot) {
    historyNavigating=true;
    try { restoreRoute(snapshot); go(location.hash.slice(1) || 'home'); }
    finally { historyNavigating=false; }
  }
  window.addEventListener('popstate',e=>navigateFromLocation(e.state));
  window.addEventListener('hashchange',()=>{
    if (currentPanel!==(location.hash.slice(1) || 'home')) navigateFromLocation(history.state);
  });
  const duePopup=document.createElement('aside');
  duePopup.className='due-popup'; duePopup.hidden=true; duePopup.setAttribute('aria-label','Deadline reminders');
  duePopup.setAttribute('aria-live','polite'); document.body.append(duePopup);
  let remindersReady=false, shownDueKey='', dueItems=[];
  let reminderPrefs={};
  try { reminderPrefs=JSON.parse(localStorage.getItem('momentum_due_reminders') || '{}') || {}; } catch (_) {}
  function saveReminderPrefs() {
    const cutoff=Date.now()-30*86400000;
    for (const key of Object.keys(reminderPrefs)) if (reminderPrefs[key]<cutoff) delete reminderPrefs[key];
    try { localStorage.setItem('momentum_due_reminders',JSON.stringify(reminderPrefs)); } catch (_) {}
  }
  function checkDueReminders() {
    if (!remindersReady || document.hidden) return;
    const now=Date.now(), horizon=now+48*3600000, owner=email || 'guest';
    const candidates=[
      ...state.tasks.filter(t=>!t.done).map(t=>({item:t,type:'task',time:'23:59'})),
      ...state.events.filter(e=>visibleEvent(e) && /\b(due|deadline|exam|quiz|test|assignment|project|paper)\b/i.test(e.title))
        .map(e=>({item:e,type:'event',time:e.time || '23:59'}))
    ].map(({item,type,time})=>({item,type,at:new Date(item.date+'T'+time+':00').getTime(),
      key:owner+':'+type+':'+item.id+':'+item.date+':'+time}));
    dueItems=candidates.filter(x=>Number.isFinite(x.at) && x.at>=now-24*3600000 && x.at<=horizon && (reminderPrefs[x.key] || 0)<=now)
      .sort((a,b)=>a.at-b.at);
    if (!dueItems.length) { duePopup.hidden=true; shownDueKey=''; return; }
    const key=dueItems.map(x=>x.key).join('|');
    if (key===shownDueKey && !duePopup.hidden) return;
    shownDueKey=key;
    const first=dueItems[0], hours=(first.at-now)/3600000;
    const timing=hours<0?'Recently due':hours<24?'Due within 24 hours':'Due within 48 hours';
    duePopup.classList.remove('is-expanded');
    duePopup.innerHTML=`<div class="due-popup-top"><span class="due-popup-icon" aria-hidden="true">◷</span>
      <div class="due-popup-heading"><small>${timing}</small><strong>${escape(first.item.title)}</strong></div>
      <button class="due-expand" data-due-expand aria-expanded="false" aria-controls="due-details" aria-label="Show reminder options">⌄</button>
      <button class="due-close" data-due-dismiss aria-label="Dismiss reminders">×</button></div>
      <div class="due-details" id="due-details"><p>${escape(dateLabel(first.item.date))}${first.type==='event' && first.item.time?' · '+escape(clockLabel(first.item.time)):''}
      ${dueItems.length>1?`<br><small>+${dueItems.length-1} more approaching</small>`:''}</p>
      <div class="due-popup-actions"><button class="hub-primary" data-due-open>View deadline</button>
      <button class="hub-link" data-due-snooze>Remind in 1 hour</button></div></div>`;
    duePopup.hidden=false;
  }
  duePopup.addEventListener('click',e=>{
    const b=e.target.closest('button'); if (!b) return;
    const first=dueItems[0], now=Date.now();
    if (b.hasAttribute('data-due-expand')) {
      const expanded=duePopup.classList.toggle('is-expanded');
      b.setAttribute('aria-expanded',String(expanded));
      b.setAttribute('aria-label',expanded?'Hide reminder options':'Show reminder options');
      return;
    }
    if (b.hasAttribute('data-due-snooze')) {
      dueItems.forEach(x=>{ reminderPrefs[x.key]=now+3600000; });
    } else if (b.hasAttribute('data-due-dismiss')) {
      dueItems.forEach(x=>{ reminderPrefs[x.key]=now+7*86400000; });
    } else if (b.hasAttribute('data-due-open') && first) {
      reminderPrefs[first.key]=now+3600000;
      if (first.type==='task') itemModal('tasks',first.item); else viewCalendarEvent(first.item.id);
    } else return;
    saveReminderPrefs(); duePopup.hidden=true; shownDueKey='';
  });
  let choiceId=0, activeChoice=null;
  function closeChoice(restoreFocus=false) {
    if (!activeChoice) return;
    const {wrap,trigger,list}=activeChoice;
    wrap.classList.remove('is-open'); trigger.setAttribute('aria-expanded','false'); list.hidden=true;
    activeChoice=null;
    if (restoreFocus && trigger.isConnected) trigger.focus();
  }
  function polishSelect(select) {
    if (select.dataset.polished || !select.closest('.hub-wrap, .hub-dialog')) return;
    select.dataset.polished='true';
    const label=select.getAttribute('aria-label') || [...(select.labels || [])].map(l=>
      [...l.childNodes].filter(n=>n!==select).map(n=>n.textContent).join(' ').trim()).join(' ') || select.name || 'Choose an option';
    const wrap=document.createElement('span'), trigger=document.createElement('button'), list=document.createElement('span');
    wrap.className='choice-select'; trigger.type='button'; trigger.className='choice-trigger';
    list.className='choice-options'; list.id='choice-options-'+(++choiceId); list.hidden=true; list.setAttribute('role','listbox');
    list.setAttribute('aria-label',label); trigger.setAttribute('aria-label',label);
    trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-controls',list.id); trigger.setAttribute('aria-expanded','false');
    select.before(wrap); wrap.append(select,trigger,list);
    select.classList.add('choice-native'); select.tabIndex=-1; select.setAttribute('aria-hidden','true');
    const sync=()=>{
      const selected=select.options[select.selectedIndex];
      trigger.textContent=selected?.textContent || 'Choose an option';
      trigger.setAttribute('aria-label',label+' · '+trigger.textContent);
      trigger.disabled=select.disabled;
      list.replaceChildren(...[...select.options].map((option,i)=>{
        const b=document.createElement('button'); b.type='button'; b.className='choice-option'; b.tabIndex=-1;
        b.setAttribute('role','option'); b.setAttribute('aria-selected',String(i===select.selectedIndex));
        b.disabled=option.disabled; b.textContent=option.textContent;
        b.onclick=()=>{
          select.selectedIndex=i; closeChoice(true);
          select.dispatchEvent(new Event('input',{bubbles:true}));
          select.dispatchEvent(new Event('change',{bubbles:true}));
        };
        return b;
      }));
    };
    const open=()=>{
      if (activeChoice?.wrap===wrap) return;
      closeChoice(); activeChoice={wrap,trigger,list};
      wrap.classList.add('is-open'); trigger.setAttribute('aria-expanded','true'); list.hidden=false;
      const options=[...list.querySelectorAll('button:not(:disabled)')];
      (options.find(b=>b.getAttribute('aria-selected')==='true') || options[0])?.focus();
    };
    trigger.onclick=e=>{ e.preventDefault(); if (activeChoice?.wrap===wrap) closeChoice(true); else open(); };
    trigger.onkeydown=e=>{ if (['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) { e.preventDefault(); open(); } };
    list.onkeydown=e=>{
      const options=[...list.querySelectorAll('button:not(:disabled)')], i=options.indexOf(document.activeElement);
      if (e.key==='Escape') { e.preventDefault(); closeChoice(true); }
      else if (e.key==='Tab') closeChoice(true);
      else if (['ArrowDown','ArrowUp','Home','End'].includes(e.key)) {
        e.preventDefault();
        const next=e.key==='Home'?0:e.key==='End'?options.length-1:(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
        options[next]?.focus();
      }
    };
    select.addEventListener('change',sync);
    select.addEventListener('invalid',e=>{ e.preventDefault(); trigger.focus(); });
    sync();
  }
  document.addEventListener('click',e=>{ if (activeChoice && !activeChoice.wrap.contains(e.target)) closeChoice(); });
  const polishWithin=node=>{
    if (node.nodeType!==1) return;
    if (node.matches('select')) polishSelect(node);
    node.querySelectorAll('select:not([data-polished])').forEach(polishSelect);
  };
  const choiceObserver=new MutationObserver(records=>{
    for (const record of records) for (const node of record.addedNodes) polishWithin(node);
    if (activeChoice && !activeChoice.wrap.isConnected) closeChoice();
  });
  choiceObserver.observe(document.body,{childList:true,subtree:true});
  document.querySelectorAll('.hub-wrap select, .hub-dialog select').forEach(polishSelect);
  try { const theme=localStorage.getItem('momentum_theme'); if (theme==='light'||theme==='dark') document.documentElement.dataset.theme=theme; } catch (_) {}
  let finderMatches=[], finderIndex=-1;
  const finderInput=finder.querySelector('input'), finderResults=finder.querySelector('.finder-results');
  finderInput.setAttribute('role','combobox');
  finderInput.setAttribute('aria-autocomplete','list');
  finderResults.id='quick-find-results';
  finderInput.setAttribute('aria-controls',finderResults.id);
  function chooseFinder(index) {
    finderIndex=index;
    finderResults.querySelectorAll('[role=option]').forEach((b,i)=>b.setAttribute('aria-selected',String(i===index)));
    if (index>=0) {
      finderInput.setAttribute('aria-activedescendant','finder-option-'+index);
      finderResults.querySelector('#finder-option-'+index)?.scrollIntoView({block:'nearest'});
    } else finderInput.removeAttribute('aria-activedescendant');
  }
  function drawFinder() {
    const entries=navigationItems.map(([id,label,description])=>({label,description,icon:id,action:()=>go(id)}));
    for (const c of state.classes || []) entries.push({label:c.name,description:'Your class',icon:'workspace',action:()=>openCourse('personal:'+c.id)});
    for (const n of state.notebooks || []) entries.push({label:n.title,description:'Notebook',icon:'journal',action:()=>{selectNotebook(n.id);go('journal');}});
    for (const s of flashSets()) entries.push({label:s.title,description:'Flashcard set',icon:'flashcards',action:()=>openFlashSet(s.id)});
    if (finderInput.value.trim()) for (const c of catalog) {
      if (!(state.classes || []).some(saved=>sameCourse(saved.name,c.name)))
        entries.push({label:c.name,description:'Course library · '+c.dept,icon:'workspace',action:()=>openCourse(c.id)});
    }
    for (const [id,label,description] of tools) if (!navigationItems.some(n=>n[0]===id))
      entries.push({label,description,icon:'tools',action:()=>go(id)});
    const query=searchWords(finderInput.value);
    finderMatches=entries.map((entry,order)=>{
      const title=searchWords(entry.label), all=searchWords(entry.label+' '+entry.description);
      const score=query.length?query.map(q=>Math.max(0,...all.map(w=>wordMatch(q,w)))).reduce((a,b)=>a && b?a+b:0,1):1;
      return {entry,order,score:score+(query.length && title.join(' ').startsWith(query.join(' '))?20:0)};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score || a.order-b.order).slice(0,14).map(x=>x.entry);
    finderResults.innerHTML=finderMatches.length?finderMatches.map((x,i)=>
      `<button type="button" role="option" id="finder-option-${i}" data-finder-index="${i}" tabindex="-1">${navIcon(x.icon)}<span><strong>${escape(x.label)}</strong><small>${escape(x.description)}</small></span><span class="finder-arrow" aria-hidden="true">↗</span></button>`).join(''):
      '<p class="finder-empty">No matches yet. Try a class name or a tool.</p>';
    chooseFinder(finderMatches.length?0:-1);
  }
  function openFinder() {
    if (finder.open || document.querySelector('dialog[open]')) return;
    closeMenu(); finderInput.value=''; drawFinder(); finder.showModal();
    finderInput.setAttribute('aria-expanded','true'); finderInput.focus();
  }
  function runFinder(index) {
    const match=finderMatches[index]; if (!match) return;
    finder.close(); match.action();
  }
  contextBar.querySelector('.hub-find-trigger').onclick=openFinder;
  finderInput.addEventListener('input',drawFinder);
  finderInput.addEventListener('keydown',e=>{
    if (['ArrowDown','ArrowUp'].includes(e.key) && finderMatches.length) {
      e.preventDefault(); chooseFinder((finderIndex+(e.key==='ArrowDown'?1:-1)+finderMatches.length)%finderMatches.length);
    } else if (e.key==='Enter') { e.preventDefault(); runFinder(finderIndex); }
  });
  finder.addEventListener('click',e=>{
    const b=e.target.closest('[data-finder-index]');
    if (b) runFinder(Number(b.dataset.finderIndex));
    else if (e.target===finder || e.target.closest('.finder-close')) finder.close();
  });
  finder.addEventListener('close',()=>{ finderInput.setAttribute('aria-expanded','false'); finderInput.removeAttribute('aria-activedescendant'); });
  document.addEventListener('keydown',e=>{
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') { e.preventDefault(); openFinder(); }
  });
  if (history.state?.momentumPanel===(location.hash.slice(1) || 'home')) restoreRoute(history.state);
  if (!history.state?.lesson) restoreLearningSession();
  refresh(); go(location.hash.slice(1) || 'home');
  api('/api/me').then(result => {
    email=result.email; state=result.state;
    if (!history.state?.lesson) restoreLearningSession();
    refresh(); syncNavigation(currentPanel || 'home');
    if ($('panel-course-detail').classList.contains('active')) renderCourse();
    if ($('panel-learning-lesson').classList.contains('active')) renderLearningLesson();
  }).catch(() => {}).finally(()=>{
    remindersReady=true; checkDueReminders(); syncCalendars();
  });
  setInterval(()=>{ if (!document.hidden) syncCalendars(); },15*60*1000);
  setInterval(checkDueReminders,60000);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) flushNotes(); else { checkDueReminders(); syncCalendars(); } });
  window.addEventListener('pagehide',flushNotes);
})();
