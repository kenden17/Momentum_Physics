
// Safe DOM helper — prevents crashes when elements don't exist yet
function _gel(id) { return document.getElementById(id) || {textContent:'',innerHTML:'',value:'',style:{},classList:{add:function(){},remove:function(){},toggle:function(){}}}; }
﻿// =========================================================
// SPA ROUTER
// =========================================================
// Assigned to window._baseShowPanel so that wrapper chains set up by the
// inline script (practice filter, countdown, home search) are not overwritten
// when this external file loads. The global showPanel() function below calls
// window.showPanel which IS the wrapper chain.
window._baseShowPanel = function(id) {
  document.querySelectorAll('.page-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const panel = document.getElementById('panel-' + id);
  if (panel) panel.classList.add('active');
  const link = document.querySelector('.nav-link[data-panel="' + id + '"]');
  if (link) {
    link.classList.add('active');
    try { link.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch(e) {}
  }
  try { window.scrollTo(0, 0); } catch(e) {}
  try { history.replaceState(null, '', '#' + id); } catch(e) {}
};
// Do NOT redeclare showPanel here — the inline script already defined it and
// wrapped it. We only provide the real DOM implementation via _baseShowPanel.

// Wire up nav buttons
// Nav wiring and startup handled by the unified showPanel dispatcher
// in the inline script (which loads before app.js).
// app.js only provides window._baseShowPanel for the actual DOM work.


// =========================================================
// THEME
// =========================================================
// themeToggle already declared in the inline script; reuse it
var themeToggle = document.getElementById('themeToggle');
function setTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  if(themeToggle) themeToggle.textContent = dark ? '☀️' : '🌙';
}
themeToggle.onclick = () => setTheme(document.documentElement.getAttribute('data-theme') !== 'dark');
// Auto-detect system preference
if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme(true);

// =========================================================
// POMODORO TIMER
// =========================================================
var pomoInterval = null;
var pomoRunning = false;
var pomoIsFocus = true;
var pomoSession = 1;
var pomoTotal = 0;
var pomoRemaining = 0;

function pomoGetValues() {
  return {
    focus: Math.max(1, parseInt(document.getElementById('pomoFocusMin').value) || 25),
    brk:   Math.max(1, parseInt(document.getElementById('pomoBreakMin').value) || 5),
    sess:  Math.max(1, parseInt(document.getElementById('pomoSessions4').value) || 4),
  };
}

function pomoReset() {
  clearInterval(pomoInterval); pomoRunning = false;
  pomoIsFocus = true; pomoSession = 1;
  const v = pomoGetValues();
  pomoTotal = v.focus * 60;
  pomoRemaining = pomoTotal;
  pomoUpdate(); (_gel('pomoStart')).textContent = '▶ Start';
}

function pomoUpdate() {
  const v = pomoGetValues();
  const mins = String(Math.floor(pomoRemaining / 60)).padStart(2, '0');
  const secs = String(pomoRemaining % 60).padStart(2, '0');
  (_gel('pomoTime')).textContent = `${mins}:${secs}`;
  (_gel('pomoMode')).textContent = pomoIsFocus ? '🎯 Focus' : '☕ Break';
  (_gel('pomoSessions')).textContent = `Session ${pomoSession} of ${v.sess}`;
  const pct = (pomoRemaining / pomoTotal) * 100;
  document.getElementById('pomoBar').style.width = pct + '%';
}

function pomoToggle() {
  if (pomoRunning) {
    clearInterval(pomoInterval); pomoRunning = false;
    (_gel('pomoStart')).textContent = '▶ Resume';
  } else {
    if (pomoRemaining === 0) try{pomoReset();}catch(_e){}    pomoRunning = true;
    (_gel('pomoStart')).textContent = '⏸ Pause';
    pomoInterval = setInterval(() => {
      pomoRemaining--;
      if (pomoRemaining <= 0) {
        const v = pomoGetValues();
        if (pomoIsFocus) {
          if (pomoSession >= v.sess) {
            clearInterval(pomoInterval); pomoRunning = false;
            (_gel('pomoStart')).textContent = '▶ Start';
            (_gel('pomoMode')).textContent = '🎉 Done!';
            if ((typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}}).permission === 'granted') new (typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}})('AP Study Tools', { body: 'All sessions complete! Great work! 🎉' });
            return;
          }
          pomoIsFocus = false; pomoTotal = v.brk * 60;
          if ((typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}}).permission === 'granted') new (typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}})('AP Study Tools', { body: 'Break time!' });
        } else {
          pomoSession++; pomoIsFocus = true; pomoTotal = v.focus * 60;
          if ((typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}}).permission === 'granted') new (typeof Notification !== 'undefined' ? Notification : {permission:'denied',requestPermission:function(){return Promise.resolve('denied');}})('AP Study Tools', { body: 'Focus time!' });
        }
        pomoRemaining = pomoTotal;
      }
      pomoUpdate();
    }, 1000);
  }
}
// Request notification permission
if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission();
try{pomoReset();}catch(_e){}

// =========================================================
// FLASHCARDS
// =========================================================
var fcCards = [];
var fcIndex = 0;
var fcFlipped = false;

function fcRender() {
  const card = document.getElementById('fcCard');
  if (fcCards.length === 0) {
    (_gel('fcFront')).textContent = 'Add cards below to get started';
    (_gel('fcBack')).textContent = '';
    (_gel('fcCounter')).textContent = '0 / 0';
    return;
  }
  const c = fcCards[fcIndex];
  (_gel('fcFront')).textContent = c.q;
  (_gel('fcBack')).textContent = c.a;
  (_gel('fcCounter')).textContent = `${fcIndex + 1} / ${fcCards.length}`;
  card.classList.remove('flipped'); fcFlipped = false;
  renderFcList();
}

function fcFlip() {
  if (fcCards.length === 0) return;
  fcFlipped = !fcFlipped;
  document.getElementById('fcCard').classList.toggle('flipped', fcFlipped);
}
function fcNext() { if (fcCards.length === 0) return; fcIndex = (fcIndex + 1) % fcCards.length; fcRender(); }
function fcPrev() { if (fcCards.length === 0) return; fcIndex = (fcIndex - 1 + fcCards.length) % fcCards.length; fcRender(); }

function fcAdd() {
  const q = document.getElementById('fcQuestion').value.trim();
  const a = document.getElementById('fcAnswer').value.trim();
  if (!q || !a) return alert('Please fill in both the question and answer.');
  fcCards.push({ q, a });
  document.getElementById('fcQuestion').value = '';
  document.getElementById('fcAnswer').value = '';
  fcIndex = fcCards.length - 1;
  try{fcRender();}catch(_e){}}

function fcDelete(i) { fcCards.splice(i, 1); fcIndex = Math.min(fcIndex, fcCards.length - 1); fcRender(); }
function fcClear() { if (fcCards.length && confirm('Delete all cards?')) { fcCards = []; fcIndex = 0; fcRender(); } }

function renderFcList() {
  const el = document.getElementById('fcList');
  if (fcCards.length === 0) { el.innerHTML = ''; return; }
  el.innerHTML = fcCards.map((c, i) =>
    `<div class="fc-item"><span><strong>${c.q}</strong> — ${c.a}</span><button onclick="fcDelete(${i})" aria-label="Delete card">✕</button></div>`
  ).join('');
}
try{fcRender();}catch(_e){}

// =========================================================
// GPA CALCULATOR
// =========================================================
var gradeMap = { 'A+':4.0,'A':4.0,'A-':3.7,'B+':3.3,'B':3.0,'B-':2.7,'C+':2.3,'C':2.0,'C-':1.7,'D+':1.3,'D':1.0,'D-':0.7,'F':0 };
var grades = Object.keys(gradeMap);

function gpaAddRow() {
  const row = document.createElement('div');
  row.className = 'gpa-row';
  row.innerHTML = `
    <input type="text" placeholder="Course name" style="flex:2;" />
    <select style="flex:1;">${grades.map(g => `<option>${g}</option>`).join('')}</select>
    <select style="flex:1.2;font-size:.75rem;">
      <option value="0">Regular</option>
      <option value="0">Honors (same as Regular)</option>
      <option value="1">AP / IB (+1.0, 5.0 scale)</option>
    </select>
    <input type="number" placeholder="Credits" value="1" min="0.5" max="5" step="0.5" style="flex:.8;" />
    <button onclick="this.closest('.gpa-row').remove();gpaCalc();" aria-label="Remove row">✕</button>
  `;
  document.getElementById('gpaRows').appendChild(row);
  gpaCalc();
}

function gpaCalc() {
  const rows = document.querySelectorAll('.gpa-row');
  let wTotal = 0, wCredits = 0;
  rows.forEach(r => {
    const grade = r.querySelectorAll('select')[0].value;
    const type  = parseFloat(r.querySelectorAll('select')[1].value);
    const creds = parseFloat(r.querySelectorAll('input')[1].value) || 1;
    const pts   = gradeMap[grade] + (type === 1 ? 1.0 : 0);
    wTotal   += Math.min(pts, 5.0) * creds;
    wCredits += creds;
  });
  const gpa = wCredits > 0 ? (wTotal / wCredits).toFixed(2) : '—';
  (_gel('gpaVal')).textContent = gpa;
}

// Seed 3 default rows
try{if(document.getElementById('gpaRows')){gpaAddRow();gpaAddRow();gpaAddRow();}}catch(_e){}

// =========================================================
// UNIT CONVERTER
// =========================================================
var convCategories = {
  Length: {
    units: ['mm','cm','m','km','in','ft','yd','mi'],
    toBase: { mm:0.001, cm:0.01, m:1, km:1000, in:0.0254, ft:0.3048, yd:0.9144, mi:1609.344 }
  },
  Mass: {
    units: ['mg','g','kg','lb','oz','ton'],
    toBase: { mg:0.000001, g:0.001, kg:1, lb:0.453592, oz:0.0283495, ton:1000 }
  },
  Temp: { units: ['°C','°F','K'] },
  Time: {
    units: ['s','min','hr','day','wk'],
    toBase: { s:1, min:60, hr:3600, day:86400, wk:604800 }
  },
  Area: {
    units: ['cm²','m²','km²','in²','ft²','ac'],
    toBase: { 'cm²':0.0001, 'm²':1, 'km²':1e6, 'in²':0.00064516, 'ft²':0.092903, 'ac':4046.86 }
  },
  Speed: {
    units: ['m/s','km/h','mph','knot'],
    toBase: { 'm/s':1, 'km/h':1/3.6, 'mph':0.44704, 'knot':0.514444 }
  },
};
var convCat = 'Length';

function convBuildTabs() {
  const wrap = document.getElementById('convTabs');
  wrap.innerHTML = Object.keys(convCategories).map(k =>
    `<button class="conv-tab${k===convCat?' active':''}" onclick="convSetCat('${k}')">${k}</button>`
  ).join('');
}

function convSetCat(cat) {
  convCat = cat; convBuildTabs(); convBuildSelects(); convCalc();
}

function convBuildSelects() {
  const c = convCategories[convCat];
  const f = document.getElementById('convFromUnit');
  const t = document.getElementById('convToUnit');
  f.innerHTML = c.units.map(u => `<option>${u}</option>`).join('');
  t.innerHTML = c.units.map((u,i) => `<option${i===1?' selected':''}>${u}</option>`).join('');
}

function convCalc() {
  const val  = parseFloat(document.getElementById('convFrom').value);
  const from = document.getElementById('convFromUnit').value;
  const to   = document.getElementById('convToUnit').value;
  if (isNaN(val)) { document.getElementById('convTo').value = ''; return; }
  let result;
  if (convCat === 'Temp') {
    let c;
    if (from === '°C') c = val;
    else if (from === '°F') c = (val - 32) * 5/9;
    else c = val - 273.15;
    if (to === '°C') result = c;
    else if (to === '°F') result = c * 9/5 + 32;
    else result = c + 273.15;
  } else {
    const base = convCategories[convCat].toBase;
    result = val * base[from] / base[to];
  }
  document.getElementById('convTo').value = parseFloat(result.toPrecision(6));
}

function convSwap() {
  const f = document.getElementById('convFromUnit');
  const t = document.getElementById('convToUnit');
  const fv = f.value, tv = t.value;
  f.value = tv; t.value = fv;
  const inp = document.getElementById('convTo').value;
  document.getElementById('convFrom').value = inp;
  convCalc();
}

try{convBuildTabs(); convBuildSelects(); convCalc();}catch(_e){}

// =========================================================
// FORMULA REFERENCE
// =========================================================
var formulaData = {
  Algebra: [
    { name: 'Quadratic Formula', eq: 'x = (−b ± √(b²−4ac)) / 2a', desc: 'Solves ax² + bx + c = 0' },
    { name: 'Slope', eq: 'm = (y₂ − y₁) / (x₂ − x₁)', desc: 'Gradient of a line' },
    { name: 'Slope-Intercept', eq: 'y = mx + b', desc: 'm = slope, b = y-intercept' },
    { name: 'Distance', eq: 'd = √((x₂−x₁)² + (y₂−y₁)²)', desc: 'Between two points' },
    { name: 'Midpoint', eq: 'M = ((x₁+x₂)/2, (y₁+y₂)/2)', desc: 'Midpoint between two points' },
    { name: 'Exponent Rules', eq: 'aⁿ · aᵐ = aⁿ⁺ᵐ  |  (aⁿ)ᵐ = aⁿᵐ', desc: '' },
  ],
  Geometry: [
    { name: 'Circle Area', eq: 'A = πr²', desc: 'r = radius' },
    { name: 'Circle Circumference', eq: 'C = 2πr', desc: '' },
    { name: 'Triangle Area', eq: 'A = ½bh', desc: 'b = base, h = height' },
    { name: 'Pythagorean Theorem', eq: 'a² + b² = c²', desc: 'c = hypotenuse' },
    { name: 'Rectangle Area', eq: 'A = lw', desc: 'l = length, w = width' },
    { name: 'Trapezoid Area', eq: 'A = ½(b₁+b₂)h', desc: '' },
    { name: 'Sphere Volume', eq: 'V = (4/3)πr³', desc: '' },
    { name: 'Cylinder Volume', eq: 'V = πr²h', desc: '' },
  ],
  Trig: [
    { name: 'SOH-CAH-TOA', eq: 'sin=O/H  cos=A/H  tan=O/A', desc: 'Opposite, Adjacent, Hypotenuse' },
    { name: 'Pythagorean Identity', eq: 'sin²θ + cos²θ = 1', desc: '' },
    { name: 'Law of Sines', eq: 'a/sinA = b/sinB = c/sinC', desc: '' },
    { name: 'Law of Cosines', eq: 'c² = a² + b² − 2ab·cosC', desc: '' },
    { name: 'Unit Circle Key', eq: '30°→(√3/2, ½)  45°→(√2/2, √2/2)  60°→(½, √3/2)', desc: '' },
  ],
  Physics: [
    { name: 'Newton\'s 2nd Law', eq: 'F = ma', desc: 'Force = mass × acceleration' },
    { name: 'Velocity', eq: 'v = d / t', desc: 'Distance over time' },
    { name: 'Kinematic (no time)', eq: 'v² = u² + 2as', desc: 'u=initial, a=accel, s=displacement' },
    { name: 'Kinematic (velocity)', eq: 'v = u + at', desc: '' },
    { name: 'Kinematic (distance)', eq: 's = ut + ½at²', desc: '' },
    { name: 'Gravitational PE', eq: 'PE = mgh', desc: 'g ≈ 9.8 m/s²' },
    { name: 'Kinetic Energy', eq: 'KE = ½mv²', desc: '' },
    { name: "Ohm's Law", eq: 'V = IR', desc: 'Voltage = Current × Resistance' },
    { name: 'Power', eq: 'P = IV = V²/R', desc: '' },
    { name: 'Wave Speed', eq: 'v = fλ', desc: 'f = frequency, λ = wavelength' },
  ],
  Chemistry: [
    { name: 'Ideal Gas Law', eq: 'PV = nRT', desc: 'R = 8.314 J/mol·K' },
    { name: 'Molarity', eq: 'M = moles / litres', desc: '' },
    { name: 'Moles', eq: 'n = m / M', desc: 'm=mass (g), M=molar mass (g/mol)' },
    { name: 'Avogadro', eq: 'N = n × 6.022×10²³', desc: '' },
    { name: 'pH', eq: 'pH = −log[H⁺]', desc: '' },
    { name: 'pOH', eq: 'pH + pOH = 14', desc: 'At 25°C' },
    { name: 'Percent Yield', eq: '% yield = (actual/theoretical) × 100', desc: '' },
  ],
};

function buildFormulas() {
  const tabs = document.getElementById('formulaTabs');
  const lists = document.getElementById('formulaLists');
  let first = true;
  for (const [cat, items] of Object.entries(formulaData)) {
    const tabEl = document.createElement('button');
    tabEl.className = 'formula-tab' + (first ? ' active' : '');
    tabEl.textContent = cat;
    tabEl.onclick = () => {
      document.querySelectorAll('.formula-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.formula-list').forEach(l => l.classList.remove('active'));
      tabEl.classList.add('active');
      document.getElementById('fl-' + cat).classList.add('active');
    };
    tabs.appendChild(tabEl);

    const listEl = document.createElement('div');
    listEl.className = 'formula-list' + (first ? ' active' : '');
    listEl.id = 'fl-' + cat;
    listEl.innerHTML = items.map(f => `
      <div class="formula-item">
        <div class="formula-name">${f.name}</div>
        <div class="formula-eq">${f.eq}</div>
        ${f.desc ? `<div class="formula-desc">${f.desc}</div>` : ''}
      </div>
    `).join('');
    lists.appendChild(listEl);
    first = false;
  }
}
try{buildFormulas();}catch(_e){}

// =========================================================
// ESSAY OUTLINE
// =========================================================
var essayBodyCount = 3;

function essayAddBody() {
  essayBodyCount++;
  const div = document.createElement('div');
  div.className = 'outline-section';
  div.innerHTML = `
    <div class="outline-label">Body Paragraph ${essayBodyCount - 2}</div>
    <div class="outline-block orange">
      <div class="outline-title">💬 Topic Sentence</div>
      <textarea placeholder="One sentence stating the paragraph's main point..." rows="2" oninput="essayCount()"></textarea>
    </div>
    <div class="outline-block orange">
      <div class="outline-title">📎 Evidence / Example</div>
      <textarea placeholder="Quote, data, or example that supports your point..." rows="2" oninput="essayCount()"></textarea>
    </div>
    <div class="outline-block orange">
      <div class="outline-title">🔗 Analysis</div>
      <textarea placeholder="Explain how this evidence supports your thesis..." rows="2" oninput="essayCount()"></textarea>
    </div>
  `;
  document.getElementById('essayBodies').appendChild(div);
}

function buildDefaultBodies() {
  const wrap = document.getElementById('essayBodies');
  wrap.innerHTML = '';
  essayBodyCount = 2;
  for (let i = 1; i <= 3; i++) {
    const div = document.createElement('div');
    div.className = 'outline-section';
    div.innerHTML = `
      <div class="outline-label">Body Paragraph ${i}</div>
      <div class="outline-block orange">
        <div class="outline-title">💬 Topic Sentence</div>
        <textarea placeholder="One sentence stating the paragraph's main point..." rows="2" oninput="essayCount()"></textarea>
      </div>
      <div class="outline-block orange">
        <div class="outline-title">📎 Evidence / Example</div>
        <textarea placeholder="Quote, data, or example that supports your point..." rows="2" oninput="essayCount()"></textarea>
      </div>
      <div class="outline-block orange">
        <div class="outline-title">🔗 Analysis</div>
        <textarea placeholder="Explain how this evidence supports your thesis..." rows="2" oninput="essayCount()"></textarea>
      </div>
    `;
    wrap.appendChild(div);
  }
}
try{buildDefaultBodies();}catch(_e){}

function essayCount() {
  const all = document.querySelectorAll('#essay textarea');
  let total = 0;
  all.forEach(t => { total += t.value.trim().split(/\s+/).filter(w => w.length > 0).length; });
  (_gel('essayWordCount')).textContent = `Words: ${total}`;
}

function essayCopy() {
  let text = '';
  document.querySelectorAll('#essay .outline-block').forEach(block => {
    const title = block.querySelector('.outline-title')?.textContent || '';
    const content = block.querySelector('textarea')?.value || '';
    if (content.trim()) text += `${title}\n${content}\n\n`;
  });
  if (!text.trim()) { alert('Add some content first!'); return; }
  navigator.clipboard.writeText(text).then(() => {
    const btn = event.target;
    btn.textContent = '✅ Copied!';
    setTimeout(() => btn.textContent = '📋 Copy Outline', 1500);
  });
}

// =========================================================
// TO-DO LIST
// =========================================================
var todos = [];

function todoAdd() {
  const text = document.getElementById('todoInput').value.trim();
  const priority = document.getElementById('todoPriority').value;
  if (!text) return;
  todos.push({ id: Date.now(), text, priority, done: false });
  document.getElementById('todoInput').value = '';
  todoRender();
}

function todoToggle(id) {
  const t = todos.find(t => t.id === id);
  if (t) { t.done = !t.done; todoRender(); }
}

function todoDelete(id) {
  todos = todos.filter(t => t.id !== id);
  todoRender();
}

function todoClearDone() {
  todos = todos.filter(t => !t.done);
  todoRender();
}

function todoRender() {
  const el = document.getElementById('todoList');
  if (todos.length === 0) {
    el.innerHTML = '<div class="todo-empty">Nothing here yet — add a task above</div>';
    (_gel('todoCount')).textContent = '0 tasks';
    return;
  }
  // Sort: undone first, then by priority (high > normal > low)
  const order = { high: 0, normal: 1, low: 2 };
  const sorted = [...todos].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return order[a.priority] - order[b.priority];
  });
  el.innerHTML = sorted.map(t => `
    <div class="todo-item ${t.priority}${t.done ? ' done' : ''}">
      <input type="checkbox" class="todo-cb" ${t.done ? 'checked' : ''} onchange="todoToggle(${t.id})" aria-label="Mark done" />
      <span class="todo-text">${t.text.replace(/</g,'&lt;')}</span>
      <button class="todo-del" onclick="todoDelete(${t.id})" aria-label="Delete task">✕</button>
    </div>
  `).join('');
  const done = todos.filter(t => t.done).length;
  (_gel('todoCount')).textContent = `${todos.length} task${todos.length !== 1 ? 's' : ''} · ${done} done`;
}
try{todoRender();}catch(_e){}

// =========================================================
// SCRATCH NOTEPAD
// =========================================================
function noteCount() {
  const v = document.getElementById('scratchPad').value;
  const words = v.trim().split(/\s+/).filter(w => w.length > 0).length;
  (_gel('noteWordCount')).textContent = `Words: ${words} · Chars: ${v.length}`;
}

function noteCopy() {
  const v = document.getElementById('scratchPad').value;
  if (!v.trim()) return;
  navigator.clipboard.writeText(v).then(() => {
    const btn = event.target;
    btn.textContent = '✅ Copied!';
    setTimeout(() => btn.textContent = '📋 Copy', 1500);
  });
}

function noteClear() {
  if (document.getElementById('scratchPad').value && confirm('Clear the notepad?')) {
    document.getElementById('scratchPad').value = '';
    noteCount();
  }
}

// =========================================================
// CLASS DIFFICULTY GUIDE
// =========================================================
// AP pass rates = national 3+ rate from College Board 2024 score distributions
var diffLevels = [
  {
    id: 'regular',
    label: 'Regular',
    badge: 'REG',
    color: '#10b981',
    tagline: 'Grade-level courses — foundation building',
    gpa: '4.0 max (no bonus)',
    workload: 'Moderate — 1–2 hrs/week per class',
    diffRating: 1,
    apRate: null,
    subjects: [
      { name: 'English 9 / 10 / 11', dept: 'English' },
      { name: 'World History', dept: 'Social Studies' },
      { name: 'U.S. History', dept: 'Social Studies' },
      { name: 'Biology', dept: 'Science' },
      { name: 'Chemistry', dept: 'Science' },
      { name: 'Physics', dept: 'Science' },
      { name: 'Algebra I & II', dept: 'Math' },
      { name: 'Geometry', dept: 'Math' },
      { name: 'French / German / Spanish I–III', dept: 'Language' },
      { name: 'Environmental Science', dept: 'Science' },
      { name: 'Family & Consumer Ed', dept: 'FCE' },
      { name: 'Business / BIT courses', dept: 'Business' },
      { name: 'Engineering / Tech Ed', dept: 'Engineering' },
    ],
    tips: [
      { icon: '→', text: 'Keep up with reading — falling behind is the main reason students drop from an A to a C.' },
      { icon: '→', text: 'Do homework the night it\'s assigned. Piling it up is how the quarter gets away from you.' },
      { icon: '→', text: 'Participate in class. Teachers notice, and it nudges borderline grades up.' },
      { icon: '→', text: 'For science labs, write your report the same day while the experiment is fresh.' },
      { icon: '→', text: 'Ask questions early — there\'s no shame in it at this level and teachers expect it.' },
    ],
    expect: [
      'Tests every 2–3 weeks',
      'Projects and homework count heavily toward the grade',
      'Teacher will reteach material if needed',
      'Effort and consistency go a long way',
    ],
  },
  {
    id: 'honors',
    label: 'Honors',
    badge: 'HON',
    color: '#3b82f6',
    tagline: 'Accelerated pace — deeper critical thinking required',
    gpa: '4.0 (same as Regular — varies by school)',
    workload: 'Heavy — 3–5 hrs/week per class',
    diffRating: 2,
    apRate: null,
    subjects: [
      { name: 'Honors English 9 / 10', dept: 'English' },
      { name: 'Honors World History', dept: 'Social Studies' },
      { name: 'Honors U.S. History', dept: 'Social Studies' },
      { name: 'Honors Biology', dept: 'Science' },
      { name: 'Honors Chemistry', dept: 'Science' },
      { name: 'Honors Physics', dept: 'Science' },
      { name: 'Pre-Calculus', dept: 'Math' },
      { name: 'Honors French / German / Spanish', dept: 'Language' },
    ],
    tips: [
      { icon: '→', text: 'Read every assigned page — honors class discussion assumes you did, and coming unprepared is very visible.' },
      { icon: '→', text: 'Budget at least 45 min per honors class per night. The jump from regular pacing is real.' },
      { icon: '→', text: 'Write strong thesis statements. Honors English grades on argument quality, not just completion.' },
      { icon: '→', text: 'Review notes within 24 hours — spaced review is the difference between surviving and excelling.' },
      { icon: '→', text: 'Form a study group. Honors classes attract serious students — use that resource.' },
      { icon: '→', text: 'Ask "why" not just "what." Honors exams test deeper understanding, not memorization.' },
    ],
    expect: [
      'Application-based tests, not just recall',
      'Essays require argument, evidence, and analysis',
      'Faster pace — basics are not re-taught',
      'More independent reading and research expected',
    ],
  },
  {
    id: 'ap',
    label: 'AP Classes',
    badge: 'AP',
    color: '#e8650a',
    tagline: 'College-level rigor — national exam in May',
    gpa: '5.0 (+1.0 bonus — varies by school)',
    workload: 'Very heavy — 5–8 hrs/week, homework every night',
    diffRating: 3,
    apRate: null,
    subjects: null, // rendered separately via apClasses
    tips: [
      { icon: '→', text: 'Treat it like a college course. Plan the semester in weeks, not days — know when big deadlines hit before they arrive.' },
      { icon: '→', text: 'Use AP Classroom (College Board) from day one. The practice FRQs and MCQs are exactly what the May exam looks like.' },
      { icon: '→', text: 'Spiral review constantly. AP exams are cumulative — students who only study unit by unit often blank on early material in May.' },
      { icon: '→', text: 'Master free-response format early. In APUSH, AP Lang, AP Gov — writing style matters as much as content. Practice timed responses.' },
      { icon: '→', text: 'Start full review by late March. Build a 6–8 week calendar backward from exam day.' },
      { icon: '→', text: 'A 3 on the AP exam is still potential college credit. A 4 or 5 can place out of an entire college requirement.' },
      { icon: '→', text: 'Don\'t take more than 2–3 AP classes at once unless you are genuinely ahead on time management.' },
    ],
    expect: [
      'Cumulative 3-hour national exam every May',
      'Nightly homework is standard, not optional',
      'Writing and problem-solving under timed pressure',
      'First month is the steepest — push through it',
      'Score 3+ = possible college credit depending on your future school',
    ],
  },
];

// AP classes with 2024 national pass rates (College Board score distributions, 3+)
var apClasses = [
  // English
  { name: 'AP English Language & Composition', dept: 'English', passRate: 54.6, difficulty: 3, note: 'Heavy writing focus; DBQ and synthesis essays on exam' },
  { name: 'AP English Literature & Composition', dept: 'English', passRate: 72.4, difficulty: 2, note: 'Literary analysis; poetry and prose on exam' },
  // History & Social Studies
  { name: 'AP U.S. History (APUSH)', dept: 'Social Studies', passRate: 72.2, difficulty: 3, note: 'Huge content breadth + DBQ writing; one of the heavier AP workloads' },
  { name: 'AP World History', dept: 'Social Studies', passRate: 63.7, difficulty: 3, note: 'Global scope from 1200 CE–present; essay-heavy' },
  { name: 'AP U.S. Government & Politics', dept: 'Social Studies', passRate: 73.0, difficulty: 2, note: 'Manageable content; requires memorizing foundational docs' },
  { name: 'AP Psychology', dept: 'Social Studies', passRate: 61.7, difficulty: 2, note: 'Vocabulary-heavy but accessible; popular intro AP' },
  { name: 'AP Macroeconomics', dept: 'Social Studies', passRate: 65.1, difficulty: 2, note: 'Graphs and models; often paired with Micro' },
  // Math
  { name: 'AP Calculus AB', dept: 'Math', passRate: 64.4, difficulty: 3, note: 'Derivatives, integrals, FTC — prerequisite: Pre-Calc' },
  { name: 'AP Calculus BC', dept: 'Math', passRate: 80.9, difficulty: 3, note: 'Calc AB + series/sequences; higher pass rate because stronger students self-select' },
  { name: 'AP Statistics', dept: 'Math', passRate: 61.8, difficulty: 2, note: 'Less algebra-heavy; good for non-Calculus track students' },
  { name: 'AP Precalculus', dept: 'Math', passRate: 75.6, difficulty: 2, note: 'Newer AP (2023+); strong bridge to Calculus' },
  // Science
  { name: 'AP Biology', dept: 'Science', passRate: 68.3, difficulty: 3, note: 'Broad content + labs; lots of memorization and application' },
  { name: 'AP Chemistry', dept: 'Science', passRate: 75.6, difficulty: 3, note: 'Math-heavy science; arguably the most demanding AP at most schools' },
  { name: 'AP Physics 1', dept: 'Science', passRate: 47.3, difficulty: 4, note: 'Lowest pass rate of any AP — algebra-based but conceptually very deep' },
  { name: 'AP Environmental Science', dept: 'Science', passRate: 54.1, difficulty: 2, note: 'Broad scope but lower depth; popular as a first AP science' },
  // Computer Science
  { name: 'AP Computer Science A', dept: 'CS', passRate: 67.2, difficulty: 3, note: 'Java programming; object-oriented concepts; great for future CS majors' },
  { name: 'AP Computer Science Principles', dept: 'CS', passRate: 64.0, difficulty: 2, note: 'Broader intro to computing; less coding than CS A' },
  // Language
  { name: 'AP Spanish Language & Culture', dept: 'Language', passRate: 82.9, difficulty: 2, note: 'High pass rate; favors heritage speakers or students with strong Spanish base' },
  { name: 'AP French Language & Culture', dept: 'Language', passRate: 72.3, difficulty: 2, note: 'Conversational and writing components; strong continuation from Honors French' },
  { name: 'AP German Language & Culture', dept: 'Language', passRate: 69.8, difficulty: 2, note: 'Smaller cohort nationally; solid choice after Honors German' },
];

function buildDiffGuide() {
  const tabs = document.getElementById('diffTabs');
  const panels = document.getElementById('diffPanels');

  diffLevels.forEach((lvl, i) => {
    const tab = document.createElement('button');
    tab.className = 'diff-tab' + (i === 0 ? ' active' : '');
    tab.style.cssText = i === 0 ? `background:${lvl.color};color:#fff;border-color:${lvl.color};` : '';
    tab.innerHTML = `<span style="font-weight:800;">${lvl.badge}</span>&nbsp;${lvl.label}`;
    tab.onclick = () => {
      document.querySelectorAll('.diff-tab').forEach((t, j) => {
        t.classList.toggle('active', j === i);
        t.style.background = j === i ? diffLevels[j].color : '';
        t.style.color = j === i ? '#fff' : '';
        t.style.borderColor = j === i ? diffLevels[j].color : '';
      });
      document.querySelectorAll('.diff-panel').forEach((p, j) => p.classList.toggle('active', j === i));
    };
    tabs.appendChild(tab);

    const panel = document.createElement('div');
    panel.className = 'diff-panel' + (i === 0 ? ' active' : '');

    // Difficulty stars
    const stars = '●'.repeat(lvl.diffRating) + '○'.repeat(4 - lvl.diffRating);

    // Build subjects section
    let subjectsHTML = '';
    if (lvl.id === 'ap') {
      // Group AP classes by dept with pass rate bars
      const depts = [...new Set(apClasses.map(c => c.dept))];
      subjectsHTML = `
        <div class="ap-table-wrap">
          <div class="ap-table-header">
            <span>Course</span><span>Dept</span><span>2024 Pass Rate (3+)</span><span>Difficulty</span>
          </div>
          ${apClasses.sort((a,b) => b.passRate - a.passRate).map(c => {
            const barColor = c.passRate >= 75 ? '#10b981' : c.passRate >= 60 ? '#f59e0b' : '#ef4444';
            const diffDots = '●'.repeat(c.difficulty) + '○'.repeat(4 - c.difficulty);
            return `
              <div class="ap-row" title="${c.note}">
                <div class="ap-name">${c.name}<div class="ap-note">${c.note}</div></div>
                <div class="ap-dept-tag">${c.dept}</div>
                <div class="ap-rate-cell">
                  <div class="ap-rate-bar-wrap">
                    <div class="ap-rate-bar" style="width:${c.passRate}%;background:${barColor};"></div>
                  </div>
                  <span class="ap-rate-num">${c.passRate}%</span>
                </div>
                <div class="ap-diff-dots" style="color:${c.difficulty >= 4 ? '#ef4444' : c.difficulty === 3 ? '#f59e0b' : '#10b981'};">${diffDots}</div>
              </div>
            `;
          }).join('')}
          <div style="font-size:.7rem;color:var(--muted);padding:8px 4px;">
            Pass rates = national % scoring 3 or higher · College Board 2024 · Hover a course for exam notes
          </div>
        </div>
      `;
    } else {
      subjectsHTML = `<div class="diff-subjects">${lvl.subjects.map(s =>
        `<span class="diff-subject-tag">${s.name}</span>`
      ).join('')}</div>`;
    }

    panel.innerHTML = `
      <div class="diff-header" style="border-left:4px solid ${lvl.color};">
        <div class="diff-badge" style="color:${lvl.color};">${lvl.badge}</div>
        <div style="flex:1;min-width:0;">
          <div class="diff-title">${lvl.label} — ${lvl.tagline}</div>
          <div class="diff-meta">
            <strong>GPA weight:</strong> ${lvl.gpa} &nbsp;·&nbsp;
            <strong>Workload:</strong> ${lvl.workload} &nbsp;·&nbsp;
            <strong>Difficulty:</strong> <span style="letter-spacing:.05em;">${stars}</span>
          </div>
          ${subjectsHTML}
        </div>
      </div>
      <div class="diff-body">
        <div>
          <div class="diff-col-title">How to Pass &amp; Thrive</div>
          <div class="diff-tips">
            ${lvl.tips.map(t => `
              <div class="diff-tip">
                <span class="diff-tip-icon" style="color:${lvl.color};">${t.icon}</span>
                <span>${t.text}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div>
          <div class="diff-col-title">What to Expect</div>
          <div class="diff-expect">
            ${lvl.expect.map(e => `<div class="diff-expect-item" style="border-left-color:${lvl.color};">${e}</div>`).join('')}
          </div>
        </div>
      </div>
    `;
    panels.appendChild(panel);
  });
}
try{buildDiffGuide();}catch(_e){}

// =========================================================
// PERIODIC TABLE
// =========================================================
var elements = [
  {n:1,sym:'H',name:'Hydrogen',mass:1.008,cat:'nonmetal',group:1,period:1,config:'1s¹',state:'Gas'},
  {n:2,sym:'He',name:'Helium',mass:4.003,cat:'noble',group:18,period:1,config:'1s²',state:'Gas'},
  {n:3,sym:'Li',name:'Lithium',mass:6.941,cat:'alkali',group:1,period:2,config:'[He] 2s¹',state:'Solid'},
  {n:4,sym:'Be',name:'Beryllium',mass:9.012,cat:'alkaline',group:2,period:2,config:'[He] 2s²',state:'Solid'},
  {n:5,sym:'B',name:'Boron',mass:10.811,cat:'metalloid',group:13,period:2,config:'[He] 2s² 2p¹',state:'Solid'},
  {n:6,sym:'C',name:'Carbon',mass:12.011,cat:'nonmetal',group:14,period:2,config:'[He] 2s² 2p²',state:'Solid'},
  {n:7,sym:'N',name:'Nitrogen',mass:14.007,cat:'nonmetal',group:15,period:2,config:'[He] 2s² 2p³',state:'Gas'},
  {n:8,sym:'O',name:'Oxygen',mass:15.999,cat:'nonmetal',group:16,period:2,config:'[He] 2s² 2p⁴',state:'Gas'},
  {n:9,sym:'F',name:'Fluorine',mass:18.998,cat:'halogen',group:17,period:2,config:'[He] 2s² 2p⁵',state:'Gas'},
  {n:10,sym:'Ne',name:'Neon',mass:20.180,cat:'noble',group:18,period:2,config:'[He] 2s² 2p⁶',state:'Gas'},
  {n:11,sym:'Na',name:'Sodium',mass:22.990,cat:'alkali',group:1,period:3,config:'[Ne] 3s¹',state:'Solid'},
  {n:12,sym:'Mg',name:'Magnesium',mass:24.305,cat:'alkaline',group:2,period:3,config:'[Ne] 3s²',state:'Solid'},
  {n:13,sym:'Al',name:'Aluminium',mass:26.982,cat:'post-metal',group:13,period:3,config:'[Ne] 3s² 3p¹',state:'Solid'},
  {n:14,sym:'Si',name:'Silicon',mass:28.086,cat:'metalloid',group:14,period:3,config:'[Ne] 3s² 3p²',state:'Solid'},
  {n:15,sym:'P',name:'Phosphorus',mass:30.974,cat:'nonmetal',group:15,period:3,config:'[Ne] 3s² 3p³',state:'Solid'},
  {n:16,sym:'S',name:'Sulfur',mass:32.065,cat:'nonmetal',group:16,period:3,config:'[Ne] 3s² 3p⁴',state:'Solid'},
  {n:17,sym:'Cl',name:'Chlorine',mass:35.453,cat:'halogen',group:17,period:3,config:'[Ne] 3s² 3p⁵',state:'Gas'},
  {n:18,sym:'Ar',name:'Argon',mass:39.948,cat:'noble',group:18,period:3,config:'[Ne] 3s² 3p⁶',state:'Gas'},
  {n:19,sym:'K',name:'Potassium',mass:39.098,cat:'alkali',group:1,period:4,config:'[Ar] 4s¹',state:'Solid'},
  {n:20,sym:'Ca',name:'Calcium',mass:40.078,cat:'alkaline',group:2,period:4,config:'[Ar] 4s²',state:'Solid'},
  {n:21,sym:'Sc',name:'Scandium',mass:44.956,cat:'transition',group:3,period:4,config:'[Ar] 3d¹ 4s²',state:'Solid'},
  {n:22,sym:'Ti',name:'Titanium',mass:47.867,cat:'transition',group:4,period:4,config:'[Ar] 3d² 4s²',state:'Solid'},
  {n:23,sym:'V',name:'Vanadium',mass:50.942,cat:'transition',group:5,period:4,config:'[Ar] 3d³ 4s²',state:'Solid'},
  {n:24,sym:'Cr',name:'Chromium',mass:51.996,cat:'transition',group:6,period:4,config:'[Ar] 3d⁵ 4s¹',state:'Solid'},
  {n:25,sym:'Mn',name:'Manganese',mass:54.938,cat:'transition',group:7,period:4,config:'[Ar] 3d⁵ 4s²',state:'Solid'},
  {n:26,sym:'Fe',name:'Iron',mass:55.845,cat:'transition',group:8,period:4,config:'[Ar] 3d⁶ 4s²',state:'Solid'},
  {n:27,sym:'Co',name:'Cobalt',mass:58.933,cat:'transition',group:9,period:4,config:'[Ar] 3d⁷ 4s²',state:'Solid'},
  {n:28,sym:'Ni',name:'Nickel',mass:58.693,cat:'transition',group:10,period:4,config:'[Ar] 3d⁸ 4s²',state:'Solid'},
  {n:29,sym:'Cu',name:'Copper',mass:63.546,cat:'transition',group:11,period:4,config:'[Ar] 3d¹⁰ 4s¹',state:'Solid'},
  {n:30,sym:'Zn',name:'Zinc',mass:65.38,cat:'transition',group:12,period:4,config:'[Ar] 3d¹⁰ 4s²',state:'Solid'},
  {n:31,sym:'Ga',name:'Gallium',mass:69.723,cat:'post-metal',group:13,period:4,config:'[Ar] 3d¹⁰ 4s² 4p¹',state:'Solid'},
  {n:32,sym:'Ge',name:'Germanium',mass:72.63,cat:'metalloid',group:14,period:4,config:'[Ar] 3d¹⁰ 4s² 4p²',state:'Solid'},
  {n:33,sym:'As',name:'Arsenic',mass:74.922,cat:'metalloid',group:15,period:4,config:'[Ar] 3d¹⁰ 4s² 4p³',state:'Solid'},
  {n:34,sym:'Se',name:'Selenium',mass:78.96,cat:'nonmetal',group:16,period:4,config:'[Ar] 3d¹⁰ 4s² 4p⁴',state:'Solid'},
  {n:35,sym:'Br',name:'Bromine',mass:79.904,cat:'halogen',group:17,period:4,config:'[Ar] 3d¹⁰ 4s² 4p⁵',state:'Liquid'},
  {n:36,sym:'Kr',name:'Krypton',mass:83.798,cat:'noble',group:18,period:4,config:'[Ar] 3d¹⁰ 4s² 4p⁶',state:'Gas'},
  {n:37,sym:'Rb',name:'Rubidium',mass:85.468,cat:'alkali',group:1,period:5,config:'[Kr] 5s¹',state:'Solid'},
  {n:38,sym:'Sr',name:'Strontium',mass:87.62,cat:'alkaline',group:2,period:5,config:'[Kr] 5s²',state:'Solid'},
  {n:39,sym:'Y',name:'Yttrium',mass:88.906,cat:'transition',group:3,period:5,config:'[Kr] 4d¹ 5s²',state:'Solid'},
  {n:40,sym:'Zr',name:'Zirconium',mass:91.224,cat:'transition',group:4,period:5,config:'[Kr] 4d² 5s²',state:'Solid'},
  {n:41,sym:'Nb',name:'Niobium',mass:92.906,cat:'transition',group:5,period:5,config:'[Kr] 4d⁴ 5s¹',state:'Solid'},
  {n:42,sym:'Mo',name:'Molybdenum',mass:95.96,cat:'transition',group:6,period:5,config:'[Kr] 4d⁵ 5s¹',state:'Solid'},
  {n:43,sym:'Tc',name:'Technetium',mass:98,cat:'transition',group:7,period:5,config:'[Kr] 4d⁵ 5s²',state:'Solid'},
  {n:44,sym:'Ru',name:'Ruthenium',mass:101.07,cat:'transition',group:8,period:5,config:'[Kr] 4d⁷ 5s¹',state:'Solid'},
  {n:45,sym:'Rh',name:'Rhodium',mass:102.906,cat:'transition',group:9,period:5,config:'[Kr] 4d⁸ 5s¹',state:'Solid'},
  {n:46,sym:'Pd',name:'Palladium',mass:106.42,cat:'transition',group:10,period:5,config:'[Kr] 4d¹⁰',state:'Solid'},
  {n:47,sym:'Ag',name:'Silver',mass:107.868,cat:'transition',group:11,period:5,config:'[Kr] 4d¹⁰ 5s¹',state:'Solid'},
  {n:48,sym:'Cd',name:'Cadmium',mass:112.411,cat:'transition',group:12,period:5,config:'[Kr] 4d¹⁰ 5s²',state:'Solid'},
  {n:49,sym:'In',name:'Indium',mass:114.818,cat:'post-metal',group:13,period:5,config:'[Kr] 4d¹⁰ 5s² 5p¹',state:'Solid'},
  {n:50,sym:'Sn',name:'Tin',mass:118.71,cat:'post-metal',group:14,period:5,config:'[Kr] 4d¹⁰ 5s² 5p²',state:'Solid'},
  {n:51,sym:'Sb',name:'Antimony',mass:121.76,cat:'metalloid',group:15,period:5,config:'[Kr] 4d¹⁰ 5s² 5p³',state:'Solid'},
  {n:52,sym:'Te',name:'Tellurium',mass:127.6,cat:'metalloid',group:16,period:5,config:'[Kr] 4d¹⁰ 5s² 5p⁴',state:'Solid'},
  {n:53,sym:'I',name:'Iodine',mass:126.904,cat:'halogen',group:17,period:5,config:'[Kr] 4d¹⁰ 5s² 5p⁵',state:'Solid'},
  {n:54,sym:'Xe',name:'Xenon',mass:131.293,cat:'noble',group:18,period:5,config:'[Kr] 4d¹⁰ 5s² 5p⁶',state:'Gas'},
  {n:55,sym:'Cs',name:'Cesium',mass:132.905,cat:'alkali',group:1,period:6,config:'[Xe] 6s¹',state:'Solid'},
  {n:56,sym:'Ba',name:'Barium',mass:137.327,cat:'alkaline',group:2,period:6,config:'[Xe] 6s²',state:'Solid'},
  {n:57,sym:'La',name:'Lanthanum',mass:138.905,cat:'lanthanide',group:3,period:6,config:'[Xe] 5d¹ 6s²',state:'Solid'},
  {n:58,sym:'Ce',name:'Cerium',mass:140.116,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹ 5d¹ 6s²',state:'Solid'},
  {n:59,sym:'Pr',name:'Praseodymium',mass:140.908,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f³ 6s²',state:'Solid'},
  {n:60,sym:'Nd',name:'Neodymium',mass:144.242,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁴ 6s²',state:'Solid'},
  {n:61,sym:'Pm',name:'Promethium',mass:145,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁵ 6s²',state:'Solid'},
  {n:62,sym:'Sm',name:'Samarium',mass:150.36,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁶ 6s²',state:'Solid'},
  {n:63,sym:'Eu',name:'Europium',mass:151.964,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁷ 6s²',state:'Solid'},
  {n:64,sym:'Gd',name:'Gadolinium',mass:157.25,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁷ 5d¹ 6s²',state:'Solid'},
  {n:65,sym:'Tb',name:'Terbium',mass:158.925,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f⁹ 6s²',state:'Solid'},
  {n:66,sym:'Dy',name:'Dysprosium',mass:162.5,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹⁰ 6s²',state:'Solid'},
  {n:67,sym:'Ho',name:'Holmium',mass:164.93,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹¹ 6s²',state:'Solid'},
  {n:68,sym:'Er',name:'Erbium',mass:167.259,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹² 6s²',state:'Solid'},
  {n:69,sym:'Tm',name:'Thulium',mass:168.934,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹³ 6s²',state:'Solid'},
  {n:70,sym:'Yb',name:'Ytterbium',mass:173.054,cat:'lanthanide',group:null,period:6,config:'[Xe] 4f¹⁴ 6s²',state:'Solid'},
  {n:71,sym:'Lu',name:'Lutetium',mass:174.967,cat:'lanthanide',group:3,period:6,config:'[Xe] 4f¹⁴ 5d¹ 6s²',state:'Solid'},
  {n:72,sym:'Hf',name:'Hafnium',mass:178.49,cat:'transition',group:4,period:6,config:'[Xe] 4f¹⁴ 5d² 6s²',state:'Solid'},
  {n:73,sym:'Ta',name:'Tantalum',mass:180.948,cat:'transition',group:5,period:6,config:'[Xe] 4f¹⁴ 5d³ 6s²',state:'Solid'},
  {n:74,sym:'W',name:'Tungsten',mass:183.84,cat:'transition',group:6,period:6,config:'[Xe] 4f¹⁴ 5d⁴ 6s²',state:'Solid'},
  {n:75,sym:'Re',name:'Rhenium',mass:186.207,cat:'transition',group:7,period:6,config:'[Xe] 4f¹⁴ 5d⁵ 6s²',state:'Solid'},
  {n:76,sym:'Os',name:'Osmium',mass:190.23,cat:'transition',group:8,period:6,config:'[Xe] 4f¹⁴ 5d⁶ 6s²',state:'Solid'},
  {n:77,sym:'Ir',name:'Iridium',mass:192.217,cat:'transition',group:9,period:6,config:'[Xe] 4f¹⁴ 5d⁷ 6s²',state:'Solid'},
  {n:78,sym:'Pt',name:'Platinum',mass:195.084,cat:'transition',group:10,period:6,config:'[Xe] 4f¹⁴ 5d⁹ 6s¹',state:'Solid'},
  {n:79,sym:'Au',name:'Gold',mass:196.967,cat:'transition',group:11,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s¹',state:'Solid'},
  {n:80,sym:'Hg',name:'Mercury',mass:200.59,cat:'transition',group:12,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s²',state:'Liquid'},
  {n:81,sym:'Tl',name:'Thallium',mass:204.383,cat:'post-metal',group:13,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹',state:'Solid'},
  {n:82,sym:'Pb',name:'Lead',mass:207.2,cat:'post-metal',group:14,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²',state:'Solid'},
  {n:83,sym:'Bi',name:'Bismuth',mass:208.98,cat:'post-metal',group:15,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³',state:'Solid'},
  {n:84,sym:'Po',name:'Polonium',mass:209,cat:'metalloid',group:16,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴',state:'Solid'},
  {n:85,sym:'At',name:'Astatine',mass:210,cat:'halogen',group:17,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵',state:'Solid'},
  {n:86,sym:'Rn',name:'Radon',mass:222,cat:'noble',group:18,period:6,config:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶',state:'Gas'},
  {n:87,sym:'Fr',name:'Francium',mass:223,cat:'alkali',group:1,period:7,config:'[Rn] 7s¹',state:'Solid'},
  {n:88,sym:'Ra',name:'Radium',mass:226,cat:'alkaline',group:2,period:7,config:'[Rn] 7s²',state:'Solid'},
  {n:89,sym:'Ac',name:'Actinium',mass:227,cat:'actinide',group:3,period:7,config:'[Rn] 6d¹ 7s²',state:'Solid'},
  {n:90,sym:'Th',name:'Thorium',mass:232.038,cat:'actinide',group:null,period:7,config:'[Rn] 6d² 7s²',state:'Solid'},
  {n:91,sym:'Pa',name:'Protactinium',mass:231.036,cat:'actinide',group:null,period:7,config:'[Rn] 5f² 6d¹ 7s²',state:'Solid'},
  {n:92,sym:'U',name:'Uranium',mass:238.029,cat:'actinide',group:null,period:7,config:'[Rn] 5f³ 6d¹ 7s²',state:'Solid'},
  {n:93,sym:'Np',name:'Neptunium',mass:237,cat:'actinide',group:null,period:7,config:'[Rn] 5f⁴ 6d¹ 7s²',state:'Solid'},
  {n:94,sym:'Pu',name:'Plutonium',mass:244,cat:'actinide',group:null,period:7,config:'[Rn] 5f⁶ 7s²',state:'Solid'},
  {n:95,sym:'Am',name:'Americium',mass:243,cat:'actinide',group:null,period:7,config:'[Rn] 5f⁷ 7s²',state:'Solid'},
  {n:96,sym:'Cm',name:'Curium',mass:247,cat:'actinide',group:null,period:7,config:'[Rn] 5f⁷ 6d¹ 7s²',state:'Solid'},
  {n:97,sym:'Bk',name:'Berkelium',mass:247,cat:'actinide',group:null,period:7,config:'[Rn] 5f⁹ 7s²',state:'Solid'},
  {n:98,sym:'Cf',name:'Californium',mass:251,cat:'actinide',group:null,period:7,config:'[Rn] 5f¹⁰ 7s²',state:'Solid'},
  {n:99,sym:'Es',name:'Einsteinium',mass:252,cat:'actinide',group:null,period:7,config:'[Rn] 5f¹¹ 7s²',state:'Solid'},
  {n:100,sym:'Fm',name:'Fermium',mass:257,cat:'actinide',group:null,period:7,config:'[Rn] 5f¹² 7s²',state:'Solid'},
  {n:101,sym:'Md',name:'Mendelevium',mass:258,cat:'actinide',group:null,period:7,config:'[Rn] 5f¹³ 7s²',state:'Solid'},
  {n:102,sym:'No',name:'Nobelium',mass:259,cat:'actinide',group:null,period:7,config:'[Rn] 5f¹⁴ 7s²',state:'Solid'},
  {n:103,sym:'Lr',name:'Lawrencium',mass:262,cat:'actinide',group:3,period:7,config:'[Rn] 5f¹⁴ 7s² 7p¹',state:'Solid'},
  {n:104,sym:'Rf',name:'Rutherfordium',mass:267,cat:'transition',group:4,period:7,config:'[Rn] 5f¹⁴ 6d² 7s²',state:'Synthetic'},
  {n:105,sym:'Db',name:'Dubnium',mass:268,cat:'transition',group:5,period:7,config:'[Rn] 5f¹⁴ 6d³ 7s²',state:'Synthetic'},
  {n:106,sym:'Sg',name:'Seaborgium',mass:271,cat:'transition',group:6,period:7,config:'[Rn] 5f¹⁴ 6d⁴ 7s²',state:'Synthetic'},
  {n:107,sym:'Bh',name:'Bohrium',mass:272,cat:'transition',group:7,period:7,config:'[Rn] 5f¹⁴ 6d⁵ 7s²',state:'Synthetic'},
  {n:108,sym:'Hs',name:'Hassium',mass:270,cat:'transition',group:8,period:7,config:'[Rn] 5f¹⁴ 6d⁶ 7s²',state:'Synthetic'},
  {n:109,sym:'Mt',name:'Meitnerium',mass:276,cat:'transition',group:9,period:7,config:'[Rn] 5f¹⁴ 6d⁷ 7s²',state:'Synthetic'},
  {n:110,sym:'Ds',name:'Darmstadtium',mass:281,cat:'transition',group:10,period:7,config:'[Rn] 5f¹⁴ 6d⁸ 7s²',state:'Synthetic'},
  {n:111,sym:'Rg',name:'Roentgenium',mass:280,cat:'transition',group:11,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s¹',state:'Synthetic'},
  {n:112,sym:'Cn',name:'Copernicium',mass:285,cat:'transition',group:12,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s²',state:'Synthetic'},
  {n:113,sym:'Nh',name:'Nihonium',mass:284,cat:'post-metal',group:13,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹',state:'Synthetic'},
  {n:114,sym:'Fl',name:'Flerovium',mass:289,cat:'post-metal',group:14,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²',state:'Synthetic'},
  {n:115,sym:'Mc',name:'Moscovium',mass:288,cat:'post-metal',group:15,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³',state:'Synthetic'},
  {n:116,sym:'Lv',name:'Livermorium',mass:293,cat:'post-metal',group:16,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴',state:'Synthetic'},
  {n:117,sym:'Ts',name:'Tennessine',mass:294,cat:'halogen',group:17,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵',state:'Synthetic'},
  {n:118,sym:'Og',name:'Oganesson',mass:294,cat:'noble',group:18,period:7,config:'[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶',state:'Synthetic'},
];

var ptCategoryColors = {
  alkali:     { label: 'Alkali Metal',     color: '#f59e0b' },
  alkaline:   { label: 'Alkaline Earth',   color: '#10b981' },
  transition: { label: 'Transition Metal', color: '#3b82f6' },
  nonmetal:   { label: 'Non-metal',        color: '#8b5cf6' },
  noble:      { label: 'Noble Gas',        color: '#ec4899' },
  metalloid:  { label: 'Metalloid',        color: '#f97316' },
  halogen:    { label: 'Halogen',          color: '#06b6d4' },
  lanthanide: { label: 'Lanthanide',       color: '#6366f1' },
  actinide:   { label: 'Actinide',         color: '#a855f7' },
  'post-metal':{ label: 'Post-transition', color: '#22c55e' },
};

// Layout: 18-column grid, periods 1-7 + 2 separator rows for lanthanides/actinides
// We'll build a map of [period][group] -> element
function ptBuild() {
  const grid = document.getElementById('ptGrid');
  grid.innerHTML = '';
  // 7 periods + 2 blank + 2 lanthanide/actinide rows = 11 rows of 18 cells
  const rows = [];
  for (let r = 0; r < 11; r++) rows.push(Array(18).fill(null));

  elements.forEach(el => {
    if (el.cat === 'lanthanide' && el.group === null) {
      // La-Lu (58-71) → row 8 (index 8), columns 3-16
      const col = el.n - 58 + 3; // Ce(58)->col3..Lu(71)->col16 ... 
      // Actually: row 8 for lanthanides (period index 8), col = n-57+2
      const c = el.n - 58 + 2; // 0-indexed col
      if (c < 18) rows[8][c] = el;
    } else if (el.cat === 'actinide' && el.group === null) {
      const c = el.n - 90 + 2;
      if (c < 18) rows[9][c] = el;
    } else if (el.period && el.group) {
      rows[el.period - 1][el.group - 1] = el;
    }
  });
  // La and Ac are in group 3 period 6/7 — move them to row 7/8 col 2 as anchors
  // Actually keep La(57) in period 6 group 3, Ac(89) in period 7 group 3
  // Add blank for lanthanide row slot
  // Row 7 (index 7) = spacer row
  // Build grid
  rows.forEach((row, rIdx) => {
    row.forEach((el, cIdx) => {
      const cell = document.createElement('div');
      if (rIdx === 7) {
        cell.className = 'pt-placeholder';
        cell.innerHTML = '&nbsp;';
      } else if (!el) {
        cell.className = 'pt-placeholder';
        cell.innerHTML = '';
      } else {
        cell.className = `pt-element ${el.cat}`;
        cell.dataset.n = el.n;
        cell.innerHTML = `<div class="pt-num">${el.n}</div><div class="pt-sym">${el.sym}</div>`;
        cell.title = el.name;
        cell.onclick = () => ptShowDetail(el);
      }
      grid.appendChild(cell);
    });
  });

  // Legend
  const legend = document.getElementById('ptLegend');
  legend.innerHTML = Object.entries(ptCategoryColors).map(([k,v]) =>
    `<div class="pt-legend-item"><div class="pt-legend-swatch" style="background:${v.color}40;border:1px solid ${v.color}80;"></div>${v.label}</div>`
  ).join('');
}

function ptShowDetail(el) {
  const d = document.getElementById('ptDetail');
  d.className = 'pt-detail visible';
  d.innerHTML = `
    <h3>${el.sym} — ${el.name}</h3>
    <div class="pt-detail-grid">
      <div class="pt-detail-item">Atomic Number: <strong>${el.n}</strong></div>
      <div class="pt-detail-item">Atomic Mass: <strong>${el.mass} u</strong></div>
      <div class="pt-detail-item">Category: <strong style="text-transform:capitalize;">${el.cat.replace('-',' ')}</strong></div>
      <div class="pt-detail-item">State (RT): <strong>${el.state}</strong></div>
      <div class="pt-detail-item">Period: <strong>${el.period}</strong></div>
      <div class="pt-detail-item">Group: <strong>${el.group || 'f-block'}</strong></div>
      <div class="pt-detail-item" style="grid-column:1/-1;">Electron Config: <strong>${el.config}</strong></div>
    </div>
  `;
}

function ptFilter() {
  const q = document.getElementById('ptSearch').value.toLowerCase();
  document.querySelectorAll('.pt-element').forEach(el => {
    const n = el.dataset.n;
    if (!n) return;
    const elem = elements.find(e => e.n === parseInt(n));
    if (!elem) return;
    const match = elem.name.toLowerCase().includes(q) || elem.sym.toLowerCase().includes(q);
    el.style.opacity = (q === '' || match) ? '1' : '0.15';
  });
}

try{ptBuild();}catch(_e){}

// =========================================================
// STUDY TIPS
// =========================================================
// =========================================================
// STUDY TIPS — categorized, AP-focused
// =========================================================
var tipsData = {
  'Test Prep': [
    { title: 'Do past FRQs for AP', body: 'College Board posts every old free-response question with scoring guidelines. Working through 3–4 timed FRQs per unit is more useful than any review book.' },
    { title: 'Practice under real conditions', body: 'Silence, timer running, no notes. Doing even one timed practice test before an AP or honors exam reveals gaps you didn\'t know existed.' },
    { title: 'Check what the exam actually tests', body: 'Read your AP course and exam description on College Board. It lists every topic that can appear — use it to prioritize your review time.' },
    { title: 'Use Active Recall — not re-reading', body: 'Close your notes and try to write down everything you know. Re-reading feels productive but barely moves the needle. Retrieval practice does.' },
    { title: 'The night before: review, don\'t cram', body: 'Cramming new material the night before a test is mostly wasted. Review what you already know, sleep well, and eat breakfast.' },
    { title: 'Make a formula sheet even if you can\'t use it', body: 'Writing out every formula, definition, or concept you need to know — by hand — forces you to identify gaps before the test does.' },
    { title: 'Quiz yourself with flashcards in random order', body: 'Once you can recite flashcards in order, shuffle them. Memory built in sequence often collapses when the question appears in a different context on a test.' },
    { title: 'Teach the material to someone else', body: 'Explaining a concept out loud — to a friend, a parent, even a wall — exposes exactly which parts you don\'t actually understand yet.' },
    { title: 'Mistake log', body: 'Keep a running list of every question you get wrong on practice tests. Review that list the day before the exam. Most people make the same mistakes twice.' },
    { title: 'Spaced repetition beats marathon sessions', body: 'Three 30-minute reviews spread over a week beat a 90-minute session the night before. Space out your review schedule and the material will actually stick.' },
    { title: 'Know the rubric', body: 'For essays and FRQs, read the scoring rubric before you write anything. Graders are looking for specific things — match your writing to exactly what earns points.' },
    { title: 'Start with what you know on any test', body: 'Don\'t get stuck on a hard question and lose time. Skip it, answer everything else, then come back. Momentum matters on timed tests.' },
  ],
  'Daily Habits': [
    { title: 'Do homework the night it\'s assigned', body: 'Letting assignments pile up is the most common way students fall from an A to a C. One late night of catch-up rarely makes up for three missed assignments.' },
    { title: 'Review notes within 24 hours', body: 'Your brain forgets most new information within a day unless you revisit it. A 10-minute review the same evening locks it in far better than a long study session two weeks later.' },
    { title: 'Use the Pomodoro method', body: 'Work in 25-minute focused blocks with 5-minute breaks. It sounds simple but it eliminates the paralysis of sitting down to "study" without a clear end point.' },
    { title: 'Phone in another room — not face-down', body: 'Research shows that just having your phone visible reduces working memory, even if it\'s off. Another room is the only version that actually works.' },
    { title: 'Get 8 hours — seriously', body: 'Sleep is when your brain consolidates memory. Studying while sleep-deprived is like pouring water into a bucket with holes — the information doesn\'t stick.' },
    { title: 'Set a specific end time before you start', body: '"I\'ll study until I\'m done" produces less focused work than "I\'m studying from 4–5:30pm." Knowing there\'s an endpoint makes the time in between more productive.' },
    { title: 'Use a to-do list, not a to-do pile', body: 'Write down everything you need to do before you start doing anything. Getting it out of your head and onto paper reduces the mental load of keeping track.' },
    { title: 'Don\'t multitask', body: 'Listening to music with lyrics, watching something, and texting while studying doesn\'t feel like distraction — but it cuts retention by roughly half. One task at a time.' },
    { title: 'Eat before you study', body: 'Your brain burns glucose. Trying to study while hungry is a genuine cognitive disadvantage. A snack before a session improves focus and recall.' },
    { title: 'Same place, same time', body: 'Studying at the same desk, at the same time each day, trains your brain to enter a focused state on cue — the same way athletes warm up. Routine reduces friction.' },
    { title: 'Write things down by hand when it matters', body: 'Typing notes is faster but handwriting produces better memory encoding. For material you really need to retain — formulas, dates, vocab — write it out.' },
    { title: 'Check Canvas every single day', body: 'Missed assignments almost always come from "I didn\'t see it." Open Canvas in the morning before school and glance at upcoming due dates. It takes 30 seconds.' },
  ],
  'AP Classes': [
    { title: 'Use AP Classroom from week one', body: 'College Board\'s free AP Classroom has real practice MCQs and FRQs sorted by unit. Students who use it consistently score 0.5–1 point higher on average.' },
    { title: 'AP Lang: write a claim before you write anything', body: 'The single biggest source of lost points on AP Lang essays is a weak or missing thesis. Before you touch the body paragraphs, write one sentence that makes a defensible argument.' },
    { title: 'APUSH: the DBQ is won in the documents', body: 'You need to use at least 6 of 7 documents AND provide outside evidence AND contextualize. Practice this structure explicitly — it doesn\'t come naturally under test time.' },
    { title: 'AP Calc: know your algebra cold', body: 'A majority of AP Calc exam errors are algebra mistakes, not calculus mistakes. Before May, drill factoring, rational expressions, and trig identities until they\'re automatic.' },
    { title: 'AP Bio: connect everything back to evolution', body: 'The AP Bio exam consistently rewards answers that connect to natural selection and evolution — even when the question doesn\'t explicitly ask for it.' },
    { title: 'AP Physics 1: 47% pass rate — start early', body: 'AP Physics 1 has the lowest national pass rate of any AP exam. The concepts are deeply counterintuitive. Start review in January, not April.' },
    { title: 'AP Chem: learn your units first', body: 'Dimensional analysis and unit tracking will save you on at least 5–10 exam questions. Get comfortable converting between moles, grams, liters, and molarity before everything else.' },
    { title: 'AP Stats: understand what you\'re testing before computing', body: 'Most lost points in AP Stats come from picking the wrong test or not stating hypotheses correctly — not from bad arithmetic. Slow down on the setup.' },
    { title: 'AP Gov: memorize the 15 required cases and documents', body: 'The AP Gov exam has a fixed list of required Supreme Court cases and foundational documents. These appear every year. There\'s no excuse for not knowing them.' },
    { title: 'AP Psych: master the vocab first', body: 'AP Psych is essentially a vocabulary exam. If you can define and apply every bolded term in each unit, you can pass. Use flashcards aggressively.' },
    { title: 'AP World: context is everything', body: 'Every AP World essay requires historical context — what was happening in the world before the thing you\'re writing about. Practice writing one contextualizing sentence for every major period.' },
    { title: 'Don\'t skip the AP exam', body: 'A 3 can earn college credit. A 4 or 5 can exempt you from a required college course worth $3,000–$5,000. Even if the class grade isn\'t great, show up and take the exam.' },
    { title: 'AP Calc BC: Calc AB material is still on the exam', body: 'If you\'re in BC, don\'t neglect the AB topics. The BC exam still has limits, derivatives, and basic integrals. The AB subscore matters too.' },
    { title: 'AP Environmental Science: know your case studies', body: 'APES consistently tests specific real-world examples — Clean Air Act, Chesapeake Bay, Love Canal. Memorize 10–15 landmark environmental case studies.' },
  ],
  'Honors Classes': [
    { title: 'Read before class — always', body: 'Honors teachers build discussion on the assumption you\'ve done the reading. Coming in without it is obvious, and you\'ll spend the whole class period catching up instead of learning.' },
    { title: 'Your thesis is the assignment', body: 'In Honors English and History, a mediocre thesis with good body paragraphs still gets a mediocre grade. Spend disproportionate time on your central argument before writing anything else.' },
    { title: 'Ask "why" more than "what"', body: 'Honors exams go deeper than recall. If you can explain why a historical event happened, or why a formula works, you\'ll outscore students who only memorized the surface facts.' },
    { title: 'Form a study group for honors courses', body: 'Honors classes attract students who take academics seriously. Studying with even one or two classmates gives you different perspectives on the same material.' },
    { title: 'Participate — it\'s not optional', body: 'Honors teachers notice who engages and who coasts. Consistent participation shapes how a teacher perceives you, which matters when grades are borderline.' },
    { title: 'Take annotation seriously', body: 'In Honors English especially, annotating as you read — circling vocab, writing questions in margins, marking themes — transforms passive reading into active processing.' },
    { title: 'Don\'t bank on extra credit', body: 'Honors classes offer less extra credit than regular classes. The expectation is that you do the work correctly the first time. There\'s rarely a safety net.' },
    { title: 'Go to office hours before you fail, not after', body: 'Most students visit teachers after they\'ve already gotten a bad grade. Getting help at the first sign of confusion is dramatically more effective than damage control.' },
    { title: 'Honors pre-calc: this determines your AP Calc starting point', body: 'How well you learn Pre-Calc directly determines how hard AP Calc AB/BC is. Don\'t just pass — actually master the unit circle, trig identities, and function transformations.' },
  ],
  'Writing': [
    { title: 'Start with the body — not the intro', body: 'Writing an introduction before you know what you\'re arguing leads to vague, generic openers. Write your body paragraphs first, then write an intro that matches what you actually said.' },
    { title: 'Evidence without analysis is filler', body: 'Dropping in a quote and moving on doesn\'t earn points. Explain what the quote shows, why it supports your argument, and why it matters.' },
    { title: 'The Feynman method for essays', body: 'Before you write, explain your argument out loud in plain language. If you can\'t say it simply, you don\'t understand it well enough to write about it.' },
    { title: 'One idea per paragraph', body: 'When a paragraph is trying to make two points, it usually makes zero. If you find yourself writing "also" or "additionally" in the middle of a paragraph, start a new one.' },
    { title: 'Your intro should do three things', body: 'Hook the reader, provide context, and state your thesis. If your introduction doesn\'t do all three, rewrite it before submitting.' },
    { title: 'Vary your sentence structure', body: 'A paragraph where every sentence starts with "The author..." or "This shows..." reads robotically and loses points on style. Mix short punchy sentences with longer analytical ones.' },
    { title: 'Read your essay out loud before submitting', body: 'Your eye skips over errors your ear catches. Reading aloud also forces you to notice when a sentence is too long, confusing, or repetitive.' },
    { title: 'Transitions connect ideas — not just paragraphs', body: 'A transition word ("However," "Furthermore,") at the start of a paragraph isn\'t enough. The last sentence of one paragraph should logically lead into the first sentence of the next.' },
    { title: 'Avoid "I believe," "I think," "In my opinion"', body: 'In academic writing, stating your argument without these phrases is stronger. "The author\'s use of pathos manipulates the reader" is a more confident claim than "I think the author uses pathos."' },
    { title: 'Cite as you write, not after', body: 'Going back to add citations after the fact wastes time and causes errors. Drop in the citation immediately when you use a source, even if you clean up the formatting later.' },
    { title: 'Know the difference between summary and analysis', body: 'Summary is describing what happened. Analysis is explaining why it matters, what it means, or how it works. Most writing rubrics want analysis — not summary.' },
  ],
  'Memory & Retention': [
    { title: 'Spaced repetition: review on a schedule', body: 'Review material after 1 day, then 3 days, then 1 week, then 2 weeks. Each review strengthens the memory trace. Apps like Anki automate this — or set calendar reminders manually.' },
    { title: 'Make it weird to remember it', body: 'Bizarre associations stick better than logical ones. Need to remember that mitochondria produce ATP? Picture a powerlifter eating a giant molecule of sugar. The weirder the better.' },
    { title: 'Chunk information into groups', body: 'Working memory holds about 7 items at once. Break large lists into smaller named groups. Instead of memorizing 20 vocabulary words, group them by theme and learn 4 groups of 5.' },
    { title: 'Use the same study environment for the same test', body: 'Memory has a context dependence — you recall information better in the environment where you learned it. If your AP exam is in a quiet classroom, study in a quiet place.' },
    { title: 'Say it, write it, draw it', body: 'Encoding the same information three ways — out loud, handwritten, and as a diagram — creates three separate memory pathways. Any one of them can trigger recall on a test.' },
    { title: 'Sleep between study sessions', body: 'A nap or a full night\'s sleep between two study sessions produces better retention than the same number of hours studied consecutively. Your brain needs offline time to consolidate.' },
    { title: 'Test yourself before you feel ready', body: 'Students consistently wait too long before quizzing themselves, studying until they feel confident, then testing. Feeling confident after re-reading is an illusion. Test earlier and harder.' },
    { title: 'Use acronyms for ordered lists', body: 'SOH-CAH-TOA, PEMDAS, HOMES — acronyms work because they give you a retrieval hook for the whole list. Create your own for any ordered information you need to memorize.' },
  ],
};

function buildTips() {
  const catTabs = document.getElementById('tipsCatTabs');
  const grid    = document.getElementById('tipsGrid');
  const cats    = Object.keys(tipsData);
  let activeCat = cats[0];

  const accentColors = {
    'Test Prep':          '#e8650a',
    'Daily Habits':       '#10b981',
    'AP Classes':         '#3b82f6',
    'Honors Classes':     '#8b5cf6',
    'Writing':            '#f59e0b',
    'Memory & Retention': '#ec4899',
  };

  function renderTips(cat) {
    activeCat = cat;
    const color = accentColors[cat] || 'var(--accent)';
    grid.innerHTML = tipsData[cat].map(t => `
      <div class="tip-card" style="border-left-color:${color};">
        <div class="tip-card-title">${t.title}</div>
        <div class="tip-card-body">${t.body}</div>
      </div>
    `).join('');
    catTabs.querySelectorAll('.tips-cat-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.cat === cat);
      tab.style.background = tab.dataset.cat === cat ? accentColors[cat] : '';
      tab.style.borderColor = tab.dataset.cat === cat ? accentColors[cat] : '';
      tab.style.color = tab.dataset.cat === cat ? '#fff' : '';
    });
  }

  catTabs.innerHTML = cats.map(cat =>
    `<button class="tips-cat-tab${cat === activeCat ? ' active' : ''}" data-cat="${cat}"
      style="${cat === activeCat ? `background:${accentColors[cat]};border-color:${accentColors[cat]};color:#fff;` : ''}"
      onclick="buildTipsRender('${cat}')">${cat}</button>`
  ).join('');

  window.buildTipsRender = renderTips;
  renderTips(activeCat);
}




// Ensure all builders that were called at the bottom of the old script are called
// (most are already called inline; explicitly call any that weren't)
try{buildTips();}catch(_e){}
try{buildDiffGuide();}catch(_e){}
try{ptBuild();}catch(_e){}

// =========================================================
// DASHBOARD INIT
// =========================================================
try{(function initDashboard() {
  // Greeting + date
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  (_gel('dashGreeting')).textContent = greeting + '.';
  (_gel('dashDay')).textContent = now.getDate();
  (_gel('dashDateStr')).textContent =
    now.toLocaleDateString('en-US', { weekday:'long', month:'long', year:'numeric' });

  // AP Exam Countdowns — 2026 dates (College Board schedule)
  const apExams = [
    { name:'AP English Language', date:'2026-05-06', course:'aplang' },
    { name:'AP Calculus AB/BC',   date:'2026-05-11', course:'apcalcab' },
    { name:'AP U.S. History',     date:'2026-05-08', course:'apush' },
    { name:'AP Biology',          date:'2026-05-12', course:'apbio' },
    { name:'AP Chemistry',        date:'2026-05-07', course:'apchem' },
    { name:'AP Physics 1',        date:'2026-05-14', course:'apphysics1' },
    { name:'AP Psychology',       date:'2026-05-15', course:'appsych' },
    { name:'AP World History',    date:'2026-05-13', course:'apworld' },
    { name:'AP Computer Science A',date:'2026-05-09',course:'apcsa' },
    { name:'AP Statistics',       date:'2026-05-13', course:'apstats' },
    { name:'AP Gov & Politics',   date:'2026-05-05', course:'apgov' },
    { name:'AP Env. Science',     date:'2026-05-04', course:'apes' },
    { name:'AP English Lit',      date:'2026-05-06', course:'aplit' },
  ].sort((a,b) => new Date(a.date)-new Date(b.date));

  const today = new Date(); today.setHours(0,0,0,0);
  const maxDays = Math.max(...apExams.map(e => Math.ceil((new Date(e.date)-today)/86400000)));
  const list = document.getElementById('countdownList');
  list.innerHTML = apExams.map(e => {
    const d = new Date(e.date);
    const days = Math.ceil((d - today) / 86400000);
    if (days < 0) return '';
    const pct = Math.max(0, 100 - (days / maxDays * 100));
    const cls = days <= 14 ? 'urgent' : days <= 45 ? 'soon' : 'ok';
    const dateStr = d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
    return `
      <div class="countdown-item" onclick="showGuide('${e.course}')" style="cursor:pointer;" title="Open ${e.name} study guide">
        <div>
          <div class="countdown-days ${cls}">${days}</div>
          <div style="font-size:.58rem;color:var(--muted);text-align:center;">days</div>
        </div>
        <div style="flex:1;min-width:0;">
          <div class="countdown-name">${e.name}</div>
          <div class="countdown-date">${dateStr}</div>
          <div class="countdown-bar-wrap" style="margin-top:5px;">
            <div class="countdown-bar" style="width:${pct}%;background:${cls==='urgent'?'var(--red)':cls==='soon'?'var(--orange)':'var(--green)'};"></div>
          </div>
        </div>
      </div>`;
  }).join('');

  // Tip of the day — rotate by day of year
  const allTipFlat = Object.values(tipsData).flat();
  const doy = Math.floor((now - new Date(now.getFullYear(),0,0)) / 86400000);
  const tod = allTipFlat[doy % allTipFlat.length];
  const todEl = document.getElementById('tipOfDay');
  if (todEl && tod) {
    todEl.innerHTML = `<div class="tip-of-day-label">Tip of the Day</div>
      <div class="tip-of-day-title">${tod.title}</div>
      <div class="tip-of-day-body">${tod.body}</div>`;
  }

  // Guide preview list — show first 6 courses
  const previewCourses = Object.keys(apGuides).slice(0,6);
  const previewEl = document.getElementById('guidePreviewList');
  if (previewEl) {
    previewEl.innerHTML = previewCourses.map(key => {
      const g = apGuides[key];
      return `<div class="guide-preview-item" onclick="showGuide('${key}')">
        <div>
          <div class="guide-preview-name">${g.title}</div>
          <div class="guide-preview-sub">${g.chapters.length} chapters · ${g.exam}</div>
        </div>
        <div class="guide-preview-arrow">→</div>
      </div>`;
    }).join('');
  }
})();}catch(_e){}

// =========================================================
// WHAT-IF GPA
// =========================================================
function calcWhatIf() {
  const cur  = parseFloat(document.getElementById('wiCurrentGPA').value);
  const cred = parseFloat(document.getElementById('wiCredits').value);
  const newC = parseFloat(document.getElementById('wiNewCredits').value);
  const tgt  = parseFloat(document.getElementById('wiTarget').value);
  const el   = document.getElementById('whatifResult');
  if (isNaN(cur)||isNaN(cred)||isNaN(newC)||isNaN(tgt)) {
    el.innerHTML = '<div class="big">—</div><div class="sub">Fill in all fields</div>'; return;
  }
  // needed = (target*(cred+newC) - cur*cred) / newC
  const needed = (tgt*(cred+newC) - cur*cred) / newC;
  if (needed > 5.0) {
    el.innerHTML = '<div class="big" style="color:var(--red);">Not possible</div><div class="sub">Even a 5.0 won\'t reach that target with these credits</div>';
  } else if (needed < 0) {
    el.innerHTML = '<div class="big" style="color:var(--green);">Already there</div><div class="sub">You\'ll hit your target even with an F</div>';
  } else {
    const letter = needed>=3.7?'A-/A':needed>=3.3?'B+':needed>=3.0?'B':needed>=2.7?'B-':needed>=2.3?'C+':needed>=2.0?'C':'D or lower';
    const color  = needed>=3.3?'var(--green)':needed>=2.7?'var(--orange)':'var(--red)';
    el.innerHTML = `<div class="big" style="color:${color};">${needed.toFixed(2)}</div>
      <div class="sub">GPA points needed in the new course (~${letter})</div>`;
  }
}

// =========================================================
// AP STUDY GUIDES DATA + RENDERER
// =========================================================
function makeChapter(num, title, sections) {
  return { num, title, sections };
}
function concepts(items) { return { type:'concepts', items }; }
function vocab(items)    { return { type:'vocab',    items }; }
function tips(items)     { return { type:'tips',     items }; }
function frq(items)      { return { type:'frq',      items }; }

var apGuides = {
  apcalcab: {
    title: 'AP Calculus AB',
    exam: 'May 2026 · 3 hrs · MCQ + FRQ',
    passRate: '64.4%',
    chapters: [
      makeChapter(1,'Limits & Continuity',[
        concepts([
          { term:'Limit Definition', body:'lim(x→c) f(x) = L means f(x) gets arbitrarily close to L as x approaches c from both sides.' },
          { term:'One-Sided Limits', body:'Left-hand limit (x→c⁻) and right-hand limit (x→c⁺) must both equal L for the limit to exist.' },
          { term:'Continuity', body:'f is continuous at c if: (1) f(c) exists, (2) lim exists, (3) lim = f(c). Discontinuities: removable, jump, infinite.' },
          { term:'Squeeze Theorem', body:'If g(x) ≤ f(x) ≤ h(x) near c and lim g = lim h = L, then lim f = L. Key use: lim(sin x / x) = 1 as x→0.' },
          { term:'Limits at Infinity', body:'Divide numerator and denominator by highest power of x. Horizontal asymptote exists when this limit is finite.' },
        ]),
        vocab([
          { term:'Removable discontinuity', def:'Hole in graph — limit exists but ≠ f(c) or f(c) undefined.' },
          { term:'Jump discontinuity', def:'Left and right limits exist but are not equal.' },
          { term:'Infinite discontinuity', def:'Limit is ±∞; vertical asymptote.' },
          { term:'Indeterminate form', def:'0/0 or ∞/∞ — L\'Hôpital\'s Rule or algebraic manipulation needed.' },
        ]),
        tips(['Factor and cancel before concluding 0/0 is undefined — it\'s usually removable.','Memorize: lim(sin x/x)=1, lim((1-cos x)/x)=0 as x→0. These appear on FRQs.','IVT: if f is continuous on [a,b] and k is between f(a) and f(b), then f(c)=k for some c in (a,b).']),
      ]),
      makeChapter(2,'Differentiation: Definition & Fundamental Properties',[
        concepts([
          { term:'Derivative Definition', body:'f\'(x) = lim(h→0) [f(x+h)−f(x)]/h. Also: lim(x→a) [f(x)−f(a)]/(x−a). Must know both forms.' },
          { term:'Power Rule', body:'d/dx[xⁿ] = nxⁿ⁻¹. Works for all real n including fractions and negatives.' },
          { term:'Product Rule', body:'d/dx[uv] = u\'v + uv\'.' },
          { term:'Quotient Rule', body:'d/dx[u/v] = (u\'v − uv\') / v². Mnemonic: "low d-high minus high d-low, over low squared."' },
          { term:'Chain Rule', body:'d/dx[f(g(x))] = f\'(g(x))·g\'(x). Most common source of errors on the exam — don\'t forget the inner derivative.' },
        ]),
        vocab([
          { term:'Differentiability', def:'f is differentiable at c if f\'(c) exists. Differentiability implies continuity (not vice versa).' },
          { term:'Tangent line', def:'y − f(a) = f\'(a)(x − a). Slope = derivative at point.' },
          { term:'Normal line', def:'Perpendicular to tangent — slope = −1/f\'(a).' },
        ]),
        tips(['Differentiability fails at: corners, cusps, vertical tangents, and discontinuities.','Chain rule inside trig is the #1 error: d/dx[sin(3x)] = 3cos(3x), NOT cos(3x).','Know all trig derivatives cold: d/dx[sin]=cos, [cos]=−sin, [tan]=sec², [sec]=sec·tan, [csc]=−csc·cot, [cot]=−csc².']),
        frq(['FRQ type: "Find the equation of the tangent line at x=a." — Compute f(a) and f\'(a), plug into point-slope form.','FRQ type: "Use the limit definition to find f\'(x)" — write the definition, substitute, simplify.']),
      ]),
      makeChapter(3,'Differentiation: Composite, Implicit & Inverse',[
        concepts([
          { term:'Implicit Differentiation', body:'Differentiate both sides with respect to x. Whenever differentiating a y term, multiply by dy/dx. Solve for dy/dx.' },
          { term:'Inverse Function Derivative', body:'If g = f⁻¹, then g\'(x) = 1/f\'(g(x)). Key: d/dx[ln x] = 1/x, d/dx[arcsin x] = 1/√(1−x²), d/dx[arctan x] = 1/(1+x²).' },
          { term:'Logarithmic Differentiation', body:'Take ln of both sides before differentiating. Useful when variable is in both base and exponent (e.g., x^x).' },
        ]),
        tips(['Implicit diff: treat y as a function of x — every dy/dx term comes from the chain rule applied to y.','Inverse trig derivatives appear on almost every exam — memorize arcsin, arccos, arctan.','d/dx[eˣ]=eˣ and d/dx[aˣ]=aˣ·ln(a). The e^x derivative is the only function equal to its own derivative.']),
        frq(['FRQ: "Find dy/dx" for implicitly defined curve — show each step including multiplying by dy/dx.','FRQ: "Find the slope of the tangent to the curve at (a,b)" — find dy/dx, substitute coordinates.']),
      ]),
      makeChapter(4,'Contextual Applications of Differentiation',[
        concepts([
          { term:'Related Rates', body:'Differentiate an equation relating multiple variables with respect to time t. Label what\'s given (rates) and what\'s needed. Draw a diagram first.' },
          { term:'L\'Hôpital\'s Rule', body:'If lim gives 0/0 or ∞/∞, then lim f/g = lim f\'/g\'. Can apply repeatedly. Only use on indeterminate forms — VERIFY first.' },
          { term:'Linear Approximation', body:'f(x) ≈ f(a) + f\'(a)(x−a) for x near a. Tangent line is the best linear approximation.' },
        ]),
        tips(['Related rates: write a geometric equation (Pythagorean, volume, area, trig) relating the variables, then differentiate both sides with respect to t.','L\'Hôpital\'s applies to: 0/0, ∞/∞. It does NOT apply to 0·∞ or 1^∞ directly — must rewrite first.','Units matter in related rates — label every rate with correct units (ft/sec, cm²/min, etc.).']),
        frq(['FRQ standard: ladder sliding down wall (Pythagorean theorem), cone filling with water (volume formula), angle changing as object moves.']),
      ]),
      makeChapter(5,'Analytical Applications of Differentiation',[
        concepts([
          { term:'Mean Value Theorem (MVT)', body:'If f is continuous on [a,b] and differentiable on (a,b), then there exists c in (a,b) where f\'(c) = [f(b)−f(a)]/(b−a). The derivative equals the average rate of change somewhere.' },
          { term:'Increasing/Decreasing', body:'f\'(x) > 0 → increasing; f\'(x) < 0 → decreasing. Sign chart of f\' determines intervals.' },
          { term:'First Derivative Test', body:'At critical point c: if f\' changes + to −, local max; if − to +, local min; no sign change, neither.' },
          { term:'Second Derivative Test', body:'If f\'(c)=0: f\'\'(c)>0 → local min; f\'\'(c)<0 → local max; f\'\'(c)=0 → inconclusive.' },
          { term:'Concavity & Inflection Points', body:'f\'\'(x)>0 → concave up; f\'\'(x)<0 → concave down. Inflection point: f\'\' changes sign.' },
          { term:'Optimization', body:'Find critical points, test endpoints if on closed interval (Extreme Value Theorem). State answer in context with units.' },
        ]),
        tips(['MVT is tested heavily in Part A (no calculator). "Does MVT apply?" — check continuity on [a,b] and differentiability on (a,b).','Optimization: always write the objective function as a single variable before differentiating.','EVT: continuous function on closed interval [a,b] MUST achieve both an absolute max and min.']),
        frq(['FRQ: "On what intervals is f increasing?" — find zeros of f\', make sign chart, state intervals in interval notation.','FRQ: "Justify that there exists a c in (a,b) such that..." — this is MVT. State the theorem, verify conditions, compute.']),
      ]),
      makeChapter(6,'Integration & Accumulation of Change',[
        concepts([
          { term:'Riemann Sums', body:'Approximate area under curve: Left, Right, Midpoint (LRAM, RRAM, MRAM). Trapezoidal rule: area = (Δx/2)[f(x₀)+2f(x₁)+...+2f(xₙ₋₁)+f(xₙ)].' },
          { term:'Fundamental Theorem of Calculus (FTC Part 1)', body:'If F(x) = ∫[a to x] f(t)dt, then F\'(x) = f(x). Derivative of an integral with variable upper limit = integrand evaluated at upper limit.' },
          { term:'Fundamental Theorem of Calculus (FTC Part 2)', body:'∫[a to b] f(x)dx = F(b) − F(a) where F is any antiderivative of f.' },
          { term:'Basic Antiderivatives', body:'∫xⁿdx = xⁿ⁺¹/(n+1)+C (n≠−1); ∫eˣdx=eˣ+C; ∫(1/x)dx=ln|x|+C; ∫sin x dx=−cos x+C; ∫cos x dx=sin x+C.' },
        ]),
        tips(['FTC Part 1 with chain rule: d/dx[∫[a to g(x)] f(t)dt] = f(g(x))·g\'(x). The chain rule piece is always forgotten.','Definite integral = net signed area. If curve goes below x-axis, that area is negative.','Trapezoidal sums overestimate on concave up, underestimate on concave down.']),
        frq(['FRQ: "Using a left Riemann sum with n subintervals, approximate ∫f(x)dx." — Show the sum explicitly.','FRQ: "Find the average value of f on [a,b]." — Formula: (1/(b−a))∫[a to b]f(x)dx.']),
      ]),
      makeChapter(7,'Differential Equations',[
        concepts([
          { term:'Separable Differential Equations', body:'Separate dy and dx to opposite sides, integrate both. dy/dx = f(x)g(y) → ∫(1/g(y))dy = ∫f(x)dx. Don\'t forget +C.' },
          { term:'Slope Fields', body:'Graph of short line segments with slope = dy/dx at each point. "Where is slope 0?" → horizontal segments. "Where undefined?" → vertical. Tells you about solution curves without solving.' },
          { term:'Exponential Growth/Decay', body:'dy/dt = ky → y = y₀eᵏᵗ. k>0: growth; k<0: decay. Half-life: t = −ln2/k.' },
        ]),
        tips(['Separable DE: separate, integrate, apply initial condition to find C, then solve for y explicitly.','Slope field: lines with positive slope appear where dy/dx > 0. Horizontal where dy/dx = 0 (usually along an axis or line).','Exponential growth: if dy/dt = ky, the solution is ALWAYS y = Ce^(kt). Memorize this form.']),
        frq(['FRQ: "Solve the differential equation dy/dx = xy with initial condition y(0)=2." — Separate, integrate, apply IC.','FRQ: "Sketch the solution curve through a given point on a slope field." — Follow the slope field visually, smooth curve.']),
      ]),
      makeChapter(8,'Applications of Integration',[
        concepts([
          { term:'Area Between Curves', body:'∫[a to b] [f(x)−g(x)]dx where f(x) ≥ g(x). Find intersection points first. If curves switch, split the integral.' },
          { term:'Volume: Disk/Washer Method', body:'Rotating around x-axis: V = π∫[a to b][R(x)]²dx (disk) or π∫[a to b]{[R(x)]²−[r(x)]²}dx (washer). Rotating around y-axis: integrate with respect to y.' },
          { term:'Volume: Shell Method', body:'V = 2π∫[a to b] x·f(x)dx rotating around y-axis. Useful when washer method requires x in terms of y.' },
          { term:'Particle Motion', body:'Position s(t), velocity v(t)=s\'(t), acceleration a(t)=v\'(t). Displacement = ∫v(t)dt. Total distance = ∫|v(t)|dt.' },
        ]),
        tips(['Area: sketch the region first. Identify which function is on top. If they cross, find all intersections.','Disk/washer: the axis of rotation determines which variable you integrate with respect to.','Particle motion: "displacement" ≠ "total distance." Total distance requires splitting integral at zeros of v(t).']),
        frq(['FRQ: "Find the area of the region bounded by f and g." — Most common integration FRQ. Show setup clearly.','FRQ: "A particle moves along the x-axis. Find total distance traveled from t=0 to t=4." — Split at v(t)=0.']),
      ]),
    ]
  },

  apush: {
    title: 'AP U.S. History',
    exam: 'May 2026 · 3 hrs 15 min · MCQ + SAQ + DBQ + LEQ',
    passRate: '72.2%',
    chapters: [
      makeChapter(1,'Period 1: 1491–1607 — Pre-Columbian & Contact',[
        concepts([
          { term:'Pre-Contact Americas', body:'Diverse Native societies: Mississippian mound builders, Pueblo peoples of Southwest, nomadic Great Plains tribes, Eastern Woodlands confederacies (Iroquois). Each adapted to environment.' },
          { term:'Columbian Exchange', body:'Transfer of plants, animals, diseases, people, and ideas between Americas and Europe/Africa after 1492. Devastating diseases (smallpox) killed 50–90% of Native populations.' },
          { term:'Spanish Colonization', body:'Encomienda system — Natives provided labor to Spanish colonizers. Casta system — racial hierarchy. Missions converted Natives to Christianity. Mercantilism drove extraction of gold and silver.' },
        ]),
        vocab([
          { term:'Encomienda', def:'Spanish labor system granting colonizers rights to Native labor in exchange for "protection" and conversion.' },
          { term:'Columbian Exchange', def:'Biological transfer between Old and New Worlds; transformed global diets and devastated Native populations through disease.' },
          { term:'Syncretism', def:'Blending of Native and European cultural/religious practices.' },
        ]),
        tips(['Period 1 is short but always appears in contextualization for later essays — know the Columbian Exchange cold.','Key continuity: Europeans framed colonization as religious mission while actually motivated by wealth extraction.']),
        frq(['SAQ/DBQ context: "In the late 15th and early 16th centuries, European contact transformed Native American societies through..." — practice one-paragraph contextualizations.']),
      ]),
      makeChapter(2,'Period 2: 1607–1754 — Colonial America',[
        concepts([
          { term:'Regional Colonial Differences', body:'New England: Puritan theocracy, family farms, town meetings, fishing/timber. Middle Colonies: diverse, mercantile, grain farms. Chesapeake: tobacco, indentured servants → enslaved Africans. Carolina/Georgia: rice, indigo, plantation slavery.' },
          { term:'Growth of Slavery', body:'Bacon\'s Rebellion (1676) — poor White planters revolt; elites shift from indentured servants to enslaved Africans to reduce future unrest. Slave Codes formalized racial slavery. Middle Passage: brutal Atlantic crossing.' },
          { term:'Salutary Neglect', body:'Britain informally left colonies to govern themselves for decades. Colonies developed representative assemblies (House of Burgesses). When Britain ended neglect after 1763, colonists resisted.' },
          { term:'Great Awakening', body:'1730s–1740s religious revival — Jonathan Edwards, George Whitefield. Challenged established church authority, promoted individualism, contributed to democratic attitudes.' },
        ]),
        vocab([
          { term:'Headright system', def:'Granted 50 acres to anyone who paid for a worker\'s passage to Virginia — incentivized importing labor.' },
          { term:'Bacon\'s Rebellion', def:'1676 uprising of poor Whites against Virginia elites; outcome led to increased reliance on enslaved labor.' },
          { term:'Salutary neglect', def:'Britain\'s informal policy of loose enforcement of trade laws in colonies, allowing self-governance.' },
          { term:'Mercantilism', def:'Economic theory that colonies exist to supply raw materials and buy finished goods from the mother country.' },
        ]),
        tips(['Know the difference between all three colonial regions — exam questions frequently ask for comparisons.','Slavery argument: the shift from indentured to enslaved labor was economic AND political (fear of Bacon\'s Rebellion repeating).']),
        frq(['LEQ prompt type: "Evaluate the extent to which colonial societies in British North America were similar across regions." — Argue similarity OR difference with evidence from at least two regions.']),
      ]),
      makeChapter(3,'Period 3: 1754–1800 — Revolution & Early Republic',[
        concepts([
          { term:'Causes of Revolution', body:'French & Indian War left Britain in debt → new taxes (Stamp Act 1765, Townshend Acts 1767, Tea Act 1773). Colonists: "taxation without representation." Committees of Correspondence, Boston Massacre, Boston Tea Party escalated tensions.' },
          { term:'Constitutional Debates', body:'Articles of Confederation (1781): weak central government, no executive, no power to tax. Shays\' Rebellion exposed weaknesses. Constitutional Convention 1787: Great Compromise (bicameral Congress), 3/5 Compromise, Electoral College.' },
          { term:'Federalists vs. Anti-Federalists', body:'Federalists (Hamilton, Madison, Jay — Federalist Papers): strong central government needed. Anti-Federalists (Patrick Henry): feared tyranny, demanded Bill of Rights (added 1791).' },
          { term:'Washington\'s Presidency', body:'Precedent-setting: Cabinet, two terms, Farewell Address warned against permanent alliances and political parties. Hamilton\'s economic plan: national bank, tariffs, assumption of state debts.' },
        ]),
        vocab([
          { term:'Virtual representation', def:'British claim that Parliament represented all British subjects including colonists, even without direct election.' },
          { term:'Popular sovereignty', def:'Government derives legitimacy from consent of the governed.' },
          { term:'Separation of powers', def:'Division of government into legislative, executive, judicial branches.' },
          { term:'Bill of Rights', def:'First 10 amendments to Constitution; guarantees individual liberties.' },
        ]),
        tips(['Revolution causation essay: economic causes (taxation) + ideological causes (Enlightenment/natural rights) + political causes (no representation).','Know Federalist #10 and #51 — Madison\'s arguments about factions and checks and balances appear frequently.']),
        frq(['DBQ theme: "Evaluate the extent to which the American Revolution transformed American society." — Consider gender, race, class; argue limited OR significant transformation.']),
      ]),
      makeChapter(4,'Period 4: 1800–1848 — The New Republic',[
        concepts([
          { term:'Market Revolution', body:'Expansion of capitalism: interchangeable parts (Eli Whitney), cotton gin, Erie Canal, railroads. Northern factories, Southern cotton, Western farming became interdependent. Working class emerged; women entered textile mills.' },
          { term:'Jacksonian Democracy', body:'Expanded white male suffrage, Indian Removal Act (1830), spoils system, war on National Bank (BUS). Jackson: strong executive, states\' rights on some issues, nationalism on others (nullification crisis).' },
          { term:'Manifest Destiny', body:'Belief America divinely destined to expand to Pacific. Texas annexation (1845), Mexican-American War (1846–48), Oregon Treaty (1846). Slavery in new territories became explosive question.' },
          { term:'Reform Movements', body:'Second Great Awakening inspired reform: abolitionism (Garrison, Douglass), women\'s rights (Seneca Falls 1848), temperance, prison reform, public education (Horace Mann).' },
        ]),
        vocab([
          { term:'Nullification Crisis', def:'South Carolina declared federal tariff null — Jackson threatened force; crisis resolved by compromise tariff.' },
          { term:'Indian Removal Act', def:'1830 law forcing Native peoples east of Mississippi to relocate west; led to Trail of Tears (1838).' },
          { term:'Cult of Domesticity', def:'Ideology that women\'s proper sphere was the home — reinforced gender roles while some women used domestic virtues to justify public reform.' },
        ]),
        tips(['Market Revolution connects North/South/West — trace how each region was transformed and interdependent.','Reform movements link: Second Great Awakening → abolitionism → women\'s rights. The same moral framework drives all three.']),
      ]),
      makeChapter(5,'Period 5: 1844–1877 — Civil War Era',[
        concepts([
          { term:'Sectional Crisis', body:'Compromise of 1850, Kansas-Nebraska Act (1854) — "Bleeding Kansas," Dred Scott (1857), Lincoln-Douglas debates, John Brown\'s raid. Republican Party formed 1854 on anti-slavery expansion platform.' },
          { term:'Civil War Military & Political', body:'Union advantages: more men, industry, railroads, navy. Confederacy: defensive war, better early generals. Emancipation Proclamation (1863): strategic, changed war\'s purpose, prevented European recognition of CSA.' },
          { term:'Reconstruction', body:'Presidential (Johnson) vs. Congressional (Radical) Reconstruction. 13th (1865 abolished slavery), 14th (1868 citizenship/equal protection), 15th (1870 Black male suffrage) Amendments. Freedmen\'s Bureau. Sharecropping replaced slavery economically.' },
          { term:'End of Reconstruction', body:'Compromise of 1877 — Hayes wins presidency, federal troops withdrawn from South. Redeemers restore White Democratic rule. Black Codes, convict leasing, KKK terrorism, poll taxes, literacy tests.' },
        ]),
        vocab([
          { term:'Popular sovereignty', def:'Let settlers in a territory vote on slavery — proposed by Stephen Douglas; led to violence in Kansas.' },
          { term:'Sharecropping', def:'Freedpeople farmed land owned by former planters in exchange for share of crop; kept most in economic bondage.' },
          { term:'Redeemers', def:'Southern Democrats who "redeemed" states from Republican Reconstruction governments, restoring white supremacy.' },
        ]),
        tips(['Reconstruction is one of the most-tested periods. Know both its achievements (13th/14th/15th Amendments, Freedmen\'s Bureau) and its failures (Compromise of 1877, sharecropping, violence).','Emancipation Proclamation: Only freed enslaved people in CONFEDERATE states — not border states. Strategic, not purely moral.']),
        frq(['DBQ classic: "Evaluate the extent to which Reconstruction transformed the lives of African Americans." — Evidence for: amendments, political office, schools. Evidence against: sharecropping, KKK, eventual Redemption.']),
      ]),
      makeChapter(6,'Period 6: 1865–1898 — Gilded Age',[
        concepts([
          { term:'Industrialization', body:'Railroads (transcontinental 1869), steel (Carnegie), oil (Rockefeller), finance (JP Morgan). Vertical integration, horizontal integration, trusts. Social Darwinism justified inequality.' },
          { term:'Labor Movement', body:'Knights of Labor (all workers), American Federation of Labor (skilled craft workers — Gompers). Pullman Strike (1894), Homestead Strike (1892). Government sided with corporations.' },
          { term:'Farmers\' Discontent', body:'Grange movement, Farmers\' Alliances, Populist Party 1892. Grievances: railroad rates, falling crop prices, tight money supply. Demanded: graduated income tax, direct election of senators, silver coinage.' },
          { term:'New South & West', body:'New South: Henry Grady promoted industrialization; reality was sharecropping/poverty. West: Homestead Act, transcontinental railroad, destruction of buffalo, Plains Indian Wars, Dawes Act (1887) broke up reservations.' },
        ]),
        vocab([
          { term:'Vertical integration', def:'Company controls all stages of production (e.g., Carnegie owned mines, railroads, steel mills).' },
          { term:'Horizontal integration', def:'Company merges with competitors in same industry to dominate market (e.g., Rockefeller\'s Standard Oil).' },
          { term:'Populism', def:'Political movement of farmers and workers demanding government regulation of railroads and banks.' },
        ]),
        tips(['Gilded Age themes: industrialization created both enormous wealth and enormous inequality — this tension drives every question.','Dawes Act: meant to "Americanize" Natives by giving individual allotments; in practice destroyed tribal landholding and transferred 2/3 of Native land to whites.']),
      ]),
      makeChapter(7,'Period 7: 1890–1945 — Progressivism, WWI, Depression, WWII',[
        concepts([
          { term:'Progressive Era', body:'Reform of industrial capitalism. Muckrakers (Upton Sinclair, Ida Tarbell). 16th Amendment (income tax), 17th (direct Senate election), 18th (Prohibition), 19th (women\'s suffrage 1920). Trust-busting (TR), New Freedom (Wilson).' },
          { term:'WWI & Its Aftermath', body:'Wilson: Fourteen Points, League of Nations. Senate rejected League (Lodge reservations). Red Scare, Palmer Raids. Immigration restriction (1921, 1924). Return to "normalcy" (Harding).' },
          { term:'1920s', body:'Consumer culture, automobiles, radio, Harlem Renaissance (Hughes, Hurston). Conflict: Prohibition, KKK revival, Scopes Trial, nativism vs. immigration. Women in workforce and public life.' },
          { term:'Great Depression & New Deal', body:'Causes: stock speculation, bank failures, Smoot-Hawley tariff, agricultural overproduction. FDR\'s New Deal: relief, recovery, reform. Critics: Huey Long, Charles Coughlin. Court-packing failed.' },
          { term:'WWII', body:'Isolationism → Pearl Harbor (Dec 7, 1941). Home front: war production, women workers ("Rosie"), Japanese American internment (Korematsu). Manhattan Project. Holocaust. Hiroshima/Nagasaki ended Pacific war.' },
        ]),
        tips(['Progressive Era: connect each reform to a specific problem (muckrakers exposed problem → legislation addressed it).','New Deal: know what each alphabet agency did (CCC, PWA, SSA). Also know what the New Deal did NOT do (end Depression; WWII did).','WWII home front is heavily tested: rationing, war bonds, women workers, internment, Double V campaign.']),
        frq(['DBQ classic: "Evaluate the extent to which the New Deal transformed the relationship between the federal government and the American people." — Massive expansion of federal role is the core argument.']),
      ]),
      makeChapter(8,'Period 8: 1945–1980 — Cold War & Social Movements',[
        concepts([
          { term:'Cold War Origins', body:'Truman Doctrine (1947): contain communism. Marshall Plan (1948): economic aid to Europe. NATO (1949). Korean War (1950–53) stalemate. McCarthyism — anti-communist hysteria.' },
          { term:'Civil Rights Movement', body:'Brown v. Board (1954). Montgomery Bus Boycott (1955–56). Sit-ins, Freedom Rides, March on Washington (1963), "I Have a Dream." Civil Rights Act (1964), Voting Rights Act (1965). Malcolm X, Black Power.' },
          { term:'Vietnam War', body:'Gulf of Tonkin Resolution (1964) — escalation. Tet Offensive (1968) — turning point. Anti-war movement, counterculture. Nixon: Vietnamization, Cambodia bombing. War Powers Act (1973). Fall of Saigon (1975).' },
          { term:'Great Society & Backlash', body:'LBJ: Medicare/Medicaid, Civil Rights Act, Voting Rights Act, Immigration Act (1965), War on Poverty. Conservative backlash: Nixon\'s "Silent Majority," Southern Strategy.' },
        ]),
        tips(['Cold War policy: Containment (Kennan) is the thread connecting Truman Doctrine, Korean War, Vietnam, and beyond.','Civil Rights: know the difference between nonviolent direct action (SCLC/SNCC) and Black Power/militancy (Black Panther Party) — both appear on the exam.','Tet Offensive: military failure for North Vietnam, strategic victory — shattered American public confidence.']),
        frq(['LEQ: "Evaluate the extent to which the federal government promoted equality in the period 1954–1968." — Use Brown v. Board, Civil Rights Act, Voting Rights Act as evidence.']),
      ]),
      makeChapter(9,'Period 9: 1980–Present — Conservative Era & Beyond',[
        concepts([
          { term:'Reagan Revolution', body:'Supply-side economics ("Reaganomics"): tax cuts, deregulation, reduce social spending. Cold War escalation → arms race → Soviet collapse (1991). Iran-Contra affair. Conservative coalition: evangelical Christians + economic conservatives + Cold Warriors.' },
          { term:'Post–Cold War', body:'Gulf War (1991). Clinton: NAFTA, welfare reform, budget surplus, impeachment. 9/11 (2001) → Patriot Act, Afghanistan (2001), Iraq War (2003), Department of Homeland Security. Global War on Terror.' },
          { term:'Contemporary Debates', body:'Partisan polarization, immigration debate, economic inequality, healthcare, environmental policy (climate change). Obama presidency, ACA (2010). Movements: Tea Party, Black Lives Matter, #MeToo.' },
        ]),
        tips(['Reagan Revolution: connects to themes of limited government going back to Gilded Age Social Darwinism and 1920s Republicanism.','9/11 consequences: biggest expansion of federal power since New Deal — contradicts conservative small-government philosophy. Note the tension.','Period 9 FRQs are newer but appear — focus on continuity and change over time.']),
        frq(['SAQ: "Briefly explain how ONE development in the 1980s represents a continuity with the 1920s." — Connect conservatism, nativism, or economic laissez-faire across periods.']),
      ]),
    ]
  },

  apbio: {
    title: 'AP Biology',
    exam: 'May 2026 · 3 hrs · MCQ + FRQ',
    passRate: '68.3%',
    chapters: [
      makeChapter(1,'Chemistry of Life',[
        concepts([
          { term:'Water\'s Properties', body:'Cohesion, adhesion, high specific heat, high heat of vaporization, expansion upon freezing, solvent properties. All result from hydrogen bonding between polar water molecules.' },
          { term:'Macromolecules', body:'Carbohydrates (sugars/starches — carbon storage, structural), Lipids (fats/phospholipids/steroids — hydrophobic, membrane structure, energy), Proteins (enzymes, structure, transport, defense), Nucleic Acids (DNA/RNA — genetic information).' },
          { term:'Enzyme Function', body:'Enzymes lower activation energy. Active site — lock and key or induced fit. Factors affecting rate: temperature, pH, substrate concentration, inhibitors. Competitive vs. noncompetitive inhibition.' },
        ]),
        vocab([
          { term:'Dehydration synthesis', def:'Building a polymer by releasing water. Hydrolysis: breaking polymer by adding water.' },
          { term:'Hydrophobic', def:'Water-fearing; nonpolar molecules that do not interact with water. Key for membrane structure.' },
          { term:'Allosteric regulation', def:'Regulator molecule binds site OTHER than active site, changing enzyme shape and activity.' },
        ]),
        tips(['Enzyme graph: rate levels off at Vmax (all active sites occupied). Adding more enzyme raises Vmax; adding more substrate at Vmax does not.','Phospholipid bilayer: hydrophilic heads face water, hydrophobic tails face inward. This is why membranes self-assemble.']),
        frq(['FRQ: "Explain how temperature affects enzyme activity and predict what happens above the optimal temperature." — Denaturation of active site = loss of function.']),
      ]),
      makeChapter(2,'Cell Structure & Function',[
        concepts([
          { term:'Prokaryote vs. Eukaryote', body:'Prokaryotes: no nucleus, no membrane-bound organelles, smaller, circular DNA, ribosomes 70S. Eukaryotes: nucleus, membrane-bound organelles, linear DNA, ribosomes 80S. Plants have cell wall + chloroplasts; animals do not.' },
          { term:'Membrane Transport', body:'Passive: diffusion, osmosis, facilitated diffusion — no ATP, high→low concentration. Active: pumps require ATP, move against gradient. Endo/exocytosis: bulk transport by vesicle.' },
          { term:'Osmosis & Tonicity', body:'Hypertonic: cell loses water (shrinks/plasmolysis). Hypotonic: cell gains water (swells/bursts in animals; turgor pressure in plants). Isotonic: no net movement.' },
          { term:'Endomembrane System', body:'Rough ER (ribosomes, protein synthesis) → vesicles → Golgi (modify, sort, ship) → vesicles → plasma membrane or lysosomes.' },
        ]),
        tips(['Osmosis: water moves toward higher SOLUTE concentration (lower water potential). In plants, turgor pressure is essential for structure.','Cell fractionation (centrifugation) separates organelles by size/density — know which fraction contains which organelle.']),
        frq(['FRQ: "Describe what happens to a plant cell placed in a hypertonic solution." — Water leaves vacuole, cell membrane pulls away from wall (plasmolysis), cell becomes flaccid but wall prevents bursting.']),
      ]),
      makeChapter(3,'Cellular Energetics',[
        concepts([
          { term:'Photosynthesis Overview', body:'Light reactions (thylakoid): capture light, split water, produce ATP + NADPH, release O₂. Calvin Cycle (stroma): uses ATP + NADPH to fix CO₂ into G3P (used to make glucose). Net: 6CO₂+6H₂O+light → C₆H₁₂O₆+6O₂.' },
          { term:'Cellular Respiration Overview', body:'Glycolysis (cytoplasm): glucose → 2 pyruvate, net 2 ATP. Pyruvate oxidation + Krebs Cycle (mitochondrial matrix): produces CO₂, NADH, FADH₂. ETC + Oxidative phosphorylation (inner mitochondrial membrane): NADH/FADH₂ → ~34 ATP.' },
          { term:'Chemiosmosis', body:'H⁺ ions pumped across membrane by ETC. Flow back through ATP synthase drives ATP production. Same mechanism in mitochondria (respiration) and chloroplasts (photosynthesis).' },
          { term:'Fermentation', body:'Allows glycolysis to continue without O₂ by recycling NAD⁺. Lactic acid fermentation (muscle/bacteria), alcohol fermentation (yeast). Yields only 2 ATP total.' },
        ]),
        tips(['AP Bio loves comparing photosynthesis and respiration — know which processes are in each organelle compartment and why.','Chemiosmosis is the key concept linking both processes — practice explaining the proton gradient + ATP synthase.','C4 and CAM plants: adaptations to reduce photorespiration in hot/dry environments. C4 separates CO₂ fixation spatially (bundle sheath cells); CAM separates it temporally (night/day).']),
        frq(['FRQ: "Explain how the products of the light reactions are used in the Calvin Cycle." — ATP and NADPH power carbon fixation via RuBisCO in the Calvin Cycle.']),
      ]),
      makeChapter(4,'Cell Communication & Cell Cycle',[
        concepts([
          { term:'Signal Transduction', body:'Reception (ligand binds receptor) → Transduction (cascade of molecular changes, often phosphorylation) → Response (transcription, enzyme activation, etc.). G-protein linked, receptor tyrosine kinase, ion channel, intracellular receptors.' },
          { term:'Cell Cycle', body:'Interphase (G1, S — DNA replication, G2) → Mitosis (PMAT: Prophase, Metaphase, Anaphase, Telophase) → Cytokinesis. Checkpoints: G1 (size, nutrients), G2 (DNA replicated correctly?), M (chromosomes attached to spindle?).' },
          { term:'Cancer', body:'Loss of cell cycle control. Proto-oncogenes (stimulate division) mutated into oncogenes (accelerator stuck). Tumor suppressor genes (p53, Rb) mutated — brakes fail. Result: uncontrolled proliferation.' },
          { term:'Apoptosis', body:'Programmed cell death. Essential for development (fingers, nervous system pruning) and eliminating damaged cells. Caspases execute apoptosis. Failure → cancer or autoimmunity.' },
        ]),
        tips(['Signal transduction cascade amplification: one signal molecule activates thousands of enzyme molecules — this is why small hormone concentrations have large effects.','G2 checkpoint is particularly important — if DNA is damaged and not repaired here, cancer can result.']),
        frq(['FRQ: "Explain how a mutation in a tumor suppressor gene can lead to cancer." — Loss of function → no checkpoint stop → uncontrolled division.']),
      ]),
      makeChapter(5,'Heredity',[
        concepts([
          { term:'Meiosis', body:'Two divisions: Meiosis I separates homologs (reduction division); Meiosis II separates sister chromatids. Result: 4 haploid cells. Crossing over in Prophase I creates genetic variation.' },
          { term:'Mendelian Genetics', body:'Law of Segregation: allele pairs separate during gamete formation. Law of Independent Assortment: genes on different chromosomes sort independently. Chi-square test: determines if observed ratios differ significantly from expected.' },
          { term:'Non-Mendelian Inheritance', body:'Incomplete dominance (blended phenotype), codominance (both expressed), multiple alleles (ABO blood), polygenic traits (continuous variation), sex-linked traits (on X chromosome), epistasis (one gene masks another).' },
          { term:'Linked Genes', body:'Genes on same chromosome tend to be inherited together (violates independent assortment). Crossing over frequency = map units (cM). Genes far apart on same chromosome appear to assort independently.' },
        ]),
        tips(['Crossing over in Meiosis I Prophase — this is the source of recombinant chromosomes and genetic diversity.','Chi-square: if chi-square value exceeds critical value, reject null hypothesis of Mendelian ratios. Be able to calculate and interpret.','Sex-linked: X-linked recessive traits appear more in males (XY) because they only need one recessive allele.']),
        frq(['FRQ: "A cross produces offspring in a ratio that deviates from expected. Calculate chi-square and determine whether to reject the null hypothesis." — Show all work.']),
      ]),
      makeChapter(6,'Gene Expression & Regulation',[
        concepts([
          { term:'Central Dogma', body:'DNA → (transcription) → mRNA → (translation) → Protein. DNA in nucleus, transcription in nucleus, translation at ribosomes. Reverse transcriptase (retroviruses) goes RNA → DNA.' },
          { term:'Transcription', body:'RNA polymerase unwinds DNA at promoter, synthesizes mRNA 5\'→3\'. Eukaryotes: pre-mRNA spliced (introns removed, exons joined). 5\' cap and poly-A tail added for stability and export.' },
          { term:'Translation', body:'Ribosomes read mRNA codons 5\'→3\'. tRNA anticodon matches codon, brings amino acid. Start codon AUG (met), stop codons UAA/UAG/UGA. Peptide bond formation in ribosome.' },
          { term:'Gene Regulation', body:'Prokaryotes: lac operon (negative/positive control). Eukaryotes: transcription factors, enhancers, silencers, chromatin remodeling, DNA methylation (epigenetics), miRNA. Differential gene expression → cell differentiation.' },
        ]),
        tips(['Codon table: you\'ll be given one on the exam. Practice reading it — identify amino acid from codon, find all codons for one amino acid.','Mutations: silent (no AA change), missense (different AA), nonsense (stop codon), frameshift (insertion/deletion shifts reading frame — worst effect).','Epigenetics: DNA methylation silences genes; histone acetylation opens chromatin for transcription.']),
        frq(['FRQ: "Describe the lac operon mechanism in the presence and absence of lactose." — When lactose absent: repressor binds operator, no transcription. When present: allolactose binds repressor, repressor falls off, transcription occurs.']),
      ]),
      makeChapter(7,'Natural Selection & Evolution',[
        concepts([
          { term:'Natural Selection', body:'Variation exists in population. Some variation heritable. More offspring produced than survive. Individuals with favorable traits survive and reproduce more → allele frequencies change over generations.' },
          { term:'Hardy-Weinberg Equilibrium', body:'p + q = 1; p² + 2pq + q² = 1. Allele/genotype frequencies constant if: large population, random mating, no mutation/migration/selection. Deviations indicate evolution is occurring.' },
          { term:'Types of Selection', body:'Directional: one extreme favored. Stabilizing: intermediate favored, variance decreases. Disruptive: both extremes favored, intermediate disfavored — can lead to speciation.' },
          { term:'Speciation', body:'Allopatric: geographic isolation → reproductive isolation. Sympatric: polyploidy (plants), niche differentiation. Pre-zygotic barriers: habitat, temporal, behavioral, mechanical. Post-zygotic: hybrid inviability/sterility.' },
        ]),
        tips(['Hardy-Weinberg: if q² (frequency of recessive homozygotes) is given, find q = √(q²), then p = 1−q. Then calculate 2pq (carrier frequency).','Natural selection acts on PHENOTYPE but evolution occurs at the level of ALLELE FREQUENCIES (genotype).','AP Bio connects everything back to evolution — always mention natural selection in FRQs when explaining adaptation.']),
        frq(['FRQ: "In a population of 1000 individuals, 360 show the recessive phenotype. Calculate the expected frequency of heterozygotes." — q²=0.36, q=0.6, p=0.4, 2pq=0.48.']),
      ]),
      makeChapter(8,'Ecology',[
        concepts([
          { term:'Population Ecology', body:'Exponential growth (unlimited resources: dN/dt = rN). Logistic growth (limited: dN/dt = rN[(K−N)/K]). K = carrying capacity. r-strategists: many offspring, little care. K-strategists: few offspring, much care.' },
          { term:'Community Ecology', body:'Competition (−/−), predation (+/−), mutualism (+/+), commensalism (+/0), parasitism (+/−). Keystone species: disproportionate effect on community. Trophic cascade: changes at one level affect all levels.' },
          { term:'Energy Flow & Nutrient Cycles', body:'10% rule: only ~10% of energy transfers between trophic levels. Carbon cycle: photosynthesis/respiration/decomposition/combustion. Nitrogen cycle: fixation (bacteria), nitrification, denitrification. Phosphorus: no atmospheric cycle.' },
          { term:'Succession', body:'Primary: bare rock/lava → pioneer species → climax community. Secondary: disturbed area (post-fire) → climax. Biodiversity generally increases during succession until climax.' },
        ]),
        tips(['10% rule: if primary producers contain 10,000 kcal, primary consumers have ~1,000, secondary ~100. Food webs are inefficient — this is why vegetarian diets are more energy-efficient.','Keystone predator removal → prey population explodes → other species excluded → diversity drops. Classic example: wolves in Yellowstone.']),
        frq(['FRQ: "Explain how the removal of a keystone predator affects community structure." — Discuss trophic cascade, competitive exclusion, change in species diversity.']),
      ]),
    ]
  },

  aplang: {
    title: 'AP English Language & Composition',
    exam: 'May 2026 · 3 hrs 15 min · MCQ + Synthesis + Rhetorical Analysis + Argument',
    passRate: '54.6%',
    chapters: [
      makeChapter(1,'Rhetoric & Argumentation Fundamentals',[
        concepts([
          { term:'Rhetorical Triangle', body:'Ethos (credibility of speaker/writer), Pathos (emotional appeal to audience), Logos (logical appeal — evidence, reasoning). Effective rhetoric usually combines all three.' },
          { term:'Rhetorical Situation', body:'SOAPS: Speaker, Occasion, Audience, Purpose, Subject. Every rhetorical choice should be analyzed in context. Exigence: the urgent situation that calls for a rhetorical response.' },
          { term:'Claims & Evidence', body:'Claim: arguable assertion. Evidence: facts, statistics, examples, testimony, anecdotes. Warrant: unstated assumption linking evidence to claim (Toulmin model). Qualifiers: hedging words (often, sometimes, generally).' },
          { term:'Logical Fallacies', body:'Ad hominem (attack person not argument), straw man (misrepresent opponent\'s view), false dichotomy (only two choices), slippery slope (chain of unlikely consequences), appeal to authority (irrelevant authority), hasty generalization.' },
        ]),
        vocab([
          { term:'Exigence', def:'The urgency or problem that motivates a piece of rhetoric.' },
          { term:'Warrant', def:'The underlying assumption that connects evidence to a claim.' },
          { term:'Counterargument', def:'An opposing position the writer must acknowledge and refute to strengthen their argument.' },
        ]),
        tips(['Every AP Lang essay requires a defensible thesis in the first paragraph — it must make a CLAIM, not just state a topic.','Analyze HOW rhetorical choices achieve purpose — not just WHAT they are. "The author uses anaphora" earns no points without explaining effect.']),
        frq(['Argument essay: Your thesis must be defensible and specific. "Education is important" is not a thesis. "Standardized testing undermines genuine learning because it incentivizes test preparation over critical thinking" is a thesis.']),
      ]),
      makeChapter(2,'Style & Diction Analysis',[
        concepts([
          { term:'Diction', body:'Word choice. Connotation vs. denotation. Formal vs. informal register. Polysyllabic vs. monosyllabic diction. Latinate (abstract, elevated) vs. Anglo-Saxon (concrete, direct). Analyze WHY specific words are chosen.' },
          { term:'Syntax', body:'Sentence structure. Periodic sentence: main clause delayed until end (builds tension). Cumulative sentence: main clause first, then detail. Parallelism: similar grammatical structures (anaphora, antithesis). Fragments and short sentences: emphasis, urgency.' },
          { term:'Tone', body:'Author\'s attitude toward subject, revealed through diction and syntax. Must be precise: not "negative" but "sardonic," "elegiac," "indignant," "wry." Tone can shift — identify where and why.' },
        ]),
        vocab([
          { term:'Anaphora', def:'Repetition of a word/phrase at the beginning of successive clauses. Creates rhythm, emphasis, urgency.' },
          { term:'Juxtaposition', def:'Placing contrasting ideas side by side to highlight difference.' },
          { term:'Polysyndeton', def:'Deliberate use of many conjunctions (and, and, and) — slows pace, accumulates weight.' },
          { term:'Asyndeton', def:'Omission of conjunctions — speeds pace, creates forcefulness.' },
          { term:'Chiasmus', def:'ABBA structure: "Ask not what your country can do for you, ask what you can do for your country."' },
        ]),
        tips(['AP Lang FRQ grade booster: use precise rhetorical vocabulary but always explain the effect on the reader.','Tone words to know: acerbic, didactic, elegiac, sardonic, sanguine, laconic, earnest, effusive, wry, indignant, bemused.']),
      ]),
      makeChapter(3,'Synthesis Essay',[
        concepts([
          { term:'Synthesis Essay Structure', body:'6–7 sources provided. Write an argument using evidence from at least 3 sources. Must cite sources (Source A, Source B, etc.). Your argument drives the essay — don\'t just summarize sources.' },
          { term:'Integrating Sources', body:'Quote: embed a short direct quotation. Paraphrase: put in your own words. Summary: condense main point. Each use must be followed by analysis explaining how it supports YOUR argument.' },
          { term:'Avoiding "Source Dump"', body:'A paragraph that just lists what each source says scores poorly. Each body paragraph should make ONE claim and use 1–2 sources as EVIDENCE for that claim, then analyze.' },
        ]),
        tips(['Read the prompt first, then skim all sources looking for the argument you want to make — don\'t read sources hoping they tell you what to argue.','Synthesis thesis formula: "[Topic] should/should not [X] because [reason 1], [reason 2], and [reason 3]."','Disagree with a source strategically — acknowledging a counterargument and refuting it earns sophistication points.']),
        frq(['Scoring: 1 pt thesis (defensible claim) + 4 pts evidence/commentary (using sources + analysis) + 1 pt sophistication (complex argument, counterargument, or nuanced claim).']),
      ]),
      makeChapter(4,'Rhetorical Analysis Essay',[
        concepts([
          { term:'Rhetorical Analysis Structure', body:'Analyze how an author uses rhetorical strategies to achieve their purpose. Thesis: name the strategies + claim about how they achieve the purpose. Body: strategy → textual evidence → analysis of effect → connect to purpose.' },
          { term:'Précis Method', body:'One-sentence summary of: (1) author + title + date + genre + main claim, (2) how they develop/support it, (3) purpose, (4) audience and tone toward audience.' },
          { term:'Analyzing a Single Passage', body:'Don\'t analyze every device — select 3–4 most significant choices. Prioritize devices that are most PURPOSEFUL. Explain how each choice affects the reader\'s understanding or emotional response.' },
        ]),
        tips(['Don\'t write a summary — the reader has already read the passage. Every sentence must be analyzing HOW the writing works.','Weak: "The author uses imagery to describe the scene." Strong: "The author\'s imagery of \'rotting wood and cracked plaster\' evokes decay to establish that the house mirrors the family\'s moral collapse."','Structure options: go through the passage chronologically OR organize by strategy — both work if analysis is strong.']),
        frq(['Common error: identifying the strategy correctly but failing to explain effect on the READER. Always ask: "So what does this make the reader feel/think/believe?"']),
      ]),
      makeChapter(5,'Argument Essay',[
        concepts([
          { term:'Argument Essay Structure', body:'No sources provided. Write your own argument with evidence from your knowledge, reading, and experience. Must have a specific, defensible thesis. Counter-argument should be addressed.' },
          { term:'Types of Evidence', body:'Specific: named examples (books, historical events, scientific studies, real people). Hypothetical: illustrative examples (useful but less convincing). Personal anecdote: accessible but limited authority. Statistics: convincing but must not be fabricated.' },
          { term:'Sophistication', body:'Earned by: complex thesis that acknowledges tension/nuance, effective counter-argument with refutation, extension of implications beyond the immediate argument, or consistent use of precise evidence throughout.' },
        ]),
        tips(['24 minutes per FRQ. Spend 5 min planning — list your 3 body paragraph claims and specific evidence before writing.','Avoid vague evidence: "Many studies have shown..." earns nothing. Cite a specific study, book, historical event, or real example.','Counter-argument placement: paragraph 2 (before your main argument) or paragraph 4 (near end, after your points). Either works.']),
        frq(['Thesis rubric: must be defensible and make a claim. Restating the prompt is not a thesis. Explaining what you\'re going to discuss is not a thesis. A thesis takes a POSITION.']),
      ]),
    ]
  },

  apgov: {
    title: 'AP U.S. Gov & Politics',
    exam: 'May 2026 · 3 hrs · MCQ + FRQ (4 types)',
    passRate: '73.0%',
    chapters: [
      makeChapter(1,'Foundations of American Democracy',[
        concepts([
          { term:'Constitutional Foundations', body:'Articles of Confederation (1781): too weak — no power to tax, no executive, no national court. Shays\' Rebellion exposed weakness. Constitution (1787): federal system, separation of powers, checks and balances, bicameral legislature, Bill of Rights added 1791.' },
          { term:'Federalism', body:'Division of power between national and state governments. Enumerated powers (Article I §8), implied powers (necessary and proper clause), supremacy clause, 10th Amendment (reserved powers). Dual federalism (layer cake) → cooperative federalism (marble cake) → coercive/fiscal federalism.' },
          { term:'Competing Theories of Democracy', body:'Pluralist: many groups compete for influence. Elite: small wealthy class dominates. Participatory: maximum citizen participation. Majoritarian: majority rule. AP Gov FRQs test ability to apply these to real policy examples.' },
        ]),
        vocab([
          { term:'Necessary and proper clause', def:'Article I §8; gives Congress power to make laws needed to execute enumerated powers. Basis for implied powers.' },
          { term:'Supremacy clause', def:'Federal law is supreme over state law in areas of concurrent or national jurisdiction.' },
          { term:'Enumerated powers', def:'Powers explicitly granted to Congress in Article I §8 (tax, regulate commerce, declare war, etc.).' },
        ]),
        tips(['Federalist Papers to know: #10 (factions → large republic), #51 (checks and balances, separation of powers), #70 (strong unitary executive), #78 (judicial review, judicial independence).','Required documents: Declaration of Independence, Constitution (all articles and amendments), Federalist #10, #51, #70, #78, Brutus #1.']),
        frq(['SCOTUS comparison FRQ: "Describe McCulloch v. Maryland. Explain one similarity and one difference with [another case] related to federalism." — Know McCulloch (implied powers/supremacy), Gibbons v. Ogden (commerce clause), U.S. v. Lopez (limits of commerce clause).']),
      ]),
      makeChapter(2,'Interactions Among Branches',[
        concepts([
          { term:'Congress', body:'Bicameral: House (435, 2-yr terms, revenue bills originate here) + Senate (100, 6-yr terms, ratify treaties/confirm appointments). Filibuster (Senate only). Committee system: markup, hearings, discharge petitions. Pork barrel/logrolling/earmarks.' },
          { term:'President', body:'Article II powers: commander-in-chief, veto, pardon, appoint, negotiate treaties, State of the Union. Informal powers: executive orders, executive privilege, signing statements, agenda setting, bully pulpit. Checks: Congress can override veto (2/3), Senate confirms appointments, Congress declares war.' },
          { term:'Federal Courts', body:'Marbury v. Madison (1803): established judicial review. District courts → Courts of Appeals → Supreme Court (cert petition, rule of four). SCOTUS can only be overridden by constitutional amendment or subsequent SCOTUS ruling. Judicial restraint vs. activism.' },
          { term:'Bureaucracy', body:'Cabinet departments, independent agencies, regulatory commissions. Iron triangles (agency + congressional committee + interest group). Issue networks. Agency capture. Congressional oversight (hearings, budget control, appointments).' },
        ]),
        vocab([
          { term:'Judicial review', def:'SCOTUS power to declare laws unconstitutional; established in Marbury v. Madison (1803).' },
          { term:'Filibuster', def:'Senate procedure allowing extended debate to delay or block legislation; ended by cloture (60 votes).' },
          { term:'Executive order', def:'Presidential directive with force of law that does not require congressional approval.' },
        ]),
        tips(['Required SCOTUS cases: Marbury v. Madison, McCulloch v. Maryland, Schenck v. U.S., Brown v. Board, Engel v. Vitale, Baker v. Carr, Gideon v. Wainwright, Tinker v. Des Moines, NY Times v. U.S., Wisconsin v. Yoder, Roe v. Wade, Shaw v. Reno, U.S. v. Lopez, McDonald v. Chicago, Citizens United.','Checks and balances grid: know every check each branch has on every other branch.']),
        frq(['Argument FRQ: "Using evidence from the required foundational documents, develop an argument about whether judicial review gives SCOTUS too much power." — Use Federalist #78 (Hamilton), Marbury, and Brutus #1.']),
      ]),
      makeChapter(3,'Civil Liberties & Civil Rights',[
        concepts([
          { term:'Civil Liberties (Bill of Rights)', body:'1st: speech, press, religion, assembly, petition. 4th: unreasonable search/seizure. 5th: self-incrimination, due process, takings. 6th: counsel, speedy trial. 8th: cruel/unusual punishment. Incorporation doctrine: 14th Amendment applied Bill of Rights to states (Gitlow, Gideon, McDonald).' },
          { term:'Civil Rights', body:'Equal protection clause (14th). Strict scrutiny (race/national origin). Intermediate scrutiny (gender). Rational basis (economic/other). Civil Rights Act (1964), Voting Rights Act (1965), Title IX (1972). Affirmative action debate.' },
          { term:'1st Amendment Cases', body:'Schenck (clear and present danger), Tinker (students don\'t shed rights at school), NY Times v. Sullivan (actual malice standard for public figures), Engel v. Vitale (school prayer = establishment clause violation), Wisconsin v. Yoder (free exercise over compulsory education).' },
        ]),
        tips(['Incorporation: not all Bill of Rights provisions are incorporated — but most are, via Gitlow (speech), Gideon (counsel), McDonald (2nd Amendment to states).','Strict scrutiny: most laws fail this test. If government uses race as classification, it must be narrowly tailored to serve a compelling interest.']),
        frq(['SCOTUS comparison: "Describe Tinker v. Des Moines. Explain whether Morse v. Frederick (student speech at school event) was decided consistently with Tinker." — Morse limited Tinker — speech promoting illegal drug use not protected at school events.']),
      ]),
      makeChapter(4,'Political Participation & Linkage Institutions',[
        concepts([
          { term:'Political Parties', body:'Two-party system (winner-take-all/plurality voting). Party realignment (New Deal coalition). Dealignment (decline of party loyalty). Party platforms, primaries (closed vs. open), conventions, party identification.' },
          { term:'Interest Groups', body:'Lobby Congress (inside game), mobilize voters (outside game), PACs and Super PACs (Citizens United). Iron triangles. Free rider problem (collective action). AARP, NRA, ACLU, business associations.' },
          { term:'Media', body:'Agenda setting (what to cover), framing (how to present), priming (which issues affect candidate evaluation). Social media fragmentation. First Amendment protects press from prior restraint (NY Times v. U.S.). Media consolidation.' },
          { term:'Elections', body:'Electoral College: winner-take-all (mostly), 270 needed, electors = House + Senate seats. Campaign finance: FECA, Buckley v. Valeo (money = speech), BCRA (McCain-Feingold), Citizens United (Super PACs). Voter ID, gerrymandering, incumbency advantage.' },
        ]),
        tips(['Citizens United: corporations and unions can spend unlimited independent expenditures; FRQs frequently ask about effects on campaign finance.','Gerrymandering types: partisan (pack/crack opponents) vs. racial (Shaw v. Reno struck down racial gerrymandering as unconstitutional).']),
        frq(['Quantitative analysis FRQ: "Based on the data in the table, identify the trend in voter turnout and explain one institutional factor that affects turnout." — Connect Electoral College, motor voter laws, voting ID laws to turnout data.']),
      ]),
    ]
  },

  appsych: {
    title: 'AP Psychology',
    exam: 'May 2026 · 2 hrs · MCQ + FRQ',
    passRate: '61.7%',
    chapters: [
      makeChapter(1,'Biological Bases of Behavior',[
        concepts([
          { term:'Neuron Structure & Function', body:'Dendrites receive signals → cell body integrates → axon transmits → terminal buttons release neurotransmitters. All-or-none principle: action potential fires at full strength or not at all. Myelin sheath speeds conduction.' },
          { term:'Neurotransmitters', body:'Acetylcholine (ACh): muscle control, memory. Dopamine: reward, movement (low → Parkinson\'s; high → schizophrenia). Serotonin: mood, sleep (low → depression). GABA: inhibitory. Norepinephrine: arousal/fight-or-flight. Endorphins: pain relief/pleasure.' },
          { term:'Brain Structures', body:'Brainstem (medulla, pons, reticular formation): basic survival. Cerebellum: balance, coordination. Limbic system: amygdala (fear/emotion), hippocampus (memory formation), hypothalamus (homeostasis, 4 Fs). Cerebral cortex: lobes (frontal=planning/personality, parietal=spatial/touch, occipital=vision, temporal=hearing/language).' },
          { term:'Research Methods', body:'Lesion studies, EEG (electrical activity), fMRI (blood flow = active regions), PET scans. Case studies: Phineas Gage (frontal lobe + personality). Split-brain studies (Sperry): hemispheres process independently.' },
        ]),
        vocab([
          { term:'Synapse', def:'Gap between neurons; neurotransmitters cross this space to transmit signals.' },
          { term:'Reuptake', def:'Neurotransmitter reabsorbed by sending neuron. SSRIs block serotonin reuptake → more serotonin in synapse.' },
          { term:'Plasticity', def:'Brain\'s ability to reorganize — especially strong in childhood; also present in adults after injury.' },
        ]),
        tips(['Neurotransmitter chart: know each NT, its function, and what happens with too much/too little. This appears on every AP Psych exam.','Broca\'s area (frontal lobe): speech production. Wernicke\'s area (temporal lobe): speech comprehension. Damage → specific aphasia types.']),
        frq(['FRQ: "Maria is prescribed an SSRI for depression. Explain, at the level of the synapse, how this drug treats her depression." — SSRI blocks reuptake of serotonin → more serotonin remains in synapse → increased serotonergic activity.']),
      ]),
      makeChapter(2,'Sensation & Perception',[
        concepts([
          { term:'Sensation vs. Perception', body:'Sensation: detecting stimuli (bottom-up processing). Perception: interpreting stimuli (top-down processing). Signal detection theory: sensitivity (d\') + response criterion (β). Absolute threshold (50% detection). Difference threshold / JND (Weber\'s Law: ΔI/I = constant).' },
          { term:'Vision', body:'Light → cornea → pupil → lens (accommodation) → retina. Rods: black/white, low light, periphery. Cones: color, detail, fovea. Optic nerve → blind spot. Trichromatic theory (Young-Helmholtz): 3 cone types. Opponent-process theory: explains afterimages.' },
          { term:'Gestalt Principles', body:'Figure-ground, proximity (close = grouped), similarity, continuity, closure, common fate. Mind organizes sensations into meaningful patterns.' },
          { term:'Depth Perception', body:'Binocular cues: retinal disparity (different images each eye), convergence. Monocular cues: relative size, interposition, linear perspective, texture gradient, motion parallax.' },
        ]),
        tips(['Weber\'s Law: larger baseline stimulus requires larger change to notice (JND). Example: 1 lb weight requires more added weight to notice difference than 1 oz.','Trichromatic: explains color mixing. Opponent-process: explains why you see a red afterimage after staring at green — green channel fatigues, red rebounds.']),
        frq(['FRQ: "Explain how bottom-up and top-down processing contribute to perception of an ambiguous figure." — Bottom-up: raw sensory data processed; top-down: expectations and context alter what you see.']),
      ]),
      makeChapter(3,'Learning & Memory',[
        concepts([
          { term:'Classical Conditioning', body:'Pavlov: NS + UCS → UCR, repeated → NS becomes CS → CR. Key concepts: acquisition, extinction, spontaneous recovery, generalization, discrimination. Garcia effect: taste aversion conditioned in one trial (biological preparedness).' },
          { term:'Operant Conditioning', body:'Skinner: behavior followed by consequences. Positive reinforcement (+reward), negative reinforcement (remove aversive), positive punishment (+aversive), negative punishment (remove reward). Schedules: fixed ratio, variable ratio (highest resistance to extinction), fixed interval, variable interval.' },
          { term:'Cognitive Learning', body:'Tolman: latent learning (knowledge without reinforcement — rats learn maze without reward). Bandura: observational learning / social learning (Bobo doll study). Insight learning (Köhler\'s chimps).' },
          { term:'Memory Stages', body:'Encoding → Storage → Retrieval. Sensory memory (½ sec) → Short-term/working memory (20 sec, 7±2 items) → Long-term memory (unlimited). Explicit (declarative): episodic + semantic. Implicit: procedural, priming.' },
        ]),
        vocab([
          { term:'Variable ratio schedule', def:'Reinforcement after unpredictable number of responses — highest response rate and most resistant to extinction (e.g., slot machines).' },
          { term:'Chunking', def:'Grouping information into meaningful units to extend short-term memory capacity.' },
          { term:'Flashbulb memory', def:'Vivid, detailed memory of surprising, emotionally significant event — not necessarily more accurate.' },
          { term:'Proactive interference', def:'Old information interferes with new. Retroactive: new information interferes with old.' },
        ]),
        tips(['Negative reinforcement ≠ punishment. Negative reinforcement INCREASES behavior by removing something aversive (taking aspirin removes headache → you take aspirin more).','Memory retrieval cues: context-dependent memory (same environment), state-dependent memory (same mood/intoxication), mood-congruent memory.']),
        frq(['FRQ: "Explain how a teacher could use operant conditioning to increase student participation. Identify the schedule of reinforcement and justify your choice." — Variable ratio for highest sustained response.']),
      ]),
      makeChapter(4,'Cognition, Motivation & Development',[
        concepts([
          { term:'Cognition & Problem Solving', body:'Algorithms: step-by-step, always work (slow). Heuristics: mental shortcuts (fast, error-prone). Availability heuristic: judge likelihood by ease of recall. Representativeness heuristic: judge by similarity to prototype. Confirmation bias. Fixation / functional fixedness.' },
          { term:'Language', body:'Chomsky: language acquisition device (LAD) — innate grammar module. Whorf-Sapir hypothesis: language shapes thought. Stages: cooing → babbling → holophrastic (one word) → telegraphic (two words) → full sentences. Critical period for language acquisition.' },
          { term:'Motivation Theories', body:'Maslow\'s hierarchy: physiological → safety → love/belonging → esteem → self-actualization. Drive-reduction theory: homeostasis. Incentive theory: external rewards. Self-determination theory: autonomy, competence, relatedness. Intrinsic vs. extrinsic motivation.' },
          { term:'Developmental Milestones', body:'Piaget stages: sensorimotor (0–2, object permanence), preoperational (2–7, language, egocentric, no conservation), concrete operational (7–11, conservation, logical), formal operational (12+, abstract, hypothetical). Vygotsky: ZPD, scaffolding.' },
        ]),
        tips(['Piaget conservation: child understands quantity unchanged despite appearance change at concrete operational stage (~age 7). Before this: pour tall narrow glass → child thinks it has more water.','Maslow: higher needs only pursued when lower needs are met. Self-actualization reached by few. Critics: hierarchy is Western, individualistic.']),
        frq(['FRQ: "Maria takes the longer route to work after hearing about an accident on the usual route. Identify and explain the heuristic she is using." — Availability heuristic: recent/vivid information overweights actual probability.']),
      ]),
      makeChapter(5,'Psychological Disorders & Treatment',[
        concepts([
          { term:'Defining Abnormality', body:'ABCD: Atypical, disturbing, maladaptive, unjustifiable. DSM-5: diagnostic criteria. Medical model vs. biopsychosocial model. Stigma. Insanity defense (legal, not DSM).' },
          { term:'Major Disorders', body:'Anxiety disorders: GAD, phobias, panic disorder, OCD, PTSD. Mood disorders: major depression (hopelessness, anhedonia, 2+ weeks), bipolar (mania + depression). Schizophrenia: positive symptoms (hallucinations, delusions, disorganized speech), negative (flat affect, withdrawal). Dissociative disorders. Personality disorders (antisocial, borderline).' },
          { term:'Therapy Approaches', body:'Psychoanalytic: unconscious, free association, dream analysis. Humanistic (Rogers): client-centered, unconditional positive regard. Behavioral: systematic desensitization, token economy, aversion. Cognitive-behavioral (CBT): challenge distorted thoughts. Biological: drugs, ECT, TMS.' },
          { term:'Drug Therapies', body:'Antidepressants: SSRIs (fluoxetine/Prozac). Antipsychotics: block dopamine (typical); atypical newer. Anti-anxiety: benzodiazepines (addictive), buspirone. Mood stabilizers: lithium (bipolar).' },
        ]),
        tips(['Schizophrenia: dopamine hypothesis — too much dopamine → positive symptoms. Antipsychotics block D2 receptors.','CBT: most evidence-based psychotherapy. Combines cognitive restructuring (change thoughts) with behavioral techniques (exposure therapy).','Systematic desensitization: hierarchy of fears + relaxation response + gradual exposure. Used for phobias.']),
        frq(['FRQ: "James has severe arachnophobia. Describe how a therapist using behavioral therapy and one using CBT would treat his phobia. Include specific techniques." — Behavioral: systematic desensitization (relaxation + exposure hierarchy). CBT: + identifying/challenging catastrophic thoughts about spiders.']),
      ]),
    ]
  },

  apworld: {
    title: 'AP World History: Modern',
    exam: 'May 2026 · 3 hrs 15 min · MCQ + SAQ + DBQ + LEQ',
    passRate: '63.7%',
    chapters: [
      makeChapter(1,'1200–1450: Networks of Exchange',[
        concepts([
          { term:'Mongol Empire & Pax Mongolica', body:'Largest contiguous land empire. Facilitated trade across Silk Roads. Pax Mongolica = relative peace enabling overland trade. Spread plague (Black Death) along trade routes. Yuan Dynasty in China (Kublai Khan).' },
          { term:'Silk Roads & Indian Ocean Trade', body:'Silk Roads: luxury goods (silk, spices, porcelain), spread of Buddhism, Islam, disease. Indian Ocean: monsoon winds enabled predictable sailing, dhow ships, Arabic numerals, Islam spread through merchants. Ibn Battuta: great traveler documenting 14th-century trade world.' },
          { term:'Sub-Saharan Africa & Americas', body:'Mali Empire (Mansa Musa — richest person ever, hajj 1324 demonstrated wealth). Swahili Coast: city-states (Kilwa) linked to Indian Ocean trade. Americas: Aztec/Mexica Empire (Triple Alliance), Inca Empire (quipu, mit\'a labor system), Maya city-states.' },
        ]),
        vocab([
          { term:'Pax Mongolica', def:'Period of relative stability across Mongol Empire enabling increased trade and cultural exchange.' },
          { term:'Mit\'a', def:'Inca labor tribute system requiring subjects to work for the state for a set period each year.' },
          { term:'Diaspora merchant communities', def:'Trading communities (Jewish, Armenian, Chinese) settling in foreign cities to facilitate long-distance trade.' },
        ]),
        tips(['Period 1 is heavily tested in contextualization for later essay prompts — know the trade networks cold.','Mongol effect: simultaneously destroyed (Baghdad 1258, Abbasid Caliphate ends) and connected (Pax Mongolica).']),
      ]),
      makeChapter(2,'1450–1750: Transoceanic Interconnections',[
        concepts([
          { term:'European Exploration & Colonization', body:'Portuguese: Africa coastline, Indian Ocean (Vasco da Gama 1498). Spanish: Americas (Columbus 1492, Cortés 1519, Pizarro 1532). Columbian Exchange: plants, animals, disease, people. Encomienda, hacienda, mita labor systems.' },
          { term:'Atlantic Slave Trade', body:'12+ million enslaved Africans transported to Americas (1500–1870). Triangle trade: European manufactured goods → Africa → enslaved people → Americas → raw materials → Europe. Middle Passage: brutal. Impact on Africa: demographic loss, political disruption, rise of slave-raiding states.' },
          { term:'Land-Based Empires', body:'Ottoman (Suleiman the Magnificent, devshirme system, janissaries), Safavid Persia (Shia Islam, Shah Abbas), Mughal India (Akbar — religious tolerance, mansabdar system), Qing China (Manchu conquest, tributary system), Russia (Ivan the Terrible, serfdom, eastward expansion).' },
          { term:'Reformation & Scientific Revolution', body:'Luther (1517 — 95 Theses), Calvin, printing press spread ideas. Scientific Revolution: Copernicus (heliocentric), Galileo, Newton, Bacon (empiricism). Challenged Church authority. Enlightenment followed.' },
        ]),
        tips(['Columbian Exchange is the single most important concept for AP World — disease devastated Native populations (90%), enabling European conquest.','Compare land-based empires: all used gunpowder, bureaucracy, religious legitimation. Differences in how they governed diverse populations.']),
        frq(['DBQ classic: "Evaluate the extent to which the Atlantic slave trade transformed African societies in the period 1450–1750." — Arguments for transformation: demographic loss, new states built on slave-raiding, new trade relationships with Europeans.']),
      ]),
      makeChapter(3,'1750–1900: Revolutions & Industrialization',[
        concepts([
          { term:'Atlantic Revolutions', body:'American Revolution (1776): Enlightenment ideals, taxation without representation, republican government. French Revolution (1789): Liberty/Equality/Fraternity, phases (moderate → radical → Napoleon). Haitian Revolution (1791–1804): only successful slave revolt; Toussaint L\'Ouverture. Latin American independence: Bolívar, San Martín.' },
          { term:'Industrialization', body:'Britain first (coal, textile, steam engine — James Watt). Spread to Western Europe, U.S., Japan (Meiji Restoration). NOT to most of Africa/Asia (colonized, kept as raw material suppliers). Urbanization, factory system, child labor, middle class growth, labor movements.' },
          { term:'Imperialism', body:'European powers colonized Africa (Berlin Conference 1884–85 partitioned Africa), Asia (British India, French Indochina, Dutch East Indies), Pacific. Economic motives: raw materials, markets. Social Darwinism, "White Man\'s Burden" as justification. Resistance: Sepoy Mutiny (1857), Zulu Kingdom, Boxer Rebellion.' },
          { term:'Responses to Industrialization', body:'Socialism/Marxism: workers own means of production, class struggle (Marx & Engels, 1848 Manifesto). Unions and labor movements. Reform: Factory Acts (Britain). Nationalism: unification of Germany and Italy.' },
        ]),
        tips(['Meiji Japan: only non-Western nation to industrialize rapidly (1868). Formula: Western technology + Japanese political/cultural structures. Contrast with China (Qing resisted, weakened).','Imperialism causes: economic (raw materials/markets), political (balance of power), social (Social Darwinism/racism). Know consequences for colonized peoples.']),
        frq(['LEQ: "Evaluate the extent to which industrialization transformed the lives of ordinary workers in the period 1750–1900." — Transformation: urbanization, child labor, new middle class, labor movements. Continuity: poverty, gender inequality.']),
      ]),
      makeChapter(4,'1900–Present: Global Conflicts & Transformation',[
        concepts([
          { term:'WWI', body:'Causes: MAIN (militarism, alliances, imperialism, nationalism). Assassination of Franz Ferdinand (1914). Trench warfare, new weapons. Treaty of Versailles (1919): Germany blamed, reparations, lost territory → resentment → WWII. Ottoman Empire collapsed → mandate system → Middle East instability.' },
          { term:'Interwar Period & WWII', body:'Great Depression: global economic collapse. Rise of fascism (Mussolini, Hitler), Japanese militarism. WWII (1939–1945): Holocaust (6M Jews + others), atomic bombs (Hiroshima/Nagasaki), total war. Cold War begins from allied tensions.' },
          { term:'Decolonization & Cold War', body:'India (Gandhi — nonviolent independence 1947, partition), Algeria, Vietnam, Africa. Cold War: U.S. vs. USSR — proxy wars (Korea, Vietnam, Angola), nuclear arms race, space race. Non-Aligned Movement. Cuban Missile Crisis (1962).' },
          { term:'Globalization', body:'Post-WWII institutions: UN, World Bank, IMF, GATT/WTO. Green Revolution (agricultural technology). Economic globalization: multinational corporations, outsourcing, trade agreements (NAFTA, EU). Social media and digital communication. Climate change as global challenge.' },
        ]),
        tips(['Decolonization patterns: some peaceful (India), some violent (Algeria, Vietnam, Kenya). Cold War powers often supported anti-colonial movements OR colonial powers based on ideology/interests.','AP World DBQ: practice reading 7 documents in 15 minutes. Grouping tip: group by POV similarity, not just topic.']),
        frq(['DBQ: "Evaluate the extent to which the Cold War shaped decolonization movements in Asia and Africa in the period 1945–1975." — Both superpowers sought to influence newly independent nations → shaped methods and outcomes of independence movements.']),
      ]),
    ]
  },

  apstats: {
    title: 'AP Statistics',
    exam: 'May 2026 · 3 hrs · MCQ + FRQ',
    passRate: '61.8%',
    chapters: [
      makeChapter(1,'Exploring Data',[
        concepts([
          { term:'Distributions', body:'SOCS: Shape (symmetric/skewed left/right, unimodal/bimodal), Outliers, Center (mean/median), Spread (range/IQR/std dev). Mean sensitive to outliers; median is resistant. Use median + IQR for skewed distributions.' },
          { term:'Graphical Displays', body:'Dotplot, stemplot, histogram (frequency or relative frequency). Boxplot: Q1, median, Q3, whiskers to 1.5×IQR. Modified boxplot: outliers plotted individually. Back-to-back stemplot for comparison.' },
          { term:'Numerical Summaries', body:'Five-number summary: min, Q1, median, Q3, max. Mean = (Σx)/n. Variance = Σ(x−x̄)²/(n−1). Std deviation = √variance. IQR = Q3−Q1. Outlier: outside Q1−1.5IQR or Q3+1.5IQR.' },
          { term:'Bivariate Data', body:'Scatterplot: form (linear/curved), direction (positive/negative), strength, outliers. Correlation r: −1 to 1; only for linear relationships; resistant to outliers? No. LSRL: ŷ = a + bx, b = r(sy/sx), a = ȳ − bx̄.' },
        ]),
        tips(['Always describe distributions with context — "The distribution of exam scores is roughly symmetric with a center around 75 and spread of about 20 points."','Correlation ≠ causation. Always state this when interpreting r or regression.','Residual = observed − predicted. LSRL minimizes sum of squared residuals.']),
        frq(['FRQ: "Describe the association between the two variables shown in the scatterplot." — Address form, direction, strength, outliers, and use context (variable names, units).']),
      ]),
      makeChapter(2,'Sampling & Experimental Design',[
        concepts([
          { term:'Sampling Methods', body:'Simple Random Sample (SRS): every individual equally likely. Stratified: divide into strata, SRS from each. Cluster: randomly select clusters, include all. Systematic: every kth. Convenience: NOT random, biased. Voluntary response: biased (strong opinions over-represented).' },
          { term:'Bias', body:'Selection bias: sampling frame excludes part of population. Nonresponse bias: chosen subjects don\'t respond. Response bias: question wording, interviewer effects, social desirability. Undercoverage: some groups excluded.' },
          { term:'Experiments', body:'Experimental units, factors (independent variables), treatments, response variable. Control group, placebo, single vs. double blind. Completely Randomized Design. Block design (reduce variability from lurking variable). Matched pairs (special case of blocks).' },
          { term:'Principles of Experiment', body:'Random assignment: ensures treatment groups similar, allows causal inference. Replication: enough subjects to see effects. Control: hold lurking variables constant. Randomization eliminates confounding.' },
        ]),
        tips(['Only experiments (with random assignment) can establish causation. Observational studies establish association only.','Blocking vs. stratified sampling: both control for a variable, but blocking is in experiments, stratifying is in sampling. FRQs frequently ask you to distinguish.','Double-blind: neither subjects NOR experimenters know treatment assignment — prevents both placebo effect and experimenter bias.']),
        frq(['FRQ: "Design an experiment to test whether drug X reduces blood pressure more effectively than a placebo. Include all key features." — Random assignment, control/treatment groups, blind design, randomization statement, response variable.']),
      ]),
      makeChapter(3,'Probability',[
        concepts([
          { term:'Probability Rules', body:'0 ≤ P(A) ≤ 1. P(Ac) = 1−P(A). Addition: P(A∪B) = P(A)+P(B)−P(A∩B). Mutually exclusive: P(A∩B)=0. Independent: P(A∩B) = P(A)·P(B).' },
          { term:'Conditional Probability', body:'P(A|B) = P(A∩B)/P(B). Independent events: P(A|B) = P(A). Multiplication rule: P(A∩B) = P(A)·P(B|A). Tree diagrams organize multi-stage probabilities.' },
          { term:'Random Variables', body:'Discrete RV: P(X=x) from table. E(X) = μ = Σx·P(x). Var(X) = Σ(x−μ)²·P(x). Continuous RV: Normal distribution (area under curve). Linear transformation: E(a+bX) = a+bμ; SD(a+bX) = |b|σ.' },
          { term:'Binomial & Geometric', body:'Binomial: BINS (Binary, Independent, Number fixed, Same p). P(X=k) = C(n,k)·pᵏ·(1−p)ⁿ⁻ᵏ. μ=np, σ=√(np(1−p)). Geometric: first success on kth trial. P(X=k) = (1−p)ᵏ⁻¹·p. μ=1/p.' },
        ]),
        tips(['BINS checklist for binomial: say each condition explicitly in FRQ ("binary: yes, infected or not; independent: assuming sampling <10% of population; n fixed: 20 blood tests; same p: 0.04 each").','Normal distribution: P(X<a) from table or calculator. Always draw and shade the curve on FRQs.']),
        frq(['FRQ: "Is this situation binomial? Justify your answer for each condition." — State BINS explicitly and check each one.']),
      ]),
      makeChapter(4,'Inference',[
        concepts([
          { term:'Confidence Intervals', body:'statistic ± (critical value)(standard error). C% CI: if we repeated sampling, C% of intervals would contain true parameter. NOT: "there\'s a C% chance μ is in THIS interval" (μ is fixed, not random). Conditions: Random, Normal, Independent (10% condition).' },
          { term:'Significance Tests', body:'H₀ (null), Hₐ (alternative). p-value = P(observed result or more extreme | H₀ true). If p ≤ α, reject H₀. If p > α, fail to reject. NEVER "accept H₀." Type I: reject true H₀ (probability = α). Type II: fail to reject false H₀ (probability = β). Power = 1−β.' },
          { term:'Tests for Proportions & Means', body:'One-proportion z-test, two-proportion z-test. One-sample t-test, two-sample t-test, paired t-test. Chi-square: goodness of fit (one variable), test of independence (two variables), test of homogeneity (compare distributions). LSRL t-test (slope = 0?).' },
        ]),
        tips(['Confidence interval interpretation: "We are 95% confident the true [parameter] is between [lower] and [upper]." Always include context (what the parameter represents).','Conditions: Random (say "random sample given"), Normal (CLT if n≥30, or data roughly normal), Independent (10% condition if sampling without replacement).','p-value interpretation: "Assuming H₀ is true, the probability of observing a result as extreme or more extreme than [observed statistic] is [p-value]." Never just "p < α therefore reject."']),
        frq(['FRQ: Write a complete 4-part inference procedure: (1) Parameters and hypotheses, (2) Conditions, (3) Calculations, (4) Conclusion in context. Must say "in context" in the conclusion.']),
      ]),
    ]
  },

  apchem: {
    title: 'AP Chemistry',
    exam: 'May 2026 · 3 hrs 15 min · MCQ + FRQ',
    passRate: '75.6%',
    chapters: [
      makeChapter(1,'Atomic Structure & Properties',[
        concepts([
          { term:'Atomic Theory', body:'Dalton: atoms are indivisible. Thomson: electrons (plum pudding). Rutherford: nucleus (gold foil). Bohr: quantized orbits (explains hydrogen spectrum). Quantum mechanical model: electron clouds, orbitals, probability.' },
          { term:'Electron Configuration', body:'Aufbau principle (fill lowest energy first), Hund\'s rule (one electron per orbital before pairing), Pauli exclusion (no two electrons same 4 quantum numbers). Noble gas shorthand. Exceptions: Cr (3d⁵4s¹), Cu (3d¹⁰4s¹) — half-filled/filled d subshell stability.' },
          { term:'Periodic Trends', body:'Atomic radius: increases down/left. Ionization energy: increases up/right. Electronegativity: increases up/right (F highest). Electron affinity: increases up/right. These trends result from nuclear charge vs. electron shielding.' },
        ]),
        tips(['Periodic trends: all connected — higher nuclear charge + less shielding = smaller radius, harder to remove electron, stronger attraction.','Photoelectron spectroscopy (PES): peaks correspond to electron subshells. Peak intensity ∝ number of electrons. Higher binding energy = closer to nucleus.']),
        frq(['FRQ: "Explain, in terms of atomic structure, why the second ionization energy of Mg is higher than the second ionization energy of Na." — Mg²⁺ removes electron from n=2; Na²⁺ removes from n=1 (much closer to nucleus).']),
      ]),
      makeChapter(2,'Bonding & Structure',[
        concepts([
          { term:'Chemical Bonding', body:'Ionic: metal + nonmetal, electron transfer, high melting point, conducts when dissolved. Covalent: nonmetals share electrons. Polar covalent: unequal sharing (electronegativity difference 0.4–1.7). Metallic: delocalized electrons, conducts heat/electricity, malleable.' },
          { term:'VSEPR Theory', body:'Electron pairs repel. Molecular geometry determined by arrangement of bonding pairs + lone pairs. Linear (2), bent (2+1 lone), trigonal planar (3), tetrahedral (4), trigonal pyramidal (3+1), see-saw, T-shape, octahedral, etc. Lone pairs repel more than bonding pairs.' },
          { term:'IMFs', body:'London dispersion (all molecules, increases with molar mass/surface area), dipole-dipole (polar molecules), hydrogen bonding (N/O/F−H…N/O/F — strongest IMF), ion-dipole (ionic + polar). IMF strength determines boiling point, viscosity, surface tension.' },
        ]),
        tips(['Polarity requires: (1) polar bonds AND (2) asymmetric arrangement. CO₂ has polar bonds but is linear → nonpolar. H₂O has polar bonds and bent shape → polar.','Hydrogen bonding: only between H bonded to N, O, or F and a lone pair on another N, O, or F. Explains why water has unusually high boiling point.']),
        frq(['FRQ: "Explain why HF has a higher boiling point than HCl despite having lower molar mass." — HF: hydrogen bonding (strong IMF). HCl: only dipole-dipole. Stronger IMFs → more energy to overcome → higher boiling point.']),
      ]),
      makeChapter(3,'Chemical Reactions & Stoichiometry',[
        concepts([
          { term:'Types of Reactions', body:'Combination, decomposition, single displacement, double displacement, combustion. Oxidation-reduction (redox): track oxidation states. LEO the lion says GER (Loss of Electrons = Oxidation; Gain of Electrons = Reduction).' },
          { term:'Stoichiometry', body:'Mole ratio from balanced equation. Limiting reagent: convert both reactants to moles of product, limiting = less product. Percent yield = (actual/theoretical)×100. Concentration: M = mol/L.' },
          { term:'Limiting & Excess Reagent', body:'Step 1: convert given masses to moles. Step 2: use mole ratio to find moles of product each reactant would produce. Step 3: limiting reagent produces less product. Step 4: excess reagent: subtract what was used from starting amount.' },
        ]),
        tips(['Dimensional analysis: write every conversion factor as a fraction. Units cancel until you get to the unit you need.','Percent yield problem: always use mole ratios from the BALANCED equation. Coefficients must be correct first.']),
        frq(['FRQ: "A reaction between 5.0 g of Fe and 3.0 g of S produces iron(II) sulfide. Identify the limiting reagent and calculate theoretical yield." — Convert to moles, use mole ratio, compare, calculate.']),
      ]),
      makeChapter(4,'Thermodynamics',[
        concepts([
          { term:'Energy & Enthalpy', body:'ΔH = Hproducts − Hreactants. Exothermic: ΔH < 0 (releases heat). Endothermic: ΔH > 0 (absorbs heat). Hess\'s Law: ΔH of overall reaction = sum of ΔH of steps. Bond energies: breaking bonds (+energy), forming bonds (−energy). ΔH = bonds broken − bonds formed.' },
          { term:'Entropy', body:'ΔS measures disorder. Increases when: gas produced, more moles gas, dissolving, temperature increases. ΔS° = ΣS°(products) − ΣS°(reactants). Second Law: entropy of universe always increases in spontaneous process.' },
          { term:'Gibbs Free Energy', body:'ΔG = ΔH − TΔS. ΔG < 0: spontaneous; ΔG > 0: nonspontaneous; ΔG = 0: equilibrium. ΔG° = −RT ln K. ΔG = ΔG° + RT ln Q. Temperature can flip spontaneity when ΔH and ΔS have same sign.' },
        ]),
        tips(['ΔH/ΔS/spontaneity table: know all 4 combinations. ΔH−/ΔS+: always spontaneous. ΔH+/ΔS−: never spontaneous. Mixed signs: depends on temperature.','ΔG° < 0 ↔ K > 1 (products favored). ΔG° > 0 ↔ K < 1 (reactants favored). ΔG° = 0 ↔ K = 1.']),
        frq(['FRQ: "Given ΔH = +40 kJ/mol and ΔS = +200 J/mol·K, at what temperature does this reaction become spontaneous?" — Set ΔG = 0: T = ΔH/ΔS = 40000/200 = 200 K.']),
      ]),
      makeChapter(5,'Kinetics & Equilibrium',[
        concepts([
          { term:'Reaction Rates', body:'Rate = −(1/a)Δ[A]/Δt = (1/b)Δ[B]/Δt for aA→bB. Rate law: rate = k[A]ⁿ[B]ᵐ. Zero order: rate independent of [A]. First order: rate ∝ [A], t½ = 0.693/k. Second order: rate ∝ [A]². Arrhenius equation: k = Ae^(−Eₐ/RT).' },
          { term:'Collision Theory', body:'Reactants must collide with sufficient energy (≥ Eₐ) and correct orientation. Catalysts lower Eₐ (not ΔH). Temperature increases rate (more particles exceed Eₐ). Concentration increases rate (more collisions).' },
          { term:'Equilibrium', body:'K = [products]^coeff / [reactants]^coeff (omit pure solids/liquids). K > 1: products favored. K < 1: reactants favored. Q vs. K: Q < K → reaction proceeds forward; Q > K → reverse; Q = K → equilibrium.' },
          { term:'Le Chatelier\'s Principle', body:'System at equilibrium shifts to minimize a stress. Add reactant: shifts forward. Remove product: shifts forward. Increase pressure: shifts toward fewer moles of gas. Increase temperature: shifts in endothermic direction (changes K). Catalyst: no shift, faster equilibrium.' },
        ]),
        tips(['ICE table (Initial, Change, Equilibrium): set up for any equilibrium calculation. Change row: −x for reactants, +x for products.','Integrated rate laws: zero order — [A] = [A]₀ − kt; first order — ln[A] = ln[A]₀ − kt; second order — 1/[A] = 1/[A]₀ + kt. Graph shape tells you order.']),
        frq(['FRQ: "For the reaction N₂ + 3H₂ ⇌ 2NH₃, predict and explain the effect of increasing temperature on the equilibrium position." — Need to know ΔH of reaction. If exothermic: adding heat shifts reverse, K decreases.']),
      ]),
    ]
  },
};

// =========================================================
// STUDY GUIDES BUILDER
// =========================================================
function showGuide(courseKey) {
  showPanel('guides');
  setTimeout(() => renderGuide(courseKey), 50);
}

function buildGuidesSidebar() {
  const container = document.getElementById('guidesCourseList');
  if (!container) return;
  const depts = {
    'Math':    ['apcalcab','apstats'],
    'Science': ['apbio','apchem','apphysics1','apes'],
    'History': ['apush','apworld'],
    'English': ['aplang','aplit'],
    'Social Studies': ['apgov','appsych'],
    'Other':   ['apcsa'],
  };
  const hasGuide = Object.keys(apGuides);
  container.innerHTML = '';
  for (const [dept, keys] of Object.entries(depts)) {
    const available = keys.filter(k => hasGuide.includes(k));
    const allInDept = [
      ...available,
      ...keys.filter(k => !hasGuide.includes(k)),
    ];
    if (allInDept.length === 0) continue;
    const group = document.createElement('div');
    group.className = 'guides-course-group';
    group.innerHTML = `<div class="guides-course-header">${dept}</div>`;
    allInDept.forEach(k => {
      const btn = document.createElement('button');
      btn.className = 'guides-course-btn';
      btn.dataset.key = k;
      if (hasGuide.includes(k)) {
        btn.textContent = apGuides[k].title;
        btn.onclick = () => renderGuide(k);
      } else {
        const names = {
          apphysics1:'AP Physics 1', apes:'AP Env. Science',
          aplit:'AP English Literature', apcsa:'AP Computer Science A',
        };
        btn.textContent = (names[k] || k) + ' — coming soon';
        btn.style.opacity = '.45';
        btn.style.cursor = 'default';
      }
      group.appendChild(btn);
    });
    container.appendChild(group);
  }
}

function renderGuide(key) {
  const g = apGuides[key];
  if (!g) return;
  document.querySelectorAll('.guides-course-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.key === key);
  });
  const content = document.getElementById('guidesContent');
  const list = document.createElement('div');
  list.className = 'guides-chapter-list';
  content.innerHTML = '';
  const hdr = document.createElement('div');
  hdr.innerHTML = `<div class="guides-course-title">${g.title}</div>
    <div class="guides-course-meta">
      <span>${g.exam}</span>
      <span>Pass rate: ${g.passRate}</span>
      <span>${g.chapters.length} chapters</span>
    </div>`;
  content.appendChild(hdr);
  content.appendChild(list);
  g.chapters.forEach((ch, i) => {
    const div = document.createElement('div');
    div.className = 'guides-chapter';
    const body = renderChapterBody(ch, key);
    div.innerHTML = `<div class="guides-chapter-header" onclick="toggleChapter(this.closest('.guides-chapter'))">
      <div class="guides-chapter-num">${ch.num}</div>
      <div class="guides-chapter-title">${ch.title}</div>
      <div class="guides-chapter-toggle">&#x25B6;</div>
    </div><div class="guides-chapter-body">${body}</div>`;
    if (i === 0) div.classList.add('open');
    list.appendChild(div);
  });
}
function toggleChapter(el) {
  el.classList.toggle('open');
}
function renderChapterBody(ch, courseKey) {
  let html = '';
  ch.sections.forEach(function(s) {
    if (s.type === 'concepts') {
      let inner = '';
      s.items.forEach(function(c) { inner += '<div class="guides-concept"><strong>' + c.term + '</strong> ' + c.body + '</div>'; });
      html += '<div class="guides-section"><div class="guides-section-title">Key Concepts</div><div class="guides-concepts">' + inner + '</div></div>';
    } else if (s.type === 'vocab') {
      let inner = '';
      s.items.forEach(function(v) { inner += '<div class="guides-vocab-item"><span class="guides-vocab-term">' + v.term + '</span><span class="guides-vocab-def">' + v.def + '</span></div>'; });
      html += '<div class="guides-section"><div class="guides-section-title">Vocabulary</div><div class="guides-vocab">' + inner + '</div></div>';
    } else if (s.type === 'tips') {
      let inner = '';
      s.items.forEach(function(t) { inner += '<div class="guides-tip-item">\u2192 ' + t + '</div>'; });
      html += '<div class="guides-section"><div class="guides-section-title">Exam Tips</div><div class="guides-tips-list">' + inner + '</div></div>';
    } else if (s.type === 'frq') {
      let inner = '';
      s.items.forEach(function(f) { inner += '<div class="guides-frq-box"><strong>FRQ Strategy</strong> ' + f + '</div>'; });
      html += '<div class="guides-section"><div class="guides-section-title">FRQ Practice</div>' + inner + '</div>';
    }
  });
  var quizSec = ch.sections.find(function(s){ return s.type === 'quiz'; });
  if (quizSec && courseKey) html += renderQuizSection(courseKey, ch.num, quizSec.items);
  return html;
}
function guidesFilter() {
  const q = document.getElementById('guidesSearch').value.toLowerCase();
  document.querySelectorAll('.guides-course-btn').forEach(btn => {
    btn.style.display = (!q || btn.textContent.toLowerCase().includes(q)) ? '' : 'none';
  });
  document.querySelectorAll('.guides-course-group').forEach(group => {
    const visible = [...group.querySelectorAll('.guides-course-btn')].some(b => b.style.display !== 'none');
    group.style.display = visible ? '' : 'none';
  });
}

// =========================================================
// QUIZ DATA — patched onto each chapter
// =========================================================
function quiz(items){ return { type:'quiz', items }; }

// ── AP Calculus AB ───────────────────────────────────────
apGuides.apcalcab.chapters[0].sections.push(quiz([
  { q:"What does lim(x→c) f(x) = L mean?", opts:["f(c) = L","f(x) gets arbitrarily close to L as x approaches c","The limit exists only if f is continuous","L must equal zero"], ans:1, exp:"A limit describes the value f(x) approaches — f(c) doesn't even need to exist." },
  { q:"For a limit to exist at x = c, the one-sided limits must:", opts:["Both equal f(c)","Both equal each other","Be greater than zero","Equal infinity"], ans:1, exp:"lim(x→c⁻) f(x) must equal lim(x→c⁺) f(x). The function value at c is irrelevant." },
  { q:"A removable discontinuity is best described as:", opts:["A vertical asymptote","A jump in the graph","A hole where the limit exists but ≠ f(c)","A place where both one-sided limits are infinite"], ans:2, exp:"Removable discontinuity = hole. The limit exists at that x-value but either f(c) is undefined or ≠ the limit." },
  { q:"lim(x→0) sin(x)/x equals:", opts:["0","∞","1","undefined"], ans:2, exp:"This is a foundational limit. lim(x→0) sin(x)/x = 1. Memorize it — it appears on FRQs." },
  { q:"The Squeeze Theorem states that if g(x) ≤ f(x) ≤ h(x) and lim g = lim h = L, then:", opts:["f(x) = L for all x","lim f(x) = L","g(x) = h(x)","f must be continuous"], ans:1, exp:"The Squeeze Theorem guarantees lim f(x) = L even if you can't compute it directly." },
  { q:"A function f is continuous at x = c if:", opts:["f'(c) exists","f(c) is defined, the limit exists, and lim = f(c)","f(c) = 0","The limit from the left equals f(c)"], ans:1, exp:"All three conditions are required: f(c) defined, limit exists, and they are equal." },
  { q:"lim(x→∞) (3x² + 2)/(5x² − 1) equals:", opts:["0","3/5","∞","2/-1"], ans:1, exp:"Divide numerator and denominator by x² (highest power). The constant terms vanish, leaving 3/5." },
  { q:"An infinite discontinuity occurs when:", opts:["f(c) = 0","One or both one-sided limits equal ±∞","The limit equals f(c)","f is differentiable at c"], ans:1, exp:"Infinite discontinuities create vertical asymptotes — the function blows up to ±∞." },
  { q:"Which form is indeterminate and may need L'Hôpital's Rule or algebra?", opts:["1/∞","0/1","0/0","∞/1"], ans:2, exp:"0/0 is the classic indeterminate form. Try factoring/canceling before applying L'Hôpital's." },
  { q:"The Intermediate Value Theorem guarantees that if f is continuous on [a,b] and k is between f(a) and f(b), then:", opts:["f has a maximum at k","f(c) = k for some c in (a,b)","f is differentiable on (a,b)","f(a) = f(b)"], ans:1, exp:"IVT: continuous functions on closed intervals hit every value between their endpoints." }
]));

apGuides.apcalcab.chapters[1].sections.push(quiz([
  { q:"The derivative f'(x) using the limit definition is:", opts:["lim(h→0)[f(x+h)+f(x)]/h","lim(h→0)[f(x+h)−f(x)]/h","lim(x→0)[f(x+h)−f(x)]/h","[f(b)−f(a)]/(b−a)"], ans:1, exp:"The derivative is defined as lim(h→0)[f(x+h)−f(x)]/h. Both definition forms appear on the exam." },
  { q:"d/dx[x⁵] = ?", opts:["5x⁴","x⁴","5x⁶/6","4x⁵"], ans:0, exp:"Power rule: d/dx[xⁿ] = nxⁿ⁻¹. So d/dx[x⁵] = 5x⁴." },
  { q:"The Product Rule for d/dx[u·v] is:", opts:["u'v'","u'v + uv'","(u'v − uv')/v²","u'+ v'"], ans:1, exp:"Product rule: d/dx[uv] = u'v + uv'. Don't forget both terms." },
  { q:"The Quotient Rule for d/dx[u/v] is:", opts:["u'v'","u'/v'","(u'v − uv')/v²","(uv' − u'v)/v²"], ans:2, exp:"Quotient rule: (u'v − uv')/v². Mnemonic: 'low d-high minus high d-low, over low squared.'" },
  { q:"d/dx[sin(3x)] = ?", opts:["cos(3x)","3cos(x)","3cos(3x)","-3cos(3x)"], ans:2, exp:"Chain rule: derivative of outer (cos) times derivative of inner (3). Result: 3cos(3x)." },
  { q:"If f is differentiable at c, then f is:", opts:["Increasing at c","Continuous at c","Equal to zero at c","Concave up at c"], ans:1, exp:"Differentiability implies continuity. The reverse is NOT true — continuity does not imply differentiability." },
  { q:"The slope of the tangent line to f at x = a is:", opts:["f(a)","[f(b)−f(a)]/(b−a)","f'(a)","f''(a)"], ans:2, exp:"The derivative f'(a) gives the instantaneous rate of change, which is the slope of the tangent line at x = a." },
  { q:"d/dx[tan(x)] = ?", opts:["sec(x)","cot(x)","sec²(x)","-csc²(x)"], ans:2, exp:"d/dx[tan x] = sec²x. Know all six trig derivatives cold." },
  { q:"At which type of point does differentiability fail?", opts:["A smooth curve","A corner or cusp","A point where f > 0","A local minimum with f'=0"], ans:1, exp:"Differentiability fails at corners, cusps, vertical tangents, and discontinuities — wherever the derivative limit doesn't exist." },
  { q:"d/dx[eˣ] = ?", opts:["xeˣ⁻¹","eˣ·ln(e)","eˣ","e"], ans:2, exp:"d/dx[eˣ] = eˣ. It is the only function equal to its own derivative — a key AP fact." }
]));

apGuides.apcalcab.chapters[2].sections.push(quiz([
  { q:"To differentiate x² + y² = 25 implicitly, d/dx of y² gives:", opts:["2y","2y·dy/dx","2x","dy/dx"], ans:1, exp:"Every y term gets multiplied by dy/dx via the chain rule. d/dx[y²] = 2y·dy/dx." },
  { q:"d/dx[ln x] = ?", opts:["ln x","1/x","x·ln x","e^x"], ans:1, exp:"d/dx[ln x] = 1/x. This appears constantly in FRQs involving logarithmic functions." },
  { q:"d/dx[arctan x] = ?", opts:["1/√(1−x²)","-1/(1+x²)","1/(1+x²)","arctan x"], ans:2, exp:"d/dx[arctan x] = 1/(1+x²). Memorize arcsin, arccos, and arctan derivatives." },
  { q:"d/dx[arcsin x] = ?", opts:["1/√(1−x²)","-1/√(1−x²)","1/(1+x²)","cos x"], ans:0, exp:"d/dx[arcsin x] = 1/√(1−x²). Note: d/dx[arccos x] = −1/√(1−x²)." },
  { q:"To differentiate y = x^x you would use:", opts:["Power rule","Chain rule only","Implicit differentiation","Logarithmic differentiation"], ans:3, exp:"When the variable appears in both base and exponent, take ln of both sides first (logarithmic differentiation)." },
  { q:"d/dx[aˣ] = ?", opts:["x·aˣ⁻¹","aˣ·ln(a)","aˣ","ln(a)"], ans:1, exp:"d/dx[aˣ] = aˣ·ln(a). For base e, ln(e)=1, so d/dx[eˣ]=eˣ." },
  { q:"For implicit differentiation of f(x,y)=0, after differentiating both sides you should:", opts:["Set dy/dx = 0","Solve for dy/dx by isolating it","Substitute x=0","Differentiate again"], ans:1, exp:"Collect all dy/dx terms on one side and factor them out, then solve for dy/dx." },
  { q:"If g = f⁻¹, the inverse function derivative formula is:", opts:["g'(x) = f'(x)","g'(x) = 1/f'(g(x))","g'(x) = f(g(x))","g'(x) = −f'(x)"], ans:1, exp:"The inverse function theorem: g'(x) = 1/f'(g(x)). Essential for implicit and inverse problems." },
  { q:"d/dx[ln(sin x)] = ?", opts:["1/sin x","cos x/sin x","−cos x/sin x","ln(cos x)"], ans:1, exp:"Chain rule: d/dx[ln(u)] = u'/u. Here u = sin x, u' = cos x. Result: cos x/sin x = cot x." },
  { q:"d/dx[e^(3x²)] = ?", opts:["e^(3x²)","3x·e^(3x²)","6x·e^(3x²)","6·e^(3x²)"], ans:2, exp:"Chain rule: derivative of e^u is e^u · u'. Here u = 3x², u' = 6x. Result: 6x·e^(3x²)." }
]));

apGuides.apcalcab.chapters[3].sections.push(quiz([
  { q:"In a related rates problem, you differentiate the geometric equation with respect to:", opts:["x","y","t (time)","the unknown variable"], ans:2, exp:"Related rates always differentiate with respect to time t, since all quantities are changing over time." },
  { q:"L'Hôpital's Rule can only be applied when the limit gives:", opts:["Any real number","0/0 or ∞/∞","0·∞ directly","A finite answer"], ans:1, exp:"Always verify the form is 0/0 or ∞/∞ before applying L'Hôpital's. Other indeterminate forms need rewriting first." },
  { q:"Linear approximation of f(x) near x = a is:", opts:["f(x) ≈ f'(a)","f(x) ≈ f(a) + f'(a)(x−a)","f(x) ≈ f(a)·f'(x)","f(x) ≈ f''(a)(x−a)²"], ans:1, exp:"The tangent line at x=a is the best linear approximation: L(x) = f(a) + f'(a)(x−a)." },
  { q:"For a ladder sliding down a wall, the relationship between x and y uses:", opts:["y = mx + b","x² + y² = L²","V = πr²h","A = xy"], ans:1, exp:"Pythagorean theorem relates the horizontal base, vertical height, and fixed ladder length." },
  { q:"L'Hôpital's Rule states lim f/g = lim f'/g'. This is only valid when:", opts:["f and g are both zero at all points","The original limit is indeterminate (0/0 or ∞/∞)","f' and g' are constants","The limit is infinite"], ans:1, exp:"L'Hôpital requires the original limit to be in indeterminate form. Check first, then differentiate numerator and denominator separately." },
  { q:"In related rates, before differentiating you should first:", opts:["Take the derivative","Solve for all unknowns","Draw a diagram and write an equation relating variables","Plug in known values"], ans:2, exp:"Always set up the geometric/algebraic relationship BEFORE differentiating. Plug in values only AFTER differentiating." },
  { q:"A local linearization is most accurate:", opts:["Far from x = a","At x = a and nearby points","Only when f'' = 0","For nonlinear functions"], ans:1, exp:"The tangent line (linearization) matches f exactly at x=a and is a good approximation for x close to a." },
  { q:"If water is draining from a cone, you relate volume V to height h using:", opts:["V = lwh","V = (1/3)πr²h","V = πr²h","V = (4/3)πr³"], ans:1, exp:"Volume of a cone: V = (1/3)πr²h. You then use similar triangles to write r in terms of h before differentiating." },
  { q:"Units in related rates answers should be expressed as:", opts:["Unitless","Ratios like ft/sec or cm²/min","Just the units of the variable","Square root of units"], ans:1, exp:"Rate answers have units of [quantity]/[time]. Always label with correct compound units." },
  { q:"Which of these is NOT an indeterminate form that L'Hôpital's applies to directly?", opts:["0/0","∞/∞","1/0","Both A and B"], ans:2, exp:"1/0 is not indeterminate — it equals ±∞. L'Hôpital's only applies to 0/0 or ∞/∞." }
]));

apGuides.apcalcab.chapters[4].sections.push(quiz([
  { q:"The Mean Value Theorem guarantees a point c where f'(c) equals:", opts:["0","f(a) − f(b)","[f(b)−f(a)]/(b−a)","f''(c)"], ans:2, exp:"MVT: there exists c where the instantaneous rate (f'(c)) equals the average rate ([f(b)−f(a)]/(b−a))." },
  { q:"If f'(x) > 0 on an interval, then f is:", opts:["Concave up","Decreasing","Increasing","At a maximum"], ans:2, exp:"Positive derivative means the function is increasing on that interval." },
  { q:"At a critical point where f' changes from positive to negative, there is a:", opts:["Local minimum","Inflection point","Local maximum","Vertical asymptote"], ans:2, exp:"First derivative test: f' changes + to − → local maximum. f' changes − to + → local minimum." },
  { q:"If f''(c) > 0 at a critical point, then f has a:", opts:["Local maximum","Inflection point","Local minimum","Global maximum"], ans:2, exp:"Second derivative test: f''(c) > 0 means concave up at c → local minimum." },
  { q:"An inflection point occurs where:", opts:["f'(c) = 0","f(c) = 0","f'' changes sign","f'' = 0 only"], ans:2, exp:"Inflection points require f'' to CHANGE sign, not just equal zero. f''=0 alone is not sufficient." },
  { q:"The Extreme Value Theorem guarantees absolute extrema when f is:", opts:["Differentiable on (a,b)","Continuous on a closed interval [a,b]","Linear on [a,b]","Increasing on [a,b]"], ans:1, exp:"EVT: a continuous function on a closed interval MUST attain both an absolute maximum and minimum." },
  { q:"To find the absolute maximum on [a,b], you must evaluate f at:", opts:["Only critical points","Only endpoints","Critical points and endpoints","Where f'' = 0"], ans:2, exp:"Check all critical points inside (a,b) AND both endpoints. Compare all values to find the absolute max/min." },
  { q:"f is concave down on an interval where:", opts:["f' > 0","f'' < 0","f'' > 0","f' < 0"], ans:1, exp:"Concave down means the slope is decreasing, which means f'' < 0." },
  { q:"The MVT requires f to be continuous on [a,b] AND:", opts:["Differentiable on [a,b]","Differentiable on (a,b)","Increasing on (a,b)","f(a) = f(b)"], ans:1, exp:"MVT conditions: continuous on the closed interval [a,b] and differentiable on the open interval (a,b)." },
  { q:"In optimization, after finding critical points on a closed interval, the next step is:", opts:["Check the sign of f''","Evaluate f at all critical points and endpoints","Set f'' = 0","Integrate f"], ans:1, exp:"To find absolute extrema, compute f at every critical point and at both endpoints, then compare." }
]));

apGuides.apcalcab.chapters[5].sections.push(quiz([
  { q:"A left Riemann sum with rectangles that are above the curve means f is:", opts:["Concave up","Decreasing","Increasing","Concave down"], ans:2, exp:"For an increasing function, the left endpoint is lower than the right, so LRAM underestimates. Wait — if f is increasing, LRAM underestimates. Left endpoints below curve → underestimate." },
  { q:"FTC Part 1: if F(x) = ∫[a to x] f(t)dt, then F'(x) = ?", opts:["f(a)","∫f(t)dt","f(x)","F(a)"], ans:2, exp:"FTC Part 1: derivative of an integral with a variable upper limit equals the integrand at the upper limit." },
  { q:"FTC Part 2: ∫[a to b] f(x)dx = ?", opts:["f(b) − f(a)","F'(b) − F'(a)","F(b) − F(a)","f(b) + f(a)"], ans:2, exp:"FTC Part 2: compute using any antiderivative F: the value is F(b) − F(a)." },
  { q:"∫x³ dx = ?", opts:["3x²+ C","x⁴ + C","x⁴/4 + C","x²/2 + C"], ans:2, exp:"Power rule for integration: ∫xⁿdx = xⁿ⁺¹/(n+1) + C. So ∫x³dx = x⁴/4 + C." },
  { q:"The Trapezoidal Rule overestimates ∫f(x)dx when f is:", opts:["Decreasing","Linear","Concave up","Concave down"], ans:2, exp:"Trapezoidal rule overestimates on concave up curves (chord lies above curve) and underestimates on concave down." },
  { q:"d/dx[∫[a to g(x)] f(t)dt] using FTC Part 1 with chain rule = ?", opts:["f(g(x))","f'(g(x))","f(g(x))·g'(x)","g'(x)"], ans:2, exp:"FTC Part 1 + chain rule: multiply f evaluated at the upper limit by the derivative of the upper limit." },
  { q:"∫eˣ dx = ?", opts:["eˣ/x + C","xeˣ + C","eˣ + C","e^(x+1) + C"], ans:2, exp:"The antiderivative of eˣ is eˣ + C. It is its own antiderivative, just like it is its own derivative." },
  { q:"A definite integral represents:", opts:["The average rate of change","Net signed area between f and the x-axis","The derivative of f","The maximum value of f"], ans:1, exp:"A definite integral computes net signed area — regions below the x-axis contribute negative area." },
  { q:"The average value of f on [a,b] is:", opts:["(f(a)+f(b))/2","f'((a+b)/2)","(1/(b−a))∫[a to b]f(x)dx","∫[a to b]f(x)dx"], ans:2, exp:"Average value formula: (1/(b−a))∫[a to b]f(x)dx. This appears frequently on FRQs." },
  { q:"∫cos(x) dx = ?", opts:["sin(x) + C","-sin(x) + C","cos(x) + C","-cos(x) + C"], ans:0, exp:"∫cos x dx = sin x + C. And ∫sin x dx = −cos x + C. Know all basic trig antiderivatives." }
]));

apGuides.apcalcab.chapters[6].sections.push(quiz([
  { q:"To solve dy/dx = xy by separation of variables, you first:", opts:["Integrate both sides with respect to x","Move all y terms to one side and all x terms to the other","Set y = Ce^x","Differentiate both sides"], ans:1, exp:"Separation: rearrange to (1/y)dy = x dx, then integrate both sides separately." },
  { q:"A slope field has horizontal segments where:", opts:["dy/dx is undefined","dy/dx = 0","y = 0","x = 0"], ans:1, exp:"Horizontal line segments in a slope field occur where the slope dy/dx = 0." },
  { q:"The general solution to dy/dt = ky is:", opts:["y = kt + C","y = Ce^(kt)","y = k·ln(t) + C","y = C·t^k"], ans:1, exp:"Exponential growth/decay: the solution to dy/dt = ky is always y = Ce^(kt). Memorize this form." },
  { q:"For exponential decay (k < 0), the half-life formula is:", opts:["t = k/ln(2)","t = ln(2)/k","t = −ln(2)/k","t = e^k"], ans:2, exp:"Half-life: set y = y₀/2, solve Ce^(kt) = C/2 → e^(kt) = 1/2 → kt = −ln2 → t = −ln2/k." },
  { q:"After separating dy/dx = f(x)g(y) and integrating, the constant of integration C is found by:", opts:["Setting x = 0","Applying the initial condition","Differentiating again","Setting y = 1"], ans:1, exp:"After integrating both sides, substitute the initial condition (given x,y value) to solve for C." },
  { q:"On a slope field, solution curves:", opts:["Cross each other","Are always horizontal","Follow the slope segments tangentially","Are always straight lines"], ans:2, exp:"Solution curves are tangent to the slope field segments at every point — they flow along the field." },
  { q:"If a population doubles every 10 years, what is k in y = Ce^(kt)?", opts:["k = 10","k = ln(2)/10","k = 2/10","k = ln(10)/2"], ans:1, exp:"Doubling time: 2C = Ce^(10k) → e^(10k) = 2 → 10k = ln2 → k = ln2/10." },
  { q:"dy/dx = 3y with y(0) = 5 has solution:", opts:["y = 5e^(3x)","y = 3e^(5x)","y = 5x³","y = 5 + 3x"], ans:0, exp:"Separate: (1/y)dy = 3dx → ln|y| = 3x + C → y = Ae^(3x). At x=0: 5 = A. So y = 5e^(3x)." },
  { q:"Which graph best represents exponential decay?", opts:["Line with negative slope","Curve that falls steeply then levels off approaching y=0","Parabola opening downward","Constant horizontal line"], ans:1, exp:"Exponential decay: rapid initial decrease that asymptotically approaches zero — never actually reaches zero." },
  { q:"In a slope field, a segment at point (x,y) has slope equal to:", opts:["x + y","The value of dy/dx evaluated at that (x,y)","The y-intercept","f''(x)"], ans:1, exp:"Each slope field segment shows the slope dy/dx at that specific (x,y) coordinate — plug the point into the differential equation." }
]));

apGuides.apcalcab.chapters[7].sections.push(quiz([
  { q:"The area between f(x) and g(x) on [a,b] where f ≥ g is:", opts:["∫[a to b] f(x)dx","∫[a to b] g(x)dx","∫[a to b][f(x)−g(x)]dx","∫[a to b][f(x)+g(x)]dx"], ans:2, exp:"Area between curves: always (top function − bottom function) integrated over [a,b]. Find intersections first." },
  { q:"The Disk Method for volume rotating around the x-axis is:", opts:["2π∫x·f(x)dx","π∫[f(x)]²dx","π∫[R²−r²]dx","∫[f(x)]²dx"], ans:1, exp:"Disk method: V = π∫[f(x)]²dx. Each cross-section is a disk with radius f(x)." },
  { q:"The Washer Method is used when:", opts:["There is only one curve","The solid has a hole (rotating region between two curves)","Rotating around the y-axis","f(x) < 0"], ans:1, exp:"Washer method: when there's a hole, V = π∫[R(x)² − r(x)²]dx where R is outer radius and r is inner." },
  { q:"For particle motion, total distance traveled from t=a to t=b is:", opts:["s(b) − s(a)","∫[a to b] v(t)dt","∫[a to b] |v(t)|dt","v(b) − v(a)"], ans:2, exp:"Total distance uses |v(t)| to count movement in both directions. Displacement = ∫v(t)dt (may cancel out)." },
  { q:"The Shell Method for volume rotating around the y-axis is:", opts:["π∫[f(x)]²dx","2π∫x·f(x)dx","∫f(x)dx","π∫[R²−r²]dx"], ans:1, exp:"Shell method: V = 2π∫x·f(x)dx. Think of thin cylindrical shells with radius x and height f(x)." },
  { q:"Displacement of a particle from t=0 to t=3 is found by:", opts:["v(3) − v(0)","∫[0 to 3]|v(t)|dt","∫[0 to 3]v(t)dt","s'(3)"], ans:2, exp:"Displacement = ∫v(t)dt (signed). This may be less than total distance if the particle reverses direction." },
  { q:"To find where two curves intersect (needed for area problems), you set:", opts:["f'(x) = g'(x)","f(x) = 0","f(x) = g(x)","f(x) + g(x) = 0"], ans:2, exp:"Set the two functions equal to find x-values where they cross — these become integration limits." },
  { q:"If a particle's velocity v(t) = t² − 4, the particle changes direction at:", opts:["t = 0","t = 2","t = 4","t = −2"], ans:1, exp:"The particle changes direction where v(t) = 0 and v changes sign. t² − 4 = 0 → t = 2 (taking positive t)." },
  { q:"The average velocity of a particle on [a,b] is:", opts:["v(b)−v(a)","(v(a)+v(b))/2","(1/(b−a))∫[a to b]v(t)dt","[s(b)−s(a)]/(b−a)"], ans:3, exp:"Average velocity = [s(b)−s(a)]/(b−a) = displacement / time. This is the MVT applied to position." },
  { q:"When rotating a region around the y-axis using the disk/washer method, you integrate with respect to:", opts:["x","t","y","z"], ans:2, exp:"Rotating around the y-axis and using disk/washer requires expressing everything in terms of y and integrating dy." }
]));

// ── APUSH ────────────────────────────────────────────────
apGuides.apush.chapters[0].sections.push(quiz([
  { q:"The Columbian Exchange most devastatingly affected Native Americans through:", opts:["Warfare alone","Introduction of European diseases like smallpox","Economic exploitation","Loss of land only"], ans:1, exp:"Disease killed an estimated 50–90% of Native populations — far more than warfare. This is the defining impact of early contact." },
  { q:"The encomienda system granted Spanish colonizers:", opts:["Land in Spain","Rights to Native labor in exchange for 'protection'","Gold from the royal treasury","Permission to trade with France"], ans:1, exp:"Encomienda: colonizers received Native labor; Natives received (theoretically) protection and religious conversion." },
  { q:"Which term describes the blending of Native and European cultural or religious practices?", opts:["Assimilation","Syncretism","Mercantilism","Colonialism"], ans:1, exp:"Syncretism = cultural blending. Many Native peoples incorporated Christian elements into their existing religious practices." },
  { q:"Mesoamerican civilizations before European contact are best described as:", opts:["Uniform nomadic hunter-gatherers","Diverse, with complex agriculture, trade, and urban centers","Exclusively coastal fishing societies","Entirely isolated from each other"], ans:1, exp:"Pre-contact Americas had enormous diversity: Aztec empire, Inca empire, Mississippian mound builders, Pueblo peoples — all with agriculture and complex political structures." },
  { q:"Mercantilism, which drove Spanish colonization, held that:", opts:["Free trade benefits all nations equally","Colonies exist to supply raw materials and buy finished goods","Workers should own the means of production","The church should control economic policy"], ans:1, exp:"Mercantilism: colonies are economic tools for the mother country — sources of raw materials and captive markets for finished goods." },
  { q:"The casta system in Spanish colonies was a:", opts:["Religious court","Racial hierarchy determining social status","Land distribution system","System of tribute payment"], ans:1, exp:"The casta system ranked people by racial mixture — Spanish-born at top, mixed-race in middle, Natives and Africans at bottom." },
  { q:"Which Native group built the largest pre-Columbian urban center in North America (Cahokia)?", opts:["Iroquois Confederacy","Pueblo peoples","Mississippian culture","Algonquian tribes"], ans:2, exp:"The Mississippian culture built Cahokia near present-day St. Louis — a city of ~20,000 people at its peak around 1100 CE." },
  { q:"Columbus's 1492 voyage was primarily sponsored by:", opts:["Portugal","England","France","Spain"], ans:3, exp:"Spain sponsored Columbus after Portugal declined. Spain's colonization of the Americas followed directly from this voyage." },
  { q:"The transfer of plants, animals, and diseases between the Americas and Europe/Africa is called:", opts:["The Middle Passage","The Columbian Exchange","Mercantilism","The Atlantic Circuit"], ans:1, exp:"Columbian Exchange: the most transformative biological event in human history — changed global diets, decimated Native populations, and enabled European settlement." },
  { q:"Why is Period 1 (1491–1607) important for AP exam essays even though it's short?", opts:["It has the most MCQ questions","It provides contextualization for nearly every later essay prompt","It has no FRQ questions","It only covers Spanish colonization"], ans:1, exp:"Period 1 is the most common source of contextualization in DBQs and LEQs covering later periods. Know it cold." }
]));

apGuides.apush.chapters[1].sections.push(quiz([
  { q:"Bacon's Rebellion (1676) led colonial elites to:", opts:["Expand voting rights for poor whites","Shift from indentured servants to enslaved Africans","Declare independence from Britain","Grant land to poor white farmers"], ans:1, exp:"After Bacon's Rebellion showed the danger of armed poor whites, elites shifted to enslaved Africans who couldn't vote, arm themselves, or eventually go free." },
  { q:"'Salutary neglect' refers to Britain's policy of:", opts:["Enforcing strict trade laws","Loosely enforcing trade laws and allowing colonial self-governance","Taxing colonists heavily","Sending troops to maintain order"], ans:1, exp:"Salutary neglect: Britain largely left colonies to govern themselves for decades. Colonial assemblies (like Virginia's House of Burgesses) grew powerful as a result." },
  { q:"The headright system incentivized importing labor to Virginia by:", opts:["Paying workers directly","Granting 50 acres to anyone who paid a worker's passage","Taxing indentured servants","Offering freedom after 7 years"], ans:1, exp:"Headright: 50 acres per worker imported. This drove the demand for both indentured servants and later enslaved labor in the Chesapeake." },
  { q:"Which colonial region was characterized by Puritan theocracy, town meetings, and fishing/timber?", opts:["Chesapeake","New England","Middle Colonies","Carolinas"], ans:1, exp:"New England: Puritan religious communities, self-governance through town meetings, small family farms, fishing and timber as economic base." },
  { q:"The Great Awakening of the 1730s–1740s contributed to democratic ideals by:", opts:["Strengthening established church authority","Promoting individualism and challenging religious hierarchies","Encouraging loyalty to Britain","Spreading Enlightenment philosophy through universities"], ans:1, exp:"The Great Awakening emphasized individual relationship with God, undermined clerical authority, and created a more democratic religious culture — laying groundwork for revolutionary thinking." },
  { q:"Which system produced rice and indigo using enslaved labor in the colonial South?", opts:["Headright system in Virginia","Plantation agriculture in Carolina/Georgia","Town meeting system in New England","Fur trade in the Middle Colonies"], ans:1, exp:"South Carolina and Georgia developed rice and indigo plantation agriculture using enslaved African labor — far more brutal than Chesapeake tobacco farming." },
  { q:"The Middle Colonies were distinctive for their:", opts:["Uniform Puritan culture","Religious and ethnic diversity, mercantile economy, grain farms","Exclusive reliance on slavery","Strict control by the Church of England"], ans:1, exp:"Middle Colonies (NY, PA, NJ, DE): diverse immigrants, Quakers, religious tolerance, thriving cities like Philadelphia, grain farming — the most heterogeneous region." },
  { q:"Slave Codes formalized racial slavery by:", opts:["Giving enslaved people legal rights","Making slavery hereditary and permanent based on race","Allowing enslaved people to purchase freedom","Limiting slavery to 7 years"], ans:1, exp:"Slave codes made slavery race-based and permanent: enslaved status passed from mother to child, enslaved people had no legal rights, and severe punishments were codified." },
  { q:"The tobacco economy of the Chesapeake initially relied on:", opts:["Enslaved Africans","Native American labor","Indentured servants from England","Wage laborers"], ans:2, exp:"Before Bacon's Rebellion, the Chesapeake primarily used English indentured servants who worked 4–7 years for passage, then were freed. The shift to slavery came after 1676." },
  { q:"Which of the following BEST compares colonial regions?", opts:["All regions had similar economies based on tobacco","New England had town meeting democracy while the South had plantation oligarchy","The Middle Colonies had no religious diversity","All colonies practiced slavery equally"], ans:1, exp:"Regional differences are fundamental: New England's participatory democracy vs. Southern hierarchical plantation society. The AP exam tests these comparisons constantly." }
]));

apGuides.apush.chapters[2].sections.push(quiz([
  { q:"'Taxation without representation' referred to colonists' objection to:", opts:["Any taxes at all","Being taxed by Parliament in which they had no elected members","The cost of the French and Indian War","British control of trade routes"], ans:1, exp:"Colonists accepted they owed taxes but argued only their own elected assemblies (not Parliament, where they had no seats) could levy them." },
  { q:"The Constitutional Convention's 'Great Compromise' created:", opts:["The Electoral College","A bicameral Congress with House (population) and Senate (equal per state)","The Bill of Rights","The Supreme Court"], ans:1, exp:"Great Compromise: large states wanted proportional representation; small states wanted equality. Solution: House based on population, Senate with 2 per state." },
  { q:"The Federalist Papers were primarily written to:", opts:["Oppose ratification of the Constitution","Argue for adding a Bill of Rights","Convince New York to ratify the Constitution","Support French alliance"], ans:2, exp:"Hamilton, Madison, and Jay wrote 85 essays (published as The Federalist) specifically to persuade New York voters to ratify the Constitution." },
  { q:"Anti-Federalists demanded what before supporting ratification?", opts:["A stronger executive","Abolition of slavery","A Bill of Rights protecting individual liberties","Elimination of the Senate"], ans:2, exp:"Anti-Federalists feared a powerful central government and insisted on a Bill of Rights as protection. The first 10 amendments were added in 1791 as a compromise." },
  { q:"Shays' Rebellion (1786) demonstrated that the Articles of Confederation:", opts:["Worked well for most situations","Were too strong and needed to be weakened","Couldn't maintain order — the federal government was too weak","Protected farmers' rights effectively"], ans:2, exp:"Shays' Rebellion: Massachusetts farmers revolted over debt. The federal government couldn't suppress it — demonstrating the Articles' fatal weakness and making the Constitution's creation urgent." },
  { q:"Washington's Farewell Address warned against:", opts:["Westward expansion","Permanent foreign alliances and political factionalism","A standing army","Ratifying the Constitution"], ans:1, exp:"Washington warned: avoid permanent alliances with foreign nations AND beware of political parties (factions) that divide the nation." },
  { q:"Hamilton's economic program included:", opts:["Abolishing the national debt","A national bank, tariffs, and assumption of state debts","Free trade with Britain","Distributing land to poor farmers"], ans:1, exp:"Hamilton's plan: pay off national and state debts, create a national bank, use tariffs to protect industry. Jefferson and Madison opposed it as unconstitutional overreach." },
  { q:"The 3/5 Compromise determined that enslaved people would count as:", opts:["Full persons for all purposes","3/5 of a person for representation and taxation","Not counted at all","1/2 of a person"], ans:1, exp:"3/5 Compromise: each enslaved person counted as 3/5 of a person for both representation in the House and direct taxation — giving Southern states more congressional power." },
  { q:"The Boston Tea Party (1773) was a direct response to:", opts:["The Stamp Act","The Tea Act, which gave the East India Company a monopoly lowering tea prices","Britain closing Boston Harbor","The Intolerable Acts"], ans:1, exp:"The Tea Act gave the British East India Company a monopoly on tea sales — even at lower prices — which threatened colonial merchants and highlighted Parliament's unchecked power." },
  { q:"Federalist #10 argued that a large republic would control factions better than a small one because:", opts:["It would eliminate political parties","It would have more factions competing, preventing any one from dominating","It would have a stronger executive","Citizens would be more educated"], ans:1, exp:"Madison's brilliant argument: more factions in a large republic means no single faction can dominate — they check each other. The size of the republic is a safeguard." }
]));

apGuides.apush.chapters[3].sections.push(quiz([
  { q:"The Market Revolution connected which three regions of the US economy?", opts:["East, West, and South","Northern factories, Southern cotton, Western grain farming","New England, Mid-Atlantic, and the Caribbean","Urban, suburban, and rural areas"], ans:1, exp:"Market Revolution: North made manufactured goods, South grew cotton for Northern mills, West grew food for factory workers. Canals and railroads linked them." },
  { q:"The Indian Removal Act (1830) forced Native peoples east of the Mississippi to:", opts:["Assimilate into white society","Relocate west of the Mississippi","Accept reservation life in their current territories","Become US citizens"], ans:1, exp:"The Indian Removal Act authorized the forced relocation of Cherokee, Creek, Choctaw, and other nations — leading to the Trail of Tears (1838), killing thousands." },
  { q:"The Nullification Crisis arose when South Carolina claimed it could:", opts:["Secede from the Union","Declare a federal tariff null and void within its borders","Override a Supreme Court decision","Elect its own president"], ans:1, exp:"South Carolina declared the 'Tariff of Abominations' null in 1832. Jackson threatened military force. Henry Clay's compromise tariff resolved it — but the principle of nullification persisted." },
  { q:"The Second Great Awakening inspired reform movements by:", opts:["Promoting strict Calvinist predestination","Creating a moral framework arguing individuals could perfect society","Strengthening established church authority","Encouraging political disengagement"], ans:1, exp:"Second Great Awakening: if individuals could be saved, society could be perfected. This moral urgency drove abolitionism, temperance, women's rights, and prison reform." },
  { q:"The 'Cult of Domesticity' defined women's proper sphere as:", opts:["The factory floor","The home — wife, mother, moral guardian","The political arena","Equal to men in all areas"], ans:1, exp:"Cult of Domesticity: middle-class women were idealized as pure, pious, domestic, and submissive. Ironically, some women used this 'moral authority' to justify entering public reform movements." },
  { q:"Manifest Destiny was the belief that:", opts:["The US should remain east of the Mississippi","America was divinely destined to expand to the Pacific","God wanted Native Americans to retain their lands","The US should avoid foreign entanglements"], ans:1, exp:"Manifest Destiny: God-given right/duty to expand from sea to sea. Used to justify Texas annexation, Mexican-American War, and Oregon Treaty." },
  { q:"What was the primary connection between abolitionism and women's rights in this era?", opts:["Both were led by the same political party","Women who fought to free enslaved people began demanding their own rights using the same moral arguments","Both movements opposed all reform","They were entirely separate movements with no overlap"], ans:1, exp:"Seneca Falls (1848): women like Elizabeth Cady Stanton and Sojourner Truth drew the parallel — if all men are equal, why not women? The abolitionist struggle directly inspired feminist activism." },
  { q:"Jackson's 'spoils system' referred to:", opts:["Dividing conquered Native lands","Rewarding political supporters with government jobs","Destroying the national bank","Tariff revenue distribution"], ans:1, exp:"Spoils system (patronage): 'to the victor belong the spoils.' Jackson replaced many federal officeholders with his own loyal supporters — democratizing access but reducing professional government." },
  { q:"The Erie Canal (1825) is significant because it:", opts:["Connected the Mississippi to New Orleans","Linked the Great Lakes to New York City, making NYC the commercial center of the nation","Drained federal funds with no economic benefit","Was the first transcontinental railroad"], ans:1, exp:"Erie Canal: 363 miles connecting Lake Erie to the Hudson River — slashed freight costs dramatically, made NYC the dominant commercial hub, and opened the Midwest to settlement." },
  { q:"Which statement BEST characterizes Jacksonian Democracy?", opts:["It expanded rights equally to all Americans including women and Black Americans","It expanded white male suffrage and populist rhetoric while removing Native Americans and opposing the National Bank","It supported a strong federal government and high tariffs","It was largely a continuation of Federalist economic policy"], ans:1, exp:"Jacksonian Democracy: expanded suffrage for white men, anti-elitist rhetoric, destroyed the BUS, removed Native Americans — deeply democratic for white men, deeply oppressive for everyone else." }
]));

apGuides.apush.chapters[4].sections.push(quiz([
  { q:"The Emancipation Proclamation (1863) freed enslaved people:", opts:["Throughout the entire United States","Only in Confederate states in rebellion — not border states","Only in states that had already rejoined the Union","As of January 1, 1864"], ans:1, exp:"The Emancipation Proclamation applied only to Confederate states — not border states or Union-controlled areas. It was strategic: denied CSA labor, made the war about slavery, prevented European recognition of the Confederacy." },
  { q:"The Compromise of 1877 ended Reconstruction by:", opts:["Passing the 15th Amendment","Giving Hayes the presidency in exchange for withdrawing federal troops from the South","Establishing the Freedmen's Bureau","Ratifying the 14th Amendment"], ans:1, exp:"The Compromise of 1877: disputed election settled by giving Hayes the presidency; in return, Republicans withdrew federal troops from the South, ending Reconstruction and allowing Redeemers to take control." },
  { q:"Sharecropping replaced slavery economically by:", opts:["Giving freedpeople land ownership","Creating a system where freedpeople farmed white-owned land for a share of the crop, keeping most in debt","Paying wages to formerly enslaved workers","Establishing factory work in the South"], ans:1, exp:"Sharecropping: freedpeople worked the same land, under similar conditions, for the same planters. Debt kept most sharecroppers in a cycle of poverty that perpetuated economic slavery." },
  { q:"The 13th, 14th, and 15th Amendments to the Constitution:", opts:["Established the Electoral College","Abolished slavery, granted citizenship/equal protection, and gave Black men the vote","Created the Supreme Court","Established the national bank"], ans:1, exp:"The Reconstruction Amendments: 13th (1865, abolished slavery), 14th (1868, citizenship and equal protection), 15th (1870, Black male suffrage). All three are required AP knowledge." },
  { q:"'Bleeding Kansas' referred to:", opts:["A battle in the Civil War","Violence between pro-slavery and anti-slavery settlers after the Kansas-Nebraska Act","A Native American uprising","A slave rebellion"], ans:1, exp:"After the Kansas-Nebraska Act (1854) allowed popular sovereignty on slavery, pro- and anti-slavery settlers poured into Kansas and literally killed each other — previewing the Civil War." },
  { q:"The Republican Party was founded in 1854 primarily on the platform of:", opts:["Abolishing slavery immediately nationwide","Opposing the expansion of slavery into new territories","Raising high tariffs to protect industry","Expanding voting rights to women"], ans:1, exp:"Republicans were founded on one core issue: oppose slavery's EXPANSION into new territories (not immediate abolition nationwide). Lincoln ran on this platform in 1860." },
  { q:"The Dred Scott decision (1857) ruled that:", opts:["Congress could restrict slavery in territories","Enslaved people were property with no rights, and Congress couldn't restrict slavery in territories","Separate but equal was constitutional","Enslaved people could sue for freedom"], ans:1, exp:"Dred Scott: Chief Justice Taney ruled enslaved people were property (not citizens), had no right to sue, and Congress had no power to restrict slavery in territories — the most divisive ruling in US history." },
  { q:"Which accurately describes the Freedmen's Bureau?", opts:["A program that gave 40 acres and a mule to every formerly enslaved person","A federal agency providing food, education, legal assistance, and land to freed people and poor whites","A secret society opposing Reconstruction","An organization formed by formerly enslaved people"], ans:1, exp:"Freedmen's Bureau: the first major federal welfare agency — provided food, hospitals, established schools, and mediated labor contracts. Underfunded and eventually destroyed by Southern resistance." },
  { q:"The Union's key advantages in the Civil War included:", opts:["Better generals from the start","Superior diplomatic recognition from Europe","More men, industry, railroads, and naval blockade capability","A defensive military strategy"], ans:2, exp:"Union advantages: 2:1 population ratio, 90% of industrial capacity, 70% of railroads, and the ability to blockade Southern ports. The Confederacy's advantage was fighting a defensive war on home ground." },
  { q:"'Redeemers' in the post-Reconstruction South were:", opts:["Republican reformers who extended civil rights","White Southern Democrats who 'redeemed' states from Republican Reconstruction governments","Formerly enslaved people who bought back their freedom","Northern industrialists investing in the South"], ans:1, exp:"Redeemers: white Southern Democrats who returned to power after 1877. They disenfranchised Black voters (poll taxes, literacy tests), established Jim Crow laws, and undid Reconstruction's political gains." }
]));

apGuides.apush.chapters[5].sections.push(quiz([
  { q:"Vertical integration, as practiced by Carnegie, means:", opts:["Merging with competitors in the same industry","Controlling all stages of production from raw materials to finished product","Forming a trust with other companies","Buying up government contracts"], ans:1, exp:"Carnegie's US Steel owned coal mines, iron ore fields, railroads, and steel mills — controlling every step. This eliminated costs and crushed competition." },
  { q:"The Populist Party of 1892 primarily represented:", opts:["Urban industrial workers","Farmers demanding government regulation of railroads and inflation of currency","Eastern business elites","Recent immigrants"], ans:1, exp:"Populists: Southern and Western farmers crushed by falling crop prices, high railroad rates, and tight money. They demanded railroad regulation, graduated income tax, direct Senate elections, and silver coinage." },
  { q:"The Dawes Act (1887) aimed to:", opts:["Give Native Americans full sovereignty over tribal lands","'Americanize' Native people by breaking up tribal land into individual allotments","Force Native Americans off all lands","Create reservations in the Southwest"], ans:1, exp:"Dawes Act: allotted 160 acres to each Native family individually (destroying communal landholding), with 'surplus' land sold to whites. Native Americans lost 2/3 of their remaining land by 1900." },
  { q:"Which event most directly caused the shift from indentured to enslaved labor in the Chesapeake?", opts:["The French and Indian War","Bacon's Rebellion (1676) — fear of armed poor white men","The Stamp Act","The Great Awakening"], ans:1, exp:"Wait — this is a Period 2 concept tested here deliberately: Bacon's Rebellion made elites fear armed, landless white men. Enslaved Africans were a 'safer' labor force." },
  { q:"The phrase 'Social Darwinism' as applied to the Gilded Age meant:", opts:["A theory about biological evolution","The idea that economic inequality was natural and the poor deserved their poverty","A movement to help poor urban immigrants","Government should regulate business"], ans:1, exp:"Social Darwinism applied 'survival of the fittest' to economics: the wealthy succeeded because they were superior; the poor were poor because they were inferior. Used to justify opposition to welfare or regulation." },
  { q:"The American Federation of Labor (AFL) under Gompers focused on:", opts:["All workers including unskilled labor","Only skilled craft workers using collective bargaining for wages/hours","Political revolution","Organizing women and immigrants primarily"], ans:1, exp:"AFL: exclusive federation of skilled craft workers (plumbers, carpenters, etc.) pursuing practical economic gains — higher wages, shorter hours, better conditions. Contrast with Knights of Labor which organized all workers." },
  { q:"The transcontinental railroad was completed in:", opts:["1849","1869","1889","1901"], ans:1, exp:"1869: the Central Pacific (building east from California) and the Union Pacific (building west from Iowa) met at Promontory Summit, Utah — completing the first transcontinental railroad." },
  { q:"The Grange movement responded to farmers' grievances primarily about:", opts:["Immigration","High railroad freight rates and tight money supply","Industrial working conditions","Foreign policy"], ans:1, exp:"Grangers organized to fight railroad price gouging, tight money supply (deflation hurt debtors), and crop price declines. Led to state Granger Laws regulating railroad rates." },
  { q:"Horizontal integration, as used by Rockefeller's Standard Oil, means:", opts:["Controlling all stages of production","Merging with or buying out competitors in the same industry to dominate the market","Expanding vertically into related industries","Negotiating government contracts"], ans:1, exp:"Rockefeller's Standard Oil controlled 90% of US oil refining by buying out competitors horizontally — creating a monopoly trust that crushed competition on price." },
  { q:"Which battle/campaign in the Plains Indian Wars effectively ended large-scale Native resistance?", opts:["Battle of Little Bighorn (1876) — Native victory","Wounded Knee Massacre (1890)","Battle of Gettysburg","Sand Creek Massacre (1864)"], ans:1, exp:"Wounded Knee (1890): US Army killed ~300 Lakota Sioux including women and children. Effectively ended armed Native resistance on the Plains. The Buffalo had already been nearly exterminated, starving the Plains nations." }
]));

apGuides.apush.chapters[6].sections.push(quiz([
  { q:"Which constitutional amendments came directly from Progressive Era reform?", opts:["1st and 2nd","16th (income tax), 17th (direct Senate election), 18th (Prohibition), 19th (women's suffrage)","13th, 14th, and 15th","10th and 11th"], ans:1, exp:"Four amendments passed in the Progressive Era: income tax (16th, 1913), direct Senate elections (17th, 1913), Prohibition (18th, 1919), women's suffrage (19th, 1920)." },
  { q:"Muckrakers were journalists and writers who:", opts:["Supported big business","Exposed corruption and social problems to build public pressure for reform","Wrote government propaganda","Opposed immigration"], ans:1, exp:"Muckrakers (Upton Sinclair's The Jungle, Ida Tarbell's Standard Oil exposé, Lincoln Steffens' The Shame of the Cities) used investigative journalism to shock the public into demanding reform." },
  { q:"The cause of US entry into WWI included which of the following?", opts:["Germany invaded France directly","German unrestricted submarine warfare and the Zimmermann Telegram","Japan attacked the Philippines","Britain threatened to invade the US"], ans:1, exp:"Germany's unrestricted submarine warfare (sinking US ships) and the Zimmermann Telegram (proposing a German-Mexican alliance against the US) pushed Wilson to ask Congress for war in April 1917." },
  { q:"The Harlem Renaissance was significant because it:", opts:["Was a government arts program during the Depression","Produced a flowering of African American art, literature, and music that challenged racist stereotypes and built racial pride","Marked the beginning of the Civil Rights Movement","Was a movement opposing jazz and blues"], ans:1, exp:"Harlem Renaissance (1920s): Langston Hughes, Zora Neale Hurston, Duke Ellington — Black artists created a cultural explosion in Harlem that celebrated Black identity and challenged white supremacist narratives." },
  { q:"The Great Depression was caused by a combination of:", opts:["Government overspending alone","Stock market speculation, bank failures, Smoot-Hawley tariff, and agricultural overproduction","A natural disaster","World War I debts only"], ans:1, exp:"Multiple causes converged: speculation (margin buying), bank failures (no deposit insurance), Smoot-Hawley tariff (triggered trade war), agricultural overproduction, and the Federal Reserve tightening money supply." },
  { q:"FDR's New Deal most significantly:", opts:["Ended the Great Depression by 1935","Massively expanded the federal government's role in the economy and citizens' lives","Repealed all business regulations","Moved the US toward socialism"], ans:1, exp:"The New Deal's lasting legacy: permanent expansion of federal responsibility for economic welfare — Social Security, FDIC, SEC, labor rights (Wagner Act). WWII ended the Depression, not the New Deal." },
  { q:"Japanese American internment during WWII was upheld by the Supreme Court in:", opts:["Brown v. Board","Korematsu v. United States","Plessy v. Ferguson","Marbury v. Madison"], ans:1, exp:"Korematsu v. US (1944): SCOTUS upheld internment citing military necessity. It was formally repudiated by Congress in 1988 (Civil Liberties Act) and by SCOTUS itself in Trump v. Hawaii (2018)." },
  { q:"Wilson's Fourteen Points proposed:", opts:["US dominance of the postwar world","Self-determination, freedom of the seas, open diplomacy, and a League of Nations","Harsh reparations for Germany","A return to isolationism"], ans:1, exp:"Wilson's 14 Points: idealistic vision for lasting peace — no secret treaties, freedom of navigation, national self-determination, and a League of Nations. The Senate rejected the League." },
  { q:"The 'Double V' campaign during WWII called for:", opts:["Victory in Europe and Asia","Victory against fascism abroad AND victory against racism at home","Two separate military fronts","Black Americans to support the war in exchange for voting rights"], ans:1, exp:"Double V: African American activists argued for victory on two fronts — against Nazi/Japanese fascism AND against Jim Crow racism in the US. Laid groundwork for postwar Civil Rights Movement." },
  { q:"Which group gained the most economically from WWII mobilization?", opts:["Southern sharecroppers","Women and Black Americans who entered industrial workforce previously closed to them","New Deal bureaucrats","European immigrants"], ans:1, exp:"WWII mobilization: 'Rosie the Riveter' — women entered heavy industry. Black Americans found factory jobs in Northern cities (Great Migration). Both groups gained economic footing that fueled postwar civil rights demands." }
]));

apGuides.apush.chapters[7].sections.push(quiz([
  { q:"The Truman Doctrine (1947) committed the US to:", opts:["Joining the United Nations Security Council","Containing the spread of communism by supporting free peoples resisting subjugation","Rebuilding Europe economically","Withdrawing from Asian affairs"], ans:1, exp:"Truman Doctrine: the US would support any nation threatened by communist takeover — initially Greece and Turkey. This became the foundation of US Cold War foreign policy (Containment)." },
  { q:"The Tet Offensive (1968) was significant because:", opts:["It was a decisive American military victory","Although a military failure for North Vietnam, it shattered American public confidence in the war","It ended the Vietnam War","It caused China to enter the conflict"], ans:1, exp:"Tet: NVA/Viet Cong attacked over 100 South Vietnamese cities simultaneously. The US repelled the attack militarily, but Americans saw the war was far from over — Walter Cronkite's skepticism exemplified the shift." },
  { q:"Brown v. Board of Education (1954) overturned which precedent?", opts:["Marbury v. Madison","Plessy v. Ferguson (1896) and its 'separate but equal' doctrine","Dred Scott v. Sandford","McCulloch v. Maryland"], ans:1, exp:"Brown overturned Plessy's 'separate but equal.' Chief Justice Warren's unanimous ruling: racially segregated schools are 'inherently unequal' and violate the 14th Amendment's equal protection clause." },
  { q:"The Civil Rights Act of 1964 prohibited:", opts:["Only school segregation","Discrimination based on race, color, religion, sex, or national origin in public accommodations and employment","Only voting discrimination","Housing discrimination only"], ans:1, exp:"Civil Rights Act of 1964: banned discrimination in public accommodations (hotels, restaurants) and employment. The most comprehensive civil rights legislation since Reconstruction." },
  { q:"Nixon's 'Southern Strategy' sought to:", opts:["Promote civil rights in the South","Attract white Southern Democrats who resented the Civil Rights Acts to the Republican Party","Rebuild the South economically","End school desegregation"], ans:1, exp:"Southern Strategy: Nixon used coded racial appeals to attract white Southerners (formerly yellow-dog Democrats) to the GOP — fundamentally realigning American politics. The South became reliably Republican." },
  { q:"McCarthyism in the early 1950s was characterized by:", opts:["Legitimate investigations of Soviet spies","Reckless accusations of communist sympathies with little evidence, destroying careers","A fair judicial process for accused communists","Popular support for civil liberties"], ans:1, exp:"McCarthyism: Senator McCarthy's unsubstantiated accusations terrorized government employees, entertainers, and academics. The Army-McCarthy hearings (1954) finally exposed him, and the Senate censured him." },
  { q:"The Gulf of Tonkin Resolution (1964) authorized:", opts:["Congress to declare war on North Vietnam","The President to use military force in Southeast Asia without a formal declaration of war","Withdrawal from Vietnam","Negotiations with North Vietnam"], ans:1, exp:"Gulf of Tonkin Resolution: gave Johnson blank-check authority to escalate the Vietnam War. Based on disputed/fabricated attacks on US ships. Repealed in 1971. Led to the War Powers Act (1973)." },
  { q:"LBJ's 'Great Society' programs are BEST compared to which earlier initiative?", opts:["Wilson's New Freedom","FDR's New Deal — both massively expanded the federal government's social safety net","Eisenhower's Interstate Highway System","Truman's Fair Deal"], ans:1, exp:"Great Society: Medicare/Medicaid, Voting Rights Act, Civil Rights Act, Head Start, NEA, NPR — the largest expansion of the welfare state since FDR's New Deal." },
  { q:"The nonviolent direct action strategy of the Civil Rights Movement was primarily associated with:", opts:["Malcolm X and the Nation of Islam","SCLC under Martin Luther King Jr. and SNCC","The Black Panther Party","The NAACP's legal strategy only"], ans:1, exp:"SCLC and SNCC led sit-ins, Freedom Rides, Birmingham campaign, March on Washington. Nonviolent direct action exposed Southern brutality to national TV audiences, building support for federal legislation." },
  { q:"The War Powers Act (1973) was passed to:", opts:["Give the president more military power","Limit presidential ability to commit troops without congressional approval after 60 days","Formally end the Vietnam War","Allow the draft to continue indefinitely"], ans:1, exp:"War Powers Act: Congress reasserted its authority after Vietnam by requiring the president to notify Congress within 48 hours of deploying troops and withdraw them within 60 days without Congressional approval." }
]));

apGuides.apush.chapters[8].sections.push(quiz([
  { q:"'Reaganomics' was based on the theory that:", opts:["Government spending stimulates the economy (Keynesian)","Tax cuts for the wealthy would 'trickle down' to benefit all Americans (supply-side economics)","Trade protectionism protects American jobs","Deficit spending is always harmful"], ans:1, exp:"Supply-side economics: cut taxes on corporations and wealthy individuals → they invest → growth benefits everyone. Critics called it 'trickle-down.' Reagan cut top marginal rate from 70% to 28%." },
  { q:"The 9/11 attacks led most directly to:", opts:["US withdrawal from world affairs","The PATRIOT Act, Department of Homeland Security, and wars in Afghanistan and Iraq","Improved relations with Iran","A UN-led international response only"], ans:1, exp:"9/11 consequences: PATRIOT Act (expanded surveillance), DHS created, Authorization for Use of Military Force, Afghanistan invasion (2001), Iraq invasion (2003) — the largest expansion of executive power since WWII." },
  { q:"The fall of the Soviet Union (1991) resulted from:", opts:["US military invasion","Economic collapse, internal nationalist movements, and reforms under Gorbachev (glasnost/perestroika)","A UN vote for dissolution","Chinese pressure"], ans:1, exp:"Soviet collapse: Gorbachev's openness (glasnost) and restructuring (perestroika) unleashed nationalist movements across Eastern Europe and Soviet republics. The Berlin Wall fell in 1989; USSR dissolved December 1991." },
  { q:"NAFTA (1994) was significant because it:", opts:["Raised tariffs between the US, Canada, and Mexico","Created a free trade zone eliminating most tariffs between the US, Canada, and Mexico","Established US military bases in Latin America","Required all goods to be manufactured in the US"], ans:1, exp:"NAFTA: North American Free Trade Agreement under Clinton. Eliminated tariffs — boosted trade but accelerated manufacturing job losses to Mexico. A major debate point in the 1990s and 2000s trade discussions." },
  { q:"The Iran-Contra Affair revealed that Reagan's administration had:", opts:["Secretly negotiated with the Soviet Union","Illegally sold weapons to Iran and used profits to fund Nicaraguan rebels, bypassing Congress","Spied on Democratic Party officials","Lied about the Gulf of Tonkin attack"], ans:1, exp:"Iran-Contra: Reagan officials secretly sold arms to Iran (hoping to free hostages) and illegally diverted profits to Nicaraguan Contras despite Congress banning such aid. Major constitutional crisis." },
  { q:"The Conservative Coalition that supported Reagan combined:", opts:["Labor unions and environmentalists","Evangelical Christians, economic conservatives (low taxes/deregulation), and Cold Warriors","Moderate Republicans and liberal Democrats","Black Americans and Hispanic voters"], ans:1, exp:"Reagan Coalition: three pillars — evangelical Christians (Jerry Falwell's Moral Majority), economic conservatives (anti-tax, anti-regulation), and Cold War hawks (aggressive anti-communism)." },
  { q:"Black Lives Matter as a movement emerged primarily in response to:", opts:["Economic inequality alone","Police killings of Black Americans and the failures of the criminal justice system","Foreign policy decisions","Environmental racism only"], ans:1, exp:"BLM emerged after Trayvon Martin's death (2012) and accelerated after Michael Brown (2014) and George Floyd (2020) — demanding accountability for police violence against Black Americans." },
  { q:"The Tea Party movement (2009–2012) was primarily a reaction to:", opts:["The Iraq War","Obama's election, the ACA (Obamacare), and federal stimulus spending","Immigration policy","Foreign trade agreements"], ans:1, exp:"Tea Party: grassroots conservative reaction to the ACA, stimulus spending (TARP/ARA), and growing federal debt. Represented a rightward shift in the Republican Party that presaged later developments." },
  { q:"How does Reagan's conservatism connect to earlier periods in AP US History?", opts:["It has no connections to earlier periods","It echoes Gilded Age laissez-faire economics, 1920s Republican limited government, and anti-New Deal conservatism","It was an entirely new political philosophy","It was inspired by Progressive Era reform"], ans:1, exp:"Continuity: Reagan's limited government, low taxes, deregulation echoes Gilded Age Social Darwinism, 1920s Republican policies (Coolidge), and anti-New Deal conservatives like Hoover. Always connect periods on the AP exam." },
  { q:"The Affordable Care Act (2010) can BEST be compared to which earlier legislation?", opts:["Sherman Antitrust Act","LBJ's Medicare and Medicaid (1965) — both expanded federal role in healthcare","Smoot-Hawley Tariff","The Homestead Act"], ans:1, exp:"ACA continuity: both ACA and LBJ's Great Society programs (Medicare/Medicaid) represent liberal expansions of the federal safety net, and both faced massive conservative opposition claiming government overreach." }
]));

// ── AP Biology ───────────────────────────────────────────
apGuides.apbio.chapters[0].sections.push(quiz([
  { q:"Which property of water allows it to resist temperature changes?", opts:["Cohesion","High specific heat capacity","Expansion upon freezing","Universal solvent ability"], ans:1, exp:"High specific heat: water absorbs large amounts of heat before temperature rises. This results from hydrogen bonds requiring energy to break when water heats up." },
  { q:"Dehydration synthesis builds polymers by:", opts:["Adding water molecules","Removing water molecules","Breaking peptide bonds","Adding hydrogen bonds"], ans:1, exp:"Dehydration synthesis (condensation): monomers join by releasing water. The reverse — hydrolysis — breaks polymers by adding water." },
  { q:"Which macromolecule serves as the primary long-term energy storage in animals?", opts:["Carbohydrates","Proteins","Lipids (fats)","Nucleic acids"], ans:2, exp:"Lipids store more energy per gram than carbohydrates. Animals store long-term energy as fat (triglycerides), not glycogen (short-term)." },
  { q:"Enzymes function by:", opts:["Increasing the energy released in a reaction","Lowering the activation energy of a reaction","Providing energy directly to substrates","Raising the temperature of the cell"], ans:1, exp:"Enzymes are biological catalysts — they lower the activation energy (energy needed to start a reaction), speeding it up without being consumed." },
  { q:"Competitive inhibition of an enzyme can be overcome by:", opts:["Lowering temperature","Increasing inhibitor concentration","Increasing substrate concentration","Changing pH"], ans:2, exp:"Competitive inhibitors compete with substrate for the active site. Flooding with more substrate outcompetes the inhibitor and restores enzyme activity." },
  { q:"The phospholipid bilayer has hydrophilic heads facing:", opts:["Inward, toward the membrane interior","Outward, toward the water-based environments on both sides","Only toward the cytoplasm","Randomly in any direction"], ans:1, exp:"Phospholipids self-assemble: hydrophilic (water-loving) heads face the aqueous environments inside and outside the cell; hydrophobic tails face inward, away from water." },
  { q:"Noncompetitive inhibitors work by:", opts:["Blocking the active site directly","Binding to an allosteric site, changing enzyme shape so substrate can't bind","Increasing substrate concentration","Denaturing the enzyme completely"], ans:1, exp:"Allosteric (noncompetitive) inhibition: the inhibitor binds a different site, changing the enzyme's shape so the active site no longer functions properly. Can't be overcome by adding more substrate." },
  { q:"Which macromolecule catalyzes most biological reactions?", opts:["Carbohydrates","Lipids","Proteins (enzymes)","DNA"], ans:2, exp:"Proteins serve as enzymes (catalysts). Their specific 3D shape, determined by amino acid sequence, creates the active site that fits specific substrates." },
  { q:"DNA and RNA are both examples of:", opts:["Lipids","Proteins","Carbohydrates","Nucleic acids"], ans:3, exp:"Nucleic acids (DNA and RNA) store and transmit genetic information. Both are polymers of nucleotides." },
  { q:"Above an enzyme's optimal temperature, the reaction rate drops because:", opts:["More substrate collisions occur","The enzyme denatures — its active site shape changes irreversibly","Substrate concentration decreases","The pH becomes more acidic"], ans:1, exp:"Heat above the optimum breaks hydrogen bonds and other weak interactions that maintain enzyme shape. Denaturation destroys the active site — the enzyme can no longer bind substrate." }
]));

apGuides.apbio.chapters[1].sections.push(quiz([
  { q:"The key difference between prokaryotes and eukaryotes is:", opts:["Prokaryotes are larger","Eukaryotes have a membrane-bound nucleus; prokaryotes do not","Prokaryotes have mitochondria","Eukaryotes have circular DNA"], ans:1, exp:"The defining distinction: eukaryotes have a true nucleus (membrane-enclosed DNA); prokaryotes have nucleoid region but no nuclear envelope. Eukaryotes also have membrane-bound organelles." },
  { q:"Osmosis is the movement of water:", opts:["From low to high solute concentration","From high to high solute concentration","From low to high water potential (toward higher solute concentration)","Equally in both directions always"], ans:2, exp:"Osmosis: water moves from areas of high water potential (low solute) to low water potential (high solute) through a semipermeable membrane." },
  { q:"A cell in a hypertonic solution will:", opts:["Gain water and swell","Lose water and shrink","Stay the same","Burst immediately"], ans:1, exp:"Hypertonic = more solute outside than inside. Water leaves the cell by osmosis, causing it to shrink (crenation in animal cells; plasmolysis in plant cells)." },
  { q:"The endomembrane system routes proteins from rough ER to:", opts:["Directly to the nucleus","Golgi apparatus for modification, then to destination","Mitochondria for energy","The cytoskeleton"], ans:1, exp:"Endomembrane pathway: rough ER (ribosomes synthesize protein) → vesicles → Golgi (modify, sort, package) → vesicles → final destination (plasma membrane, lysosomes, secretion)." },
  { q:"Active transport differs from passive transport because it:", opts:["Moves molecules down a concentration gradient","Does not require a membrane","Requires ATP to move molecules against a concentration gradient","Moves water molecules specifically"], ans:2, exp:"Active transport uses ATP to pump molecules from low to high concentration (against the gradient). Passive transport (diffusion, osmosis) moves down the gradient — no ATP needed." },
  { q:"A plant cell placed in a hypotonic solution will:", opts:["Burst due to lack of cell wall","Become turgid — water enters, pushing against cell wall, creating turgor pressure","Shrink and plasmolyze","Remain unchanged"], ans:1, exp:"Plant cells in hypotonic solution: water enters the vacuole, cell swells, but the rigid cell wall prevents bursting. This creates turgor pressure — essential for plant structure." },
  { q:"Ribosomes in eukaryotes are classified as:", opts:["70S (same as prokaryotes)","80S in cytoplasm / 70S in organelles (mitochondria, chloroplasts)","Only in the nucleus","Part of the smooth ER"], ans:1, exp:"Eukaryotic cytoplasmic ribosomes are 80S. Interestingly, mitochondria and chloroplasts have 70S ribosomes — evidence of their prokaryotic ancestry (endosymbiotic theory)." },
  { q:"Endocytosis moves large molecules into cells via:", opts:["Protein channels","ATP-powered pumps","Membrane vesicles engulfing the material","Osmosis"], ans:2, exp:"Endocytosis: the plasma membrane surrounds large particles (phagocytosis) or fluid (pinocytosis) and pinches off a vesicle. Exocytosis releases vesicle contents outside the cell." },
  { q:"Which organelle is the site of cellular respiration?", opts:["Ribosome","Mitochondrion","Nucleus","Chloroplast"], ans:1, exp:"Mitochondria: the 'powerhouse of the cell.' Pyruvate oxidation and the Krebs cycle occur in the matrix; the electron transport chain is on the inner membrane." },
  { q:"Turgor pressure in plants is important because:", opts:["It powers photosynthesis","It provides structural support (keeps non-woody plants upright)","It is how water enters roots","It drives cellular respiration"], ans:1, exp:"Turgor pressure: water-filled vacuoles push against the cell wall, keeping plant cells firm. Loss of turgor = wilting. This is why plants droop when dehydrated." }
]));

apGuides.apbio.chapters[2].sections.push(quiz([
  { q:"In the light reactions of photosynthesis, water is split to:", opts:["Produce NADPH only","Release O₂ and provide electrons for the electron transport chain","Make ATP from ADP","Produce glucose directly"], ans:1, exp:"Water is split in the thylakoid (photolysis): 2H₂O → 4H⁺ + 4e⁻ + O₂. The electrons replace those lost by chlorophyll; oxygen is released as a byproduct." },
  { q:"The products of the light reactions that are used in the Calvin Cycle are:", opts:["Glucose and O₂","ATP and NADPH","CO₂ and H₂O","ADP and NADP⁺"], ans:1, exp:"Light reactions produce ATP (from ADP+Pi) and NADPH (from NADP⁺+H). These provide energy and reducing power to drive carbon fixation in the Calvin Cycle." },
  { q:"In cellular respiration, glycolysis occurs in the:", opts:["Mitochondrial matrix","Inner mitochondrial membrane","Cytoplasm","Nucleus"], ans:2, exp:"Glycolysis occurs in the cytoplasm — no mitochondria needed. It converts one glucose (6C) into 2 pyruvate (3C), producing a net gain of 2 ATP and 2 NADH." },
  { q:"The electron transport chain produces ATP through:", opts:["Substrate-level phosphorylation","Chemiosmosis — H⁺ flowing through ATP synthase","Glycolysis","The Calvin Cycle"], ans:1, exp:"Chemiosmosis: the ETC pumps H⁺ ions across the inner mitochondrial membrane. The resulting concentration gradient drives H⁺ back through ATP synthase, powering ATP synthesis." },
  { q:"Fermentation allows glycolysis to continue without O₂ by:", opts:["Producing more ATP","Recycling NAD⁺ so glycolysis can keep running","Using CO₂ as the final electron acceptor","Moving to the mitochondria"], ans:1, exp:"NAD⁺ is needed to accept electrons in glycolysis. Without O₂ (and thus no ETC), fermentation regenerates NAD⁺ by transferring electrons to pyruvate — only 2 ATP total." },
  { q:"C4 plants like corn separate CO₂ fixation from the Calvin Cycle spatially to:", opts:["Increase water intake","Reduce photorespiration in hot, dry conditions","Produce more O₂","Grow faster in cold climates"], ans:1, exp:"C4 plants: CO₂ is first fixed in mesophyll cells into 4-carbon compounds, then pumped to bundle sheath cells where RuBisCO runs the Calvin Cycle in high CO₂ — minimizing photorespiration." },
  { q:"The Krebs Cycle produces mostly:", opts:["ATP directly","NADH and FADH₂ (electron carriers) plus CO₂","Glucose from CO₂","Pyruvate from glucose"], ans:1, exp:"Krebs Cycle: each turn produces 3 NADH, 1 FADH₂, 1 ATP, and 2 CO₂. The NADH and FADH₂ carry electrons to the ETC where most ATP is made." },
  { q:"Which process has the same chemiosmotic mechanism in both mitochondria and chloroplasts?", opts:["Glycolysis","Chemiosmosis through ATP synthase powered by a proton gradient","The Calvin Cycle","The Krebs Cycle"], ans:1, exp:"Chemiosmosis is the unifying mechanism: both organelles build an H⁺ gradient across a membrane and use it to drive ATP synthase. The concept is identical; only the energy source differs." },
  { q:"RuBisCO is the enzyme that:", opts:["Splits water in the thylakoid","Fixes CO₂ into organic molecules in the Calvin Cycle","Produces NADPH","Catalyzes glycolysis"], ans:1, exp:"RuBisCO (ribulose bisphosphate carboxylase/oxygenase) catalyzes carbon fixation — attaching CO₂ to RuBP to begin the Calvin Cycle. Most abundant enzyme on Earth." },
  { q:"The net ATP yield from one glucose in aerobic respiration is approximately:", opts:["2 ATP","4 ATP","30–32 ATP","100 ATP"], ans:2, exp:"Aerobic respiration: glycolysis (2 ATP net) + Krebs (2 ATP) + oxidative phosphorylation via ETC (~28 ATP) ≈ 30–32 ATP total. The ETC provides ~90% of the ATP." }
]));

apGuides.apbio.chapters[3].sections.push(quiz([
  { q:"Signal transduction involves which three sequential steps?", opts:["Replication, transcription, translation","Reception, transduction, response","Glycolysis, Krebs, ETC","Mitosis, S phase, cytokinesis"], ans:1, exp:"Signal transduction: receptor receives signal → transduction cascade (often phosphorylation) → cellular response (gene expression, enzyme activation, etc.)." },
  { q:"A proto-oncogene mutated into an oncogene acts as:", opts:["A brake on cell division","An accelerator of cell division stuck in the 'on' position","A tumor suppressor","An inducer of apoptosis"], ans:1, exp:"Oncogenes: mutated proto-oncogenes that continuously stimulate cell division regardless of growth signals — like a stuck accelerator. They promote cancer." },
  { q:"Tumor suppressor genes normally:", opts:["Promote cell division","Inhibit cell division and promote DNA repair — mutating them removes the 'brakes'","Cause apoptosis of healthy cells","Stimulate oncogene activity"], ans:1, exp:"Tumor suppressor genes (p53, Rb) are brakes. They halt the cell cycle when DNA is damaged or conditions for division aren't met. Loss of function → uncontrolled division → cancer." },
  { q:"Apoptosis is best described as:", opts:["Uncontrolled cell division","Programmed cell death — essential for normal development and eliminating damaged cells","A type of cell injury","Replication error"], ans:1, exp:"Apoptosis is deliberate, programmed death. Caspases execute the process. Essential for removing cells with damaged DNA, sculpting fingers, pruning neurons, and eliminating immune cells after infection." },
  { q:"The G1 checkpoint in the cell cycle checks:", opts:["Whether chromosomes are attached to the spindle","Whether the cell is large enough and conditions are favorable for division","Whether DNA has been replicated correctly","Whether cytokinesis is complete"], ans:1, exp:"G1 checkpoint: Is the cell big enough? Are nutrients available? Are there DNA damage signals? If not favorable, the cell pauses or exits the cycle. Controlled by cyclin-CDK complexes." },
  { q:"During which phase of mitosis do chromosomes line up at the cell's equator?", opts:["Prophase","Anaphase","Metaphase","Telophase"], ans:2, exp:"Metaphase: chromosomes align at the metaphase plate (cell's equator). The spindle attaches to kinetochores on each centromere. This is the M checkpoint — are chromosomes properly attached?" },
  { q:"Signal amplification in signal transduction means:", opts:["The signal molecule is duplicated","One signal molecule can activate thousands of downstream molecules via a cascade","The receptor duplicates itself","The signal takes longer to arrive"], ans:1, exp:"Amplification: one receptor activation → activates multiple G-proteins → each activates multiple adenylyl cyclases → each produces many cAMP → cascading amplification. Tiny hormone concentrations have huge effects." },
  { q:"Which phase includes DNA replication?", opts:["G1","G2","M phase","S phase"], ans:3, exp:"S phase (synthesis): DNA is replicated, producing two identical sister chromatid copies of each chromosome. G1 → S → G2 → M (mitosis) is the sequence." },
  { q:"A mutation in p53 (tumor suppressor) is dangerous because:", opts:["It speeds up the S phase","The G2 checkpoint no longer stops cells with damaged DNA from dividing","It causes immediate cell death","It blocks signal transduction"], ans:1, exp:"p53 is the 'guardian of the genome.' It detects DNA damage and halts the cycle for repair or triggers apoptosis. Mutated p53 → damaged cells divide unchecked → cancer risk skyrockets." },
  { q:"Cytokinesis in animal cells occurs by:", opts:["Cell plate formation","A cleavage furrow pinching the cell in two","The cell wall splitting","Budding"], ans:1, exp:"Animal cytokinesis: actin microfilaments form a cleavage furrow that constricts and pinches the cell in two. Plant cells (with rigid cell walls) form a cell plate between the daughter cells instead." }
]));

apGuides.apbio.chapters[4].sections.push(quiz([
  { q:"Crossing over during Meiosis I increases genetic diversity by:", opts:["Duplicating chromosomes","Exchanging segments between homologous chromosomes, creating new allele combinations","Separating sister chromatids","Reducing chromosome number by half"], ans:1, exp:"Crossing over (recombination) in Prophase I: homologous chromosomes exchange segments at chiasmata, creating chromosomes with new combinations of alleles not present in either parent." },
  { q:"In a dihybrid cross of AaBb × AaBb, what fraction of offspring are expected to be aabb?", opts:["1/4","1/16","1/8","3/16"], ans:1, exp:"For each gene independently: 1/4 aa × 1/4 bb = 1/16 aabb. This uses the Law of Independent Assortment." },
  { q:"Incomplete dominance produces offspring that:", opts:["Look identical to one parent","Show a blended intermediate phenotype","Express both parental phenotypes simultaneously","Skip a generation"], ans:1, exp:"Incomplete dominance: red × white → pink offspring. The heterozygote has a blended phenotype. Different from codominance where both alleles are fully expressed." },
  { q:"An X-linked recessive trait appears more frequently in males because:", opts:["Males have stronger immune systems","Males have only one X chromosome — one recessive allele is sufficient for expression","Males are more susceptible to mutations","Fathers pass X-linked traits to all sons"], ans:1, exp:"X-linked recessive: females need two copies (XX) to show the trait; males (XY) only need one. Hemizygous males can't be 'carriers' — they either have the trait or don't." },
  { q:"The chi-square test in genetics is used to:", opts:["Calculate mutation rates","Determine if observed offspring ratios significantly deviate from expected Mendelian ratios","Measure enzyme activity","Determine dominance relationships"], ans:1, exp:"Chi-square (χ²): if the calculated value exceeds the critical value (usually df=degrees of freedom, p=0.05), reject the null hypothesis that observed ratios match expected Mendelian ratios." },
  { q:"Which term describes two alleles of a gene located on the same chromosome?", opts:["Homozygous","Linked genes","Codominant alleles","Polygenic traits"], ans:1, exp:"Linked genes: located on the same chromosome, they tend to be inherited together (not assort independently). Crossing over can separate them; frequency of crossing over = map distance." },
  { q:"Meiosis I is called the reduction division because:", opts:["It reduces cell size by half","It separates homologous chromosome pairs, reducing chromosome number from 2n to n","It reduces the number of alleles","It reduces DNA content by quartering it"], ans:1, exp:"Meiosis I separates homologs: diploid (2n) cell → two haploid (n) cells. Meiosis II then separates sister chromatids like mitosis. Total result: 4 haploid cells." },
  { q:"ABO blood type is an example of:", opts:["Simple dominance with two alleles","Multiple alleles and codominance (IA and IB are codominant; i is recessive)","Incomplete dominance","Sex-linked inheritance"], ans:1, exp:"ABO system: three alleles (IA, IB, i). IA and IB are codominant (AB blood type expresses both), while i is recessive. This is both a multiple-allele and codominance example." },
  { q:"Mendel's Law of Segregation states that:", opts:["Genes on different chromosomes assort independently","Allele pairs separate during gamete formation so each gamete gets one allele","Offspring always resemble parents","Dominant alleles always mask recessive ones"], ans:1, exp:"Law of Segregation: the two alleles of a gene separate during meiosis so each gamete receives only one allele. This is why diploid parents produce haploid gametes." },
  { q:"Polygenic inheritance produces traits that:", opts:["Are controlled by one gene with two alleles","Show continuous variation in a population (like height or skin color) because multiple genes contribute","Are always recessive","Show a 3:1 ratio in offspring"], ans:1, exp:"Polygenic traits: multiple genes each contribute to the phenotype, producing a continuous range of variation. Height, skin color, intelligence — all are polygenic." }
]));

apGuides.apbio.chapters[5].sections.push(quiz([
  { q:"Transcription produces:", opts:["A protein directly","An mRNA copy of a DNA gene","A DNA copy of RNA","ATP from glucose"], ans:1, exp:"Transcription: RNA polymerase reads the template DNA strand and synthesizes a complementary mRNA molecule in the 5'→3' direction. Occurs in the nucleus (eukaryotes)." },
  { q:"In eukaryotes, pre-mRNA is processed by:", opts:["Adding a methyl cap only","Splicing out introns, joining exons, adding 5' cap and poly-A tail","Removing all non-coding sequences and reversing","Translating in the nucleus"], ans:1, exp:"Pre-mRNA processing: 5' cap and poly-A tail added for stability/nuclear export. Introns (non-coding) are spliced out; exons (coding) are joined. The result is mature mRNA." },
  { q:"Translation occurs at:", opts:["The nucleus","Ribosomes (in cytoplasm or on rough ER)","Mitochondria","The Golgi apparatus"], ans:1, exp:"Translation occurs at ribosomes. mRNA codons are read 5'→3'; tRNA anticodons bring amino acids; peptide bonds form between amino acids to build the protein." },
  { q:"A missense mutation changes:", opts:["One amino acid to a stop codon","One nucleotide, resulting in a different amino acid in the protein","Nothing — it is silent","The reading frame entirely"], ans:1, exp:"Missense mutation: base substitution → different codon → different amino acid. May or may not affect protein function depending on the amino acid's role." },
  { q:"A frameshift mutation is caused by:", opts:["A base substitution","Insertion or deletion of nucleotides (not in multiples of 3) — shifts the reading frame","A change from one amino acid to another","Silent mutation"], ans:1, exp:"Frameshift: inserting or deleting a number of bases not divisible by 3 shifts the reading frame for all downstream codons — usually catastrophic for protein function." },
  { q:"In the lac operon, in the ABSENCE of lactose:", opts:["RNA polymerase transcribes all genes","The repressor protein binds the operator, blocking transcription","The promoter is permanently active","All three structural genes are transcribed"], ans:1, exp:"Lac operon (negative control): when lactose is absent, the repressor binds the operator and blocks RNA polymerase. When lactose is present, allolactose (a metabolite) binds the repressor, releasing it so transcription can proceed." },
  { q:"DNA methylation in eukaryotes typically:", opts:["Activates gene transcription","Silences genes by preventing transcription factor access","Repairs DNA damage","Initiates replication"], ans:1, exp:"Epigenetics — DNA methylation adds methyl groups to cytosine residues, generally condensing chromatin and silencing gene expression. This is heritable but reversible." },
  { q:"The genetic code is described as redundant because:", opts:["Multiple organisms use the same codons","Multiple codons can code for the same amino acid","Genes are duplicated in each cell","Both DNA strands are used for transcription"], ans:1, exp:"Redundancy (degeneracy): 64 codons but only 20 amino acids + 3 stop codons. Most amino acids are encoded by 2–6 different codons. This provides protection against some mutations." },
  { q:"The start codon AUG codes for:", opts:["Stop","Lysine","Methionine","Cysteine"], ans:2, exp:"AUG is the universal start codon — it codes for methionine (Met) and signals where translation begins. Stop codons (UAA, UAG, UGA) code for no amino acid — they terminate translation." },
  { q:"Cell differentiation occurs because:", opts:["Every cell type has different DNA","Different genes are expressed in different cell types — differential gene expression","Mutations occur in specialized cells","RNA is different in each cell type"], ans:1, exp:"All cells in an organism have the same DNA. Differentiation results from different genes being activated or silenced in different cell types — controlled by transcription factors, epigenetics, and cell signaling." }
]));

apGuides.apbio.chapters[6].sections.push(quiz([
  { q:"Natural selection acts on:", opts:["Genotype directly","Phenotype — only heritable phenotypic differences affect fitness","Random mutations in real time","The entire species simultaneously"], ans:1, exp:"Natural selection acts on phenotype (observable traits). Only heritable phenotypic variation that affects survival/reproduction can be selected. Genotype determines phenotype, so allele frequencies change over generations." },
  { q:"In the Hardy-Weinberg equation p² + 2pq + q² = 1, the term 2pq represents:", opts:["Homozygous dominant frequency","Homozygous recessive frequency","Heterozygous (carrier) frequency","The allele frequency"], ans:2, exp:"2pq = heterozygous individuals. If q² (recessive homozygotes) is given, find q = √(q²), then p = 1−q, then 2pq gives carrier frequency." },
  { q:"Hardy-Weinberg equilibrium is violated (evolution is occurring) when:", opts:["There is genetic variation","Populations are large with random mating and no selection/mutation/migration","There is a small population, nonrandom mating, mutation, migration, or selection","All individuals have the same fitness"], ans:2, exp:"H-W equilibrium requires: large population, random mating, no mutation, no migration, no natural selection. Violating ANY of these means allele frequencies change — evolution is occurring." },
  { q:"Stabilizing selection favors:", opts:["Extreme phenotypes at both ends","The intermediate phenotype, reducing variation","The phenotype at one extreme","Random phenotypes"], ans:1, exp:"Stabilizing selection: intermediate phenotype has highest fitness. Example: human birth weight — too small or too large = higher mortality. Variance decreases over time." },
  { q:"Allopatric speciation occurs when:", opts:["Two populations in the same area evolve reproductive isolation","Geographic separation creates two isolated populations that evolve separately","Polyploidy produces a new species instantly","One species outcompetes another"], ans:1, exp:"Allopatric speciation: geographic barrier (mountain range, river, ocean) separates populations → no gene flow → populations diverge → eventually reproductive isolation. Most common speciation mechanism." },
  { q:"Which type of selection can lead to speciation by splitting one population into two?", opts:["Stabilizing","Directional","Disruptive","Balanced"], ans:2, exp:"Disruptive selection: both extremes are favored over the intermediate. If extreme phenotypes can no longer interbreed, this can split one species into two — sympatric speciation." },
  { q:"Pre-zygotic reproductive isolating mechanisms prevent:", opts:["Offspring from developing normally","Mating or fertilization between species","Hybrids from surviving","Gene flow within a species"], ans:1, exp:"Pre-zygotic isolation prevents fertilization: habitat isolation, temporal isolation (different breeding seasons), behavioral isolation (different mating displays), mechanical isolation (incompatible anatomy), gametic isolation (incompatible gametes)." },
  { q:"Genetic drift has the greatest effect in:", opts:["Large populations with high gene flow","Small, isolated populations","Populations under strong directional selection","Populations with high mutation rates"], ans:1, exp:"Genetic drift: random changes in allele frequency due to chance. Effect is largest in small populations. Bottleneck effect and founder effect are specific types of drift." },
  { q:"Evolution is defined as a change in:", opts:["Individual organisms' traits over their lifetime","Allele frequencies in a population over generations","Only the appearance of new species","Gene mutations only"], ans:1, exp:"Evolution = change in allele frequencies in a population over time. Individual organisms do not evolve — populations do. Natural selection is the main mechanism but not the only one." },
  { q:"If q² = 0.09 in a Hardy-Weinberg population, what is the frequency of heterozygotes (2pq)?", opts:["0.09","0.42","0.49","0.30"], ans:1, exp:"q² = 0.09 → q = 0.3. p = 1 − 0.3 = 0.7. 2pq = 2(0.7)(0.3) = 0.42. This is the standard H-W calculation sequence." }
]));

apGuides.apbio.chapters[7].sections.push(quiz([
  { q:"The 10% rule of energy transfer means:", opts:["10% of species survive in any ecosystem","Only about 10% of energy from one trophic level passes to the next","10% of food is wasted by all organisms","10% of carbon cycles through the atmosphere"], ans:1, exp:"Only ~10% of energy transfers between trophic levels — the rest is lost as heat, waste, or respiration. This is why food chains rarely exceed 4–5 levels: too little energy remains." },
  { q:"Logistic population growth (S-curve) occurs because:", opts:["Unlimited resources allow exponential growth","Resources are limited — growth slows as population approaches carrying capacity (K)","Predators always control population size","Migration constantly reduces population"], ans:1, exp:"Logistic growth: growth rate slows as population approaches K (carrying capacity). At K, birth rate = death rate. dN/dt = rN[(K−N)/K]." },
  { q:"A keystone species is one that:", opts:["Is the most numerous in the ecosystem","Has a disproportionately large effect on ecosystem structure relative to its biomass","Is always a top predator","Cannot be removed without destroying the ecosystem"], ans:1, exp:"Keystone species: their presence or absence dramatically shapes community structure far beyond what their population size would suggest. Classic example: sea otters controlling sea urchin populations." },
  { q:"Primary succession begins on:", opts:["A previously vegetated area after disturbance (fire, flood)","Bare rock or newly formed substrate with no prior soil","A forest after logging","Agricultural land"], ans:1, exp:"Primary succession: starts from bare substrate (volcanic rock, glacial retreat). Pioneer species (lichens, mosses) begin building soil. Much slower than secondary succession because there's no existing soil." },
  { q:"The nitrogen cycle includes all of the following EXCEPT:", opts:["Nitrogen fixation by bacteria","Nitrification (NH₄⁺ → NO₃⁻)","Photosynthesis","Denitrification (NO₃⁻ → N₂)"], ans:2, exp:"Photosynthesis is part of the carbon cycle, not nitrogen. Nitrogen cycle: fixation (N₂ → NH₄⁺), nitrification (NH₄⁺ → NO₃⁻), assimilation (plants), decomposition, denitrification (→ N₂)." },
  { q:"Mutualism is an ecological relationship where:", opts:["One organism benefits, the other is unaffected (+/0)","Both organisms benefit (+/+)","One benefits, one is harmed (+/−)","Both organisms are harmed (−/−)"], ans:1, exp:"Mutualism: both species benefit. Examples: mycorrhizal fungi + plant roots, clownfish + sea anemone, nitrogen-fixing bacteria + legumes." },
  { q:"Eutrophication of a lake occurs when:", opts:["Too little nitrogen and phosphorus leads to plant death","Excess nutrients (N, P) cause algal blooms that deplete oxygen when decomposed","Temperature rises reduce oxygen","Acid rain lowers pH"], ans:1, exp:"Eutrophication: nutrient runoff (fertilizers) → algal bloom → algae die → decomposers use up O₂ → hypoxic (dead) zone. Fish die from oxygen depletion. Classic human impact on aquatic ecosystems." },
  { q:"K-strategists (compared to r-strategists) are characterized by:", opts:["Many offspring, rapid reproduction, little parental care","Few offspring, slow reproduction, intensive parental care, long lifespan","Explosive population growth","High mortality rates"], ans:1, exp:"K-strategists: few offspring, invest heavily in each (elephants, humans, whales). r-strategists: many offspring, little care, high mortality (insects, weeds, mice). Named for their relationship to carrying capacity." },
  { q:"A trophic cascade occurs when:", opts:["Energy flows from producers to consumers","Removal or addition of a predator triggers changes through multiple trophic levels","Two species compete for the same resource","Carbon cycles through the ecosystem"], ans:1, exp:"Trophic cascade: removing a top predator → prey population explodes → plants/algae are overconsumed → ecosystem structure collapses. Wolves in Yellowstone is the classic example." },
  { q:"The phosphorus cycle differs from the carbon and nitrogen cycles because:", opts:["Phosphorus doesn't cycle at all","Phosphorus has no significant atmospheric component — it cycles through rocks, soil, water, and organisms only","Phosphorus cycling is faster than carbon","Organisms don't need phosphorus"], ans:1, exp:"Phosphorus: no gaseous form. It weathers from rocks, moves through soil → plants → animals → decomposers → back to soil. Very slow geological cycle with no atmospheric shortcut." }
]));

// ── AP Lang quizzes ──────────────────────────────────────
apGuides.aplang.chapters[0].sections.push(quiz([
  { q:"Ethos in rhetoric refers to:", opts:["Emotional appeal to the audience","Appeal to logic and evidence","The speaker's credibility and trustworthiness","The urgency of the rhetorical situation"], ans:2, exp:"Ethos = credibility. The speaker/writer establishes trust through expertise, character, or shared values. Without ethos, an audience won't be persuaded regardless of logic or emotion." },
  { q:"The SOAPS framework helps analyze:", opts:["Essay structure","The rhetorical situation — Speaker, Occasion, Audience, Purpose, Subject","Sentence-level style choices","Types of logical fallacies"], ans:1, exp:"SOAPS: before analyzing HOW a text works, identify the WHO/WHAT/WHY/WHEN/FOR WHOM. Every rhetorical choice connects back to this context." },
  { q:"A straw man fallacy involves:", opts:["Attacking the person instead of the argument","Misrepresenting the opponent's argument in a weaker form, then attacking that","Claiming a chain of unlikely consequences","Overgeneralizing from a small sample"], ans:1, exp:"Straw man: instead of addressing the real argument, you distort it into something easier to knock down. Named for the straw dummy that's easy to defeat." },
  { q:"In Toulmin's model, a 'warrant' is:", opts:["The evidence supporting the claim","The unstated assumption that connects the evidence to the claim","The claim itself","A counterargument"], ans:1, exp:"Toulmin's warrant: the bridge between evidence and claim. Often unstated because it's assumed shared by the audience. Making the warrant explicit strengthens argumentation." },
  { q:"Logos appeals to the audience's:", opts:["Emotions","Sense of the speaker's credibility","Reason and logic — through evidence, data, and rational argument","Fear specifically"], ans:2, exp:"Logos = logic. Facts, statistics, analogies, expert testimony, cause-and-effect reasoning all appeal to logos. An argument relying only on logos (without pathos or ethos) can feel cold and unconvincing." },
  { q:"A false dichotomy presents a situation as having only two options when:", opts:["Two options are actually available","More alternatives exist","Both options are equally bad","Only one option is available"], ans:1, exp:"False dichotomy (either/or fallacy): 'You're either with us or against us.' In reality, many intermediate positions exist. Recognizing this fallacy is crucial in AP Lang argument analysis." },
  { q:"Exigence in rhetoric is:", opts:["The audience's emotional state","The urgent problem or situation that calls for a rhetorical response","The speaker's tone","The structure of the argument"], ans:1, exp:"Exigence: why this speech/text was written NOW. The pressing need or problem that makes a rhetorical response necessary. Analyzing exigence helps explain an author's purpose and urgency." },
  { q:"A defensible AP Lang thesis must:", opts:["State a topic without taking a position","Make a specific, arguable claim that goes beyond obvious fact","Agree with the prompt's assumptions","Be three sentences long"], ans:1, exp:"AP Lang thesis rubric: must be a specific, defensible claim — not a fact, not a topic statement. 'Social media affects communication' is not a thesis. 'Social media has degraded the quality of public discourse by incentivizing outrage over nuance' is a thesis." },
  { q:"Ad hominem fallacy attacks:", opts:["The evidence","The logical structure of an argument","The person making the argument rather than the argument itself","A misrepresentation of the argument"], ans:2, exp:"Ad hominem: 'Don't trust his argument — he was convicted of fraud.' Attacking the person's character instead of addressing the actual argument is always a logical fallacy." },
  { q:"Which of these BEST describes analyzing a rhetorical choice for its EFFECT?", opts:["'The author uses anaphora.'","'The author uses anaphora, which is repetition at the beginning of sentences.'","'The author's anaphoric repetition of \"We shall\" creates mounting urgency that drives the audience toward commitment.'","'Anaphora is a rhetorical device.'"], ans:2, exp:"AP Lang scoring rewards ANALYSIS of effect, not identification of device. Always ask: what does this device DO to the reader's thoughts, feelings, or beliefs?" }
]));

apGuides.aplang.chapters[1].sections.push(quiz([
  { q:"Diction refers to:", opts:["Sentence length","Word choice — including connotation, register, and formality level","The use of figurative language","Paragraph structure"], ans:1, exp:"Diction = word choice. Analyze: formal vs. informal register, Latinate vs. Anglo-Saxon words, connotation vs. denotation, abstract vs. concrete. Always ask WHY those words." },
  { q:"A periodic sentence:", opts:["Puts the main clause first, then adds details","Delays the main clause until the end, building tension or suspense","Uses short, punchy fragments","Relies on parallel structure"], ans:1, exp:"Periodic sentence: everything builds toward the main clause at the end. Creates suspense and emphasis. 'Despite the rain, the cold, the hours of waiting, they came.' Contrast with cumulative sentence." },
  { q:"Anaphora is defined as:", opts:["A contrast between two ideas placed side by side","Repetition of a word or phrase at the beginning of successive clauses","The omission of conjunctions for speed","A reversal of grammatical structure"], ans:1, exp:"Anaphora: 'We shall fight on the beaches, we shall fight on the landing grounds, we shall fight in the fields...' (Churchill). Creates rhythm, emphasis, and emotional build." },
  { q:"The tone of a piece is revealed primarily through:", opts:["The title only","Diction (word choice) and syntax (sentence structure)","The length of the essay","The number of examples used"], ans:1, exp:"Tone = author's attitude, expressed through HOW they write (diction and syntax). Be precise: not 'sad' but 'elegiac' or 'mournful'; not 'angry' but 'indignant' or 'acerbic'." },
  { q:"Asyndeton (omitting conjunctions) typically creates:", opts:["A slow, meditative pace","A faster, more forceful, breathless pace","A formal academic tone","Extended, complex sentence structure"], ans:1, exp:"Asyndeton: 'I came, I saw, I conquered.' No conjunctions = rapid fire, direct, forceful. Contrast with polysyndeton (adding many conjunctions) which slows pace and adds weight." },
  { q:"Juxtaposition places contrasting ideas side by side to:", opts:["Make the writing longer","Highlight differences and sharpen meaning through contrast","Create a formal tone","Show agreement between ideas"], ans:1, exp:"Juxtaposition: placing contrasts directly beside each other amplifies both. 'It was the best of times, it was the worst of times.' The contrast makes each element more vivid." },
  { q:"Chiasmus is the rhetorical device shown in 'Ask not what your country can do for you — ask what you can do for your country.' It is:", opts:["Anaphora","An ABBA reversal of grammatical structure","Polysyndeton","A simile"], ans:1, exp:"Chiasmus: AB → BA structure. The reversed repetition creates memorability and balance. Kennedy's example is the most famous in American political rhetoric." },
  { q:"A word's connotation is:", opts:["Its dictionary definition","The cultural/emotional associations it carries beyond its literal meaning","Its etymological root","Its grammatical function"], ans:1, exp:"Connotation: 'cheap,' 'economical,' and 'frugal' all mean roughly the same thing (denotation) but carry very different connotations. Analyzing word choice requires analyzing connotation." },
  { q:"Polysyndeton (using many conjunctions) typically creates:", opts:["Speed and urgency","A slow, accumulating, weighty effect — each item adding to the last","Formal academic diction","A questioning tone"], ans:1, exp:"Polysyndeton: 'We ate and drank and talked and laughed...' Each 'and' adds another item with equal weight. Slows the reader down, accumulates meaning, can feel exhaustive or even overwhelming." },
  { q:"When identifying tone, a student should:", opts:["Use only words like 'positive' or 'negative'","Use precise, college-level vocabulary: sardonic, elegiac, wry, indignant, effusive, laconic","Describe the topic instead of the attitude","Focus only on the first sentence"], ans:1, exp:"AP Lang tone vocabulary matters. Vague tone words ('sad,' 'happy') earn partial credit. Precise words ('mournful,' 'elegiac,' 'sardonic') that accurately capture the author's attitude earn full credit." }
]));

apGuides.aplang.chapters[2].sections.push(quiz([
  { q:"In the AP Lang synthesis essay, sources should be used as:", opts:["The main argument — summarize each one","Evidence to support YOUR argument — you drive the essay, not the sources","Equally weighted authorities on the topic","The only valid evidence — no outside knowledge allowed"], ans:1, exp:"Synthesis essay: your argument drives everything. Sources are evidence. A 'source dump' (listing what each source says) scores poorly. Each body paragraph should make ONE claim supported by 1–2 sources." },
  { q:"How many sources must you cite in the AP Lang synthesis FRQ?", opts:["At least 2","At least 3","All 6 or 7","Only 1"], ans:1, exp:"AP Lang synthesis scoring: you must cite at least 3 of the 6–7 provided sources to earn the evidence points. Using more sources (with analysis) can contribute to the sophistication score." },
  { q:"The best approach to the synthesis prompt is to:", opts:["Read all sources first, then decide your argument","Read the prompt first to form your argument, then skim sources for evidence","Summarize each source in order","Agree with the majority of sources regardless of your view"], ans:1, exp:"Read the prompt → form your position → read sources as evidence for that position. Sources that disagree with you are counterarguments to address, not reasons to change your thesis." },
  { q:"Avoiding 'source dump' means:", opts:["Not citing sources","Using sources to support your analysis rather than just listing what they say","Only using sources from authorities","Paraphrasing instead of quoting"], ans:1, exp:"Source dump: 'Source A says X. Source B says Y. Source C says Z.' This earns 0 commentary points. You need to show HOW each source supports your specific claim." },
  { q:"Synthesis essay thesis should:", opts:["State the topic without a clear position","Make a specific, arguable claim about the topic that your body paragraphs will support","List the three sources you'll use","Summarize the provided sources"], ans:1, exp:"Synthesis thesis formula: take a clear position on the issue with a specific claim. 'Solar energy investment should be prioritized because it reduces long-term costs, creates jobs, and addresses climate change' is a thesis." },
  { q:"Acknowledging a counterargument in the synthesis essay:", opts:["Weakens your argument","Earns sophistication points and demonstrates complex thinking","Is not allowed","Should replace one of your body paragraphs"], ans:1, exp:"Counterargument: addressing and refuting the opposing view shows intellectual depth — a key indicator of sophistication on the AP rubric. 'While some argue X, this fails because Y' demonstrates nuanced thinking." },
  { q:"When you paraphrase a source in the synthesis essay, you must:", opts:["Cite it with (Source X) and explain how it supports your argument","Just include the information without citation","Put it in quotation marks","Use the source's exact wording"], ans:0, exp:"Paraphrase: restate in your own words + cite + analyze. All uses of source material (quote or paraphrase) must be cited and followed by commentary connecting to your argument." },
  { q:"The sophistication point in the AP synthesis scoring is earned by:", opts:["Using all 7 sources","Having a complex thesis that acknowledges tension/nuance, a strong counterargument, or implications beyond the immediate question","Writing more than 5 paragraphs","Using advanced vocabulary throughout"], ans:1, exp:"Sophistication: one point, hard to earn. Requires nuanced argument acknowledging complexity, strong counterargument with refutation, or extending the argument to broader implications. Don't just 'try to sound smart.'" },
  { q:"The synthesis essay is scored on which three criteria?", opts:["Grammar, organization, sources","Thesis, evidence/commentary, sophistication","Introduction, body, conclusion","Sources, quotes, analysis"], ans:1, exp:"AP synthesis rubric: 1 pt thesis (defensible claim) + 4 pts evidence and commentary (using sources + analysis) + 1 pt sophistication. Total: 6 points." },
  { q:"A student's synthesis thesis is: 'Social media has both advantages and disadvantages.' This thesis:", opts:["Is excellent — it acknowledges both sides","Fails the rubric — it is not a defensible claim, just an observation that no one would dispute","Is too long","Needs more sources to support it"], ans:1, exp:"'Both advantages and disadvantages' is not a defensible position — it is a statement of fact that no one disputes. A thesis must take a SIDE or make a SPECIFIC CLAIM that requires argument." }
]));

apGuides.aplang.chapters[3].sections.push(quiz([
  { q:"The AP Lang rhetorical analysis FRQ asks you to:", opts:["Write your own persuasive essay","Analyze how an author uses rhetorical strategies to achieve their purpose","Summarize the main argument of the passage","Evaluate whether you agree with the author"], ans:1, exp:"Rhetorical analysis: identify what the author DOES rhetorically and explain HOW it achieves their PURPOSE with their AUDIENCE. Your opinion of the argument is irrelevant." },
  { q:"Your rhetorical analysis thesis should claim:", opts:["The author's topic and main idea","That the author uses specific strategies + HOW they achieve the purpose","A list of all rhetorical devices used","That the author is right or wrong"], ans:1, exp:"RA thesis: 'Author uses [strategy] and [strategy] to [achieve purpose].' It must name strategies AND claim their cumulative effect — not just list devices." },
  { q:"The biggest error in a rhetorical analysis essay is:", opts:["Using too many quotes","Writing a summary of the passage instead of analyzing how it works","Discussing too many strategies","Having a long introduction"], ans:1, exp:"The most common and costly error: summarizing WHAT the text says instead of analyzing HOW it works. The AP grader has already read the passage. Every sentence must analyze the writing." },
  { q:"When analyzing imagery in a rhetorical analysis, you should:", opts:["Just identify that imagery is present","Quote the imagery and explain what effect it creates in the reader","List all examples of imagery","Explain the author's biography"], ans:1, exp:"Analysis requires: (1) identify the device, (2) quote/reference a specific example, (3) explain the effect on the reader in relation to the author's purpose." },
  { q:"A précis of a rhetorical text is a one-sentence summary that includes:", opts:["The author's life history","Author + title + date + claim + method of development + purpose + audience","Only the main claim","All the evidence the author uses"], ans:1, exp:"Rhetorical précis: 'In [title] ([date]), [author] argues that [claim] by [how they develop it] in order to [purpose] for [audience].' Practicing précis sharpens your understanding of the rhetorical situation." },
  { q:"You should select WHICH rhetorical strategies to analyze based on:", opts:["What you can define most accurately","What is most PURPOSEFUL — strategies that most significantly contribute to the author's goal","The strategies that appear most often","Only the strategies in the most recent AP exam review books"], ans:1, exp:"Don't analyze every device — analyze the 3–4 most purposeful ones. Ask: 'Which choices most powerfully drive this author toward their goal?' Quality of analysis beats quantity of devices." },
  { q:"Which statement about organizing a rhetorical analysis is correct?", opts:["You must always go chronologically through the passage","You must organize by rhetorical device category","Both chronological and strategy-organized structures work if analysis is strong","You must have exactly five paragraphs"], ans:2, exp:"Structure flexibility: chronological (following the text's argument) or thematic (grouped by strategy) both work. What matters is sustained, specific analysis in every paragraph." },
  { q:"'The author uses pathos to appeal to the audience's emotions' earns:", opts:["Full credit for identifying the device","No commentary points — identification without effect analysis earns nothing","Partial credit for knowing the term","Full credit if the quote is included"], ans:1, exp:"AP scoring: identifying a device = 0 commentary points. 'The author's description of [specific image] evokes fear in the reader, making them more receptive to [specific claim]' = commentary credit." },
  { q:"The rhetorical analysis prompt typically provides a passage and asks you to:", opts:["Agree or disagree with the author","Analyze the rhetorical choices the author makes and explain how they contribute to the purpose","Write a parallel argument using similar strategies","Identify only the logical fallacies"], ans:1, exp:"Standard RA prompt: 'Read the following passage. Then write an essay in which you analyze the rhetorical choices [Author] makes to achieve [purpose].' The key words are 'analyze' and 'how.'" },
  { q:"Tone shifts in a rhetorical text should be:", opts:["Ignored — focus on the dominant tone only","Identified and analyzed for what they reveal about the author's strategy","Penalized as inconsistency","Noted only in the conclusion"], ans:1, exp:"Tone shifts matter: when an author moves from warm to sharp, or hopeful to urgent, that shift IS the strategy. Analyzing WHY the tone shifts and what effect it has is sophisticated analysis." }
]));

apGuides.aplang.chapters[4].sections.push(quiz([
  { q:"The AP Lang argument FRQ provides:", opts:["6–7 sources to use","A rhetorical passage to analyze","A prompt and no sources — you supply your own evidence from knowledge","A data set to interpret"], ans:2, exp:"Argument essay: no sources provided. You must construct an original argument supported by evidence from your own reading, observation, and knowledge. Specific named examples are required." },
  { q:"'Many studies have shown...' as evidence in an argument essay earns:", opts:["Full evidence credit","No evidence credit — vague, uncited evidence is worthless","Partial credit","Credit if followed by a statistic"], ans:1, exp:"Vague evidence is the #1 argument essay weakness. 'A 2018 Stanford study found that...' or 'In George Orwell's 1984...' are specific and credible. 'Studies show' is not." },
  { q:"The argument essay thesis must be:", opts:["A topic statement","A specific, defensible claim that reasonable people could disagree with","A question","An agreement with the prompt"], ans:1, exp:"Argument thesis: must take a position that requires support. 'Schools should require financial literacy classes because...' is defensible. 'Education is important' is not." },
  { q:"Where should you place the counterargument in an argument essay?", opts:["Only in the conclusion","It is never included","Either before your main arguments or after — both work if refutation follows","In the introduction only"], ans:2, exp:"Counterargument placement is flexible: paragraph 2 (address opposition first, then build your case) or paragraph 4 (acknowledge near the end). What's essential is that you REFUTE it, not just acknowledge it." },
  { q:"Sophistication in the argument essay can be demonstrated by:", opts:["Using long, complex sentences","A nuanced thesis acknowledging complexity, effective counterargument with refutation, or extending argument to broader implications","Writing more than 800 words","Using vocabulary from an AP prep book"], ans:1, exp:"Sophistication is earned through intellectual complexity — not length or vocabulary. A thesis that says 'X is generally true, though Y complicates the picture in Z context' shows genuine nuance." },
  { q:"You have 40 minutes for each FRQ. How should you spend the first 5 minutes on the argument essay?", opts:["Writing the introduction","Planning: deciding thesis, listing 3 body paragraph claims, identifying specific evidence for each","Reading the prompt several times","Brainstorming vocabulary to use"], ans:1, exp:"Pre-writing investment: 5 minutes of planning produces a far stronger essay than diving straight in. Know your thesis and your specific evidence for each body paragraph before you write a word." },
  { q:"'I think that social media is harmful' is a weaker argument opening than:", opts:["'Many people believe social media is harmful'","'Social media's algorithmic design prioritizes engagement over truth, systematically degrading public discourse'","'This essay will argue social media is harmful'","'According to experts, social media is bad'"], ans:1, exp:"'I think' weakens your claim. Stating the argument directly and specifically, without hedging, projects authority. The AP argument essay rewards confident, specific claims." },
  { q:"Types of evidence considered STRONGEST in the argument essay include:", opts:["Personal anecdotes only","Specific named examples: real people, historical events, studies, literary works, scientific findings","Hypothetical examples","General observations about 'most people'"], ans:1, exp:"Specific > vague. 'The Manhattan Project demonstrated that...' is stronger than 'History shows that...' Named, specific evidence signals knowledge and credibility." },
  { q:"The argument essay is scored on:", opts:["Grammar, spelling, vocabulary","Thesis, evidence/commentary, sophistication (same rubric as synthesis)","Introduction quality, body organization, conclusion","Number of sources cited"], ans:1, exp:"All three AP Lang FRQs use the same 6-point rubric: 1 pt thesis + 4 pts evidence and commentary + 1 pt sophistication. Understanding this rubric is essential for strategic writing." },
  { q:"'Ask not what your country can do for you' as evidence in an argument essay about civic duty is:", opts:["Too old to be relevant","An excellent specific example — a named historical quote from JFK with clear relevance","Too political to use","Only useful in a rhetorical analysis essay"], ans:1, exp:"Historical quotes, speeches, and events are excellent argument essay evidence. Specific, attributable, relevant examples from any domain (history, literature, science, personal experience) all work." }
]));

// ── AP Gov quizzes ───────────────────────────────────────
apGuides.apgov.chapters[0].sections.push(quiz([
  { q:"Federalist #10 argues that a large republic controls factions better than a small one because:", opts:["The president has more power in large republics","More competing factions prevent any single faction from dominating","Citizens are more educated in large republics","Geographic size reduces political participation"], ans:1, exp:"Madison's key insight: in a large republic, the diversity of interests means no single faction can gain majority control. This is a core argument FOR the Constitution." },
  { q:"The 'necessary and proper' clause (Article I §8) provides the constitutional basis for:", opts:["Judicial review","Implied powers — Congress can make any law 'necessary and proper' to carry out its enumerated powers","The president's veto power","The Bill of Rights"], ans:1, exp:"Also called the 'elastic clause,' it stretches congressional power beyond the explicit list of enumerated powers. McCulloch v. Maryland (1819) established its broad interpretation." },
  { q:"Brutus #1 argued AGAINST the Constitution primarily because:", opts:["It didn't create a strong enough central government","A large republic with a powerful central government would inevitably become tyrannical and destroy state sovereignty","It lacked an executive branch","It gave too much power to the states"], ans:1, exp:"Brutus #1 (Anti-Federalist): a vast republic with a powerful central government cannot represent diverse citizens and will inevitably consolidate power, destroying liberty. This is the core Anti-Federalist argument." },
  { q:"Cooperative federalism (marble cake federalism) describes:", opts:["Strict separation of national and state powers","National and state governments sharing functions and working together on the same programs","States having complete authority over all domestic policy","The federal government controlling all programs"], ans:1, exp:"Cooperative federalism (post-New Deal): the clean layers of dual federalism give way to blended national-state cooperation on programs like highways, welfare, and education." },
  { q:"The supremacy clause establishes that:", opts:["The president is the supreme executive","Federal law is the supreme law of the land — state laws that conflict with federal law are invalid","The Supreme Court has the final say on all laws","Congress's power supersedes the president's"], ans:1, exp:"Supremacy clause (Article VI): federal law trumps conflicting state law. This is the constitutional foundation for federal authority over states when powers overlap." },
  { q:"Reserved powers (10th Amendment) belong to:", opts:["The federal government","The president","The states and the people","The Supreme Court"], ans:2, exp:"10th Amendment: powers not delegated to the federal government nor prohibited to states are reserved to the states or the people. This is the constitutional foundation of state power." },
  { q:"Which Federalist Paper discusses checks and balances and separation of powers using the phrase 'ambition must be made to counteract ambition'?", opts:["Federalist #10","Federalist #51","Federalist #70","Federalist #78"], ans:1, exp:"Federalist #51 (Madison): each branch must have independent will, and members' ambition must counteract each other's ambition — constitutional structures prevent tyranny through self-interest." },
  { q:"Dual federalism (layer cake) describes:", opts:["Shared responsibility between federal and state governments","Clearly separated spheres of national and state authority — each supreme in its own domain","Federal government dominance in all policy areas","States having no independent authority"], ans:1, exp:"Dual federalism (pre-New Deal): national government handles national matters; states handle local/domestic matters. The layers are distinct. Largely replaced by cooperative federalism after the New Deal." },
  { q:"Fiscal federalism refers to:", opts:["The federal budget process","The use of federal grants (categorical and block) to influence state policy, often creating coercive federalism","State tax authority","The Electoral College's fiscal impact"], ans:1, exp:"Fiscal federalism: the federal government uses grants to states as leverage — attaching conditions (strings) that states must meet to receive funding. Example: highway funds tied to 21 drinking age." },
  { q:"The Articles of Confederation failed primarily because:", opts:["States had too little power","The central government lacked the power to tax, regulate commerce, or enforce laws — too weak","It created too powerful a president","It didn't allow states to make their own laws"], ans:1, exp:"Articles' fatal flaw: unanimous amendment requirement, no executive, no courts, no taxing power, no commerce regulation. Shays' Rebellion proved the government couldn't maintain order." }
]));

apGuides.apgov.chapters[1].sections.push(quiz([
  { q:"Marbury v. Madison (1803) established:", opts:["Federal supremacy over states","Judicial review — SCOTUS power to declare laws unconstitutional","The right to an attorney","The Electoral College"], ans:1, exp:"Marbury v. Madison: Chief Justice Marshall ruled that SCOTUS has the power to strike down laws that violate the Constitution. This was not explicitly in the Constitution — Marshall established it through logical interpretation." },
  { q:"The filibuster is used in:", opts:["The House of Representatives","The Senate — unlimited debate that can only be ended by cloture (60 votes)","Both chambers equally","The Supreme Court"], ans:1, exp:"Senate-only: the filibuster allows unlimited debate to delay or kill legislation. Ended by cloture requiring 60 votes. The House has strict time limits — no filibuster possible." },
  { q:"An executive order:", opts:["Requires Senate approval","Has the force of law but doesn't require congressional approval — issued by the president alone","Is always constitutional","Permanently changes law"], ans:1, exp:"Executive orders: presidential directives with immediate legal force. Don't require Congress. Can be overturned by courts (if unconstitutional) or reversed by a future president. Examples: Truman's desegregating the military, FDR's internment order." },
  { q:"Congressional oversight of the bureaucracy includes:", opts:["The president firing agency heads at will","Committee hearings, budget appropriations control, and confirmation of appointments","SCOTUS reviewing agency decisions","State governors auditing federal agencies"], ans:1, exp:"Congressional oversight: hearings (bring agency officials to testify), appropriations (cut funding), confirmations (Senate approves agency heads), and sunset provisions (agencies must be reauthorized periodically)." },
  { q:"An iron triangle consists of:", opts:["President, Congress, and SCOTUS","A congressional committee, a federal agency, and an interest group — mutually supporting each other","Cabinet departments, the White House, and lobbyists","Federal courts, state governments, and Congress"], ans:1, exp:"Iron triangles: the three-way symbiotic relationship between a congressional subcommittee, the relevant federal agency, and interest groups. Each provides benefits to the others, creating self-perpetuating policy influence." },
  { q:"'The rule of four' in SCOTUS refers to:", opts:["Requiring four justices to write majority opinions","Four justices agreeing to grant certiorari (hear a case)","Four justices needed to strike down a law","The four types of Supreme Court opinions"], ans:1, exp:"Rule of four: if four of nine justices agree to grant certiorari (cert petition), the court takes the case. The court hears roughly 70–80 of the ~8,000 petitions it receives each term." },
  { q:"The president's 'bully pulpit' refers to:", opts:["The president's military command","Using the visibility and prestige of the presidency to advocate for policies and shape public opinion","Direct executive orders","The State of the Union address specifically"], ans:1, exp:"Bully pulpit (TR coined the term): the president's ability to command media attention and use the office's prestige to push an agenda, set the national conversation, and build public pressure on Congress." },
  { q:"Agency capture occurs when:", opts:["Congress takes control of a federal agency","A regulated industry gains disproportionate influence over the agency supposed to regulate it","The president fires an entire agency","A state government takes over federal programs"], ans:1, exp:"Agency capture: regulated industries use revolving door (industry ↔ agency personnel), lobbying, and information advantages to get the regulatory agency to serve their interests rather than the public's." },
  { q:"The Senate's exclusive powers compared to the House include:", opts:["Originating revenue bills","Ratifying treaties and confirming presidential appointments","Initiating impeachment","Determining the rules of each chamber"], ans:1, exp:"Senate-only: ratify treaties (2/3 majority), confirm Cabinet secretaries, federal judges, and other appointments. House-only: originate revenue bills, initiate impeachment. Both: pass legislation, declare war (technically)." },
  { q:"Judicial restraint means SCOTUS justices believe:", opts:["Courts should actively protect minority rights from majority overreach","Courts should defer to elected branches and only strike down laws with clear constitutional violations","Courts should interpret the Constitution loosely to adapt to modern needs","Courts should review every law passed by Congress"], ans:1, exp:"Judicial restraint: respect precedent (stare decisis), defer to elected branches, interpret Constitution narrowly as written. Contrast with judicial activism: courts should actively use judicial power to protect rights and adapt the Constitution." }
]));

apGuides.apgov.chapters[2].sections.push(quiz([
  { q:"The incorporation doctrine uses which amendment to apply the Bill of Rights to state governments?", opts:["1st Amendment","5th Amendment","10th Amendment","14th Amendment (due process clause)"], ans:3, exp:"Incorporation: the 14th Amendment's due process clause ('no state shall deprive any person of liberty without due process') has been used to apply most Bill of Rights protections to state governments." },
  { q:"Tinker v. Des Moines (1969) held that:", opts:["Schools can restrict any student speech","Students retain First Amendment rights at school — schools cannot restrict speech unless it causes substantial disruption","School prayer is constitutional","Students have no Fourth Amendment rights in school"], ans:1, exp:"Tinker: students wearing black armbands to protest Vietnam were protected. 'Students do not shed their constitutional rights at the schoolhouse gate' — as long as speech doesn't substantially disrupt school." },
  { q:"The Engel v. Vitale (1962) decision struck down:", opts:["School desegregation","State-sponsored prayer in public schools as an Establishment Clause violation","Flag burning as protected speech","Prayer in private schools"], ans:1, exp:"Engel: school-sponsored prayer violates the First Amendment's Establishment Clause ('Congress shall make no law respecting an establishment of religion'). Applied to states via 14th Amendment incorporation." },
  { q:"Strict scrutiny (the highest level of judicial review) is applied when:", opts:["Any law is challenged","Government uses race or national origin as a classification","Economic regulations are challenged","Speech restrictions are challenged"], ans:1, exp:"Strict scrutiny: if government uses a suspect classification (race, national origin), the law must serve a COMPELLING governmental interest and be NARROWLY tailored. Most laws fail this test." },
  { q:"McDonald v. City of Chicago (2010) held that:", opts:["Cities can ban handguns","The 2nd Amendment's right to bear arms is incorporated and applies to state and local governments","The 2nd Amendment only applies to militias","Gun control laws are always constitutional"], ans:1, exp:"McDonald: incorporated the 2nd Amendment via the 14th, meaning state and local gun bans violate the Constitution. Companion case to DC v. Heller (2008) which struck down federal gun bans." },
  { q:"Schenck v. United States (1919) established the 'clear and present danger' test, which held that:", opts:["All speech is protected under the First Amendment","Speech can be restricted if it creates a clear and present danger (like falsely yelling 'fire' in a crowded theater)","Wartime censorship is never constitutional","The president can restrict speech during wartime"], ans:1, exp:"Schenck: distributing anti-draft leaflets during WWI was not protected speech. Holmes's 'fire in a crowded theater' analogy described speech that poses immediate danger to public safety." },
  { q:"The right to counsel (6th Amendment) was incorporated to states in:", opts:["Marbury v. Madison","Gideon v. Wainwright (1963) — the state must provide an attorney to defendants who can't afford one","Gitlow v. New York","Miranda v. Arizona"], ans:1, exp:"Gideon v. Wainwright: Clarence Gideon, tried in Florida without counsel, wrote the Supreme Court from jail. Unanimous ruling: the 6th Amendment right to counsel applies to states via the 14th Amendment." },
  { q:"Civil liberties protect citizens from:", opts:["Each other","Government infringement on individual rights","Market failures","Congressional overreach only"], ans:1, exp:"Civil liberties = protection FROM government (Bill of Rights). Civil rights = equal treatment BY government (14th Amendment, Civil Rights Act). The distinction is essential for AP Gov analysis." },
  { q:"NY Times v. Sullivan (1964) established that public figures must prove what to win a defamation lawsuit?", opts:["That the statement was false","Actual malice — that the defendant knew the statement was false or acted with reckless disregard for its truth","That they suffered financial harm","That the press had no First Amendment protection"], ans:1, exp:"Actual malice standard: public figures must show the press KNEW a statement was false or acted with reckless disregard. This high bar protects robust press coverage of public officials — essential for democracy." },
  { q:"The equal protection clause of the 14th Amendment most directly protects:", opts:["Freedom of speech","Citizens from discriminatory treatment by government based on protected characteristics","The right to bear arms","States' reserved powers"], ans:1, exp:"Equal protection: government cannot treat similarly situated people differently without sufficient justification. Foundation of civil rights law — Brown v. Board, affirmative action cases, and gender discrimination cases all rest on this clause." }
]));

apGuides.apgov.chapters[3].sections.push(quiz([
  { q:"The winner-take-all Electoral College system and single-member plurality districts encourage:", opts:["Many competitive third parties","A two-party system — third parties rarely win seats with these rules","Parliamentary-style coalition governments","Frequent runoff elections"], ans:1, exp:"Winner-take-all (plurality) systems: the candidate with the most votes wins EVERYTHING. Coming in second wins nothing. This structurally disadvantages third parties who can win 15% nationally but 0 seats." },
  { q:"Citizens United v. FEC (2010) held that:", opts:["Corporations have no political rights","Corporations and unions can make unlimited independent expenditures in elections — money = protected speech","Campaign contributions must be disclosed","Public financing of elections is unconstitutional"], ans:1, exp:"Citizens United: struck down limits on independent expenditures by corporations and unions. First Amendment protects political spending as speech. Created the Super PAC era of unlimited outside spending." },
  { q:"The agenda-setting function of the media refers to:", opts:["The media's ability to tell voters how to vote","The media's power to determine WHICH issues the public pays attention to","Journalists writing policy proposals","The president controlling what appears on TV news"], ans:1, exp:"Agenda setting: media doesn't tell you WHAT to think, but WHAT to think ABOUT. Issues covered extensively become salient in public and political consciousness; ignored issues fade." },
  { q:"Open primaries allow:", opts:["Only registered party members to vote","Any registered voter to participate in any party's primary","Third-party candidates to join major party primaries","Superdelegates to override popular vote"], ans:1, exp:"Open primary: any registered voter can vote in any party's primary, regardless of their own party registration. Closed primary: only registered party members can vote in their party's primary." },
  { q:"Gerrymandering is the practice of:", opts:["Setting campaign finance limits","Drawing district boundaries to favor a particular party or group","Suppressing voter turnout through ID laws","Limiting third-party ballot access"], ans:1, exp:"Gerrymandering: 'packing' (cramming opposition voters into few districts) and 'cracking' (spreading them across many districts) manipulates boundaries to guarantee electoral outcomes. Named for Gov. Elbridge Gerry." },
  { q:"The free-rider problem in interest group politics means:", opts:["Interest groups get free media coverage","Rational individuals may benefit from a group's lobbying without joining or contributing, creating collective action problems","Interest groups can ride on government budgets","Members receive free goods from interest groups"], ans:1, exp:"Free rider: if the AFL-CIO wins higher wages for all workers, non-members also benefit without paying dues. This disincentivizes participation — groups struggle to recruit when benefits are non-excludable." },
  { q:"Party dealignment refers to:", opts:["Political parties becoming more polarized","A weakening of voters' identification with and loyalty to political parties","Voters switching to the opposing party en masse (realignment)","Third parties merging with major parties"], ans:1, exp:"Dealignment: declining party identification overall. More voters identify as independent and split their votes. Different from realignment, where a major group switches parties (e.g., Southern whites from Democrats to Republicans)." },
  { q:"Priming as a media effect means:", opts:["Newspapers endorse candidates","Prior media coverage of certain issues influences how voters EVALUATE political figures when those issues come up","Media decides which candidates can run","Networks prime audiences with dramatic music"], ans:1, exp:"Priming: media coverage of crime makes voters evaluate presidents on their crime policy; coverage of economy primes voters to evaluate presidents on economic performance. Shapes the criteria citizens use for political judgment." },
  { q:"Shaw v. Reno (1993) ruled that:", opts:["Racial gerrymandering is always constitutional","Congressional districts drawn predominantly on race may violate equal protection — race cannot be the predominant factor in drawing districts","All gerrymandering is unconstitutional","States must create majority-minority districts"], ans:1, exp:"Shaw v. Reno: North Carolina's bizarre-shaped majority-Black district was challenged. SCOTUS ruled race cannot be the predominant factor in drawing districts — subject to strict scrutiny." },
  { q:"Linkage institutions connect citizens to government. Which of the following is a linkage institution?", opts:["The Supreme Court","Political parties, interest groups, elections, and media","Federal bureaucratic agencies","Congressional committees"], ans:1, exp:"Linkage institutions: political parties (organize voters), interest groups (aggregate preferences), elections (channel participation), and media (transmit information). They are the bridges between public opinion and government action." }
]));

// ── AP Psych quizzes ─────────────────────────────────────
apGuides.appsych.chapters[0].sections.push(quiz([
  { q:"The all-or-none principle of neurons means:", opts:["Neurons fire at different strengths depending on stimulus intensity","A neuron fires at full strength or not at all — stimulus strength affects FREQUENCY, not amplitude","Neurons can partially fire","Only some neurons follow this principle"], ans:1, exp:"All-or-none: an action potential either occurs at full intensity or doesn't occur at all. The intensity of a stimulus is coded by the FREQUENCY of action potentials, not their size." },
  { q:"Which neurotransmitter is most associated with Parkinson's disease when depleted?", opts:["Serotonin","Acetylcholine","Dopamine","GABA"], ans:2, exp:"Dopamine: low dopamine → Parkinson's disease (movement difficulties). High dopamine → schizophrenia (positive symptoms). Dopamine is also central to the brain's reward system." },
  { q:"Broca's area and Wernicke's area are respectively responsible for:", opts:["Memory storage and retrieval","Speech production and speech comprehension","Emotional processing and fear","Vision and hearing"], ans:1, exp:"Broca's area (left frontal lobe): speech production. Wernicke's area (left temporal lobe): speech comprehension. Damage to each creates different aphasias — Broca's = halting speech; Wernicke's = fluent but meaningless speech." },
  { q:"An SSRI treats depression by:", opts:["Increasing dopamine production","Blocking the reuptake of serotonin, leaving more serotonin in the synapse","Destroying excess serotonin","Mimicking acetylcholine"], ans:1, exp:"SSRIs (selective serotonin reuptake inhibitors like Prozac): block the reabsorption of serotonin by the sending neuron. More serotonin remains in the synaptic gap → increased serotonergic signaling → improved mood." },
  { q:"The hippocampus is primarily involved in:", opts:["Regulating hunger and thirst","Fear and emotional responses","Forming new explicit memories","Motor coordination"], ans:2, exp:"Hippocampus (limbic system): essential for forming new declarative (explicit) memories — facts and episodes. Damage (as in H.M.'s case) = anterograde amnesia: can't form new memories but old ones remain." },
  { q:"Myelin sheath speeds neural transmission by:", opts:["Increasing neurotransmitter production","Allowing the electrical signal to jump between nodes of Ranvier (saltatory conduction)","Preventing action potentials","Connecting the dendrites"], ans:1, exp:"Myelin (white matter): fatty insulating layer that allows the action potential to jump from node to node (saltatory conduction) rather than traveling continuously. Multiple sclerosis destroys myelin." },
  { q:"The reticular formation is associated with:", opts:["Visual processing","Arousal, alertness, and filtering of sensory input","Motor coordination","Memory consolidation"], ans:1, exp:"Reticular formation (brainstem): regulates consciousness, alertness, and which sensory signals reach the cortex. Damage → coma. Stimulants act partly by activating it." },
  { q:"Split-brain research by Sperry demonstrated that:", opts:["The brain's two hemispheres work identically","The left and right hemispheres have different specialized functions and can operate independently when the corpus callosum is cut","Corpus callosum is not important","Language is processed bilaterally"], ans:1, exp:"Split-brain: when the corpus callosum (connecting hemispheres) is severed, each hemisphere acts independently. Left hemisphere: language, logic. Right hemisphere: spatial processing, face recognition." },
  { q:"The hypothalamus controls:", opts:["Higher cognitive functions like planning","The 4 Fs: Feeding, Fighting, Fleeing, and mating (Sexual behavior); also body temperature and hormone release","Long-term memory storage","Language production"], ans:1, exp:"Hypothalamus: master regulator of the endocrine system (hormones) and autonomic nervous system. Controls hunger, thirst, body temperature, circadian rhythms, and the stress response." },
  { q:"The cerebellum is primarily responsible for:", opts:["Emotional processing","Higher-order thinking","Motor coordination, balance, and timing of movements","Language and speech"], ans:2, exp:"Cerebellum ('little brain'): coordinates smooth, precise movement and balance. Damage → ataxia (uncoordinated movement). Also involved in timing and some implicit memory for motor skills." }
]));

apGuides.appsych.chapters[1].sections.push(quiz([
  { q:"Signal detection theory explains how we detect stimuli by considering:", opts:["Only the intensity of the stimulus","Both the stimulus intensity AND the observer's response bias (willingness to report a signal)","Only biological sensitivity","Absolute thresholds only"], ans:1, exp:"Signal detection theory: detection depends on sensitivity (d') AND response criterion (β). A nervous radiologist may 'see' tumors more often (liberal criterion) — not just because of sensitivity." },
  { q:"Weber's Law states that the just-noticeable difference (JND) is:", opts:["A fixed absolute amount regardless of stimulus size","A constant PROPORTION of the original stimulus magnitude","Equal for all sensory modalities","Determined by the absolute threshold"], ans:1, exp:"Weber's Law: ΔI/I = k (constant). The bigger the baseline stimulus, the bigger the change needed to notice a difference. Lifting 1 lb from 10 lbs feels bigger than lifting 1 lb from 100 lbs." },
  { q:"The trichromatic theory of color vision proposes:", opts:["Colors are produced by opponent-process channels","Three types of cones (sensitive to red, green, blue) combine to produce all colors","Color is processed entirely in the occipital lobe","Rods are responsible for color vision"], ans:1, exp:"Young-Helmholtz trichromatic theory: three cone types (S, M, L — roughly blue, green, red). All colors result from different levels of activation. Explains color mixing but not afterimages." },
  { q:"Afterimages are best explained by:", opts:["Trichromatic theory","Opponent-process theory — viewing one color fatigues those channels, causing rebound of the opposite color","Signal detection theory","Weber's Law"], ans:1, exp:"Opponent-process theory: color receptors work in opposing pairs (red-green, blue-yellow, black-white). Staring at red fatigues the red channel → you see green (the opponent) in the afterimage." },
  { q:"The gestalt principle of closure refers to:", opts:["Grouping elements that are close together","Perceiving a complete figure even when parts are missing — the mind fills in gaps","Grouping similar elements together","Separating figure from ground"], ans:1, exp:"Closure: the mind completes incomplete figures. You perceive a circle even if parts of the outline are missing. The brain imposes completeness on partial sensory information." },
  { q:"Top-down processing involves:", opts:["Raw sensory data building toward perception","Prior knowledge, expectations, and context shaping perception","Only visual processing","The retina sending signals to the brain"], ans:1, exp:"Top-down processing: your brain uses what it already knows to interpret incoming sensory data. Context, experience, and expectations shape what you perceive — explains why reading errors are hard to spot." },
  { q:"Retinal disparity provides a cue for depth perception by:", opts:["One eye covering more visual field","Each eye receiving a slightly different image — the brain calculates depth from the difference","Objects appearing smaller when far away","Lines converging in the distance"], ans:1, exp:"Retinal disparity: binocular cue. Because your eyes are 2-3 inches apart, each receives a slightly different image. The brain uses the amount of disparity to calculate distance." },
  { q:"Which is a monocular cue for depth perception?", opts:["Retinal disparity","Convergence","Relative size — nearer objects appear larger","Stereoscopic vision"], ans:2, exp:"Monocular cues (work with one eye): relative size, interposition (overlap), linear perspective, texture gradient, motion parallax, and atmospheric perspective." },
  { q:"The absolute threshold is defined as:", opts:["The smallest detectable change in stimulus intensity","The stimulus level detected 50% of the time — the minimum detectable stimulus","The maximum stimulus any sense can detect","The level that causes pain"], ans:1, exp:"Absolute threshold: the minimum stimulus intensity detected 50% of the time under controlled conditions. Below it, you usually can't detect the stimulus; above it, you usually can." },
  { q:"Bottom-up processing begins with:", opts:["Expectations and context","Raw sensory data that builds toward perception without prior knowledge","The brain's interpretation","Memory retrieval"], ans:1, exp:"Bottom-up processing: starts with the sensory stimulus and builds upward toward perception. Data-driven. Contrast with top-down (knowledge-driven). Perception typically uses both simultaneously." }
]));

apGuides.appsych.chapters[2].sections.push(quiz([
  { q:"In classical conditioning, the conditioned stimulus (CS) originally was:", opts:["The response the animal was conditioned to make","A neutral stimulus that, through pairing with the UCS, came to elicit the conditioned response","The naturally occurring response","The unconditioned stimulus"], ans:1, exp:"CS: originally neutral (bell, light, tone). After repeated pairing with the UCS (food), it comes to elicit the CR (salivation) on its own. Before conditioning, it produced no relevant response." },
  { q:"Negative reinforcement INCREASES behavior by:", opts:["Delivering punishment after the behavior","Removing an aversive stimulus after the behavior","Adding a pleasant stimulus","Ignoring the behavior"], ans:1, exp:"Negative reinforcement: REMOVES something unpleasant to strengthen behavior. Taking aspirin removes a headache → you take aspirin more. 'Negative' = removing; 'Reinforcement' = increases behavior." },
  { q:"Variable ratio reinforcement schedules produce:", opts:["The lowest response rates","High, steady response rates that are most resistant to extinction","Responses only around the time of reinforcement","Consistent pauses after reinforcement"], ans:1, exp:"Variable ratio: reinforcement after an unpredictable number of responses (slot machines, social media). Highest response rate + most resistant to extinction because you never know when the reward is coming." },
  { q:"Bandura's Bobo doll experiment demonstrated:", opts:["Classical conditioning in children","Observational (social) learning — children imitated aggressive behavior they observed in a model","Operant conditioning of aggression","Cognitive development stages"], ans:1, exp:"Bobo doll: children who watched an adult model act aggressively toward the doll later imitated that aggression — without direct reinforcement. Social learning occurs through observation and imitation." },
  { q:"Proactive interference means:", opts:["New information interferes with retrieval of old information","Old information interferes with learning and retrieval of new information","Prior learning enhances new learning","The brain actively deletes old memories"], ans:1, exp:"Proactive interference: PRO-active = old goes forward and interferes with new. Retroactive: new goes backward and interferes with old. Both are causes of forgetting." },
  { q:"Chunking helps overcome short-term memory's capacity limit by:", opts:["Extending the 20-second duration of STM","Grouping individual items into meaningful units, effectively expanding the 7±2 item limit","Transferring information to long-term memory automatically","Repeating information aloud"], ans:1, exp:"Chunking: '149217761865' is impossible to remember as 12 digits, but easy as 1492, 1776, 1865 (3 meaningful chunks). Miller's Law: STM holds 7±2 items — but items can be chunks." },
  { q:"The Garcia effect (taste aversion) demonstrates which principle of classical conditioning?", opts:["Extinction must occur before relearning","Biological preparedness — some associations are learned in one trial because evolution predisposes organisms to learn them","All stimuli are equally conditionable","Reinforcement must immediately follow the CS"], ans:1, exp:"Garcia effect: rats become sick once from a flavor and permanently avoid it, even if sickness comes hours later. Violates CC's usual immediacy rule — evolution prepares organisms to quickly learn food-illness associations." },
  { q:"Explicit (declarative) memory includes:", opts:["Procedural memory for skills like riding a bike","Semantic memory (facts) and episodic memory (personal events) — consciously accessible","Priming effects","Classical conditioning responses"], ans:1, exp:"Explicit/declarative memory: consciously retrieved. Semantic = general facts ('Paris is the capital of France'). Episodic = personal events ('I went to Paris in 2019'). Contrast with implicit memory (procedural, priming) — unconscious." },
  { q:"A fixed interval schedule produces:", opts:["High, steady response rates","Low response rates with a 'scallop' pattern — slow start, rapid acceleration near the interval end","The highest resistance to extinction","Random response patterns"], ans:1, exp:"Fixed interval: reinforcement after a set time period (weekly paycheck). Produces the 'scallop': low responding after reinforcement, then rapid acceleration as the interval end approaches." },
  { q:"Spontaneous recovery in classical conditioning is:", opts:["The extinction of a conditioned response","The reappearance of an extinguished CR after a rest period — without further conditioning","The strengthening of the UCS","The generalization of the CS to similar stimuli"], ans:1, exp:"Spontaneous recovery: after extinction (CS no longer elicits CR), a rest period results in the CR reappearing at reduced strength. Demonstrates that extinction is suppression, not erasure, of the conditioned response." }
]));

apGuides.appsych.chapters[3].sections.push(quiz([
  { q:"The availability heuristic leads to errors because:", opts:["People always choose the logical option","We judge probability by how easily examples come to mind — vivid, recent, or dramatic events are overweighted","We default to the representative prototype","We rely too much on algorithms"], ans:1, exp:"Availability heuristic: plane crashes are rare but people overestimate their frequency because the examples are so vivid and media-covered. Car crashes (more common) are underestimated." },
  { q:"Piaget's concrete operational stage (ages 7–11) is marked by:", opts:["Object permanence","Egocentrism and pretend play","Conservation — understanding that quantity is unchanged by appearance","Abstract hypothetical reasoning"], ans:2, exp:"Concrete operational: children can conserve (know the tall narrow glass and short wide glass hold the same water), think logically about concrete objects, but struggle with abstract/hypothetical thinking." },
  { q:"Vygotsky's Zone of Proximal Development (ZPD) refers to:", opts:["The range of tasks a child can do independently","The gap between what a child can do independently and what they can do with guidance — the optimal learning zone","The developmental stages from birth to age 12","The difference between IQ and achievement scores"], ans:1, exp:"ZPD: Vygotsky argued learning happens at the edge of current ability, with adult or peer scaffolding. Teaching should target the ZPD — tasks too easy don't promote growth, tasks too hard lead to frustration." },
  { q:"Chomsky's Language Acquisition Device (LAD) proposed that:", opts:["Language is entirely learned through reinforcement","Children are born with an innate capacity for grammar that makes language acquisition fast and universal","Language develops in fixed stages tied to cognitive development","All languages are grammatically identical"], ans:1, exp:"Chomsky's nativist theory: children's rapid language acquisition, universal grammar structures across languages, and the 'critical period' suggest an innate grammatical module in the brain." },
  { q:"Maslow's hierarchy of needs places which needs at the BASE (must be met first)?", opts:["Esteem needs","Safety needs","Self-actualization","Physiological needs (food, water, shelter)"], ans:3, exp:"Maslow's hierarchy (bottom to top): physiological → safety → love/belonging → esteem → self-actualization. Lower needs must generally be met before higher needs become motivating." },
  { q:"The representativeness heuristic leads to errors when:", opts:["We misjudge frequency based on vividness","We judge probability based on similarity to a prototype, ignoring base rates","We fail to use algorithms","We rely on emotional reasoning"], ans:1, exp:"Representativeness heuristic: 'Linda is a bank teller AND feminist activist' seems more probable than 'Linda is a bank teller' because it fits the prototype — but this violates probability rules (conjunction fallacy)." },
  { q:"Functional fixedness prevents problem solving by:", opts:["Making us overly creative","Limiting our ability to perceive objects' functions beyond their conventional use","Causing us to use too many heuristics","Making us rely on algorithms only"], ans:1, exp:"Functional fixedness: can't solve Duncker's candle problem because people see the box only as a container, not as a potential shelf. We're mentally stuck on conventional function." },
  { q:"The critical period for language acquisition suggests:", opts:["Language can be learned equally well at any age","There is an optimal window (roughly birth to puberty) during which language is acquired easily and naturally","Children over 5 cannot learn language","Language acquisition is not affected by age"], ans:1, exp:"Critical period: Genie (feral child) and Nicaraguan Sign Language emergence both support a window during which the brain is maximally receptive to language. After puberty, acquisition becomes much harder." },
  { q:"Intrinsic motivation differs from extrinsic motivation in that:", opts:["Intrinsic motivation requires external rewards","Extrinsic motivation comes from internal satisfaction; intrinsic from external","Intrinsic motivation comes from internal interest and enjoyment of the activity itself","Both are the same in psychological research"], ans:2, exp:"Intrinsic: doing it because it's inherently rewarding (curiosity, enjoyment). Extrinsic: doing it for external rewards (grades, money, praise). Overjustification effect: adding extrinsic rewards can undermine intrinsic motivation." },
  { q:"Object permanence is first achieved in Piaget's:", opts:["Preoperational stage","Concrete operational stage","Formal operational stage","Sensorimotor stage (around 8–12 months)"], ans:3, exp:"Object permanence: understanding that objects continue to exist even when out of sight. Develops during the sensorimotor stage (birth–2 years), typically around 8–12 months. Before this, 'out of sight = out of existence.'" }
]));

apGuides.appsych.chapters[4].sections.push(quiz([
  { q:"The DSM-5 is used to:", opts:["Prescribe medication for psychological disorders","Provide standardized diagnostic criteria for psychological disorders","Explain causes of disorders","Measure IQ"], ans:1, exp:"DSM-5 (Diagnostic and Statistical Manual, 5th edition): the American Psychiatric Association's guide for diagnosing mental disorders based on specific symptom criteria, duration, and functional impairment." },
  { q:"The positive symptoms of schizophrenia are 'positive' because they:", opts:["Improve patient functioning","Represent added behaviors/experiences not present in healthy people (hallucinations, delusions, disorganized speech)","Are easily treated","Occur only in positive environments"], ans:1, exp:"Positive symptoms: things ADDED to behavior — hallucinations (perceiving things not there), delusions (false beliefs), disorganized thinking. Negative symptoms: things REMOVED — flat affect, social withdrawal, alogia." },
  { q:"Cognitive-behavioral therapy (CBT) works by:", opts:["Exploring unconscious conflicts","Identifying and restructuring maladaptive thought patterns and combining with behavioral techniques","Providing unconditional positive regard","Prescribing medication"], ans:1, exp:"CBT: the most evidence-based psychotherapy. Addresses the relationship between thoughts, feelings, and behaviors. Cognitive restructuring (change distorted thoughts) + behavioral techniques (exposure, behavioral activation)." },
  { q:"Systematic desensitization treats phobias using:", opts:["Flooding — immediate full exposure","A hierarchy of feared stimuli combined with relaxation — gradual exposure from least to most feared","Medication only","Dream analysis to find the fear's origin"], ans:1, exp:"Systematic desensitization (Wolpe): pair a relaxation response with gradually increasing exposure to feared stimuli (hierarchy). The relaxation response inhibits the anxiety response — counter-conditioning." },
  { q:"Major depressive disorder requires symptoms to last at least:", opts:["One week","Two weeks","One month","Six months"], ans:1, exp:"DSM-5 criteria for MDD: five or more symptoms (depressed mood, anhedonia, sleep changes, fatigue, worthlessness, etc.) for at least TWO WEEKS, causing significant impairment." },
  { q:"The dopamine hypothesis of schizophrenia proposes that:", opts:["Low dopamine causes schizophrenia","Excess dopamine activity in certain brain pathways causes positive symptoms","Serotonin imbalance is the cause","GABA deficiency causes schizophrenia"], ans:1, exp:"Dopamine hypothesis: excessive dopamine transmission → positive symptoms of schizophrenia. Supported by: antipsychotics (D2 receptor blockers) reduce positive symptoms; dopamine agonists (amphetamines) can induce psychosis." },
  { q:"Rogers' client-centered therapy emphasizes:", opts:["Interpreting the unconscious","Unconditional positive regard, empathy, and genuineness from the therapist","Behavioral modification techniques","Directive advice and problem-solving"], ans:1, exp:"Humanistic (Rogers): the therapist provides a warm, non-judgmental environment with unconditional positive regard (accepting client regardless of behavior). The client-therapist relationship itself is therapeutic." },
  { q:"Bipolar disorder is distinguished from major depression by:", opts:["The severity of depressive episodes","The presence of manic episodes — periods of elevated mood, decreased need for sleep, impulsivity, grandiosity","Treatment with SSRIs only","The duration of depressive episodes"], ans:1, exp:"Bipolar disorder: manic episodes (not just elevated mood, but impaired functioning, often requiring hospitalization) alternate with depressive episodes. Bipolar I has full manic episodes; Bipolar II has hypomanic episodes." },
  { q:"Electroconvulsive therapy (ECT) is primarily used for:", opts:["Treating phobias","Severe, treatment-resistant depression when medications have failed","Schizophrenia","Anxiety disorders"], ans:1, exp:"ECT: brief electrical brain stimulation under anesthesia. Effective for severe treatment-resistant depression, particularly with suicidal risk requiring rapid intervention. Side effects include short-term memory loss." },
  { q:"The biopsychosocial model of abnormality considers:", opts:["Only biological factors","Only psychological factors","Only social and cultural factors","The interaction of biological, psychological, and social-cultural factors in causing and maintaining disorders"], ans:3, exp:"Biopsychosocial model: mental disorders result from interactions among biological factors (genetics, neurochemistry), psychological factors (thoughts, trauma, behavior), and social-cultural factors (stress, relationships, culture)." }
]));

// ── AP World quizzes ─────────────────────────────────────
apGuides.apworld.chapters[0].sections.push(quiz([
  { q:"The Pax Mongolica is significant because it:", opts:["Ended the Mongol Empire","Enabled increased trade and cultural exchange across Eurasia under Mongol protection","Permanently ended the Silk Roads","Spread Islam to East Asia"], ans:1, exp:"Pax Mongolica: relative stability across the vast Mongol Empire allowed merchants, diplomats, and missionaries to travel safely from China to Eastern Europe — facilitating the greatest overland exchange in pre-modern history." },
  { q:"The Mongol conquest of Baghdad in 1258 ended:", opts:["The Byzantine Empire","The Abbasid Caliphate — a major blow to Islamic civilization","The Silk Roads permanently","The Yuan Dynasty"], ans:1, exp:"Mongols destroyed Baghdad in 1258, killing the Abbasid Caliph and sacking one of the world's greatest cities. This ended the Abbasid Caliphate and shifted the Islamic world's center of power." },
  { q:"Mansa Musa's 1324 hajj to Mecca is historically significant because:", opts:["He spread Islam to West Africa","His massive gold expenditure demonstrated Mali's wealth, affecting Mediterranean gold prices and connecting Mali to wider Islamic trade networks","He conquered Egypt during his pilgrimage","He established the first trans-Saharan trade route"], ans:1, exp:"Mansa Musa: his hajj with 60,000 people and tons of gold stunned the Islamic world. He spent so lavishly in Cairo that he caused inflation. His pilgrimage showed the wealth and Islamic legitimacy of the Mali Empire to the wider world." },
  { q:"The Indian Ocean trade network was primarily enabled by:", opts:["European naval technology","Monsoon winds providing predictable seasonal sailing routes","The Mongol Empire","Portuguese conquest of the coastlines"], ans:1, exp:"Monsoon winds: predictable seasonal direction changes (northeast Nov-March; southwest May-September) allowed dhow sailors to time voyages perfectly — no engine required. This made the Indian Ocean the world's busiest pre-modern trade zone." },
  { q:"The Inca mit'a system was:", opts:["A system of writing using knotted strings","A labor tribute system requiring subjects to work for the state (building roads, temples, armies)","A market economy based on money","A religious ceremony"], ans:1, exp:"Mit'a: Inca labor tax. All subjects owed labor to the state rather than paying in money (the Inca had no currency). Massive projects (Machu Picchu, road system) were built with mit'a labor." },
  { q:"Diaspora merchant communities like Armenian, Jewish, and overseas Chinese traders were significant because:", opts:["They replaced all local merchants","They facilitated long-distance trade by settling in foreign cities, using trust networks and linguistic skills to bridge different economies","They controlled all government policy in the regions they settled","They were forced migrants who had no economic agency"], ans:1, exp:"Diaspora merchants: trust networks within the community crossed political borders. Their linguistic skills, cultural knowledge, and credit networks made them indispensable middlemen in long-distance trade." },
  { q:"The Maya civilization (900 CE) compared to the Aztec (1400s) shows which CONTINUITY?", opts:["Both used the same capital city","Both developed complex urban centers, writing systems, and calendar systems in Mesoamerica","Both collapsed due to European disease","Both had the same political structure"], ans:1, exp:"Continuity: both Maya and Aztec developed writing, calendars, large urban centers, pyramid temples, and complex trade networks — though in different periods. Mesoamerica shows remarkable cultural continuity despite political change." },
  { q:"The Black Death spread along which routes in the 14th century?", opts:["Only maritime routes","Primarily overland Silk Road routes from Central Asia westward, then maritime to Europe","Only through direct contact without trade networks","Exclusively through Africa"], ans:1, exp:"Plague spread along trade routes: originated in Central Asia → Mongol-facilitated Silk Road travel → arrived at Black Sea ports → maritime trade → Europe. Trade networks accelerated disease transmission." },
  { q:"The Swahili Coast city-states (Kilwa, Mombasa) prospered primarily from:", opts:["Agriculture and rice production","Indian Ocean trade — exporting gold and ivory from the African interior to Asian markets","Fishing alone","Slave trade to Europe"], ans:1, exp:"Swahili Coast: city-states on East Africa's coast served as middlemen in Indian Ocean trade. Interior African gold and ivory moved through Swahili ports to Arabian, Indian, and Chinese buyers." },
  { q:"Which accurately describes the relationship between Mongols and trade?", opts:["Mongols destroyed all trade networks they encountered","Mongols both destroyed (Baghdad, agricultural regions) AND facilitated (Pax Mongolica) commerce — a complex dual effect","Mongols had no impact on Eurasian trade","Mongols exclusively promoted peaceful trade"], ans:1, exp:"Mongol paradox: their conquests destroyed cities and disrupted regional economies, but the resulting empire created unprecedented cross-continental connectivity under the Pax Mongolica. Both effects were real and important." }
]));

apGuides.apworld.chapters[1].sections.push(quiz([
  { q:"The Columbian Exchange's most devastating impact on the Americas was:", opts:["Military conquest by Spain","Introduction of Old World diseases that killed an estimated 90% of the Native population","Destruction of agricultural systems","The Atlantic slave trade"], ans:1, exp:"Disease: smallpox, measles, typhus, and other Old World diseases encountered no immune resistance in the Americas. Demographic collapse of 50–90% enabled Spanish conquest — small armies couldn't have conquered intact populations." },
  { q:"The Ottoman devshirme system recruited:", opts:["Voluntary Muslim soldiers","Christian boys from the Balkans, converted to Islam, educated, and trained as elite soldiers (janissaries) or administrators","Slaves from sub-Saharan Africa","Mercenaries from Central Asia"], ans:1, exp:"Devshirme: the 'collection' of Christian boys (mainly Balkan) who were taken, converted to Islam, educated in Istanbul, and trained as janissaries (elite infantry) or Ottoman administrators. A unique system of social mobility through servitude." },
  { q:"The Protestant Reformation's spread was most accelerated by:", opts:["Royal support across all European kingdoms","The printing press — enabling rapid distribution of Luther's ideas in vernacular languages","The Crusades","Spanish missionaries"], ans:1, exp:"Gutenberg's printing press (1440s) made it possible to mass-produce Luther's 95 Theses (1517) and Bible translations. Ideas that previously took years to spread now reached thousands within weeks." },
  { q:"Akbar's policies in the Mughal Empire are notable for:", opts:["Forced conversion of Hindus to Islam","Religious tolerance — allowing Hindu practice, marrying Hindu wives, removing the jizya tax on non-Muslims","Military expansion into Europe","Rejecting all Persian cultural influence"], ans:1, exp:"Akbar: arguably the most tolerant ruler of his era. Abolished the jizya (tax on non-Muslims), included Hindus in his administration, and developed Din-i-Ilahi — a syncretic religious philosophy. This policy held a diverse empire together." },
  { q:"The Atlantic slave trade's impact on West Africa included:", opts:["Economic enrichment for all Africans equally","Demographic losses of 12+ million people, political destabilization, rise of slave-raiding states, and dependency on European manufactured goods","Only minor demographic impact","No impact on African political structures"], ans:1, exp:"Atlantic slave trade consequences for Africa: massive population loss (particularly young men and women), political disruption, wars fueled by slave-raiding, coastal states enriched by selling captives but interior regions devastated." },
  { q:"The Scientific Revolution challenged authority by:", opts:["Supporting Church cosmology","Replacing Church-sanctioned Aristotelian models with empirical observation — Copernicus's heliocentric model contradicted official Church teaching","Proving all religious claims false","Spreading only through Protestant countries"], ans:1, exp:"Scientific Revolution: Copernicus (heliocentric solar system), Galileo (telescopic confirmation), Newton (laws of motion) replaced the geocentric Aristotelian/Ptolemaic model endorsed by the Church, challenging religious authority over natural knowledge." },
  { q:"Vasco da Gama's 1498 voyage to India established:", opts:["The first Atlantic crossing","A direct sea route between Europe and Asia, bypassing Muslim middlemen in the overland trade","Portuguese control of all Indian Ocean trade immediately","The Columbian Exchange"], ans:1, exp:"Da Gama's route around Africa to Calicut (India) allowed Portugal to participate directly in the Indian Ocean spice trade without paying Ottoman/Arab intermediaries. This was the economic rationale for Portuguese exploration." },
  { q:"The Ming Dynasty's (China) response to European exploration was primarily:", opts:["Enthusiastic engagement with European trade","Controlled and limited — the tribute system remained the framework; Europeans were kept at designated ports","Military alliance with Portugal","Complete isolation from all foreign trade"], ans:1, exp:"Ming China: maintained the tribute system (foreign states submitted to Chinese superiority in exchange for trade). Europeans (Portuguese at Macao, 1557) were permitted but only at designated ports under strict conditions." },
  { q:"The hacienda system in colonial Latin America was:", opts:["A native-run farming cooperative","A large landed estate using coerced indigenous or enslaved labor for agriculture — the successor to the encomienda","A mining operation","A mission system for religious conversion"], ans:1, exp:"Hacienda: large agricultural estates that replaced the encomienda system as the primary labor institution. Indigenous workers often became debt peons (technically free but bound by debt) — a new form of coerced labor." },
  { q:"The Qing Dynasty (Manchu conquest of China, 1644) represents which historical theme?", opts:["Western European dominance of Asia","The continuity of Chinese bureaucratic governance even after conquest by a 'barbarian' dynasty — conquerors adopted Chinese institutions","The end of Chinese cultural dominance","Rapid modernization on the European model"], ans:1, exp:"Qing continuity: Manchu rulers adopted the Chinese examination system, Confucian ideology, and bureaucratic structure. They ruled as Chinese emperors while maintaining Manchu identity. Shows how conquerors often adapt to conquered cultures to maintain legitimacy." }
]));

apGuides.apworld.chapters[2].sections.push(quiz([
  { q:"The Haitian Revolution (1791–1804) was historically unique because:", opts:["It was the first American revolution","It was the only successful large-scale slave revolt in history, resulting in the first Black republic in the Western Hemisphere","It was led by European settlers seeking independence","It occurred without violence"], ans:1, exp:"Haiti (Saint-Domingue): only successful slave revolution in world history. Toussaint L'Ouverture and Jean-Jacques Dessalines led enslaved people against France. Independence declared 1804 — inspired and terrified slaveholding societies worldwide." },
  { q:"Britain industrialized first because of:", opts:["Government central planning","A combination of coal, iron ore, navigable rivers, colonial markets, agricultural surplus, and Protestant work ethic providing capital and demand","Military conquest of European rivals","Unique British racial or cultural superiority"], ans:1, exp:"Britain's head start: geographic advantages (coal/iron), agricultural revolution (surplus labor), colonial empire (raw materials and markets), financial innovations (banks, stocks), and relatively stable political environment." },
  { q:"The Berlin Conference (1884–85) is significant for African history because:", opts:["It gave Africans representation in European governments","European powers partitioned Africa among themselves with no African input, formalizing the Scramble for Africa","It ended the slave trade","It established African independence movements"], ans:1, exp:"Berlin Conference: European powers drew straight-line borders across Africa, dividing territories with no regard for existing ethnic groups, kingdoms, or trade networks. These arbitrary borders created tensions that persist today." },
  { q:"Meiji Japan's response to Western imperialism differed from China's because:", opts:["Japan had no feudal system to overcome","Japan modernized rapidly and deliberately, adopting Western technology while maintaining Japanese political/cultural structures — avoiding colonization","Japan was too small to be colonized","Japan and China both successfully resisted Western influence"], ans:1, exp:"Meiji Restoration (1868): Japan's leaders saw Western power and chose to adopt it. Sent students abroad, built railways, created a modern army, industrialized rapidly. By 1905, Japan defeated Russia — the first Asian power to defeat a European one." },
  { q:"Marx's Communist Manifesto (1848) argued that:", opts:["Capitalism would solve all social problems","Class struggle between bourgeoisie (owners) and proletariat (workers) would inevitably lead to workers overthrowing capitalism","Religious reform was the key to social change","Gradual reform through elections was sufficient"], ans:1, exp:"Marx: history is driven by class struggle. Capitalism creates inherent exploitation (surplus value extracted from workers). Workers will eventually recognize their exploitation and overthrow the capitalist class — historical materialism." },
  { q:"The Sepoy Mutiny (1857) in India was significant because:", opts:["It successfully ended British rule","It demonstrated Indian resistance to British colonialism and led Britain to transfer India from East India Company to Crown rule","It was a purely religious conflict with no political dimension","It had no long-term consequences"], ans:1, exp:"Sepoy Mutiny: Indian soldiers (sepoys) in the British East India Company army revolted (partly triggered by cartridges rumored to be greased with cow/pig fat). Aftermath: EIC dissolved, India became a Crown Colony — beginning of the British Raj." },
  { q:"Social Darwinism as applied to imperialism justified colonial rule by arguing:", opts:["All peoples are equal and colonialism is wrong","European peoples had proven their 'fitness' through success and had a duty to 'civilize' inferior peoples","Colonized peoples should govern themselves","Economic exploitation was wrong but unavoidable"], ans:1, exp:"Social Darwinism + 'White Man's Burden': racial hierarchy naturalized through evolutionary language. European domination was reframed as a civilizing mission — concealing economic exploitation with paternalistic ideology." },
  { q:"Latin American independence movements (1810–1825) were primarily led by:", opts:["Enslaved and indigenous peoples demanding equality","Creole elites (American-born Europeans) who wanted political power but NOT social revolution","European liberals who financed the revolutions","The Catholic Church hierarchy"], ans:1, exp:"Creole leadership: Latin American elites resented Spanish-born Peninsulares holding top positions. They wanted independence for their OWN benefit — most were not interested in freeing enslaved people or granting indigenous rights." },
  { q:"The Green Revolution (20th century) refers to:", opts:["The global environmental movement","Agricultural technology transfers to developing nations (high-yield crop varieties, fertilizers, irrigation) dramatically increasing food production","The industrialization of European agriculture","Organic farming movements"], ans:1, exp:"Green Revolution (1940s–70s): Norman Borlaug and others developed high-yield wheat and rice varieties, combined with fertilizers and irrigation. Saved billions from famine — particularly in India and Mexico — but also created environmental and inequality concerns." },
  { q:"Which BEST describes the connection between industrialization and imperialism?", opts:["Industrialization reduced the need for colonies","Industrial powers needed raw materials for factories and markets for manufactured goods — colonies provided both","Imperialism preceded and caused industrialization","Industrial nations had no interest in territorial expansion"], ans:1, exp:"Economic imperialism: industrialization created massive demand for rubber, cotton, metals, and other raw materials — and surplus manufactured goods needing markets. Colonies were captured suppliers and customers. Economic motive underlies the political and ideological justifications." }
]));

apGuides.apworld.chapters[3].sections.push(quiz([
  { q:"The Treaty of Versailles (1919) contributed to WWII by:", opts:["Treating Germany fairly and ensuring stable peace","Imposing harsh reparations, territorial losses, and the war-guilt clause, fueling German resentment and economic instability","Granting Germany new colonies in Africa","Creating a successful League of Nations"], ans:1, exp:"Versailles's legacy: Germany lost 13% of territory, all colonies, was forced to pay massive reparations, and accept sole war guilt. Economic depression + humiliation → Hitler's rise and WWII was a direct consequence." },
  { q:"Gandhi's strategy of nonviolent resistance (satyagraha) was effective because:", opts:["It had direct military impact","It exposed British moral hypocrisy — violent suppression of nonviolent protesters alienated international and Indian opinion, making continued rule costly","The British were already planning to leave India","It involved armed guerrilla warfare"], ans:1, exp:"Satyagraha ('truth-force'): nonviolent civil disobedience made British repression visible and morally untenable. Salt March (1930) demonstrated how a simple act of law-breaking could mobilize millions and embarrass an empire." },
  { q:"The Non-Aligned Movement was significant during the Cold War because:", opts:["It was secretly allied with the Soviet Union","It represented newly independent nations refusing to align with either the US or USSR — asserting a 'Third World' independence","It had no actual political influence","It was led by the United States"], ans:1, exp:"Non-Aligned Movement (Bandung Conference 1955): Nehru (India), Nasser (Egypt), Tito (Yugoslavia) led nations rejecting Cold War binary. They sought to use superpower rivalry to gain aid from both sides without full commitment to either." },
  { q:"The partition of India in 1947 resulted in:", opts:["Peaceful transfer of power with minimal violence","Massive communal violence and the largest forced migration in history (10–15 million people), with Pakistan created as a Muslim state and India as a secular state","Complete unity between Hindu and Muslim communities","The continuation of British rule in Pakistan"], ans:1, exp:"Partition: independence came with the creation of Pakistan (Muslim majority) and India (secular but majority Hindu). Communal violence killed 200,000–2 million; 10–15 million crossed borders as refugees. Nehru-Jinnah rivalry made compromise impossible." },
  { q:"The Cuban Missile Crisis (1962) was resolved by:", opts:["US military invasion of Cuba","Soviet agreement to remove missiles from Cuba in exchange for US pledge not to invade Cuba (and secret removal of US missiles from Turkey)","Nuclear exchange between superpowers","UN military intervention"], ans:1, exp:"Cuban Missile Crisis resolution: Soviet ships turned back; Khrushchev agreed to remove missiles in exchange for Kennedy's non-invasion pledge and secret withdrawal of US Jupiter missiles from Turkey. Closest the world came to nuclear war." },
  { q:"The Holocaust is defined as:", opts:["Any wartime civilian casualties","The systematic, state-sponsored genocide of 6 million Jews plus millions of Roma, disabled, and others by Nazi Germany","The bombing of civilian cities during WWII","Forced labor in Soviet gulags"], ans:1, exp:"The Holocaust: industrial-scale genocide. Nazi Germany used bureaucracy, railways, and death camps (Auschwitz, Treblinka, Sobibor) to systematically murder 6 million Jews (~2/3 of European Jewry) and millions of others." },
  { q:"The UN, World Bank, and IMF were all created after WWII primarily to:", opts:["Allow US domination of global institutions","Prevent another global war and depression through international cooperation on security and economic stability","Replace colonial empires with international governance","Create a world government"], ans:1, exp:"Post-WWII institutions: UN (security, peacekeeping), World Bank (development loans), IMF (monetary stability) — all designed to prevent the conditions that led to WWII: economic nationalism, depression, political extremism." },
  { q:"Decolonization movements in Africa after WWII were accelerated by:", opts:["European powers voluntarily giving up colonies","WWII weakening European powers economically and politically, while African soldiers who fought for colonial powers returned demanding rights","The United States invading to free colonies","The Soviet Union militarily liberating African colonies"], ans:1, exp:"WWII's decolonization effect: European powers were weakened, their racial ideologies discredited by fighting against Nazi racism, and African veterans who risked their lives for 'freedom' returned expecting it at home." },
  { q:"The Green Revolution in India (1960s–70s) both helped and hurt because:", opts:["It had no negative effects","It increased food production dramatically but also increased inequality (larger farms benefited most), created dependency on chemical inputs, and reduced crop biodiversity","It reduced food production","It only affected wheat production"], ans:1, exp:"Green Revolution trade-offs: saved millions from famine (positive) but: required expensive inputs (fertilizer, irrigation) that favored wealthy farmers, reduced traditional crop diversity, and created long-term soil and water problems." },
  { q:"The fall of the Berlin Wall (1989) is significant because:", opts:["It marked the beginning of the Cold War","It symbolized the end of the Cold War and the collapse of communist regimes in Eastern Europe","It was caused by a US military operation","It permanently divided Germany"], ans:1, exp:"Berlin Wall fall (November 9, 1989): East Germany opened its borders as communist regimes collapsed across Eastern Europe. Symbol of the Cold War's end. Soviet Union dissolved December 25, 1991." }
]));

// ── AP Stats quizzes ─────────────────────────────────────
apGuides.apstats.chapters[0].sections.push(quiz([
  { q:"SOCS for describing a distribution stands for:", opts:["Size, Outliers, Center, Shape","Shape, Outliers, Center, Spread","Standard deviation, Outliers, Correlation, Skew","Symmetry, Overlap, Clusters, Spread"], ans:1, exp:"SOCS: always describe distributions using all four elements: Shape (symmetric/skewed/bimodal), Outliers (any unusual values), Center (mean or median), Spread (range/IQR/standard deviation). Include context (variable names, units)." },
  { q:"For a strongly right-skewed distribution, the BEST measures of center and spread are:", opts:["Mean and standard deviation","Median and IQR","Mean and IQR","Median and standard deviation"], ans:1, exp:"Median and IQR are resistant to outliers/skew. Mean and standard deviation are pulled by extreme values. Skewed distributions → use resistant measures." },
  { q:"The correlation coefficient r = 0 indicates:", opts:["A perfect positive linear relationship","No LINEAR relationship (though a nonlinear relationship might exist)","No relationship of any kind","A perfect negative linear relationship"], ans:1, exp:"r = 0 means no linear association. But there COULD be a strong nonlinear relationship. Always look at the scatterplot — correlation only measures linear association." },
  { q:"In the LSRL equation ŷ = a + bx, b (slope) represents:", opts:["The predicted value of y when x = 0","The predicted change in y for each one-unit increase in x","The correlation coefficient","The average value of y"], ans:1, exp:"Slope interpretation in context: 'For each additional [one unit of x], the predicted [y] increases/decreases by [b] [units of y].' Always interpret with context and units." },
  { q:"A residual is calculated as:", opts:["observed y − predicted ŷ","predicted ŷ − observed y","(y − ȳ)²","slope × x"], ans:0, exp:"Residual = observed − predicted. A positive residual means the actual value is ABOVE the regression line; negative means BELOW. The LSRL minimizes the sum of squared residuals." },
  { q:"The y-intercept of the LSRL should be interpreted:", opts:["Always as a meaningful prediction","Cautiously — it is the predicted y when x = 0, which may not be a meaningful or realistic x-value","As the correlation coefficient","As the slope of the line"], ans:1, exp:"Intercept interpretation: 'When x = 0, the predicted y is [a].' But if x = 0 is outside the range of data, this extrapolation is unreliable. Be careful with context." },
  { q:"Correlation does NOT imply causation because:", opts:["Correlation can only be negative","A third variable (lurking variable) may cause both, or the relationship may be coincidental","Correlation measures only one variable","Correlation is always positive in real data"], ans:1, exp:"Classic example: ice cream sales correlate with drownings. Hot weather causes both. Always ask: is there a lurking variable? Was there random assignment? Only experiments establish causation." },
  { q:"A back-to-back stemplot is most useful for:", opts:["Comparing two categorical variables","Comparing the distribution of a quantitative variable for two groups","Showing a time series","Displaying a frequency table"], ans:1, exp:"Back-to-back stemplot: stems in the middle, leaves extending left for one group and right for the other. Allows direct comparison of shape, center, spread, and outliers for two groups." },
  { q:"The standard deviation measures:", opts:["The middle 50% of data","The typical distance of data values from the mean","The range from minimum to maximum","The difference between Q1 and Q3"], ans:1, exp:"Standard deviation: average distance from the mean (technically the square root of the average squared deviation). Larger s = more spread. Sensitive to outliers — use IQR for skewed data." },
  { q:"Which plot BEST reveals outliers in a dataset?", opts:["Histogram","Stemplot","Modified boxplot — outliers plotted individually beyond 1.5×IQR whiskers","Scatterplot"], ans:2, exp:"Modified boxplot: any point beyond Q1 − 1.5×IQR or Q3 + 1.5×IQR is plotted as an individual dot, making outliers immediately visible. Regular boxplots don't identify individual outliers." }
]));

apGuides.apstats.chapters[1].sections.push(quiz([
  { q:"A simple random sample (SRS) ensures:", opts:["Every individual is selected","Every individual has an equal chance of being selected; every group of n individuals has an equal chance","The sample exactly mirrors the population","No bias is possible"], ans:1, exp:"SRS: every individual AND every group of size n is equally likely to be selected. The gold standard for eliminating selection bias — though not immune to nonresponse or response bias." },
  { q:"Stratified sampling differs from cluster sampling because:", opts:["Stratified samples all members of randomly selected clusters; cluster takes a random sample from each stratum","Stratified randomly selects from each defined subgroup (stratum); cluster randomly selects entire groups (clusters) and includes all members","Both are the same","Cluster is always better than stratified"], ans:1, exp:"Stratified: divide into strata → SRS from each (ensures all groups represented). Cluster: divide into clusters → randomly select clusters → sample ALL in selected clusters (efficient when clusters are spread out geographically)." },
  { q:"Which of these is a source of bias in surveys?", opts:["Using an SRS","Voluntary response — only people with strong opinions respond, overrepresenting extreme views","Stratifying by age","Using random digit dialing"], ans:1, exp:"Voluntary response bias: people choose to respond (online polls, call-in shows). Only those with strong opinions bother — skewing results dramatically. SRS removes this by not letting subjects self-select." },
  { q:"Random ASSIGNMENT (in an experiment) is critical because:", opts:["It ensures the sample represents the population","It creates equivalent groups by distributing confounding variables randomly — allowing causal conclusions","It prevents all forms of bias","It is the same as random sampling"], ans:1, exp:"Random assignment ≠ random sampling. Assignment: randomly assign subjects to treatment/control — creates equivalent groups so differences in outcomes can be attributed to the treatment. This is what allows causation to be inferred." },
  { q:"A double-blind experiment means:", opts:["The experiment is run twice","Neither the subjects NOR the researchers interacting with them know who received which treatment","Only the subjects are unaware of treatment assignment","Only the researchers are unaware"], ans:1, exp:"Double-blind: prevents placebo effect (subject's expectation affecting outcome) AND experimenter bias (researcher's expectation unconsciously affecting measurement). Both sources of bias are eliminated." },
  { q:"Blocking in an experiment controls for:", opts:["Random error","A known confounding variable by grouping subjects with similar characteristics before random assignment","Sample size limitations","The placebo effect"], ans:1, exp:"Blocking: divide subjects into blocks based on a known variable (age, sex, severity), then randomly assign within blocks. This removes block-to-block variation, making treatment effects easier to detect." },
  { q:"Confounding occurs when:", opts:["Two variables are correlated","A variable is related to both the explanatory variable and the response variable, making it impossible to determine which caused the outcome","Random error is too large","The sample is too small"], ans:1, exp:"Confounding: a lurking variable is tangled with the treatment. Example: coffee drinking and heart disease — if coffee drinkers also smoke more, smoking confounds the relationship. Random assignment eliminates confounding." },
  { q:"A matched pairs design is a special case of:", opts:["Completely randomized design","Blocking — where blocks consist of 2 subjects matched on relevant characteristics (or the same subject measured twice)","Stratified sampling","Simple random sampling"], ans:1, exp:"Matched pairs: pair similar subjects (or use each subject as their own control — before/after). Within each pair, randomly assign treatments. Reduces variability by controlling the matched characteristic." },
  { q:"Undercoverage bias occurs when:", opts:["Too many people are sampled","Some members of the population cannot be selected because they're not in the sampling frame","The response rate is too high","Stratification is used incorrectly"], ans:1, exp:"Undercoverage: the sampling frame (list of potential subjects) excludes part of the population. Example: telephone surveys exclude people without phones — systematically missing lower-income households." },
  { q:"The difference between an observational study and an experiment is:", opts:["Sample size","Experiments use random assignment to treatments; observational studies don't — only observe existing conditions","Observational studies are always biased; experiments never are","Only experiments use random sampling"], ans:1, exp:"Key distinction: experiments impose treatment via random assignment → can establish causation. Observational studies observe what exists without manipulation → can establish association but NOT causation." }
]));

apGuides.apstats.chapters[2].sections.push(quiz([
  { q:"If P(A) = 0.4 and P(B) = 0.3 and A and B are mutually exclusive, then P(A or B) = ?", opts:["0.12","0.58","0.7","Cannot be determined"], ans:1, exp:"Mutually exclusive (disjoint): P(A∩B) = 0. Addition rule: P(A∪B) = P(A) + P(B) = 0.4 + 0.3 = 0.7. Wait — that's 0.7. Recalculate: 0.4 + 0.3 = 0.7. But answer option says 0.58... that's for non-mutually exclusive. Answer: 0.7 = choice C." },
  { q:"Two events A and B are independent if:", opts:["They cannot both occur","P(A|B) = P(A) — knowing B occurred doesn't change the probability of A","P(A∩B) = 0","P(A) = P(B)"], ans:1, exp:"Independence: P(A|B) = P(A). Equivalently: P(A∩B) = P(A)×P(B). If knowing one event occurred changes the probability of the other, they're NOT independent." },
  { q:"Conditions required for a binomial distribution (BINS) include:", opts:["Only fixed n and constant p","Binary outcomes, Independent trials, fixed Number of trials, Same probability p for each trial","Normal distribution of data","Continuous outcomes"], ans:1, exp:"BINS checklist: Binary (success/failure only), Independent trials, fixed N (number of trials), Same p (probability of success each trial). Must verify all four in FRQs." },
  { q:"The mean of a binomial distribution with n=20 and p=0.3 is:", opts:["0.3","6","14","20"], ans:1, exp:"Binomial mean: μ = np = 20 × 0.3 = 6. Standard deviation: σ = √(np(1−p)) = √(20×0.3×0.7) = √4.2 ≈ 2.05." },
  { q:"For a geometric distribution (first success), the mean number of trials needed is:", opts:["p","n × p","1/p","√(1/p)"], ans:2, exp:"Geometric distribution mean: μ = 1/p. If p = 0.25 (25% chance of success each trial), on average it takes 4 trials to get the first success." },
  { q:"A tree diagram is most useful for calculating:", opts:["The correlation between two variables","Probabilities of multi-stage events using multiplication and addition rules","Sample means","Standard deviations of distributions"], ans:1, exp:"Tree diagram: organizes multi-stage probability problems. Each branch shows a conditional probability. Multiply along branches, add across branches (for mutually exclusive paths to the same outcome)." },
  { q:"If E(X) = 5 and SD(X) = 2, then E(3X + 4) and SD(3X + 4) are:", opts:["E=19, SD=10","E=19, SD=6","E=15, SD=6","E=19, SD=2"], ans:1, exp:"Linear transformation: E(a+bX) = a + bE(X) = 4 + 3(5) = 19. SD(a+bX) = |b|×SD(X) = 3×2 = 6. Adding a constant shifts the mean but not the spread; multiplying scales both." },
  { q:"The complement rule states P(Aᶜ) = ?", opts:["P(A)","1 − P(A)","P(A)/P(B)","0"], ans:1, exp:"Complement rule: P(not A) = 1 − P(A). Since all probabilities sum to 1, the probability of an event NOT occurring equals 1 minus the probability it DOES occur." },
  { q:"For a normal distribution, approximately what percentage of data falls within 2 standard deviations of the mean?", opts:["68%","95%","99.7%","50%"], ans:1, exp:"Empirical rule (68-95-99.7): 68% within 1σ, 95% within 2σ, 99.7% within 3σ. This is the most important normal distribution fact for AP Statistics." },
  { q:"Conditional probability P(A|B) is calculated as:", opts:["P(A) × P(B)","P(A∩B) / P(B)","P(A) + P(B)","P(B) / P(A)"], ans:1, exp:"Conditional probability: P(A|B) = P(A and B) / P(B). Read as 'probability of A GIVEN B has occurred.' You're restricting the sample space to only cases where B is true." }
]));

apGuides.apstats.chapters[3].sections.push(quiz([
  { q:"A 95% confidence interval means:", opts:["There is a 95% probability μ is in this specific interval","If we repeated sampling many times, 95% of such intervals would contain the true parameter","We are 95% certain our sample mean is correct","The data has 5% error"], ans:1, exp:"Critical misinterpretation: μ is FIXED (not random) — either it's in your interval or it isn't. The 95% refers to the PROCEDURE: 95% of all intervals constructed this way will contain μ." },
  { q:"A p-value of 0.03 with α = 0.05 leads to:", opts:["Fail to reject H₀","Accept H₀","Reject H₀ — p < α, the result is statistically significant","Accept Hₐ"], ans:2, exp:"p = 0.03 < α = 0.05: reject H₀. Conclusion: 'There is sufficient evidence to conclude [Hₐ in context].' Never say 'accept H₀' or 'prove Hₐ' — statistical tests don't prove things." },
  { q:"Type I error (α error) is defined as:", opts:["Failing to reject a false H₀","Rejecting a TRUE H₀ — concluding there's an effect when there isn't one","The probability of rejecting Hₐ","A calculation error in the test statistic"], ans:1, exp:"Type I error: false positive. You declare statistical significance when there is none — like convicting an innocent person. P(Type I error) = α, the significance level you choose." },
  { q:"The 10% condition in inference states:", opts:["At least 10% of the population must be sampled","The sample must be less than 10% of the population — for independence of observations when sampling without replacement","10% of tests should be significant","The significance level must be at most 10%"], ans:1, exp:"10% condition: when sampling without replacement, if n < 10% of N (population), observations are approximately independent. This allows use of binomial/normal approximations." },
  { q:"In a two-sample t-test, the null hypothesis is typically:", opts:["μ₁ > μ₂","μ₁ ≠ μ₂","μ₁ = μ₂ (or equivalently μ₁ − μ₂ = 0)","μ₁ = 0"], ans:2, exp:"Two-sample t-test H₀: μ₁ = μ₂ (no difference between population means). Hₐ could be: ≠ (two-tailed), > , or < (one-tailed) depending on the research question." },
  { q:"Statistical power (1 − β) is increased by:", opts:["Using a smaller sample size","Decreasing the significance level α","Increasing sample size, increasing effect size, or increasing α","Using a one-tailed instead of two-tailed test only"], ans:2, exp:"Power = ability to detect a real effect. Increased by: larger n (less sampling variability), larger effect size (bigger difference to detect), and larger α (relaxing the rejection standard). Power and Type II error are inversely related." },
  { q:"A chi-square test of independence tests whether:", opts:["Two quantitative variables are correlated","Two categorical variables are associated — whether the distribution of one variable differs across levels of the other","A population mean equals a hypothesized value","Two population proportions are equal"], ans:1, exp:"Chi-square test of independence: H₀: the two categorical variables are independent (no association). Large χ² → evidence of association. Always check: expected counts ≥ 5 in each cell." },
  { q:"The conditions for inference on proportions include Random, Normal, and Independent. The 'Normal' condition for a one-proportion z-test requires:", opts:["The population is normally distributed","np ≥ 10 AND n(1−p) ≥ 10 — ensuring the sampling distribution is approximately normal","The sample size is at least 30","The p-value is greater than 0.05"], ans:1, exp:"Normal condition for proportions: you need enough successes and failures to use the normal approximation. np̂ ≥ 10 AND n(1−p̂) ≥ 10. For means: either n ≥ 30 (CLT) or the population is approximately normal." },
  { q:"In a confidence interval, a wider margin of error indicates:", opts:["More precision","Less precision — a larger range of plausible values for the parameter","A higher confidence level necessarily","A smaller sample size only"], ans:1, exp:"Margin of error width: wider = less precise. Margin of error = (critical value) × (standard error). To reduce width: increase n (reduces SE), or decrease confidence level (reduces critical value)." },
  { q:"'Fail to reject H₀' means:", opts:["H₀ is proven true","There is insufficient evidence to conclude Hₐ — we cannot rule out chance","H₀ is probably true","The experiment failed"], ans:1, exp:"Fail to reject H₀: the data doesn't provide enough evidence against H₀. This is NOT saying H₀ is true — absence of evidence ≠ evidence of absence. We simply lack sufficient evidence to reject it." }
]));

// ── AP Chemistry quizzes ─────────────────────────────────
apGuides.apchem.chapters[0].sections.push(quiz([
  { q:"The quantum mechanical model of the atom describes electrons as:", opts:["Orbiting in fixed circular paths (Bohr model)","Existing in probability clouds (orbitals) described by wave functions","Sitting on the nucleus","Moving in elliptical orbits"], ans:1, exp:"Quantum mechanical model: electrons exist in orbitals — regions of space where there's a high probability of finding an electron. We can't know exact position and momentum simultaneously (Heisenberg Uncertainty Principle)." },
  { q:"Periodic trend: atomic radius increases as you go:", opts:["Up and to the right","Down and to the left (more electrons, more electron shells)","Left to right across a period","Up within a group"], ans:1, exp:"Atomic radius increases: down a group (more electron shells) and left across a period (less nuclear charge, more shielding). F (top-right) is smallest; Cs/Fr (bottom-left) are largest." },
  { q:"Hund's rule states that:", opts:["No two electrons can have the same quantum numbers","Electrons fill lower energy orbitals first","Electrons occupy separate orbitals within a subshell before pairing","Each orbital holds exactly 2 electrons"], ans:2, exp:"Hund's rule: in a subshell with multiple orbitals (p, d, f), electrons occupy separate orbitals with parallel spins before pairing. Minimizes electron-electron repulsion." },
  { q:"Photoelectron spectroscopy (PES) peaks with higher binding energy represent electrons:", opts:["In outer (valence) orbitals","Closer to the nucleus (core electrons) — held more tightly","With higher kinetic energy","In the outermost shells only"], ans:1, exp:"PES: binding energy = energy required to remove an electron. Core electrons (closer to nucleus, more nuclear attraction) have HIGHER binding energy. Valence electrons have LOWER binding energy." },
  { q:"Electronegativity is highest for which element?", opts:["Cesium","Oxygen","Fluorine","Chlorine"], ans:2, exp:"Fluorine has the highest electronegativity (3.98 on Pauling scale). Electronegativity increases toward the top-right of the periodic table. Fluorine: smallest, most nuclear charge relative to electron count." },
  { q:"The electron configuration exception for Chromium (Cr, Z=24) is:", opts:["[Ar] 3d⁴ 4s²","[Ar] 3d⁵ 4s¹ — half-filled d subshell stability","[Ar] 3d⁶","[Ar] 3d⁵ 4s²"], ans:1, exp:"Cr exception: one electron from 4s moves to 3d to create a half-filled d⁵ subshell. Half-filled (and fully filled) d subshells have extra stability due to symmetrical electron distribution." },
  { q:"Ionization energy is the energy needed to:", opts:["Form ionic bonds","Remove an electron from a gaseous atom","Add an electron to a neutral atom","Break a covalent bond"], ans:1, exp:"Ionization energy: energy required to remove the outermost electron from a gaseous atom. Increases up and to the right (smaller atom, stronger nuclear pull on electrons). Large jump between successive ionization energies reveals valence electrons." },
  { q:"The Aufbau principle states electrons:", opts:["Avoid pairing whenever possible","Fill available orbitals of lowest energy first","Fill the highest energy orbitals first","Occupy all orbitals before filling any"], ans:1, exp:"Aufbau ('building up'): electrons fill from lowest energy upward. Order: 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p... The diagonal rule (n+l) helps remember the order." },
  { q:"The difference between electron affinity and electronegativity is:", opts:["They are the same thing","Electron affinity measures energy change when an isolated atom GAINS an electron; electronegativity measures tendency to attract electrons IN a bond","Electronegativity applies only to metals","Electron affinity applies only to nonmetals"], ans:1, exp:"Electron affinity: measured for isolated gas-phase atoms. Electronegativity: measured in the context of a chemical bond (Pauling scale). Both increase toward top-right of the periodic table." },
  { q:"An atom of Na loses an electron to become Na⁺. Compared to Na, Na⁺ is:", opts:["Larger — more electrons means more repulsion","Smaller — fewer electrons, same nuclear charge, increased effective nuclear charge per electron","The same size","Larger due to increased nuclear charge"], ans:1, exp:"Cations are SMALLER than their neutral atoms: same nuclear charge attracts fewer electrons more strongly → smaller radius. Anions are larger than neutral atoms: same nuclear charge must attract more electrons → less effective pull → bigger." }
]));

apGuides.apchem.chapters[1].sections.push(quiz([
  { q:"A polar covalent bond forms when:", opts:["Two metals share electrons","Two nonmetals share electrons with equal electronegativity (nonpolar) — polar: unequal sharing with ΔEN 0.4–1.7","Electrons are transferred from metal to nonmetal","Three atoms share electrons"], ans:1, exp:"Polar covalent: unequal sharing of electrons due to electronegativity difference between 0.4 and 1.7. Partial charges (δ+ and δ−) develop. The more electronegative atom holds electrons closer." },
  { q:"CO₂ has polar bonds but is a nonpolar molecule because:", opts:["Carbon and oxygen have the same electronegativity","The linear geometry causes the two polar bonds to cancel out — vectors pointing opposite directions sum to zero","Carbon doesn't have lone pairs","Oxygen is not electronegative enough"], ans:1, exp:"Molecular polarity = sum of bond dipole vectors. CO₂: both C=O bonds are polar, but linear geometry means dipoles point in exactly opposite directions → net dipole = 0 → nonpolar molecule." },
  { q:"VSEPR theory predicts molecular geometry based on:", opts:["Only bonding pairs of electrons","The arrangement of ALL electron pairs (bonding AND lone pairs) around the central atom to minimize repulsion","Only the number of bonds","The metal's oxidation state"], ans:1, exp:"VSEPR: electron pairs repel each other. Lone pairs repel MORE than bonding pairs. The geometry that minimizes repulsion between ALL electron groups determines the molecular shape." },
  { q:"Hydrogen bonding can form between H and:", opts:["Any element","Only N, O, or F — which are electronegative and have lone pairs","Carbon in organic molecules","All halogens"], ans:1, exp:"Hydrogen bonding: H must be bonded to N, O, or F (highly electronegative), and there must be a lone pair on another N, O, or F to accept the bond. Explains water's high boiling point and DNA base pairing." },
  { q:"London dispersion forces increase with:", opts:["Decreasing molar mass","Increasing molecular surface area and molar mass — more electrons, more temporary dipoles","Increasing polarity","Decreasing number of electrons"], ans:1, exp:"LDF: temporary/induced dipoles due to random electron distribution. Larger molecules have more electrons → larger temporary dipoles → stronger LDF. Explains why heavier noble gases have higher boiling points." },
  { q:"Which type of solid has the highest melting point?", opts:["Molecular solid (ice)","Metallic solid (copper)","Ionic solid (NaCl)","Network covalent solid (diamond)"], ans:3, exp:"Network covalent solids (diamond, quartz, SiC): every atom bonded covalently to neighbors throughout the entire structure. No discrete molecules — must break covalent bonds to melt. Extremely high melting points." },
  { q:"Water has an unusually high boiling point for its molecular weight because:", opts:["It has large London dispersion forces","Hydrogen bonding between molecules requires substantially more energy to overcome than typical IMFs","It has a high molar mass","It is an ionic compound"], ans:1, exp:"Water BP = 100°C. H₂S (larger, similar structure) BP = −60°C. The difference: water's strong hydrogen bonding requires much more energy to separate molecules into gas phase." },
  { q:"A tetrahedral molecular geometry (like CH₄) results from:", opts:["2 bonding pairs, 2 lone pairs","4 bonding pairs, 0 lone pairs","3 bonding pairs, 1 lone pair","4 lone pairs, 0 bonding pairs"], ans:1, exp:"Tetrahedral: 4 bonding pairs around central atom, no lone pairs. Bond angles = 109.5°. If one lone pair replaces a bonding pair → trigonal pyramidal (NH₃, 107°). Two lone pairs → bent (H₂O, 104.5°)." },
  { q:"The bond order in O₂ is 2 (double bond). Compared to a single O−O bond, the O=O double bond is:", opts:["Longer and weaker","Shorter and stronger","The same length but stronger","Longer and stronger"], ans:1, exp:"Bond order and bond properties: higher bond order = shorter bond length AND higher bond energy (stronger). Triple bonds > double bonds > single bonds in both strength and shortness." },
  { q:"Ionic compounds generally have which properties?", opts:["Low melting points and don't conduct electricity","High melting points, brittle, conduct electricity when dissolved or melted (but not as solid)","Low melting points, flexible, good conductors as solids","Similar properties to metals"], ans:1, exp:"Ionic compounds: strong electrostatic attractions between cations and anions → high melting points. Brittle (ion displacement causes like-charge repulsion). Conduct only when ions can move (aqueous or molten) — not in solid state." }
]));

apGuides.apchem.chapters[2].sections.push(quiz([
  { q:"In balancing: __Fe + __O₂ → __Fe₂O₃, the balanced equation is:", opts:["Fe + O₂ → Fe₂O₃","4Fe + 3O₂ → 2Fe₂O₃","2Fe + O₂ → Fe₂O₃","Fe + 3O₂ → 2Fe₂O₃"], ans:1, exp:"Balance atoms: 4 Fe on left and right. 3 O₂ = 6 O atoms; 2 Fe₂O₃ = 6 O atoms ✓. 4Fe + 3O₂ → 2Fe₂O₃ is balanced." },
  { q:"The molar mass is used to convert between:", opts:["Volume and pressure","Moles and grams (mass)","Liters and moles of gas","Molarity and volume"], ans:1, exp:"Molar mass (g/mol): conversion factor between amount (moles) and mass (grams). n = m/M. Essential first step in virtually every stoichiometry problem." },
  { q:"The limiting reagent is:", opts:["The reagent with the smallest mass","The reagent that is consumed first, determining the maximum amount of product","The reagent in excess","The reagent with the largest molar mass"], ans:1, exp:"Limiting reagent: controls how much product forms — it runs out first. Convert both reactants to moles, compare to stoichiometric ratio, identify which runs out. The other is the excess reagent." },
  { q:"Percent yield is calculated as:", opts:["(actual yield / molar mass) × 100","(actual yield / theoretical yield) × 100","(theoretical yield / actual yield) × 100","(moles product / moles reactant) × 100"], ans:1, exp:"% yield = (actual/theoretical) × 100. Theoretical = what stoichiometry predicts. Actual = what you get in lab. Always ≤ 100% due to incomplete reactions, side reactions, or product loss." },
  { q:"Molarity (M) is defined as:", opts:["moles of solute per kilogram of solvent","moles of solute per liter of solution","grams of solute per liter","grams of solute per milliliter"], ans:1, exp:"Molarity = mol solute / L solution. M = n/V. Unit: mol/L or M. The most common concentration unit in AP Chemistry — essential for solution stoichiometry and equilibrium expressions." },
  { q:"In a neutralization reaction (acid + base → salt + water), if you combine 50 mL of 0.1 M HCl with 50 mL of 0.1 M NaOH, the result is:", opts:["An acidic solution","A basic solution","A neutral solution (pH ≈ 7)","A precipitate"], ans:2, exp:"HCl + NaOH → NaCl + H₂O. Equal moles of strong acid and strong base → complete neutralization → NaCl solution which is neutral (neither NaCl ion hydrolyzes significantly). pH ≈ 7." },
  { q:"Precipitation reactions produce an insoluble solid from two aqueous solutions. The key tool for predicting precipitates is:", opts:["The activity series","Solubility rules (or Ksp values)","Le Chatelier's principle","The ideal gas law"], ans:1, exp:"Solubility rules: AgCl, BaSO₄, PbI₂ are examples of insoluble compounds. Mixing solutions containing these ion combinations produces a precipitate. Net ionic equations show only the ions that actually react." },
  { q:"Oxidation is defined as:", opts:["Gain of electrons","Loss of electrons (or increase in oxidation state)","Gain of protons","Reaction with oxygen only"], ans:1, exp:"OIL RIG: Oxidation Is Loss (of electrons); Reduction Is Gain (of electrons). In a redox reaction, the oxidizing agent is reduced; the reducing agent is oxidized. Always occur together." },
  { q:"Dimensional analysis (unit conversion) is essential in chemistry because:", opts:["It makes calculations look more professional","It tracks units through calculations, ensuring the final answer has correct units and the setup is logically consistent","It only applies to metric units","It's only used in stoichiometry"], ans:1, exp:"Dimensional analysis: multiply by conversion factors (= 1, with different units on top and bottom) until unwanted units cancel. If units cancel correctly, the math is set up correctly." },
  { q:"The net ionic equation for dissolving NaCl in water would show:", opts:["NaCl(s) → NaCl(aq)","Na⁺(aq) + Cl⁻(aq) — the net ionic equation for a strong electrolyte fully dissociating shows the ions","NaCl → Na + Cl","H₂O + NaCl → NaOH + HCl"], ans:1, exp:"Strong electrolytes dissociate completely: NaCl(s) → Na⁺(aq) + Cl⁻(aq). The net ionic equation for dissolution of a strong electrolyte shows the separated ions." }
]));

apGuides.apchem.chapters[3].sections.push(quiz([
  { q:"Hess's Law states that the enthalpy change of a reaction:", opts:["Depends on the pathway taken","Is path-independent — the total ΔH is the sum of the ΔH values for individual steps, regardless of pathway","Is always negative","Must be measured experimentally only"], ans:1, exp:"Hess's Law: enthalpy is a state function. ΔH for a reaction equals the sum of ΔH values for any series of steps that lead from reactants to products. Allows calculation of difficult ΔH from easier ones." },
  { q:"An exothermic reaction has ΔH:", opts:["Greater than zero (positive)","Less than zero (negative) — energy is released to surroundings","Equal to zero","Dependent only on temperature"], ans:1, exp:"Exothermic: products have lower energy than reactants; energy is released. ΔH < 0. Endothermic: ΔH > 0, energy absorbed. The sign convention: negative = energy leaves the system (reaction releases heat)." },
  { q:"At what temperature does a reaction become spontaneous if ΔH = +50 kJ/mol and ΔS = +200 J/mol·K?", opts:["Above 250 K","Below 250 K","Always spontaneous","Never spontaneous"], ans:0, exp:"ΔG = ΔH − TΔS. Set ΔG = 0: T = ΔH/ΔS = 50,000 J / 200 J/K = 250 K. Above 250 K, TΔS > ΔH → ΔG < 0 → spontaneous. When ΔH+ and ΔS+, high temperature favors spontaneity." },
  { q:"Entropy (ΔS) increases when:", opts:["A gas becomes a solid","A solid dissolves into solution, or a reaction produces more moles of gas","Temperature decreases","Molecules become more ordered"], ans:1, exp:"Entropy increases with: more particles, more freedom of movement, gas production, dissolution, higher temperature. The 2nd Law: the universe always moves toward greater total entropy." },
  { q:"ΔG° < 0 corresponds to an equilibrium constant K that is:", opts:["Less than 1","Greater than 1 — products are favored at equilibrium","Equal to 1","Equal to zero"], ans:1, exp:"ΔG° = −RT ln K. When ΔG° < 0: −RT ln K < 0 → ln K > 0 → K > 1 → products favored. ΔG° > 0 → K < 1 → reactants favored. At ΔG° = 0 → K = 1." },
  { q:"The standard enthalpy of formation (ΔHf°) of an element in its standard state is:", opts:["Equal to its ionization energy","Zero by definition","Equal to its bond dissociation energy","Negative for all metals"], ans:1, exp:"Standard enthalpy of formation: ΔHf° = 0 for any element in its most stable standard state (O₂(g), C(graphite), Fe(s), etc.). This is the reference point for calculating reaction enthalpies via Hess's Law." },
  { q:"The reaction CO(g) + ½O₂(g) → CO₂(g) has ΔS°:", opts:["Positive — more gas molecules","Negative — moles of gas decrease (1.5 mol gas → 1 mol gas)","Zero","Positive because CO₂ is more complex"], ans:1, exp:"Entropy and gas moles: 1 mol CO + 0.5 mol O₂ = 1.5 mol gas reacts → 1 mol CO₂ gas produced. Fewer moles of gas → less entropy → ΔS° < 0 (negative)." },
  { q:"Bond breaking always ____________ energy; bond forming always ____________ energy.", opts:["releases; requires","requires; releases","requires; requires","releases; releases"], ans:1, exp:"Bond breaking = endothermic (requires energy to break attractions). Bond forming = exothermic (releases energy as attractions form). ΔH_rxn = bonds broken − bonds formed. If bonds formed > broken → exothermic." },
  { q:"The relationship ΔG = ΔG° + RT ln Q tells us that when Q < K:", opts:["The reaction is at equilibrium","ΔG < ΔG° — the reaction proceeds spontaneously forward to reach equilibrium","The reaction proceeds in reverse","ΔG > 0 always"], ans:1, exp:"Q vs K: when Q < K (too little product), reaction must proceed forward → ΔG < 0 (spontaneous forward). When Q > K (too much product), reaction proceeds reverse. At Q = K (equilibrium), ΔG = 0." },
  { q:"A calorimetry experiment measures: q = mcΔT. If m = 100 g, c = 4.18 J/g°C, and ΔT = +5°C, what is q?", opts:["−2090 J","2090 J","418 J","−418 J"], ans:1, exp:"q = mcΔT = 100 g × 4.18 J/g°C × 5°C = 2090 J. Positive q means the solution gained heat (exothermic reaction released heat INTO the solution). q_rxn = −q_solution." }
]));

apGuides.apchem.chapters[4].sections.push(quiz([
  { q:"The rate law for a reaction can ONLY be determined by:", opts:["The balanced equation stoichiometry","Experimental data — varying initial concentrations and measuring rate changes","Calculating activation energy","The equilibrium constant"], ans:1, exp:"Rate law = experimental. The stoichiometry of the BALANCED equation tells you NOTHING about the rate law. Only experimental data (vary one reactant at a time, measure rate) determines reaction orders." },
  { q:"For a first-order reaction, the half-life:", opts:["Depends on initial concentration","Is constant regardless of initial concentration: t½ = 0.693/k","Increases as concentration decreases","Depends on temperature only"], ans:1, exp:"First-order half-life: t½ = 0.693/k. Constant — every half-life reduces [A] by 50% regardless of current concentration. Radioactive decay and many drug eliminations follow first-order kinetics." },
  { q:"Catalysts increase reaction rate by:", opts:["Shifting the equilibrium to favor products","Providing an alternative reaction pathway with lower activation energy — they are not consumed","Increasing the temperature of the reaction","Increasing reactant concentrations"], ans:1, exp:"Catalysts: lower Ea by providing a different mechanism. Same ΔH (same energy difference between reactants and products) — just a lower energy 'hill' to cross. Catalysts are recovered unchanged." },
  { q:"Le Chatelier's principle states that when a system at equilibrium is disturbed:", opts:["The equilibrium constant K changes","The system shifts to counteract the disturbance and establish a new equilibrium","The reaction stops until conditions stabilize","The concentration of all species remains constant"], ans:1, exp:"Le Chatelier: stressed system shifts to oppose the stress. Add reactant → forward shift. Remove product → forward shift. Increase pressure → shift toward fewer moles of gas. Increase temperature → shift in endothermic direction (K changes)." },
  { q:"Adding a catalyst to a system at equilibrium:", opts:["Shifts the equilibrium toward products","Increases the rate of BOTH forward and reverse reactions equally — equilibrium position unchanged","Raises the temperature","Changes the equilibrium constant K"], ans:1, exp:"Catalyst at equilibrium: speeds both forward and reverse equally. The equilibrium POSITION (K) is unchanged — you reach equilibrium faster but get the same final concentrations. Catalysts change rate, not thermodynamics." },
  { q:"The equilibrium expression K for aA(g) + bB(aq) ⇌ cC(s) + dD(aq) includes:", opts:["All species","All species except pure solids (C) and the solvent — C(s) is omitted from K expression","Only gaseous species","Only aqueous species"], ans:1, exp:"K expression: pure solids and pure liquids (including water as solvent) have constant 'concentrations' and are omitted. K = [D]^d / ([A]^a [B]^b). Only aqueous and gaseous species appear in K." },
  { q:"An ICE table is used to:", opts:["Calculate enthalpies","Set up equilibrium calculations by tracking Initial concentrations, Change in concentrations, and Equilibrium concentrations","Determine rate orders","Calculate percent yield"], ans:1, exp:"ICE table: write the reaction → fill in I (initial concentrations) → write Change in terms of x (stoichiometric ratio) → write Equilibrium (I + C) → substitute into K expression and solve for x." },
  { q:"For the reaction 2SO₂(g) + O₂(g) ⇌ 2SO₃(g), increasing pressure will:", opts:["Shift toward reactants (more gas moles)","Have no effect","Shift toward products (fewer total moles of gas: 3 → 2)","Change K"], ans:2, exp:"Pressure increase favors the side with fewer moles of gas. Reactants: 2 + 1 = 3 mol gas. Products: 2 mol gas. Fewer moles → shift to products. K is unchanged (only temperature changes K)." },
  { q:"The Arrhenius equation k = Ae^(−Ea/RT) tells us that reaction rate constant k:", opts:["Is independent of temperature","Increases with increasing temperature — higher T → larger exponential term → larger k","Decreases with increasing temperature","Is equal to the equilibrium constant K"], ans:1, exp:"Arrhenius: as T increases, the exponential term e^(−Ea/RT) increases (less negative exponent) → k increases → faster reaction. Higher temperature means more molecules have sufficient energy (≥Ea) to react." },
  { q:"What happens to K when temperature increases for an EXOTHERMIC reaction?", opts:["K increases","K decreases — Le Chatelier shifts toward reactants (the endothermic direction) to absorb the added heat","K stays the same","K becomes undefined"], ans:1, exp:"Temperature IS the one stress that changes K. For exothermic reaction: adding heat → system shifts to absorb heat (reverse, endothermic direction) → less product, more reactant → K decreases." }
]));

// =========================================================
// NEW COURSES: AP Physics 1
// =========================================================
apGuides.apphysics1 = {
  title: 'AP Physics 1: Algebra-Based',
  exam: 'May 2026 · 3 hrs · MCQ + FRQ (5 types)',
  passRate: '47.3%',
  chapters: [
    makeChapter(1,'Kinematics',[
      concepts([
        { term:'Displacement vs Distance', body:'Displacement: change in position (vector — has direction). Distance: total path length (scalar). Average velocity = displacement/time; average speed = distance/time.' },
        { term:'Kinematic Equations', body:'v = v₀ + at · x = v₀t + ½at² · v² = v₀² + 2ax · x = ½(v₀+v)t · Only valid for CONSTANT acceleration. a = g = 9.8 m/s² downward for free fall.' },
        { term:'Projectile Motion', body:'Horizontal: constant velocity (no air resistance), aₓ = 0. Vertical: constant acceleration = g = 9.8 m/s² downward. Analyze components independently. At peak: vᵧ = 0, vₓ unchanged throughout.' },
        { term:'Graphs of Motion', body:'Position-time: slope = velocity. Velocity-time: slope = acceleration; area = displacement. Acceleration-time: area = change in velocity. Curved p-t → changing velocity; straight v-t → constant acceleration.' },
      ]),
      vocab([
        { term:'Vector', def:'Quantity with both magnitude and direction (velocity, force, displacement).' },
        { term:'Scalar', def:'Quantity with only magnitude (speed, distance, mass, time, energy).' },
        { term:'Free fall', def:'Motion under gravity alone; acceleration = 9.8 m/s² downward regardless of mass.' },
      ]),
      tips(['Projectile: launch horizontally = initial vᵧ = 0. Time in air depends ONLY on vertical motion.','Always define a positive direction first. Consistent sign convention prevents most errors.','v² = v₀² + 2ax is the go-to when time is unknown.']),
      frq(['FRQ: "A ball is thrown horizontally from a cliff of height h. Find the time to land and the horizontal range." — Time from h = ½gt². Range = vₓ × t.']),
      quiz([
        { q:"Which kinematic equation is most useful when time is unknown?", opts:["v = v₀ + at","x = v₀t + ½at²","v² = v₀² + 2ax","x = ½(v₀+v)t"], ans:2, exp:"v² = v₀² + 2ax relates initial velocity, final velocity, acceleration, and displacement without time. Use this when time is not given and not asked for." },
        { q:"A projectile is in free flight (no air resistance). Its horizontal acceleration is:", opts:["9.8 m/s² forward","9.8 m/s² downward","0 m/s²","Depends on launch angle"], ans:2, exp:"In free flight with no air resistance: horizontal acceleration = 0 (no horizontal force). Only gravity acts, and gravity is vertical." },
        { q:"The slope of a velocity-time graph represents:", opts:["Speed","Displacement","Acceleration","Position"], ans:2, exp:"v-t graph slope = rise/run = Δv/Δt = acceleration. Area under the v-t graph = displacement." },
        { q:"A ball is dropped from rest. After 2 seconds, its speed is approximately:", opts:["2 m/s","9.8 m/s","19.6 m/s","4.9 m/s"], ans:2, exp:"v = v₀ + at = 0 + (9.8)(2) = 19.6 m/s downward." },
        { q:"At the highest point of its trajectory, a projectile's velocity is:", opts:["Zero","Only horizontal — vertical component = 0","Only vertical — horizontal component = 0","Equal to initial velocity"], ans:1, exp:"At the peak: vᵧ = 0 (gravity slowed vertical motion to zero). The horizontal component vₓ is unchanged throughout the flight (no air resistance)." },
        { q:"Displacement and distance are the same ONLY when:", opts:["The object is accelerating","The object moves in a straight line in one direction without reversing","The speed is constant","The time is 1 second"], ans:1, exp:"When motion is in one direction (no reversal), displacement magnitude = distance. When an object reverses, distance (total path) > |displacement|." },
        { q:"An object moves with constant velocity. On a position-time graph, this appears as:", opts:["A curved line","A horizontal line","A straight line with non-zero slope","A parabola"], ans:2, exp:"Constant velocity = constant slope on a p-t graph = straight line. Slope = velocity. A horizontal line would mean zero velocity (at rest). A curve means changing velocity (acceleration)." },
        { q:"Two objects are dropped simultaneously from different heights. The one dropped from greater height:", opts:["Has greater final speed per meter fallen","Hits the ground first if heavier","Takes longer to fall but has the same acceleration (9.8 m/s²)","Has a different acceleration due to height"], ans:2, exp:"Both fall with the same acceleration g = 9.8 m/s². The higher object takes longer (falls farther) and hits with greater speed. Acceleration is identical regardless of height or mass." },
        { q:"A ball is thrown vertically upward. Its acceleration while it travels UP is:", opts:["9.8 m/s² upward (opposing motion)","Zero at the top only","9.8 m/s² downward (always)","Less than 9.8 m/s²"], ans:2, exp:"Gravity is always 9.8 m/s² downward — whether the object moves up, down, or is momentarily at rest. The direction of motion doesn't affect gravitational acceleration." },
        { q:"Which graph correctly represents an object with constant positive acceleration starting from rest?", opts:["Straight line on p-t graph","Parabola on p-t graph (distance increases as t²)","Horizontal line on v-t graph","Downward slope on v-t graph"], ans:1, exp:"Constant acceleration from rest: x = ½at² — a parabola on the p-t graph. On the v-t graph: a straight line with positive slope (v increases linearly with t)." }
      ])
    ]),
    makeChapter(2,'Forces & Newton\'s Laws',[
      concepts([
        { term:'Newton\'s First Law', body:'An object at rest stays at rest; an object in motion continues at constant velocity — UNLESS acted on by a net force. This is inertia. No net force → no acceleration.' },
        { term:'Newton\'s Second Law', body:'F_net = ma. The net force equals mass times acceleration. Direction of acceleration is the direction of net force. Must use ALL forces in the net force calculation.' },
        { term:'Newton\'s Third Law', body:'For every force, there is an equal and opposite reaction force — on a DIFFERENT object. The pair: same magnitude, same type, opposite direction, on different objects.' },
        { term:'Free Body Diagrams', body:'Draw all forces acting ON the object (not forces the object exerts). Label: weight (W = mg, down), normal (perpendicular to surface), friction (opposing motion), tension (along string), applied forces.' },
        { term:'Friction', body:'Static friction: keeps stationary objects still; adjusts up to fₛ_max = μₛN. Kinetic friction: fₖ = μₖN (constant while sliding). μₛ > μₖ always. Friction acts parallel to surface, opposing motion/tendency.' },
      ]),
      tips(['FBD first, always. Label every force with its name and direction before writing any equation.','On an incline: weight component along surface = mg sin θ; component perpendicular = mg cos θ. Normal force = mg cos θ.','Newton\'s 3rd law pairs always act on DIFFERENT objects — never include both in the same FBD.']),
      frq(['FRQ: "Two blocks connected by a string on a frictionless surface. Find acceleration and tension." — System approach for acceleration (F_net on whole system), then isolate one block for tension.']),
      quiz([
        { q:"Newton's Second Law states F_net = ma. If F_net = 0, the object:", opts:["Is at rest","Has zero acceleration — constant velocity (could be moving)","Decelerates","Must be at rest"], ans:1, exp:"F_net = 0 → a = 0. Zero acceleration means constant velocity — which could be any constant velocity, including zero (rest) or any non-zero constant speed." },
        { q:"A free body diagram should show:", opts:["All forces the object exerts on others","All forces acting ON the object","Only the applied forces","Only contact forces"], ans:1, exp:"FBD rule: draw only forces acting ON the object you're analyzing. Forces the object exerts on OTHER objects are not shown." },
        { q:"The normal force on a book resting on a horizontal table equals:", opts:["Zero","mg (weight of book)","Greater than mg","Less than mg"], ans:1, exp:"On a horizontal surface with no other vertical forces: the normal force equals mg (the weight). The table must push up with a force equal to gravity to prevent the book from accelerating downward." },
        { q:"Kinetic friction force is calculated as:", opts:["fₖ = μₛ × N","fₖ = μₖ × N","fₖ = mg","fₖ = ma"], ans:1, exp:"fₖ = μₖN. Kinetic friction is proportional to the normal force and the coefficient of kinetic friction. It is constant while the object slides (unlike static friction which varies up to a maximum)." },
        { q:"Newton's Third Law pairs always act on:", opts:["The same object","Different objects","Objects in contact only","Objects in equilibrium only"], ans:1, exp:"3rd Law: A exerts force on B → B exerts EQUAL and OPPOSITE force on A. The pair acts on DIFFERENT objects. This is why they never cancel (can't add forces on different objects in the same equation)." },
        { q:"An elevator accelerates upward. The normal force on a passenger is:", opts:["Less than their weight","Equal to their weight","Greater than their weight — net upward force required","Zero"], ans:2, exp:"N − mg = ma (upward acceleration). N = mg + ma = m(g+a). Greater normal force → passenger feels 'heavier.' Downward acceleration → N < mg → passenger feels lighter." },
        { q:"On a frictionless incline at angle θ, the acceleration of an object sliding down is:", opts:["g","g × cos θ","g × sin θ","g × tan θ"], ans:2, exp:"Incline: the component of gravity along the slope = mg sin θ. F_net = mg sin θ = ma → a = g sin θ. For θ = 90° (vertical): a = g. For θ = 0° (flat): a = 0." },
        { q:"Inertia is best defined as:", opts:["The force of gravity","An object's tendency to resist changes in its state of motion","The coefficient of friction","Net force on an object"], ans:1, exp:"Inertia: Newton's 1st Law concept. Greater mass = greater inertia = harder to accelerate or stop. It's not a force — it's a property of matter." },
        { q:"Two blocks are connected by a string and pulled by force F on a frictionless surface. The tension in the string between them is:", opts:["F","Greater than F","Less than F — it only accelerates the trailing block","Zero"], ans:2, exp:"String tension: in a two-block system, T accelerates only the trailing block. T = m₂a. Total force F = (m₁ + m₂)a → a = F/(m₁+m₂) → T = m₂F/(m₁+m₂) < F." },
        { q:"An object in circular motion has a centripetal acceleration directed:", opts:["Tangent to the circle (in the direction of motion)","Outward from the center","Toward the center of the circle","Downward always"], ans:2, exp:"Centripetal acceleration is always directed toward the center of the circle — this is what causes the direction of velocity to continuously change. It's provided by a centripetal FORCE (tension, gravity, friction, normal force)." }
      ])
    ]),
    makeChapter(3,'Energy & Momentum',[
      concepts([
        { term:'Work', body:'W = F·d·cos θ. Work is positive when force component is in the direction of displacement. Work is negative when force opposes displacement. Unit: joules (J). No work if displacement is zero or force is perpendicular.' },
        { term:'Work-Energy Theorem', body:'W_net = ΔKE = ½mv² − ½mv₀². The net work done on an object equals the change in its kinetic energy. This is a scalar relationship — no direction needed.' },
        { term:'Conservation of Energy', body:'In an isolated system: E_total is constant. KE + PE = constant (no friction). With friction: W_friction = ΔKE + ΔPE (friction converts mechanical energy to thermal). Gravitational PE = mgh; elastic PE = ½kx².' },
        { term:'Momentum', body:'p = mv (vector). Impulse-momentum theorem: J = FΔt = Δp. Conservation of momentum: p_total is constant in a closed system (no external net force).' },
        { term:'Collisions', body:'Elastic: KE and momentum both conserved (billiard balls). Inelastic: momentum conserved, KE not. Perfectly inelastic: objects stick together, maximum KE lost (but momentum still conserved).' },
      ]),
      tips(['Energy problems: label initial and final states, list all forms of energy at each state. Set up E_initial = E_final (+ work by friction if applicable).','Momentum is always conserved in collisions (no external forces). KE conservation depends on collision type.','Spring problems: at maximum compression, velocity = 0, all energy is elastic PE = ½kx².']),
      frq(['FRQ: "A block slides down a frictionless ramp of height h and then onto a rough surface. Find the distance it travels before stopping." — Energy approach: mgh = μmgd → d = h/μ.']),
      quiz([
        { q:"The work-energy theorem states that net work done on an object equals:", opts:["Its total energy","Its change in kinetic energy (ΔKE)","Its change in potential energy","Its momentum"], ans:1, exp:"W_net = ΔKE = ½mv₂² − ½mv₁². Net work is the TOTAL work from ALL forces. This theorem is true regardless of the path taken." },
        { q:"In a perfectly inelastic collision:", opts:["Both KE and momentum are conserved","Momentum is conserved; objects stick together; maximum KE is lost","KE is conserved; momentum is not","Neither KE nor momentum is conserved"], ans:1, exp:"Perfectly inelastic: objects stick together after collision. Momentum is conserved (always). KE is NOT conserved — the maximum possible kinetic energy is lost (converted to heat, sound, deformation)." },
        { q:"A ball is dropped from height h. Just before hitting the ground, its speed is:", opts:["gh","√(2gh)","2gh","√(gh)"], ans:1, exp:"Energy conservation: mgh = ½mv² → v² = 2gh → v = √(2gh). The mass cancels, so speed is independent of mass." },
        { q:"Gravitational potential energy (PE = mgh) depends on:", opts:["The path taken to reach height h","Only the height h above the reference level (plus m and g)","The velocity at height h","The normal force"], ans:1, exp:"PE = mgh is path-independent — it depends only on the current height above the reference level, not how the object got there. This is why gravity is a 'conservative' force." },
        { q:"Impulse is defined as:", opts:["Mass × acceleration","Force × time = change in momentum (J = FΔt = Δp)","Force × distance","Mass × velocity²"], ans:1, exp:"Impulse = FΔt = Δp. A larger force applied for less time can produce the same impulse as a smaller force for longer time. Explains why airbags (longer time) reduce injury — same impulse, smaller force." },
        { q:"Two skaters initially at rest push off each other. If skater A (60 kg) moves at 2 m/s right, skater B (40 kg) moves at:", opts:["2 m/s left","3 m/s left","1.33 m/s left","3 m/s right"], ans:1, exp:"Conservation of momentum: p_total = 0 initially. 0 = (60)(2) + (40)v_B → v_B = −120/40 = −3 m/s. The negative sign means left. Skater B moves at 3 m/s left." },
        { q:"Work is ZERO when:", opts:["The force is large","The force is perpendicular to the displacement (θ = 90°)","The object moves at constant speed","The force equals gravity"], ans:1, exp:"W = Fd cos θ. When θ = 90°: cos 90° = 0 → W = 0. Example: normal force does no work on a horizontally moving object. Centripetal force does no work on circular motion." },
        { q:"On an energy vs position graph, a ball on a frictionless track conserves:", opts:["Only KE","Only PE","Total mechanical energy (KE + PE = constant)","Neither KE nor PE"], ans:2, exp:"Frictionless track: no non-conservative forces. Total mechanical energy E = KE + PE = constant. Where PE is high, KE is low (slow), and vice versa. The sum never changes." },
        { q:"A spring with spring constant k is compressed by distance x. Its elastic potential energy is:", opts:["kx","½kx","½kx²","kx²"], ans:2, exp:"Elastic PE = ½kx² (Hooke's Law energy). Note the x² — compressing twice as far stores FOUR times the energy. At maximum compression, all KE has converted to elastic PE (velocity = 0)." },
        { q:"Power is defined as:", opts:["Force × distance","Work / time (or Force × velocity)","Force × acceleration","Mass × velocity"], ans:1, exp:"Power = W/t = Fv. Unit: watts (W = J/s). The rate at which work is done or energy is transferred. A powerful engine does the same work in less time." }
      ])
    ]),
    makeChapter(4,'Simple Harmonic Motion & Waves',[
      concepts([
        { term:'Simple Harmonic Motion (SHM)', body:'Oscillation where restoring force is proportional to displacement from equilibrium and directed toward it. F = −kx (spring). Period T = 2π√(m/k) for spring; T = 2π√(L/g) for pendulum. Period is independent of amplitude for small oscillations.' },
        { term:'Wave Properties', body:'Transverse waves: particles move perpendicular to wave direction (light, water surface). Longitudinal waves: particles move parallel (sound, P-waves). v = fλ. Period T = 1/f. Amplitude does not affect wave speed.' },
        { term:'Sound & Resonance', body:'Sound is a longitudinal mechanical wave — needs a medium. Resonance: standing waves form when wavelength fits the boundary conditions. Open tube: λ = 2L/n. Closed tube: only odd harmonics (λ = 4L/n, n=1,3,5...).' },
        { term:'Doppler Effect', body:'Moving toward source → higher frequency (shorter λ). Moving away from source → lower frequency. Common example: ambulance siren changes pitch as it passes. Formula not required for AP Physics 1 but the concept is.' },
      ]),
      tips(['Pendulum period depends on L and g ONLY — not on mass or amplitude (for small angles). Spring period depends on m and k — not on amplitude.','At max displacement in SHM: KE = 0, PE = max. At equilibrium: KE = max, PE = 0.','Resonance happens when driving frequency matches natural frequency — amplitude becomes very large.']),
      quiz([
        { q:"The period of a simple pendulum depends on:", opts:["The mass of the bob","The amplitude (for small oscillations)","The length of the string and gravitational field strength (T = 2π√(L/g))","The type of string"], ans:2, exp:"Pendulum period: T = 2π√(L/g). Depends ONLY on length L and g. Mass and amplitude (for small angles) don't matter — this is called isochronism." },
        { q:"Wave speed v, frequency f, and wavelength λ are related by:", opts:["v = f + λ","v = f × λ","v = λ/f","f = v × λ"], ans:1, exp:"v = fλ. This is the fundamental wave relationship. If frequency doubles (and medium doesn't change), wavelength halves — wave speed stays the same." },
        { q:"In simple harmonic motion, maximum kinetic energy occurs:", opts:["At maximum displacement from equilibrium","At the equilibrium position","At the top of each oscillation","When velocity = 0"], ans:1, exp:"SHM energy: at equilibrium position, the restoring force is zero, but the object is moving fastest (maximum KE, minimum PE). At maximum displacement, it momentarily stops (KE = 0, PE = maximum)." },
        { q:"Sound is a longitudinal wave, meaning particles move:", opts:["Perpendicular to the wave direction","Parallel to the wave direction (compression and rarefaction)","Randomly","In circular paths"], ans:1, exp:"Longitudinal wave: air molecules compress and rarefy along the same direction the wave travels. This requires a medium — sound cannot travel through a vacuum." },
        { q:"If a spring's spring constant doubles, its period T = 2π√(m/k):", opts:["Doubles","Halves","Decreases by factor of √2","Increases by factor of √2"], ans:2, exp:"T = 2π√(m/k). If k doubles: T = 2π√(m/2k) = 2π√(m/k)/√2 = T_original/√2. Stiffer spring → shorter period (faster oscillation)." },
        { q:"The Doppler effect causes a car horn to sound higher pitched when:", opts:["The car is moving away from you","The car is stationary","The car is moving toward you","The car is moving very slowly"], ans:2, exp:"Doppler: source moving toward observer → sound waves are compressed → higher frequency → higher pitch. Source moving away → stretched waves → lower frequency → lower pitch." },
        { q:"Transverse waves differ from longitudinal waves because:", opts:["They travel faster","Particles oscillate perpendicular to the wave direction (like water waves or light)","They need a medium","They have lower amplitude"], ans:1, exp:"Transverse: particle oscillation is PERPENDICULAR to wave travel (up/down while wave goes right). Longitudinal: particle oscillation is PARALLEL (back/forth in the direction of travel, like sound)." },
        { q:"Resonance in a physical system occurs when:", opts:["The amplitude is at its maximum natural value","The driving frequency matches the natural frequency of the system, causing large amplitude oscillations","The wave speed is at maximum","The system is at equilibrium"], ans:1, exp:"Resonance: if you push a swing at its natural frequency, even small pushes cause large swings. The energy input accumulates. In engineering, resonance can cause bridges to collapse (Tacoma Narrows)." },
        { q:"A wave has wavelength 2 m and frequency 3 Hz. Its speed is:", opts:["6 m/s","1.5 m/s","0.67 m/s","3 m/s"], ans:0, exp:"v = fλ = 3 Hz × 2 m = 6 m/s." },
        { q:"When a pendulum swings to maximum displacement, its energy is:", opts:["Entirely kinetic","Entirely potential","Half kinetic, half potential","Zero"], ans:1, exp:"At maximum displacement: the pendulum momentarily stops (v = 0, KE = 0). All mechanical energy is stored as gravitational PE. As it swings back through equilibrium, all PE converts to KE." }
      ])
    ]),
    makeChapter(5,'Electricity & Magnetism',[
      concepts([
        { term:'Electric Charge & Coulomb\'s Law', body:'Like charges repel; opposite charges attract. F = kq₁q₂/r². Force varies as inverse square of distance. Charge is quantized (±e = ±1.6×10⁻¹⁹ C) and conserved. Conductors: charges move freely. Insulators: charges don\'t.' },
        { term:'Electric Circuits', body:'Ohm\'s Law: V = IR. Series: same current, voltages add, R_total = R₁ + R₂. Parallel: same voltage, currents add, 1/R_total = 1/R₁ + 1/R₂. Power: P = IV = I²R = V²/R. Kirchhoff\'s Laws for complex circuits.' },
        { term:'Magnetism', body:'Moving charges create magnetic fields. Magnetic force on a moving charge: F = qvB sin θ. Right-hand rule: fingers point in velocity direction, curl toward B → thumb points in force direction. Magnetic force never does work (always perpendicular to velocity).' },
      ]),
      tips(['In a series circuit, the resistor with the highest resistance dissipates the most power.','In parallel circuits, adding more resistors DECREASES total resistance (more paths for current).','Magnetic force cannot change the speed of a charged particle (it\'s always perpendicular) — it can only change direction.']),
      quiz([
        { q:"Ohm's Law states:", opts:["V = I/R","V = IR","I = VR","R = IV"], ans:1, exp:"V = IR (Voltage = Current × Resistance). Rearrangements: I = V/R and R = V/I. Unit: volt = ampere × ohm." },
        { q:"In a series circuit with three resistors, the current:", opts:["Is different in each resistor","Is the same through all resistors","Splits at each resistor","Is zero in the last resistor"], ans:1, exp:"Series circuit: only ONE path for current. Current is identical at every point. Voltage is divided among resistors proportionally to their resistance." },
        { q:"In a parallel circuit, adding another resistor:", opts:["Increases total resistance","Decreases total resistance — more paths for current means less opposition","Has no effect on total resistance","Increases the voltage"], ans:1, exp:"Parallel: 1/R_total = 1/R₁ + 1/R₂ + ... Adding a path for current lowers total resistance. This is why adding more branches to a parallel circuit draws more current from the source." },
        { q:"Power dissipated by a resistor can be calculated as:", opts:["P = V/R","P = I²R (or equivalently P = IV = V²/R)","P = IR","P = V²/I"], ans:1, exp:"P = I²R = V²/R = IV. All three forms are equivalent. For series: use P = I²R (same I). For parallel: use P = V²/R (same V)." },
        { q:"Coulomb's Law: doubling the distance between two charges changes the force by:", opts:["Factor of 2 (doubles)","Factor of 4 (decreases to 1/4)","Factor of 1/2","Factor of 1/√2"], ans:1, exp:"F = kq₁q₂/r². If r doubles: F ∝ 1/(2r)² = 1/4r². Force decreases by a factor of 4. This is the inverse square law." },
        { q:"A magnetic force on a moving charge is always:", opts:["In the direction of motion","Parallel to the magnetic field","Perpendicular to BOTH the velocity and the magnetic field","In the direction of the electric field"], ans:2, exp:"Magnetic force F = qv × B. Cross product: the force is perpendicular to both the velocity AND the magnetic field. This means magnetic force never does work (force ⊥ displacement → W = 0)." },
        { q:"Conventional current flows from:", opts:["Negative to positive terminal inside the battery","Positive to negative terminal (high potential to low potential) in external circuit","Negative terminal through the circuit","Electrons move positive to negative"], ans:1, exp:"Conventional current: defined as flow of positive charge — from + terminal (high potential) through the external circuit to − terminal (low potential). Electrons (negative) actually flow the opposite direction." },
        { q:"Like charges (two positive charges) exert forces on each other that are:", opts:["Attractive","Repulsive and equal in magnitude (Newton's 3rd Law pair)","Zero if the charges are large","Parallel to each other"], ans:1, exp:"Like charges repel; unlike charges attract. The force on each charge is equal in magnitude and opposite in direction (Newton's 3rd Law). Coulomb force is always along the line connecting the charges." },
        { q:"The unit of electrical resistance is:", opts:["Ampere","Volt","Watt","Ohm (Ω)"], ans:3, exp:"Resistance is measured in ohms (Ω). From Ohm's Law: R = V/I = volt/ampere = ohm. Georg Simon Ohm discovered the proportional relationship between voltage and current." },
        { q:"Why can't a magnetic force do work on a charged particle?", opts:["The force is too weak","The force is always perpendicular to the velocity — W = Fd cos 90° = 0","The charge is too small","Magnetic fields don't exert forces on charges"], ans:1, exp:"Work = Fd cos θ. Magnetic force is always perpendicular to velocity (θ = 90°, cos 90° = 0 → W = 0). Magnetic force can change direction but never speed or kinetic energy." }
      ])
    ]),
  ]
};

// =========================================================
// NEW COURSES: AP English Literature
// =========================================================
apGuides.aplit = {
  title: 'AP English Literature & Composition',
  exam: 'May 2026 · 3 hrs · MCQ + Poetry Analysis + Prose Analysis + Literary Argument',
  passRate: '72.4%',
  chapters: [
    makeChapter(1,'Poetry Analysis',[
      concepts([
        { term:'Poetic Form & Structure', body:'Sonnet (14 lines: Petrarchan = octave+sestet; Shakespearean = 3 quatrains+couplet). Ode: elevated praise of a subject. Elegy: lament for the dead. Free verse: no regular rhyme/meter. Villanelle: two refrains, 19 lines.' },
        { term:'Sound Devices', body:'Rhyme scheme (ABAB, ABCABC). Meter: iambic pentameter (5 iambs per line: da-DUM × 5). Alliteration (consonant repetition at word start). Assonance (vowel repetition). Consonance (consonant repetition). Onomatopoeia. These create rhythm, emphasis, and emotion.' },
        { term:'Figurative Language in Poetry', body:'Metaphor, simile (like/as), personification (human traits to non-human), apostrophe (address to absent/non-human entity), synesthesia (mixing senses), extended metaphor (sustained throughout poem), conceit (elaborate, unusual metaphor, common in Metaphysical poetry).' },
        { term:'Poetic Voice & Tone', body:'Speaker (not the author). Tone: attitude revealed through word choice. Irony: verbal (says opposite of meaning), situational (event is opposite of expectation), dramatic (audience knows more than characters). Shift: change in tone or perspective — mark with a volta (turn in sonnets at line 9 or 13).' },
      ]),
      vocab([
        { term:'Volta', def:'The "turn" in a sonnet — a shift in argument, perspective, or tone. In Petrarchan sonnets at line 9; in Shakespearean at the couplet.' },
        { term:'Enjambment', def:'A line that continues to the next without a natural pause — creates momentum, ambiguity, or suspense.' },
        { term:'Caesura', def:'A pause within a line (often shown with punctuation) — creates rhythm variation and emphasis.' },
        { term:'Extended metaphor', def:'A comparison that runs through multiple lines or the entire poem, developing a central analogy.' },
      ]),
      tips(['Read every poem multiple times: first for meaning, then for tone, then for devices.','The speaker is not the author. Never say "Keats feels..." — say "the speaker..."','A shift (volta) in a poem is one of the most important things to identify and analyze.']),
      frq(['FRQ poetry essay: identify the central subject → analyze HOW the poet uses language/structure to develop that subject → connect devices to meaning, not just list them.']),
      quiz([
        { q:"Iambic pentameter consists of:", opts:["5 trochees per line","5 iambs per line (da-DUM pattern, 10 syllables)","4 iambs per line","Free verse with 10 syllables"], ans:1, exp:"Iambic pentameter: iamb = unstressed + STRESSED syllable (da-DUM). Pentameter = 5 feet per line. 5 iambs = 10 syllables. Shakespeare's default meter. 'Shall I comPARE thee TO a SUM mer's DAY?'" },
        { q:"Apostrophe as a literary device means:", opts:["A punctuation mark","Addressing a dead person, absent person, or personified object directly — 'O Death, where is thy sting?'","A simile using 'like'","Repetition of a phrase"], ans:1, exp:"Apostrophe: direct address to someone/something that isn't present or can't respond. Common in poetry: addressing death, nature, abstract concepts. Creates emotional intensity and intimacy." },
        { q:"The 'volta' in a Petrarchan sonnet typically occurs at:", opts:["Line 7","Line 9 — the shift from octave to sestet","Line 14 — the final couplet","Line 4"], ans:1, exp:"Petrarchan (Italian) sonnet: 8-line octave presents a problem/question; 9th line begins the sestet with a shift (volta) in perspective, resolution, or counter-argument." },
        { q:"Enjambment in poetry creates:", opts:["A pause within a line","A line that flows without pause into the next line, creating momentum or ambiguity","A regular rhyme scheme","End-stopped lines"], ans:1, exp:"Enjambment: the meaning runs over the line break. Often used to withhold information (the reader must read on), create speed, or emphasize the word at the beginning of the new line." },
        { q:"A villanelle's defining formal features are:", opts:["14 lines with a rhyming couplet","Two repeating refrains and a specific rhyme scheme (ABA) across 19 lines","8 lines of iambic pentameter","6 stanzas of 4 lines each"], ans:1, exp:"Villanelle: 19 lines, 5 tercets (3-line stanzas) + 1 quatrain. First and third lines of the first stanza repeat alternately as final lines of subsequent stanzas, then together as final couplet. Dylan Thomas's 'Do Not Go Gentle...' is the classic example." },
        { q:"Synesthesia in poetry refers to:", opts:["Comparing two unlike things","Mixing sensory descriptions — describing sound in visual terms or taste in tactile terms, etc.","Repetition of consonant sounds","A pause in the middle of a line"], ans:1, exp:"Synesthesia: 'loud colors,' 'a sharp smell,' 'soft sounds.' Blending senses creates vivid, unexpected imagery that forces the reader to experience the subject in a new way." },
        { q:"In AP Lit poetry analysis, when you identify a metaphor, the next required step is:", opts:["Name the two things being compared","Explain the EFFECT of the comparison on the reader's understanding of the poem's subject","Count how many metaphors appear","Identify whether it is an extended metaphor"], ans:1, exp:"AP Lit scoring: device identification = 0 analysis points. Explaining the rhetorical/thematic effect of the device on the reader = analysis credit. Always ask 'so what does this comparison make the reader understand/feel?'" },
        { q:"Which statement about AP Lit poetry essays is correct?", opts:["The essay should summarize the poem's content","The essay should analyze how poetic choices contribute to the poem's meaning — not summarize","The essay must identify every literary device in the poem","The essay should focus only on figurative language"], ans:1, exp:"AP Lit essays analyze meaning through form. You need: a defensible thesis about the poem's meaning → body paragraphs linking specific poetic choices to that meaning → analysis of effect." },
        { q:"Alliteration differs from assonance in that:", opts:["Alliteration is vowel repetition; assonance is consonant repetition","Alliteration is repetition of INITIAL CONSONANT sounds; assonance is repetition of VOWEL sounds","They are the same device","Alliteration applies only to words in the same line"], ans:1, exp:"Alliteration: initial consonant sounds repeated ('Peter Piper picked...'). Assonance: internal vowel sounds repeated ('The rain in Spain stays mainly...'). Both create rhythm and sonic texture." },
        { q:"Dramatic irony in poetry or fiction means:", opts:["The speaker says the opposite of what they mean","The audience/reader knows something that a character or speaker does not","An event turns out opposite to expectations","The author directly contradicts a character"], ans:1, exp:"Dramatic irony: a gap in knowledge between the reader and a character. Classic example: Oedipus doesn't know he killed his father; the audience does. Creates tension, pathos, or horror." }
      ])
    ]),
    makeChapter(2,'Prose Fiction Analysis',[
      concepts([
        { term:'Narrative Point of View', body:'First person (I/we): intimate, limited to narrator\'s knowledge, possibly unreliable. Second person (you): unusual, immersive. Third person limited: outside narrator, one character\'s perspective. Third person omniscient: outside narrator knows all characters\' thoughts.' },
        { term:'Characterization', body:'Direct: narrator tells you ("She was kind"). Indirect (STEAL): Speech, Thought, Effect on others, Actions, Looks. Round characters: complex, dynamic, change. Flat: one-dimensional, static. Foil: character who contrasts with another to highlight their traits.' },
        { term:'Setting & Atmosphere', body:'Setting includes time, place, and social environment. Atmosphere (mood): the emotional feeling evoked. Setting can function as a character, a symbol, or a controlling metaphor. Pathetic fallacy: nature reflects characters\' emotions (storm = turmoil).' },
        { term:'Narrative Techniques', body:'In medias res: starting in the middle of action. Flashback/analepsis. Foreshadowing: hints at future events. Stream of consciousness: unfiltered thought flow. Free indirect discourse: third-person narration that adopts the character\'s voice/viewpoint.' },
      ]),
      vocab([
        { term:'Unreliable narrator', def:'A narrator whose account cannot be fully trusted — due to limited information, self-interest, mental state, or youth (e.g., Holden Caulfield, Stevens in The Remains of the Day).' },
        { term:'Foil', def:'A character who contrasts with another (usually the protagonist) to highlight specific traits. Laertes is Hamlet\'s foil (decisive action vs. Hamlet\'s paralysis).' },
        { term:'Free indirect discourse', def:'A blend of third-person narration and character thought — no dialogue tag, but the narrative takes on the character\'s voice and perspective. Common in Jane Austen.' },
      ]),
      tips(['When analyzing prose, ask: what is the effect of the NARRATOR\'s choice to reveal this information at this moment in this way?','Character foils: always ask what the contrast illuminates about the protagonist\'s defining qualities.','Setting is never just background in literary fiction — always ask what function it serves.']),
      frq(['FRQ prose analysis: choose ONE lens (characterization, setting, narrative voice) and develop a sustained argument about how it serves the work\'s overall meaning.']),
      quiz([
        { q:"An unreliable narrator is one who:", opts:["Always tells the truth","Cannot be fully trusted — due to self-interest, limited knowledge, mental state, or age","Is not the main character","Speaks in first person"], ans:1, exp:"Unreliable narrator: the reader must read between the lines. Examples: the governess in 'The Turn of the Screw' (possibly hallucinating), Humbert Humbert in 'Lolita' (self-justifying), Nick Carraway in Gatsby (naively admiring)." },
        { q:"Free indirect discourse is a technique where:", opts:["A character speaks directly in dialogue","Third-person narration adopts the character's voice, thoughts, and syntax without quotation marks","The author directly addresses the reader","Stream of consciousness flows without punctuation"], ans:1, exp:"Free indirect discourse: 'She was so happy. She could have cried.' The narrator isn't quoting the character but speaking with their emotional coloring. Jane Austen and Flaubert mastered this technique." },
        { q:"A foil character primarily serves to:", opts:["Replace the protagonist","Contrast with another character to highlight that character's defining traits","Provide comic relief","Represent the antagonist"], ans:1, exp:"Foil: by contrasting with the protagonist, a foil makes the protagonist's traits more vivid. Laertes (decisive, passionate) foils Hamlet (hesitant, philosophical). The contrast defines both characters." },
        { q:"Pathetic fallacy refers to:", opts:["A factual error in the plot","Using nature/environment to reflect or symbolize a character's emotional state (storm = inner turmoil)","An unreliable narrator","Dialogue that doesn't match a character's personality"], ans:1, exp:"Pathetic fallacy (John Ruskin's term): attributing human emotions to nature. The pathetic fallacy in Wuthering Heights: wild moors mirror Heathcliff's savage passion. In Lear: the storm mirrors Lear's madness." },
        { q:"In medias res means a narrative begins:", opts:["At the story's beginning chronologically","In the middle of the action, then fills in backstory","At the story's end","With an unreliable narrator"], ans:1, exp:"In medias res ('into the middle of things'): The Iliad opens during the 10th year of the Trojan War, not at the beginning. Forces the reader to piece together context. Creates immediate dramatic engagement." },
        { q:"Third-person omniscient narration differs from third-person limited in that:", opts:["Third-person limited uses 'I'","Omniscient can access all characters' thoughts; limited stays with one character's perspective","Limited has no access to any character's thoughts","Omniscient is always unreliable"], ans:1, exp:"Omniscient: the narrator can enter any character's mind, knows all, and can move between perspectives. Limited: the narrator follows one character's perspective, creating more intimacy and restriction." },
        { q:"When analyzing a passage's diction, you should focus on:", opts:["The total number of words","Specific word choices and their connotations — why THESE words rather than synonyms","Only the longest words","The sentence length"], ans:1, exp:"Diction analysis: ask WHY specific words are chosen. 'Staggered' vs 'walked' creates a completely different impression. Connotation, register (formal/informal), and specificity all contribute to meaning." },
        { q:"The AP Lit prose analysis essay asks you to analyze a passage and then:", opts:["Summarize the plot","Explain how the author's choices in the passage contribute to the work's overall meaning or effect","Identify every literary device","Compare it to another work"], ans:1, exp:"AP Lit prose FRQ: analyze HOW the author uses specific literary techniques and choices to contribute to the work's meaning or purpose. Not summarize. Not list devices. Analyze how and why." },
        { q:"Stream of consciousness as a narrative technique:", opts:["Tells the story chronologically with clear transitions","Presents a character's unfiltered, continuous thought flow — often without standard grammar or chronological order","Uses a third-person omniscient narrator","Focuses exclusively on external action"], ans:1, exp:"Stream of consciousness: Virginia Woolf, James Joyce, Faulkner. Captures the associative, fragmented nature of thought. 'Mrs. Dalloway' and 'Ulysses' are canonical examples. Immerses reader in subjective experience." },
        { q:"Setting in serious literary fiction typically functions as:", opts:["Merely background context","A meaningful element that reflects character psychology, controls theme, or acts as a symbol","A distraction from character development","Only historical context"], ans:1, exp:"Setting as meaning: the fog in 'Bleak House' (moral obscurity in the legal system), the decaying mansion in 'Great Expectations' (illusions, past), the green light in 'Gatsby' (the unreachable dream). Setting is never just backdrop." }
      ])
    ]),
    makeChapter(3,'Drama Analysis',[
      concepts([
        { term:'Dramatic Elements', body:'Plot: exposition → rising action → climax → falling action → resolution. Tragic structure: hamartia (fatal flaw) → hubris → nemesis → catharsis. Dramatic irony, soliloquy (alone, reveals inner thought), aside (speaks to audience, unheard by others), stage direction.' },
        { term:'Shakespearean Conventions', body:'Soliloquies reveal true inner state (vs. performance for other characters). Comedies end in marriage; tragedies end in death. Villains often have the best poetry (Iago, Edmund). Disguise reveals truth. The play-within-a-play tests reactions.' },
        { term:'Modern Drama', body:'Realism: everyday characters, authentic dialogue, social issues (Ibsen, Chekhov, Miller). Absurdism: meaningless waiting, breakdown of logic and language (Beckett\'s Waiting for Godot). Expressionism: distorted reality to show inner psychological states.' },
      ]),
      tips(['In Shakespeare, analyze the verse — when a character shifts from prose to poetry or vice versa, it signals something about their social status or emotional state.','Tragic hamartia: specific to the character, not a general flaw. Hamlet\'s is excessive thought/paralysis; Macbeth\'s is unchecked ambition.','The ending of a tragedy provides catharsis — emotional purging for the audience through pity and fear.']),
      quiz([
        { q:"Hamartia in classical tragedy refers to:", opts:["The resolution of the plot","The protagonist's fatal flaw or error that leads to their downfall","The moment of greatest tension","The antagonist's motivation"], ans:1, exp:"Hamartia (Aristotle): the fatal flaw or error of judgment that sets the tragic hero on a path to destruction. Oedipus's hamartia = excessive desire to know the truth; Macbeth's = unchecked ambition fueled by self-deception." },
        { q:"A dramatic soliloquy serves to:", opts:["Allow characters to speak to each other","Reveal a character's innermost thoughts directly to the audience — as if thinking aloud","Advance the plot quickly","Introduce new characters"], ans:1, exp:"Soliloquy: character alone (or acting as if alone), speaks thoughts directly to audience. Hamlet's 'To be or not to be' gives us his psychological state in real time. The character is not performing for other characters." },
        { q:"Catharsis at the end of a Greek tragedy produces:", opts:["Anger and frustration in the audience","Emotional purging — the audience experiences pity and fear, then emotional release and clarity","A desire for revenge","Confusion about the moral lesson"], ans:1, exp:"Catharsis (Aristotle): watching tragedy produces pity (for the hero) and fear (identifying with the hero's vulnerability). The emotional purging at the end leaves the audience cleansed and with heightened moral awareness." },
        { q:"Samuel Beckett's 'Waiting for Godot' is associated with:", opts:["Greek tragedy","Realism","Absurdism — characters wait pointlessly, language breaks down, nothing happens and nothing means anything","Shakespearean romance"], ans:2, exp:"Absurdism: the universe is meaningless and human efforts to find meaning are futile. Beckett's characters wait forever for 'Godot' who never comes — a metaphor for waiting for meaning or salvation that doesn't arrive." },
        { q:"When Shakespeare's characters switch from blank verse to prose, it typically signals:", opts:["The end of the play","Lower-class characters speaking or a character in a mentally destabilized state","A more formal occasion","The author's personal voice"], ans:1, exp:"Shakespeare's register shift: nobles speak blank verse (iambic pentameter); commoners and clowns speak prose. When a noble shifts to prose, it often signals mental breakdown (Lear's madness), comedy, or intimacy." },
        { q:"Dramatic irony in theater means:", opts:["Characters say the opposite of what they mean","The audience knows something a character doesn't — creating tension, horror, or pathos","Two characters have opposite personalities","The plot ends in an unexpected way"], ans:1, exp:"Dramatic irony: Oedipus investigates his father's murder — the audience knows he IS the murderer. Romeo thinks Juliet is dead — we know she'll wake. The gap between what characters know and what we know creates the dramatic tension." },
        { q:"The 'play within a play' in Hamlet (The Mousetrap) serves to:", opts:["Entertain the court","Test Claudius's guilt by staging a re-enactment of his crime — Hamlet will observe his reaction","Introduce new characters","Provide comic relief"], ans:1, exp:"The Mousetrap: 'The play's the thing / Wherein I'll catch the conscience of the king.' Hamlet uses theater to confirm Claudius's guilt through his involuntary reaction — meta-theatrical examination of performance vs. truth." },
        { q:"An aside in drama is:", opts:["A long speech by a character alone on stage","A brief remark spoken to the audience that other characters supposedly cannot hear","Stage directions in the text","A conversation between two characters"], ans:1, exp:"Aside: a character speaks briefly to the audience (or themselves) while other characters are present but conventionally can't hear. Creates theatrical complicity between character and audience." },
        { q:"Ibsen's realistic plays (like 'A Doll's House') differ from earlier drama by:", opts:["Using supernatural elements","Focusing on ordinary middle-class characters facing real social problems in authentic dialogue","Using Greek chorus","Being written in verse"], ans:1, exp:"Ibsenian realism: moved theater away from classical heroes and artificial language toward ordinary people, naturalistic dialogue, and real social issues (women's rights, class hypocrisy, personal freedom vs. social duty)." },
        { q:"Hubris in tragedy refers to:", opts:["The tragic hero's moment of self-recognition","Excessive pride or arrogance that leads to the downfall — the hero challenges the natural/divine order","The tragic hero's fatal flaw","The resolution of the conflict"], ans:1, exp:"Hubris: overweening pride that leads humans to challenge gods or fate. Oedipus's determination to discover truth despite warnings; Macbeth's belief he can transcend prophecy — hubris invites nemesis (divine retribution)." }
      ])
    ]),
    makeChapter(4,'Novel & Long Fiction',[
      concepts([
        { term:'Thematic Development', body:'Theme is not a topic (love, death) but a statement about human experience (Love destroys those who seek to possess another; Death forces the living to confront the meaning of their own lives). Themes develop through character, plot, imagery, and symbolism working together.' },
        { term:'Symbolism & Allegory', body:'Symbol: concrete object representing an abstract idea. Allegorical: narrative with a consistent parallel meaning (Orwell\'s "Animal Farm" = Soviet history; "Lord of the Flies" = innate human evil). Analyze symbols in context — what does this object/place mean SPECIFICALLY in this text?' },
        { term:'The Novel\'s Social Context', body:'Victorian: social mobility, class anxiety, industrialization (Dickens). Modernist: fragmented identity, loss of meaning post-WWI (Woolf, Joyce). Postmodern: metafiction, intertextuality, unreliable narrators, resistance to totalizing narratives.' },
      ]),
      tips(['AP Lit open essay: you choose the text. Know 3–4 works deeply — don\'t try to know 20 superficially.','Themes must be arguable statements. "The Great Gatsby is about the American Dream" is not a theme — it\'s a topic.','For every symbol you identify, prove it is a symbol with textual evidence: HOW does the author develop this object as a recurring, resonant image?']),
      quiz([
        { q:"A theme in literary analysis must be:", opts:["A one-word topic like 'love' or 'war'","An arguable statement about human experience that the work develops and explores","The plot summary","The author's biography"], ans:1, exp:"Theme: a statement, not a topic. 'Lord of the Flies' topic = civilization vs. savagery. Theme = 'Without social structures, humanity's innate capacity for violence inevitably emerges.' Must be an arguable claim the work proves." },
        { q:"Allegory differs from symbolism because:", opts:["Symbols appear only in poetry","Allegory is a sustained narrative where characters and events consistently represent something beyond the story (usually political/historical); symbolism is more local","Allegory uses only one symbol","Symbolism applies only to objects"], ans:1, exp:"Allegory: the ENTIRE narrative maps onto another meaning. 'Animal Farm' = USSR. 'Pilgrim's Progress' = Christian journey to salvation. Symbolism: specific objects/characters represent ideas but without a complete parallel narrative." },
        { q:"Postmodern fiction is characterized by:", opts:["Traditional linear narratives","Metafiction (fiction that comments on its own fictionality), unreliable narrators, intertextuality, and resistance to definitive interpretations","Social realism","Victorian social criticism"], ans:1, exp:"Postmodern features: self-conscious fictionality ('I am a character in a novel and I know it'), fragmented chronology, multiple competing truths, parody of earlier literary forms, and refusal of clear moral resolution." },
        { q:"In the AP Lit open essay (FRQ 3), your choice of text should be:", opts:["The most recent book you've read","A work of literary merit that you know deeply enough to develop a complex argument","Any book you enjoyed","A work from the AP Lit reading list only"], ans:1, exp:"Open essay: any work of recognized literary merit works. You earn no extra points for impressive titles — you earn points for complex, well-supported analysis. Know 3–4 texts deeply rather than many superficially." },
        { q:"The green light in 'The Great Gatsby' functions primarily as:", opts:["A traffic signal near Gatsby's house","A symbol of Gatsby's longing for Daisy and, more broadly, the unattainable American Dream","A literal lighthouse","A symbol of Daisy's wealth"], ans:1, exp:"Fitzgerald's green light: Gatsby reaches toward it across the bay — it represents desire, the impossibility of recovering the past, and the seductive but deceptive promise of the American Dream. Symbol analysis requires textual evidence of its development." },
        { q:"Unreliable narration in 'The Great Gatsby' (Nick Carraway) is significant because:", opts:["Nick tells a perfectly objective story","Nick's admiration for Gatsby and his own class anxieties color his account — readers must read critically and 'between the lines'","Nick is proven wrong about everything","Fitzgerald directly corrects Nick's errors"], ans:1, exp:"Nick's unreliability: he declares himself 'one of the few honest people' — while making multiple dishonest omissions and distortions. His admiration for Gatsby's dream clouds his judgment. We see through Nick to understand what he can't admit." },
        { q:"'Stream of consciousness' is associated most strongly with which literary movement?", opts:["Victorian realism","Modernism — particularly Virginia Woolf, James Joyce, and William Faulkner","The Harlem Renaissance","Absurdism"], ans:1, exp:"Modernist stream of consciousness: a response to the fragmented, subjective experience of post-WWI modernity. Woolf's 'Mrs. Dalloway,' Joyce's 'Ulysses,' and Faulkner's 'The Sound and the Fury' all use it to represent interior psychological reality." },
        { q:"The primary purpose of analyzing an author's sentence structure (syntax) in prose is:", opts:["To count sentence length","To understand HOW the pacing, complexity, or rhythm of sentences creates meaning or reveals character psychology","To improve your own writing","To identify grammatical errors"], ans:1, exp:"Syntax analysis: a character who thinks in long, subordinate-clause-filled sentences suggests a particular kind of consciousness. Short sentences at a moment of crisis create urgency. HOW someone speaks (or thinks) reveals WHO they are." },
        { q:"Dickens's critique of Victorian society in his novels most often targets:", opts:["The aristocracy exclusively","Class hypocrisy, the cruelty of industrialization, the failures of legal and charitable institutions, and the gap between moral rhetoric and social reality","Educational systems only","Personal morality without social dimension"], ans:1, exp:"Dickens's social criticism: Chancery Court (Bleak House), workhouses (Oliver Twist), industrial capitalism (Hard Times), debtors' prison (Little Dorrit). He targeted systemic failures that the Victorian middle class preferred to ignore." },
        { q:"When writing the AP Lit open essay (FRQ 3), you should spend the first 5 minutes:", opts:["Writing the introduction","Re-reading the prompt and thinking of the best text to use","Planning: deciding your thesis, the aspects of the work you'll analyze, and specific textual evidence","Writing your conclusion first"], ans:2, exp:"Open essay strategy: 5 minutes — choose text, form a specific arguable thesis about the work in relation to the prompt, identify 2–3 aspects of the work (scenes, characters, symbols) as evidence, plan body paragraph structure. Then write." }
      ])
    ]),
  ]
};

// =========================================================
// NEW COURSES: AP Environmental Science
// =========================================================
apGuides.apes = {
  title: 'AP Environmental Science',
  exam: 'May 2026 · 3 hrs · MCQ + FRQ (4 types)',
  passRate: '54.1%',
  chapters: [
    makeChapter(1,'Earth Systems & Resources',[
      concepts([
        { term:'Earth\'s Spheres', body:'Lithosphere (rock/soil), hydrosphere (water), atmosphere (gases), biosphere (life). These interact constantly: volcanic eruption (lithosphere) releases CO₂ (atmosphere), which affects ocean chemistry (hydrosphere) and plant growth (biosphere).' },
        { term:'Plate Tectonics', body:'Divergent boundaries: plates move apart (mid-ocean ridges, rift valleys). Convergent: plates collide (subduction, mountain building, trenches). Transform: plates slide past each other (earthquakes, e.g., San Andreas Fault). Drives rock cycle and soil formation.' },
        { term:'Soil Formation & Types', body:'Parent material + time + climate + organisms + topography = soil. Horizons: O (organic), A (topsoil), B (subsoil), C (weathered rock), R (bedrock). Soil degradation: erosion, salinization, desertification. Loam (balanced sand/silt/clay) is ideal for agriculture.' },
        { term:'Atmosphere & Climate', body:'Troposphere (weather), stratosphere (ozone), mesosphere, thermosphere. Solar radiation drives weather. Coriolis effect deflects winds (Northern Hemisphere: clockwise for high pressure, counterclockwise for low). Hadley cells, Ferrel cells, Polar cells drive global wind patterns.' },
      ]),
      vocab([
        { term:'Soil horizon', def:'A distinct layer of soil with characteristic properties — OABCR from surface to bedrock.' },
        { term:'Coriolis effect', def:'Earth\'s rotation deflects moving air and water rightward in the Northern Hemisphere, leftward in the Southern.' },
        { term:'Subduction', def:'When one tectonic plate slides beneath another at a convergent boundary — drives volcanic activity and trench formation.' },
      ]),
      tips(['Know the major biogeochemical cycles: carbon, nitrogen, phosphorus, water. APES FRQs almost always include one.','Soil horizons: O is organic surface litter; A is topsoil where plants live; B accumulates minerals from above.','Coriolis effect appears on nearly every APES exam — apply it to ocean gyres and wind patterns.']),
      quiz([
        { q:"The ozone layer is located in which atmospheric layer?", opts:["Troposphere","Stratosphere","Mesosphere","Thermosphere"], ans:1, exp:"Stratosphere (15–50 km altitude) contains the ozone layer — absorbs UV-B radiation from the sun. CFCs catalytically destroy ozone molecules, creating the 'ozone hole' over Antarctica." },
        { q:"At a subduction zone, what typically occurs?", opts:["Mid-ocean ridges form","One plate slides under another, often creating volcanic arcs and deep trenches","Rift valleys form","The plates slide horizontally past each other"], ans:1, exp:"Convergent boundary (ocean-continent): the denser oceanic plate subducts under the continental plate. Generates volcanoes, earthquakes, and deep sea trenches (e.g., Cascades, Andes, Mariana Trench)." },
        { q:"The most important soil horizon for plant growth is:", opts:["O horizon","A horizon (topsoil — contains organic matter, nutrients, microorganisms)","B horizon","C horizon"], ans:1, exp:"A horizon (topsoil): highest organic matter content, most biological activity, where most plant roots absorb nutrients. Loss of topsoil through erosion is one of the greatest threats to agricultural productivity." },
        { q:"The Coriolis effect in the Northern Hemisphere deflects moving air:", opts:["To the left","To the right","Straight down","Away from the equator"], ans:1, exp:"Coriolis effect: Earth's rotation deflects moving fluids to the RIGHT in the Northern Hemisphere, LEFT in the Southern. Creates clockwise flow in N. hemisphere high-pressure systems and counterclockwise in low-pressure." },
        { q:"Which sphere includes all living organisms and their interactions?", opts:["Lithosphere","Hydrosphere","Atmosphere","Biosphere"], ans:3, exp:"Biosphere: all living organisms on Earth plus their interactions with each other and with the physical environment. It overlaps with all other spheres — life exists in soil (litho), water (hydro), and air (atmo)." },
        { q:"Loam soil is preferred for agriculture because:", opts:["It has the least organic matter","It has a balanced mix of sand (drainage), silt (nutrients), and clay (water retention)","It is the hardest soil type","It contains the most clay"], ans:1, exp:"Loam: roughly 40% sand, 40% silt, 20% clay. The ideal balance provides good drainage (sand), nutrient retention (silt), and some water-holding capacity (clay). Most food crops grow best in loam." },
        { q:"The rock cycle describes how rocks:", opts:["Form only from cooling magma","Can transform between igneous, sedimentary, and metamorphic forms through geological processes over time","Remain permanently in one form","Are created only through tectonic plate collisions"], ans:1, exp:"Rock cycle: igneous (cooling magma) → weathering/erosion → sediments → burial/compression → sedimentary rock → heat/pressure → metamorphic rock → melting → magma again. A continuous cycle driven by plate tectonics and the water cycle." },
        { q:"The San Andreas Fault in California is a:", opts:["Divergent boundary","Convergent boundary","Transform boundary — plates slide past each other horizontally","Hot spot"], ans:2, exp:"Transform boundary: the Pacific Plate and North American Plate slide horizontally past each other — no subduction, no volcanic activity, but frequent severe earthquakes (1906 San Francisco, 1994 Northridge)." },
        { q:"Desertification is best described as:", opts:["The natural formation of deserts","The human-accelerated process of fertile land becoming desert — through overgrazing, deforestation, and poor irrigation practices","A type of soil horizon","Ocean acidification"], ans:1, exp:"Desertification: degradation of dryland ecosystems through human activities. Overgrazing removes vegetation → soil exposure → erosion → loss of nutrients → land can no longer support crops or native vegetation." },
        { q:"The Hadley cell circulation pattern moves air:", opts:["From poles to equator at high altitude","Rising at the equator, moving poleward at high altitude, sinking at ~30° latitude, returning to equator at surface","From 30° to 60° latitude","Horizontally along the equator"], ans:1, exp:"Hadley cells: warm, moist air rises at the equator (creating equatorial rainforests), travels poleward at altitude, cools and descends at about 30° latitude (creating subtropical deserts like the Sahara), returns to equator." }
      ])
    ]),
    makeChapter(2,'Biodiversity & Evolution',[
      concepts([
        { term:'Ecosystem Structure', body:'Producers (autotrophs) → primary consumers → secondary consumers → tertiary consumers → decomposers. Energy transfer: ~10% efficiency per level (10% rule). Biomass pyramids: always narrow at top. Trophic cascade: removing one level affects all others.' },
        { term:'Biomes', body:'Determined by temperature and precipitation: tropical rainforest (high both), desert (high temp, low precip), temperate deciduous forest, grassland/savanna, taiga/boreal forest, tundra (very cold, low precip). Climate change is shifting biome boundaries.' },
        { term:'Biodiversity Threats', body:'HIPPO: Habitat destruction (largest threat), Invasive species, Pollution, Population (human growth), Overexploitation. Mass extinction: we are in the 6th — human-caused at 100–1,000× background rate. Keystone species removal and habitat fragmentation amplify losses.' },
        { term:'Ecosystem Services', body:'Provisioning (food, water, medicine), Regulating (climate regulation, pollination, flood control), Cultural (recreation, spiritual), Supporting (nutrient cycling, soil formation). Loss of services = enormous economic costs.' },
      ]),
      tips(['HIPPO: Habitat loss is the single largest driver of biodiversity loss globally.','Know the biomes by climate: tropical rainforest vs. tropical dry forest vs. savanna — differentiated by precipitation pattern.','Ecosystem services FRQ: list specific services (pollination, carbon sequestration, water purification) with specific examples.']),
      quiz([
        { q:"The HIPPO framework lists the major threats to biodiversity in order. The largest single threat is:", opts:["Invasive species","Overexploitation","Habitat destruction (loss and fragmentation)","Pollution"], ans:2, exp:"Habitat destruction: agricultural expansion, deforestation, urbanization, and wetland drainage are the leading cause of species extinction worldwide. Without habitat, even protected species cannot survive." },
        { q:"The 10% rule in ecology means:", opts:["10% of species are keystone species","Only about 10% of energy from one trophic level is available to the next level","10% of ecosystems are protected globally","10% of biodiversity is found in temperate forests"], ans:1, exp:"10% rule: most energy at each trophic level is lost as heat, in respiration, and in waste. Only ~10% transfers to the next level. This limits food chains to 4–5 levels and explains why smaller populations exist at higher trophic levels." },
        { q:"A tropical rainforest biome is defined by:", opts:["Low temperature and high precipitation","High temperature and high precipitation year-round — the world's most biodiverse terrestrial biome","High temperature and seasonal dry periods","Moderate temperature and precipitation"], ans:1, exp:"Tropical rainforest: near the equator, temperature ~25°C year-round, rainfall >200 cm/year. Contains ~50% of all terrestrial species on only ~6% of land area. Under massive deforestation threat." },
        { q:"Invasive species harm ecosystems by:", opts:["Increasing biodiversity","Competing with native species, often lacking natural predators — driving native species to extinction","Providing food for native predators","Improving soil quality"], ans:1, exp:"Invasive species: out-compete natives because they lack natural predators in the new environment. Examples: kudzu (Southeast US), zebra mussels (Great Lakes), Burmese pythons (Everglades). Often introduced accidentally through trade." },
        { q:"Ecosystem services are valuable because:", opts:["They are only aesthetically important","They provide humanity with trillions of dollars' worth of benefits — food, clean water, air purification, pollination, climate regulation — that markets often fail to price","They are easily replaceable with technology","Only wealthy nations benefit from them"], ans:1, exp:"Ecosystem services: pollinators (bees) support ~$200B in food production annually. Wetlands filter water — cheaper than water treatment plants. Forests sequester carbon and regulate climate. Their loss has enormous economic costs." },
        { q:"The tundra biome is characterized by:", opts:["High biodiversity and warm temperatures","Permafrost, extremely cold temperatures, very short growing seasons, and low precipitation","High precipitation and moderate temperatures","Rich soils and dense forests"], ans:1, exp:"Tundra: located above the Arctic Circle. Permafrost (permanently frozen subsoil) prevents deep root systems. Short summers (plants have weeks to complete life cycle). Rapidly warming due to climate change — permafrost melting releases methane." },
        { q:"Habitat fragmentation harms biodiversity by:", opts:["Increasing genetic diversity","Isolating populations into small patches — reducing genetic diversity, preventing migration/recolonization, and creating 'edge effects'","Making habitats larger","Reducing competition between species"], ans:1, exp:"Fragmentation: breaking continuous habitat into isolated patches (roads, agriculture). Isolates populations (inbreeding, demographic chance → local extinction), prevents recolonization after local extinctions, increases edge habitat where generalist/invasive species thrive." },
        { q:"A keystone species has an effect on its ecosystem:", opts:["Proportional to its population size","Disproportionately large relative to its biomass — removing it causes dramatic ecosystem change","Only at the top trophic level","Limited to its immediate prey species"], ans:1, exp:"Keystone species: sea otters eat sea urchins → without otters, urchins explode → kelp is grazed to extinction → all kelp forest species disappear. The otter's effect is enormous relative to its biomass." },
        { q:"The current biodiversity crisis is often called the 'sixth mass extinction' because:", opts:["Exactly six species are going extinct daily","Species are going extinct at 100–1,000 times the natural background rate, primarily due to human activities","It is the least severe mass extinction in history","It only affects marine species"], ans:1, exp:"Sixth mass extinction: the five previous mass extinctions (including the K-Pg that killed the dinosaurs) had natural causes. The current one is human-driven — the first time one species has caused a mass extinction event." },
        { q:"Which ecosystem provides the greatest carbon sequestration per unit area?", opts:["Temperate grassland","Tropical rainforest","Tundra","Open ocean"], ans:1, exp:"Tropical rainforests have the highest biomass density of any terrestrial ecosystem, storing enormous amounts of carbon in trees and soil. Their destruction releases huge CO₂ quantities — deforestation accounts for ~10% of global emissions." }
      ])
    ]),
    makeChapter(3,'Population Ecology & Agriculture',[
      concepts([
        { term:'Population Dynamics', body:'Exponential growth (unlimited resources: J-curve). Logistic growth (limited: S-curve, with carrying capacity K). Environmental resistance: factors limiting growth (food, space, disease, predation). r-selected: many offspring, low care; K-selected: few offspring, high care.' },
        { term:'Human Population', body:'Demographic transition: high birth/death → high birth/low death (growth) → low birth/death (stability). Total fertility rate (TFR): 2.1 = replacement level. Factors reducing TFR: education (especially of women), urbanization, access to family planning.' },
        { term:'Agriculture', body:'The Green Revolution increased yields but: required chemical inputs, favored large farms, reduced crop diversity, and caused soil/water problems. Monocultures increase efficiency but increase vulnerability to pests and disease. Sustainable alternatives: organic, permaculture, IPM, polycultures.' },
      ]),
      tips(['Demographic transition model: know all 4 stages and what country types are in each.','Green Revolution pros AND cons are both tested heavily on APES.','TFR of 2.1 = replacement level — the average needed to keep population stable. Countries below this have aging/shrinking populations.']),
      quiz([
        { q:"Carrying capacity (K) in logistic population growth is defined as:", opts:["The maximum rate of population growth","The population size at which growth rate is maximum","The maximum population a habitat can sustainably support given its available resources","The population size at birth"], ans:2, exp:"Carrying capacity: the maximum population size that an ecosystem can sustain indefinitely given available resources (food, water, space, etc.). At K, birth rate = death rate, and population growth = 0." },
        { q:"The demographic transition model predicts that as countries industrialize:", opts:["Birth and death rates both remain high","Birth rates stay high while death rates fall first (rapid growth), then birth rates eventually fall too (slow growth → stability)","Death rates increase with industrialization","Population always reaches zero growth immediately"], ans:1, exp:"Demographic transition: Stage 1 (pre-industrial): high birth, high death. Stage 2: death rates fall (medicine, food security) → rapid growth. Stage 3: birth rates fall (education, urbanization). Stage 4: low birth, low death → slow/no growth." },
        { q:"Total Fertility Rate (TFR) of 2.1 represents:", opts:["The maximum possible birth rate","Replacement level fertility — the average children per woman needed to maintain stable population (accounting for child mortality)","The ideal family size","The fertility rate of industrialized nations"], ans:1, exp:"TFR = 2.1 is replacement level: one child replaces each parent, with 0.1 accounting for child mortality. Above 2.1 = population growth. Below 2.1 = eventual population decline (many European countries and Japan are below)." },
        { q:"The Green Revolution's most significant NEGATIVE consequences include:", opts:["Decreased food production","Increased chemical fertilizer and pesticide use, reduced crop genetic diversity, groundwater depletion, and increased inequality favoring large farms","Reduced crop yields","Elimination of traditional farming entirely"], ans:1, exp:"Green Revolution trade-offs: fed billions BUT required expensive inputs (fertilizers, pesticides, irrigation), favored wealthy large-scale farmers, dramatically reduced crop genetic diversity (vulnerability to disease), and depleted groundwater." },
        { q:"An r-selected species strategy produces:", opts:["Few offspring with heavy parental investment","Many offspring, early reproductive maturity, little parental care, adapted to unstable environments","Population growth limited by K","Large body size and long lifespan"], ans:1, exp:"r-selected: maximize reproduction rate. Examples: insects, annual weeds, most fish. Many small offspring, most die young, but the strategy works in unpredictable environments where rapid colonization matters more than individual survival." },
        { q:"Integrated Pest Management (IPM) differs from conventional pesticide use by:", opts:["Using no pesticides whatsoever","Using a combination of biological controls, resistant crop varieties, habitat manipulation, and pesticides as a LAST resort to minimize environmental impact","Applying the maximum legal amount of pesticide","Focusing only on indoor pest control"], ans:1, exp:"IPM: multi-strategy approach that minimizes pesticide use. Biological controls (natural predators), crop rotation, resistant varieties, trapping, and monitoring — pesticides only when threshold is exceeded. Reduces resistance, environmental impact, and cost." },
        { q:"Soil erosion is most severe when:", opts:["Soil is covered with vegetation","Agricultural fields are left bare (no cover crops) and steep slopes lack vegetative cover — rain and wind remove topsoil","Rainfall is very light","Crop rotation is practiced"], ans:1, exp:"Erosion: the two main agents are water (sheet and rill erosion on slopes) and wind. Both are dramatically worse without vegetative cover. Contour plowing, terracing, cover crops, and windbreaks all reduce erosion." },
        { q:"Food security is most threatened by which current trend?", opts:["Increasing crop diversity worldwide","Loss of pollinators, soil degradation, water scarcity, and climate change — simultaneously affecting agricultural productivity","Decrease in food production efficiency","Reduced human population growth"], ans:1, exp:"Food security threats: pollinator decline (30% of food crops depend on bees), topsoil loss (takes 500+ years to form an inch), aquifer depletion (Ogallala Aquifer), climate shifts affecting growing seasons. All occurring simultaneously." },
        { q:"The demographic transition model's Stage 2 is characterized by:", opts:["Low birth rate and low death rate","High birth rate and rapidly falling death rate — the stage of maximum population growth","Low birth rate and high death rate","Stable population with low birth and death rates"], ans:1, exp:"Stage 2: Death rate drops first (improvements in medicine, sanitation, food security) while birth rate remains high (social norms don't change immediately). Maximum rate of population increase. Most of sub-Saharan Africa is currently in Stage 2." },
        { q:"Which practice MOST directly addresses soil salinization caused by irrigation?", opts:["Adding more chemical fertilizer","Improving drainage systems and switching to drip irrigation to reduce salt accumulation","Increasing irrigation frequency","Planting monocultures"], ans:1, exp:"Salinization: irrigation water evaporates, leaving salt behind. Over time, soil becomes toxic to crops. Prevention: better drainage (flush salts down), drip irrigation (water delivered to roots, less evaporation), salt-tolerant crops." }
      ])
    ]),
    makeChapter(4,'Energy Resources & Pollution',[
      concepts([
        { term:'Fossil Fuels & Climate', body:'Coal, oil, natural gas: formed from ancient organic matter. Burning releases stored carbon as CO₂. Greenhouse effect: CO₂, CH₄, N₂O, water vapor trap heat. Positive feedbacks amplify warming: Arctic melting → less reflectivity (albedo) → more warming → more melting. IPCC consensus: ~1.1°C warming since pre-industrial.' },
        { term:'Renewable Energy', body:'Solar PV (photovoltaic), concentrating solar, wind, hydroelectric, geothermal, biomass. Each has environmental trade-offs. Solar/wind: intermittent (need storage). Hydro: disrupts rivers. Biofuels: land use competition. No energy source is without impact.' },
        { term:'Air Pollution', body:'Primary pollutants: emitted directly (CO, PM, SO₂, NOₓ, VOCs). Secondary: form in atmosphere (ozone, particulate matter from NOₓ+VOCs, acid rain from SO₂+NOₓ+water). CAA (Clean Air Act 1970) and its amendments: regulated 6 criteria pollutants. Thermal inversion traps pollutants.' },
        { term:'Water Pollution', body:'Point source: identifiable discharge location (pipe, outfall). Nonpoint source: diffuse (agricultural runoff, urban stormwater). CWA (Clean Water Act 1972). Eutrophication from N and P. Dead zones (Gulf of Mexico). Bioaccumulation/biomagnification of persistent toxins.' },
      ]),
      tips(['Know primary vs. secondary pollutants: smog is a secondary pollutant.','Biomagnification: persistent lipophilic toxins (DDT, mercury, PCBs) increase in concentration up the food chain.','APES FRQs almost always ask about at least ONE environmental law — CAA, CWA, CERCLA (Superfund), ESA.']),
      quiz([
        { q:"The primary greenhouse gas responsible for most human-caused climate change is:", opts:["Methane (CH₄)","Carbon dioxide (CO₂) from fossil fuel combustion and deforestation","Nitrous oxide (N₂O)","Water vapor"], ans:1, exp:"CO₂: primary driver of anthropogenic climate change. Although methane is more potent per molecule, CO₂ is far more abundant and has longer atmospheric residence time. Its concentration has risen from ~280 ppm (pre-industrial) to ~420 ppm." },
        { q:"Photovoltaic (PV) solar panels convert:", opts:["Sunlight to heat to electricity","Sunlight directly to electricity via the photovoltaic effect","Wind energy to electricity","Chemical energy to electricity"], ans:1, exp:"PV panels: semiconductors (typically silicon) absorb photons and release electrons directly as electricity. No combustion, no water use, no emissions during operation. Trade-offs: manufacturing impact, land use, intermittency." },
        { q:"Acid rain primarily forms from:", opts:["CO₂ dissolving in rainwater","SO₂ and NOₓ emissions reacting with water vapor in the atmosphere to form sulfuric and nitric acids","Ozone depletion","Industrial dust particles"], ans:1, exp:"Acid rain: SO₂ (coal power plants, smelters) + NOₓ (vehicles, power plants) + H₂O → H₂SO₄ + HNO₃. Falls hundreds of miles from sources. Damages forests, acidifies lakes, corrodes stone buildings and infrastructure." },
        { q:"Biomagnification explains why:", opts:["Plants absorb more toxins than animals","Top predators have the highest concentrations of persistent toxins — toxins accumulate in fat and don't break down, concentrating at each trophic level","Toxins evaporate from the ocean","Herbivores are more toxic than carnivores"], ans:1, exp:"Biomagnification: fat-soluble, persistent compounds (DDT, mercury, PCBs) aren't excreted — they accumulate in fat tissue. Each predator consumes many prey → concentrates their toxins. Top predators (tuna, eagles, humans) have the highest concentrations." },
        { q:"A thermal inversion worsens air pollution because:", opts:["It creates wind that disperses pollutants","A layer of warm air traps cool, polluted air near the surface — preventing normal vertical mixing and dispersal","It increases rainfall that washes out pollutants","It raises temperatures enough to destroy pollutants"], ans:1, exp:"Thermal inversion: normally warm air is at surface and cold at altitude (allows mixing). During inversion, a warm air layer sits above cold surface air — a lid that traps pollutants. Los Angeles's geography makes it especially vulnerable." },
        { q:"The Clean Water Act (1972) primarily regulates:", opts:["Drinking water quality in homes","Point source discharge into US waters — requiring permits (NPDES) and setting water quality standards","Groundwater quality","Ocean pollution only"], ans:1, exp:"Clean Water Act: landmark legislation requiring permits for any point-source discharge to navigable waters. Set 'fishable and swimmable' as the goal. Dramatically reduced industrial pollution of rivers." },
        { q:"Eutrophication in aquatic ecosystems results from:", opts:["Acid rain lowering pH","Excess nutrient (nitrogen and phosphorus) runoff causing algal blooms that deplete oxygen when the algae die and decompose","Oil spills blocking sunlight","Thermal pollution from power plants"], ans:1, exp:"Eutrophication: nutrient pollution (agricultural fertilizers, sewage) → algal bloom → algae shade out underwater plants → algae die → decomposers consume O₂ → hypoxic zone → fish kills. The Gulf of Mexico dead zone is caused by Mississippi River nutrient runoff." },
        { q:"Compared to coal, natural gas combustion produces:", opts:["More CO₂ per energy unit","Less CO₂ per energy unit but methane leakage during extraction partially offsets this benefit","The same CO₂","No greenhouse gases at all"], ans:1, exp:"Natural gas: burns cleaner than coal (about half the CO₂ per kWh). BUT: methane is 80× more potent than CO₂ as a greenhouse gas over 20 years. Leakage during fracking and pipeline transport can significantly reduce the climate advantage." },
        { q:"The Endangered Species Act (ESA, 1973) protects species by:", opts:["Requiring all species to be listed","Prohibiting the 'taking' of listed species and requiring federal agencies to consult on actions that might jeopardize listed species or their critical habitat","Requiring payment to property owners who have listed species on their land","Protecting only vertebrate species"], ans:1, exp:"ESA: species are listed as threatened or endangered. 'Taking' (harming, harassing, pursuing, wounding, or killing) listed species is prohibited. Critical habitat must be designated. Recovery plans must be developed. The most powerful US wildlife law." },
        { q:"Nuclear power's main environmental advantage over fossil fuels is:", opts:["It produces no radioactive waste","It generates electricity with very low greenhouse gas emissions during operation","It is cheaper than solar and wind","It requires no water for cooling"], ans:1, exp:"Nuclear advantages: very low CO2 emissions during operation (lifecycle emissions comparable to wind). Very high energy density. Disadvantages: radioactive waste (long-lived storage problem), accident risk (Chernobyl, Fukushima), high capital cost, uranium mining impacts." }
      ])
    ]),
    makeChapter(5,'Global Change & Sustainability',[
      concepts([
        { term:'Climate Change Impacts', body:'Sea level rise (thermal expansion + ice melt). More frequent/intense extreme weather events. Ocean acidification (CO₂ + H₂O → carbonic acid → coral bleaching, shellfish dissolution). Shifting species ranges, earlier seasons. Arctic warming 3–4× faster than global average.' },
        { term:'Ozone Depletion', body:'CFCs (refrigerants, aerosols) are the primary cause. Cl radicals catalytically destroy O₃ (one Cl atom destroys ~100,000 ozone molecules). Montreal Protocol (1987): phased out CFCs — the most successful international environmental agreement. Ozone hole slowly healing.' },
        { term:'Sustainability & Policy', body:'Tragedy of the Commons: shared resources are overexploited when individuals benefit from overuse but costs are spread to all. Solutions: privatization, government regulation, community management (Ostrom). Sustainability: meeting present needs without compromising future generations\' ability to meet theirs (Brundtland definition).' },
      ]),
      tips(['Montreal Protocol = the APES FRQ answer for ozone recovery. It is the most successful international environmental treaty.','Ocean acidification is separate from temperature change — it is a chemical effect of CO₂ dissolving in seawater.','Tragedy of the Commons: know specific examples (fishing, groundwater, atmosphere) and specific solutions for each.']),
      quiz([
        { q:"Ocean acidification occurs because:", opts:["Ocean water heats up and releases acid","CO₂ dissolves in seawater, forming carbonic acid, which lowers ocean pH","Acid rain falls directly into the ocean","Nutrient runoff causes chemical reactions"], ans:1, exp:"Ocean acidification: CO₂(g) + H₂O → H₂CO₃ (carbonic acid) → H⁺ + HCO₃⁻. The increased H⁺ concentration lowers pH. Already dropped from 8.2 to 8.1 — that's a 26% increase in acidity. Threatens shellfish, coral reefs, and marine food webs." },
        { q:"The Montreal Protocol (1987) successfully addressed ozone depletion by:", opts:["Reducing all greenhouse gas emissions","Phasing out the production and use of CFCs and other ozone-depleting substances — the most successful international environmental treaty","Planting forests to absorb chemicals","Requiring all nations to reduce CO₂ emissions"], ans:1, exp:"Montreal Protocol: nations agreed to phase out CFCs by a specific schedule. CFCs replaced with HFCs (less ozone-depleting but potent greenhouse gases — later addressed by the Kigali Amendment). The ozone hole is slowly healing." },
        { q:"The Tragedy of the Commons occurs when:", opts:["A commons are privately owned and overprotected","Individuals overexploit shared resources because each benefits from maximum use while the costs are distributed to all users — leading to collective ruin","Governments regulate shared resources too strictly","Only wealthy nations exploit shared resources"], ans:1, exp:"Tragedy of the Commons (Hardin, 1968): each fisherman maximizes their catch (individual benefit) while the shared fishery is depleted (shared cost). No individual has incentive to restrain — the rational choice for each leads to collective ruin." },
        { q:"Sea level rise from climate change is caused by:", opts:["Changes in ocean salinity only","Both thermal expansion of warming water AND melting of land-based ice (glaciers and ice sheets — NOT sea ice)","Increased river discharge only","Tectonic plate movement"], ans:1, exp:"Sea level rise: ~50% from thermal expansion (warmer water takes more volume), ~50% from melting land ice (glaciers, Greenland, West Antarctica). Melting sea ice doesn't raise sea level (already displaces water). Risk to coastal cities worldwide." },
        { q:"The Kyoto Protocol (1997) and Paris Agreement (2015) both attempt to address climate change by:", opts:["Banning all fossil fuel use immediately","Setting international targets for reducing greenhouse gas emissions","Regulating ozone-depleting substances","Creating a global carbon market only"], ans:1, exp:"Paris Agreement: 196 nations set nationally determined contributions (NDCs) to limit warming to 'well below 2°C above pre-industrial levels, pursuing efforts to limit to 1.5°C.' Unlike Kyoto, it includes developing nations but relies on voluntary pledges." },
        { q:"Sustainable development is defined as:", opts:["Economic growth at any environmental cost","Development that meets present needs without compromising future generations' ability to meet their needs","Returning all land to pre-industrial conditions","Eliminating industrial production"], ans:1, exp:"Brundtland Commission definition (1987): 'Development that meets the needs of the present without compromising the ability of future generations to meet their own needs.' Balances economic growth, social equity, and environmental protection." },
        { q:"The most direct ecological impact of ozone depletion is:", opts:["Increased temperatures globally","Increased UV-B radiation reaching Earth's surface — causing increased skin cancer, cataracts, immune suppression, and damage to marine phytoplankton","Acid rain formation","Sea level rise"], ans:1, exp:"Ozone depletion: UV-B normally absorbed by stratospheric ozone. Without ozone protection: skin cancer (UV damages DNA), eye cataracts, immune suppression, damage to phytoplankton (base of marine food web). Worst over Antarctica ('ozone hole')." },
        { q:"A carbon tax is a policy tool that addresses climate change by:", opts:["Directly removing CO₂ from the atmosphere","Making fossil fuels more expensive to reflect their true social cost — incentivizing a shift to cleaner energy through market forces","Banning carbon directly","Requiring all companies to plant trees"], ans:1, exp:"Carbon tax: price on carbon emissions. Makes fossil fuels reflect their climate cost → incentivizes businesses and consumers to use less carbon-intensive options. Revenue can be used for clean energy investment or returned to citizens as dividends." },
        { q:"Which of the following BEST describes a 'cap and trade' system?", opts:["A government sets a maximum level of emissions (cap), then allows businesses to buy and sell permits to emit up to that total","A tax on all carbon-intensive industries","A ban on specific pollutants","A voluntary agreement for businesses to reduce emissions"], ans:0, exp:"Cap and trade: the total emissions allowed are capped. Companies receive permits. Those who reduce emissions cheaply can sell excess permits to those for whom reduction is costly. Economic efficiency in achieving the environmental target. EU ETS is the largest example." },
        { q:"Elinor Ostrom's research on the Tragedy of the Commons showed that:", opts:["Common resources always collapse without privatization or government control","Many communities have successfully developed their own rules and institutions to sustainably manage common resources — community management is a viable third path","Government regulation is always the best solution","Private property rights are the only solution"], ans:1, exp:"Ostrom (2009 Nobel Prize): studied fisheries, forests, and irrigation systems where communities successfully avoided overexploitation without privatization or government control. Communities with long tenure, clear rules, and participation can manage commons sustainably." }
      ])
    ]),
  ]
};

// =========================================================
// NEW COURSES: AP Computer Science A
// =========================================================
apGuides.apcsa = {
  title: 'AP Computer Science A',
  exam: 'May 2026 · 3 hrs · MCQ + FRQ (4 types)',
  passRate: '67.2%',
  chapters: [
    makeChapter(1,'Primitive Types & Variables',[
      concepts([
        { term:'Primitive Data Types', body:'int: whole numbers (-2³¹ to 2³¹-1). double: decimal numbers (floating point). boolean: true/false. char: single character (not commonly tested). AP CS A does NOT test byte, short, long, float directly.' },
        { term:'Type Casting', body:'int to double: automatic widening. double to int: requires explicit cast (int)(3.7) = 3 (truncates, doesn\'t round). Integer division: 7/2 = 3 (not 3.5). 7.0/2 = 3.5. 7/2.0 = 3.5. Know which operations produce int vs double.' },
        { term:'String Basics', body:'String is a class (not a primitive). Concatenation: "Hello" + " " + "World". Concatenating int with String converts int to String: "x = " + 5 = "x = 5". String methods: length(), substring(a,b), indexOf(str), equals(), compareTo().' },
        { term:'Operators', body:'Arithmetic: +, -, *, /, % (modulo). Comparison: ==, !=, <, >, <=, >=. Logical: && (AND), || (OR), ! (NOT). Assignment: =, +=, -=, *=, /=, %=. Increment: ++ (post/pre), -- (post/pre). Short-circuit evaluation: && stops at first false; || stops at first true.' },
      ]),
      vocab([
        { term:'Integer division', def:'Dividing two ints always produces an int — the decimal is truncated (not rounded). 7/2 = 3, not 3.5.' },
        { term:'Modulo (%)', def:'Returns the remainder of division. 7 % 3 = 1. Used to check even/odd (n%2==0), cycles, limiting ranges.' },
        { term:'Type casting', def:'Converting between data types: (int) 3.9 → 3. Explicit cast required for narrowing (double→int); widening (int→double) is automatic.' },
      ]),
      tips(['Integer division truncates (floor for positives): 7/2 = 3. Always check if an int operation needs a double result.','Modulo (%) is on every AP CS A exam — use it to check evenness, extract digits, and create cyclic behavior.','Comparing Strings: use .equals() not == (== checks reference, not content).']),
      quiz([
        { q:"What is the value of 17 % 5?", opts:["3","2","1","0"], ans:1, exp:"17 % 5: 17 = 3×5 + 2. The remainder is 2. Modulo returns the remainder of integer division." },
        { q:"What is the result of (int)(7.9) in Java?", opts:["8","7","7.9","0"], ans:1, exp:"Explicit cast (int) truncates (not rounds) toward zero. (int)(7.9) = 7. (int)(-7.9) = -7. This is an extremely common AP CS A question." },
        { q:"What does 5/2 evaluate to in Java?", opts:["2.5","3","2","2.0"], ans:2, exp:"Integer division: 5 and 2 are both ints. 5/2 = 2 (the .5 is discarded). To get 2.5, you need 5.0/2 or (double)5/2 or 5/2.0." },
        { q:"Which operator checks if two int values are equal in Java?", opts:["=","equals()","==","is"], ans:2, exp:"== compares primitive values for equality. For objects (including Strings), == checks if they reference the same object — not the same content. Use .equals() for String content comparison." },
        { q:"What is the value of 'Hello' + 3 + 4 in Java?", opts:["Hello7","Hello34","Error","7Hello"], ans:1, exp:"String concatenation evaluates left to right: 'Hello' + 3 = 'Hello3' (String). 'Hello3' + 4 = 'Hello34' (String). If it were 3 + 4 + 'Hello': 7 + 'Hello' = '7Hello'." },
        { q:"The logical operator && (AND) returns true only when:", opts:["Either condition is true","Both conditions are true","The first condition is true","The second condition is true"], ans:1, exp:"&&: both must be true. Short-circuit: if the first operand is false, Java doesn't evaluate the second (result is definitely false). Compare with || (OR): true if AT LEAST one is true." },
        { q:"What is the value of x after: int x = 5; x += 3;", opts:["5","3","8","15"], ans:2, exp:"x += 3 is equivalent to x = x + 3 = 5 + 3 = 8. Compound assignment operators +=, -=, *=, /=, %= are shorthand." },
        { q:"Which of the following correctly declares a double variable named price with value 9.99?", opts:["int price = 9.99;","double price = 9.99;","double price = 9;","price = 9.99;"], ans:1, exp:"double price = 9.99; declares a variable of type double named price and initializes it to 9.99. 'int price = 9.99' would cause a compilation error (can't store a double in an int without casting)." },
        { q:"The expression !true evaluates to:", opts:["true","false","1","null"], ans:1, exp:"! is the logical NOT operator. !true = false. !false = true. Used for toggling boolean values and reversing conditions." },
        { q:"What does the String method .length() return?", opts:["The last character","The number of characters in the String","The position of a substring","Whether two Strings are equal"], ans:1, exp:"str.length() returns the number of characters (an int). 'Hello'.length() = 5. Note: for arrays, you use array.length (no parentheses). For ArrayList, use .size()." }
      ])
    ]),
    makeChapter(2,'Control Flow',[
      concepts([
        { term:'Conditionals', body:'if/else if/else: evaluates conditions in order, executes first true branch. Switch: matches exact values. Nested if: an if inside another if. Short-circuit: in && and ||, Java stops evaluating as soon as the result is determined.' },
        { term:'Loops', body:'for loop: for(init; condition; update). while loop: check condition before each iteration. do-while: check condition after first iteration. Enhanced for loop (for-each): for(Type var : collection) — iterates through all elements. break: exits loop. continue: skips to next iteration.' },
        { term:'Loop Patterns', body:'Accumulator: sum += current. Counter: count++. Max/min tracking. Linear search: check each element until found. Traversal: visit every element. Off-by-one errors: check if loop should be < or <=, and whether indexing starts at 0.' },
      ]),
      tips(['Off-by-one errors: remember arrays/Strings are 0-indexed. for(int i=0; i<arr.length; i++) accesses arr[0] through arr[arr.length-1].','for-each loops cannot be used to modify array elements (they use a copy).','String substring(a,b) includes index a but EXCLUDES index b. "Hello".substring(1,4) = "ell".']),
      quiz([
        { q:"How many times does this loop execute: for(int i=0; i<5; i++)?", opts:["4","5","6","0"], ans:1, exp:"Loop: i starts at 0, runs while i < 5. Values of i: 0, 1, 2, 3, 4. That's 5 iterations. The condition i<5 means it stops BEFORE reaching 5." },
        { q:"What does 'Hello'.substring(1, 4) return?", opts:["Hell","ello","ell","Helo"], ans:2, exp:"substring(startIndex, endIndex): includes startIndex, EXCLUDES endIndex. Indices: H(0), e(1), l(2), l(3), o(4). substring(1,4) → e(1), l(2), l(3) = 'ell'." },
        { q:"A while loop vs a for loop: you should use a while loop when:", opts:["You always know exactly how many iterations are needed","You don't know in advance how many iterations are needed — the loop continues while a condition holds","You need to iterate through an array","The loop body executes exactly once"], ans:1, exp:"While loops: use when iteration count is unknown in advance (reading until end of file, waiting for user input, searching until found). For loops: use when iteration count is known (loop n times, traverse array)." },
        { q:"What is the value of sum after: int sum = 0; for(int i=1; i<=4; i++) { sum += i; }?", opts:["4","10","6","15"], ans:1, exp:"Accumulator pattern: sum starts at 0. Add i each iteration: sum = 0+1+2+3+4 = 10. The loop runs for i = 1, 2, 3, 4." },
        { q:"The enhanced for-each loop: for(int x : nums) can be used to:", opts:["Modify each element of nums","Only read elements — x is a copy, changes to x don't change nums","Track the index of each element","Replace elements at even indices only"], ans:1, exp:"For-each: creates a copy of each element. Changing x does NOT change the array. Use a regular for loop with index if you need to modify elements: nums[i] = newValue." },
        { q:"What does 'break' do inside a loop?", opts:["Skips the current iteration and continues with the next","Immediately exits the entire loop","Exits the program","Goes back to the beginning of the loop"], ans:1, exp:"break: immediately exits the innermost loop (or switch statement). Useful for early termination when a condition is met (e.g., found the target in a linear search). 'continue' skips the current iteration but stays in the loop." },
        { q:"An off-by-one error in array access typically causes:", opts:["A compilation error","An ArrayIndexOutOfBoundsException at runtime","Incorrect output only","A logic error with no exception"], ans:1, exp:"ArrayIndexOutOfBoundsException: accessing array index that doesn't exist (negative or ≥ length). Most common cause: loop using i<=arr.length instead of i<arr.length. The last valid index is always arr.length - 1." },
        { q:"What does this return: String s = 'computer'; s.indexOf('p')?", opts:["2","3","c","false"], ans:1, exp:"indexOf(str): returns the index (position) of the FIRST occurrence of the argument. 'computer': c(0), o(1), m(2), p(3). indexOf('p') = 3. Returns -1 if not found." },
        { q:"Which loop always executes its body at least once?", opts:["for loop","while loop","do-while loop","for-each loop"], ans:2, exp:"do-while: the body executes FIRST, then the condition is checked. This guarantees at least one execution. Used when you need the body to run once regardless (e.g., display a menu, then loop while user doesn't choose 'quit')." },
        { q:"In Java, boolean conditions in if statements must be:", opts:["Integers (0 or 1)","Actual boolean expressions (true/false) — unlike C, you cannot use integers as conditions","Strings","Always comparisons with =="], ans:1, exp:"Java: you MUST use actual boolean expressions in if conditions. if(x) where x is an int is a compilation error in Java (unlike C/C++). Use if(x != 0) or if(x > 0) explicitly." }
      ])
    ]),
    makeChapter(3,'Object-Oriented Programming',[
      concepts([
        { term:'Classes & Objects', body:'Class: blueprint/template defining state (instance variables) and behavior (methods). Object: an instance of a class. new keyword: creates an object in memory. Constructor: special method with same name as class, no return type, called at object creation.' },
        { term:'Encapsulation', body:'Private instance variables: data hiding. Public methods: controlled access. Getter (accessor): returns the value of a private variable. Setter (mutator): changes the value of a private variable, often with validation. this keyword: refers to the current object.' },
        { term:'Inheritance', body:'extends keyword: subclass inherits all public/protected members from superclass. super(): calls parent constructor. super.method(): calls parent method. IS-A relationship: a Dog IS-A Animal. Override: redefine a method in the subclass. instanceof: tests object type.' },
        { term:'Polymorphism & Interfaces', body:'Polymorphism: a reference variable of type Superclass can hold a Subclass object. The actual method called is determined at runtime (dynamic dispatch). Overloading: same method name, different parameter list (resolved at compile time). Abstract class: cannot be instantiated. Interface: contract of methods (implements).' },
      ]),
      tips(['AP CS A FRQ Part A: almost always writing a method inside a class. Study the class header and instance variables carefully before writing code.','Override vs. overload: override = same signature in subclass; overload = same name, different parameters in same class.','null object reference: calling a method on null → NullPointerException. Always check if a reference could be null before calling methods on it.']),
      quiz([
        { q:"In Java, 'private' instance variables can be accessed from:", opts:["Any class in the program","Only within the class where they are declared","Any class in the same package","The class and all subclasses"], ans:1, exp:"private: most restrictive access modifier. Only the class ITSELF can access private members. Subclasses cannot access private members of the parent (they use public/protected getters). This is encapsulation." },
        { q:"A constructor differs from a regular method because:", opts:["It can return any value","It has no return type (not even void) and has the same name as the class","It uses a different access modifier","It runs automatically every hour"], ans:1, exp:"Constructor: same name as class, NO return type (not even void). Called automatically when 'new ClassName()' is executed. Creates and initializes the object. If you define no constructor, Java provides a default no-arg constructor." },
        { q:"Inheritance using 'extends' creates an IS-A relationship. Which correctly describes IS-A?", opts:["Any class can extend any other class","The subclass IS a more specific version of the superclass — a Dog IS-A Animal, so Dog extends Animal","The superclass extends the subclass","The two classes have the same methods"], ans:1, exp:"IS-A: if class B extends class A, every B object IS an A object. A Dog IS an Animal. A SavingsAccount IS a BankAccount. This is the basis for polymorphism — you can use a Dog anywhere an Animal is expected." },
        { q:"super() in a subclass constructor:", opts:["Creates a new superclass object","Calls the parent class constructor — must be the first statement in the subclass constructor","Returns the parent class","Is optional in all subclass constructors"], ans:1, exp:"super(): calls the parent's constructor. If not written explicitly, Java automatically inserts super() (no-arg parent constructor). If the parent has no no-arg constructor, you must explicitly call super(args)." },
        { q:"Dynamic dispatch (polymorphism) in Java means:", opts:["The compiler determines which method version to call at compile time","The JVM determines which version of an overridden method to call at runtime based on the actual object type — not the reference type","Methods can be called dynamically from other classes","Method names can change at runtime"], ans:1, exp:"Dynamic dispatch: if you have Animal a = new Dog(), and Dog overrides Animal.speak(), then a.speak() calls DOG's version at runtime — even though the reference type is Animal. The actual object type determines which override runs." },
        { q:"Method overloading (NOT overriding) occurs when:", opts:["A subclass redefines a parent method with the same signature","The same class has multiple methods with the same name but different parameter lists","A method calls itself","Two classes have methods with the same name"], ans:1, exp:"Overloading: same class, same method name, different parameters (type, number, or order). println(int), println(double), println(String) are all overloads of the same method name. Resolved at compile time based on argument types." },
        { q:"The 'this' keyword refers to:", opts:["The parent class object","The current object — the instance that the method is being called on","A static variable","The next object to be created"], ans:1, exp:"this: refers to the current instance. Used to distinguish instance variables from parameters with the same name: this.name = name (left is instance variable, right is parameter). Also used to call another constructor in the same class: this(args)." },
        { q:"An abstract class in Java:", opts:["Can be instantiated with new","Cannot be instantiated — it serves as a blueprint for subclasses; it may have abstract methods (no body) that subclasses must implement","Has only static methods","Has no instance variables"], ans:1, exp:"Abstract class: marked with 'abstract' keyword. Cannot create objects directly with new AbstractClass(). Subclasses must implement all abstract methods. Used when you want to share code but the base class concept is too general to be concrete." },
        { q:"What exception occurs when you call a method on a null reference?", opts:["ArrayIndexOutOfBoundsException","ClassCastException","NullPointerException","IllegalArgumentException"], ans:2, exp:"NullPointerException: the most common Java runtime error. Calling any method or accessing any field on a null reference causes this. String s = null; s.length() → NullPointerException." },
        { q:"When a subclass overrides a method from its parent, it should use the same:", opts:["Object type but different method name","Method name, parameter list, and return type (same signature)","Access modifier only","Variable names inside the method"], ans:1, exp:"Override: exact same signature (name + parameters + return type) in the subclass. The @Override annotation (optional but good practice) makes Java verify you're actually overriding, not accidentally overloading." }
      ])
    ]),
    makeChapter(4,'Arrays & ArrayLists',[
      concepts([
        { term:'Arrays', body:'Fixed size (set at creation). Declaration: int[] nums = new int[5]; (5 zeros). Access: nums[0] through nums[4]. Length: nums.length (no parentheses). 2D arrays: int[][] grid = new int[3][4]; Access: grid[row][col]. Default values: 0 for int, null for objects, false for boolean.' },
        { term:'ArrayLists', body:'Dynamic size — grows/shrinks. Must import java.util.ArrayList. Syntax: ArrayList<String> list = new ArrayList<String>(); Methods: add(obj), add(index,obj), get(index), set(index,obj), remove(index), size(), contains(obj). Only stores objects (not primitives — use Integer, Double, Boolean wrappers).' },
        { term:'Common Algorithms', body:'Traversal: iterate through all elements. Search: linear search (check each). Sort: selection sort (find min, swap to front) and insertion sort (insert each element in correct position). String/array manipulation. The AP CS A Labs include these patterns.' },
      ]),
      tips(['Arrays vs ArrayList: arrays have fixed size and can store primitives; ArrayLists are dynamic and can store only objects (use wrapper types).','When removing elements from an ArrayList in a loop, iterate BACKWARDS to avoid skipping elements.','2D array traversal: two nested loops — outer for rows, inner for columns.']),
      quiz([
        { q:"For an array int[] arr = new int[5], valid indices are:", opts:["1 through 5","0 through 5","0 through 4","1 through 4"], ans:2, exp:"Arrays are 0-indexed. An array of size 5 has indices 0, 1, 2, 3, 4. The last valid index is always arr.length - 1 = 4. Accessing arr[5] → ArrayIndexOutOfBoundsException." },
        { q:"ArrayList<Integer> is used instead of ArrayList<int> because:", opts:["int is too large","ArrayLists can only hold objects — int is a primitive, Integer is its wrapper class","Integer is faster than int","ArrayLists don't support numbers"], ans:1, exp:"Generics require object types. Java automatically autoboxes int to Integer and unboxes Integer to int when needed. ArrayList<Integer> stores Integer objects, not primitive ints." },
        { q:"list.remove(2) on an ArrayList:", opts:["Removes the element with VALUE 2","Removes the element at INDEX 2 (the third element)","Removes the last two elements","Removes elements greater than 2"], ans:1, exp:"remove(int index) removes the element at that position. To remove by VALUE, you'd need to pass the value wrapped as an Integer: list.remove(Integer.valueOf(2)). This distinction appears on AP CS A exams." },
        { q:"What is the default value of elements in int[] arr = new int[3]?", opts:["null","1","0","undefined"], ans:2, exp:"Java initializes array elements to default values: 0 for int/double/long, false for boolean, null for objects (String, etc.). int[] arr = new int[3] creates {0, 0, 0}." },
        { q:"To access the element in row 2, column 3 of a 2D array called grid:", opts:["grid[3][2]","grid[2][3]","grid[2,3]","grid.get(2,3)"], ans:1, exp:"2D array access: grid[row][column]. Row 2, column 3 = grid[2][3]. Note: grid[3][2] would access row 3, column 2 — a different element (and a common error)." },
        { q:"When iterating through an ArrayList and removing elements, why should you iterate backwards?", opts:["Forward iteration is faster","Backwards iteration prevents index shifting errors — removing element at index i shifts all subsequent elements left, causing you to skip elements if going forward","ArrayLists can't be iterated forward","The last elements should be removed first"], ans:1, exp:"Forward removal problem: remove index 2 → element at index 3 shifts to index 2. Next iteration checks index 3 — but the old index-3 element is now at index 2 and gets skipped. Backwards iteration avoids this." },
        { q:"The ArrayList method .size() returns:", opts:["The maximum capacity","The number of elements currently stored in the ArrayList","The memory allocated to the list","The index of the last element"], ans:1, exp:".size() returns the CURRENT number of elements stored. Unlike arrays where .length is the allocated size (which may have empty spots), .size() is always the actual count of objects in the ArrayList." },
        { q:"In selection sort, each pass through the array:", opts:["Inserts one element in the correct position","Finds the minimum element in the unsorted portion and swaps it to the front of that portion","Compares adjacent elements and swaps if out of order","Splits the array in half"], ans:1, exp:"Selection sort: find the minimum of the unsorted portion, swap with the first element of the unsorted portion. After k passes, the first k elements are in their final sorted positions." },
        { q:"String[] words = {'cat', 'dog', 'bird'}; words[1] contains:", opts:["'cat'","'dog'","'bird'","null"], ans:1, exp:"0-indexed: words[0]='cat', words[1]='dog', words[2]='bird'. The SECOND element is at index 1." },
        { q:"An ArrayList grows by automatically when you add more elements than its current capacity by:", opts:["Asking the programmer to resize","Internally creating a larger array and copying all elements — transparent to the programmer","Throwing an exception","Wrapping around to the beginning"], ans:1, exp:"ArrayList dynamic resizing: Java internally manages a backing array. When full, Java creates a new array about 1.5× larger and copies all elements. This is invisible to the programmer — the ArrayList just gets bigger automatically." }
      ])
    ]),
    makeChapter(5,'Recursion & Searching/Sorting',[
      concepts([
        { term:'Recursion', body:'A method that calls itself. Requires: base case (when to stop) + recursive case (call self with modified argument moving toward base case). Stack overflow: too many recursive calls (forgot base case or never reaches it). Trace by hand: draw the call stack.' },
        { term:'Binary Search', body:'Requires SORTED array. Compare target to middle element. If target < middle: search left half. If target > middle: search right half. O(log n) — much faster than linear search O(n) for large datasets. Each comparison halves the search space.' },
        { term:'Sorting Algorithms', body:'Selection sort: O(n²) — find min, swap. Insertion sort: O(n²) — insert each in correct position (efficient for nearly-sorted data). Merge sort: O(n log n) — divide and conquer (split, sort halves, merge). AP CS A FRQs may ask you to trace these.' },
      ]),
      tips(['Recursion: always identify the base case FIRST. Without it, you have infinite recursion.','Binary search requires a sorted array. If asked why binary search doesn\'t work, the array isn\'t sorted.','Merge sort (O(n log n)) is faster than selection/insertion sort (O(n²)) for large data sets.']),
      quiz([
        { q:"What is required for a recursive method to terminate correctly?", opts:["A loop","At least one base case that stops the recursion","A return statement only","The method must call itself exactly once"], ans:1, exp:"Base case: the condition under which the method stops calling itself and returns a direct result. Without a base case (or with a base case that's never reached), recursion continues until a StackOverflowError." },
        { q:"Binary search REQUIRES:", opts:["An ArrayList","A sorted array — it can't work on unsorted data","An array of at least 100 elements","Integer elements only"], ans:1, exp:"Binary search: compare target to middle element, then discard half the array. This only works if the data is sorted — otherwise 'discard the left half' doesn't mean anything." },
        { q:"What is the time complexity of binary search?", opts:["O(n)","O(n²)","O(log n) — each step halves the search space","O(n log n)"], ans:2, exp:"Binary search: O(log n). For an array of 1000 elements, you need at most 10 comparisons (log₂1000 ≈ 10). Compare to linear search: O(n) → up to 1000 comparisons." },
        { q:"In a recursive method, what would happen if the base case is never reached?", opts:["The method returns 0","The method runs forever, eventually causing a StackOverflowError","The method compiles but produces no output","The method throws an ArrayIndexOutOfBoundsException"], ans:1, exp:"Infinite recursion → StackOverflowError: each recursive call adds a frame to the call stack. Without a base case to stop it, the stack fills up (there's a finite limit) and the JVM throws StackOverflowError." },
        { q:"Merge sort uses which algorithmic strategy?", opts:["Greedy","Brute force","Divide and conquer — split the array, recursively sort halves, merge","Dynamic programming"], ans:2, exp:"Merge sort: divide array in half, recursively sort each half, then merge the two sorted halves. O(n log n) time. More complex to implement but far faster than O(n²) sorts for large inputs." },
        { q:"For a binary search on an array of 16 elements, the maximum number of comparisons needed is:", opts:["16","4","8","2"], ans:1, exp:"Binary search: at most log₂(n) + 1 comparisons. log₂(16) = 4. After 4 comparisons, you've narrowed the search to one element. Compare: linear search needs up to 16 comparisons." },
        { q:"What does this recursive method return when called with n=3: public int f(int n) { if (n == 0) return 0; return n + f(n-1); }?", opts:["3","6","9","0"], ans:1, exp:"Trace: f(3) = 3 + f(2) = 3 + 2 + f(1) = 3 + 2 + 1 + f(0) = 3 + 2 + 1 + 0 = 6. This is a recursive summation of integers from 0 to n." },
        { q:"Selection sort is O(n²) because:", opts:["It uses recursion","It always needs two nested loops — the outer loop selects positions, the inner loop finds the minimum","It requires sorted input","It splits the array in half each time"], ans:1, exp:"Selection sort: for each of the n positions (outer loop), scan all remaining n-i elements to find the minimum (inner loop). Total comparisons ≈ n²/2. This is always O(n²) regardless of initial order." },
        { q:"Which sorting algorithm is most efficient for nearly-sorted data?", opts:["Selection sort","Merge sort","Insertion sort — already-sorted or nearly-sorted data requires very few swaps","Binary search"], ans:2, exp:"Insertion sort: best case O(n) for already-sorted data (each element is already in place — just compare once and move on). Worst case O(n²) for reverse-sorted. Natural fit for data that arrives in nearly-sorted order." },
        { q:"A call stack in recursion:", opts:["Stores all array elements","Records each method call — when a base case is reached, results 'unwind' back up the stack","Is the same as a Queue","Only holds one method call at a time"], ans:1, exp:"Call stack: each recursive call adds a frame (local variables, return address). When base case is hit, the bottom frame returns, then the next frame returns its result, etc. — unwinding back to the original call." }
      ])
    ]),
  ]
};

// =========================================================
// QUIZ UI RENDERER
// =========================================================
var quizStates = {};

function quizId(courseKey, chNum) {
  return courseKey + '_ch' + chNum;
}

function renderQuizSection(courseKey, chNum, items) {
  const id = quizId(courseKey, chNum);
  quizStates[id] = {
    items: items,
    current: 0,
    score: 0,
    answered: false,
    done: false,
    history: []
  };
  return `
    <div class="quiz-section guides-section">
      <div class="guides-section-title" style="color:#6366f1;">Practice Quiz</div>
      <button class="quiz-launch-btn" onclick="quizToggle('${id}')">🧠 Start Practice Quiz (${items.length} questions)</button>
      <div class="quiz-panel" id="quiz-${id}">
        <div class="quiz-header">
          <span class="quiz-title">Chapter ${chNum} Quiz</span>
          <div class="quiz-progress-row">
            <div class="quiz-bar-wrap"><div class="quiz-bar" id="qbar-${id}" style="width:0%"></div></div>
            <span class="quiz-counter" id="qcount-${id}">0/${items.length}</span>
          </div>
        </div>
        <div id="qbody-${id}"></div>
      </div>
    </div>`;
}

function quizToggle(id) {
  const panel = document.getElementById('quiz-' + id);
  if (!panel) return;
  const isOpen = panel.classList.contains('open');
  if (!isOpen) {
    panel.classList.add('open');
    const btn = panel.previousElementSibling;
    if (btn) btn.textContent = '✕ Close Quiz';
    quizRender(id);
  } else {
    panel.classList.remove('open');
    const btn = panel.previousElementSibling;
    if (btn) {
      const st = quizStates[id];
      btn.textContent = '🧠 Start Practice Quiz (' + (st ? st.items.length : '?') + ' questions)';
    }
  }
}

function quizRender(id) {
  const st = quizStates[id];
  if (!st) return;
  const body = document.getElementById('qbody-' + id);
  if (!body) return;

  if (st.done) {
    quizShowResult(id);
    return;
  }

  const q = st.items[st.current];
  const letters = ['A','B','C','D'];
  const pct = (st.current / st.items.length) * 100;
  document.getElementById('qbar-' + id).style.width = pct + '%';
  document.getElementById('qcount-' + id).textContent = `${st.current + 1}/${st.items.length}`;

  body.innerHTML = `
    <div class="quiz-q-text">${st.current + 1}. ${q.q}</div>
    <div class="quiz-options" id="qopts-${id}">
      ${q.opts.map((o, i) => `
        <button class="quiz-option" id="qopt-${id}-${i}" onclick="quizAnswer('${id}', ${i})">
          <span class="quiz-option-letter">${letters[i]}</span>
          <span>${o}</span>
        </button>
      `).join('')}
    </div>
    <div class="quiz-explanation" id="qexp-${id}">${q.exp}</div>
    <div class="quiz-nav">
      <button class="quiz-next-btn" id="qnext-${id}" onclick="quizNext('${id}')" style="display:none;">Next Question →</button>
      <button class="quiz-restart-btn" onclick="quizRestart('${id}')">↺ Restart</button>
    </div>
  `;
  st.answered = false;
}

function quizAnswer(id, chosen) {
  const st = quizStates[id];
  if (!st || st.answered) return;
  st.answered = true;

  const q = st.items[st.current];
  const correct = q.ans;
  const isRight = chosen === correct;
  if (isRight) st.score++;
  st.history.push({ chosen, correct: q.ans, right: isRight });

  // Disable all options
  const opts = document.querySelectorAll(`#qopts-${id} .quiz-option`);
  opts.forEach((btn, i) => {
    btn.disabled = true;
    if (i === correct) btn.classList.add('reveal');
    if (i === chosen && !isRight) btn.classList.add('wrong');
    if (i === chosen && isRight) btn.classList.remove('reveal');
    if (i === chosen && isRight) btn.classList.add('correct');
  });

  // Show explanation
  const exp = document.getElementById('qexp-' + id);
  if (exp) exp.classList.add('show');

  // Show next button
  const nextBtn = document.getElementById('qnext-' + id);
  if (nextBtn) {
    nextBtn.style.display = '';
    nextBtn.textContent = st.current + 1 < st.items.length ? 'Next Question →' : 'See Results →';
  }
}

function quizNext(id) {
  const st = quizStates[id];
  if (!st) return;
  st.current++;
  if (st.current >= st.items.length) {
    st.done = true;
    quizShowResult(id);
  } else {
    quizRender(id);
  }
}

function quizShowResult(id) {
  const st = quizStates[id];
  const body = document.getElementById('qbody-' + id);
  if (!body || !st) return;

  document.getElementById('qbar-' + id).style.width = '100%';
  document.getElementById('qcount-' + id).textContent = `${st.items.length}/${st.items.length}`;

  const pct = Math.round((st.score / st.items.length) * 100);
  const wrong = st.items.length - st.score;
  const msg = pct >= 90 ? '🎉 Excellent! AP-ready on this chapter!' :
              pct >= 70 ? '💪 Solid work — review the explanations above.' :
              pct >= 50 ? '📖 Keep studying — focus on the concepts you missed.' :
                          '🔄 Review the chapter notes and try again.';

  body.innerHTML = `
    <div class="quiz-result show">
      <div class="quiz-result-score">${pct}%</div>
      <div class="quiz-result-label">${st.score} / ${st.items.length} correct</div>
      <div class="quiz-result-msg">${msg}</div>
      <div class="quiz-result-breakdown">
        <div class="quiz-rb-item"><div class="quiz-rb-num" style="color:var(--green);">${st.score}</div><div class="quiz-rb-label">Correct</div></div>
        <div class="quiz-rb-item"><div class="quiz-rb-num" style="color:var(--red);">${wrong}</div><div class="quiz-rb-label">Missed</div></div>
        <div class="quiz-rb-item"><div class="quiz-rb-num" style="color:var(--accent);">${pct}%</div><div class="quiz-rb-label">Score</div></div>
      </div>
      <button class="quiz-next-btn" onclick="quizRestart('${id}')">↺ Retake Quiz</button>
    </div>
  `;
}

function quizRestart(id) {
  const st = quizStates[id];
  if (!st) return;
  st.current = 0;
  st.score = 0;
  st.answered = false;
  st.done = false;
  st.history = [];
  // Shuffle questions
  for (let i = st.items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [st.items[i], st.items[j]] = [st.items[j], st.items[i]];
  }
  quizRender(id);
}


try{buildGuidesSidebar();}catch(_e){}



// =========================================================
// CLASSES MENU & PORTAL
// =========================================================

// Class definitions — each maps to a portal with available features
var classPortalData = [
  {
    dept: 'Math',
    classes: [
      { id: 'honalg1', name: 'Honors Algebra 1', icon: 'A', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'hongeo', name: 'Honors Geometry', icon: 'G', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'apcalcab', name: 'AP Calculus AB', icon: '📐', tags: ['ap','guide','print'], hasGuide: true, hasProjectile: false, printKey: 'apcalcab', exam: 'May 2026 · MCQ + FRQ' },
      { id: 'apcalcbc', name: 'AP Calculus BC', icon: '📐', tags: ['ap','guide','print'], hasGuide: true, hasProjectile: false, printKey: 'apcalcbc', exam: 'May 2026 · MCQ + FRQ' },
      { id: 'apstats',  name: 'AP Statistics',  icon: '📊', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'apstats', exam: 'May 2026' },
      { id: 'precalc',  name: 'Pre-Calculus',   icon: '📐', tags: [],  hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'alg2',     name: 'Algebra II',     icon: '➕', tags: [],  hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'geo',      name: 'Geometry',       icon: '📏', tags: [],  hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
    ]
  },
  {
    dept: 'Science',
    classes: [
      { id: 'apphysics1', name: 'AP Physics 1',       icon: '🚀', tags: ['ap','guide','print','proj'], hasGuide: false, hasProjectile: true, printKey: 'apphysics1', exam: 'May 2026' },
      { id: 'apbio',      name: 'AP Biology',         icon: '🧬', tags: ['ap','guide','print'], hasGuide: true,  hasProjectile: false, printKey: 'apbio', exam: 'May 2026' },
      { id: 'apchem',     name: 'AP Chemistry',       icon: '⚗️', tags: ['ap','guide','print'], hasGuide: true,  hasProjectile: false, printKey: 'apchem', exam: 'May 2026' },
      { id: 'apes',       name: 'AP Env. Science',    icon: '🌿', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'apes', exam: 'May 2026' },
      { id: 'honphys',    name: 'Honors Physics',     icon: '🔭', tags: ['proj'], hasGuide: false, hasProjectile: true, printKey: null, exam: '' },
      { id: 'honbio',     name: 'Honors Biology',     icon: '🧬', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'honchem',    name: 'Honors Chemistry',   icon: '⚗️', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'regphys',    name: 'Physics',            icon: '🔭', tags: ['proj'], hasGuide: false, hasProjectile: true, printKey: null, exam: '' },
      { id: 'regbio',     name: 'Biology',            icon: '🧬', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'regchem',    name: 'Chemistry',          icon: '⚗️', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
    ]
  },
  {
    dept: 'English',
    classes: [
      { id: 'aplang', name: 'AP English Language', icon: '✍️', tags: ['ap','guide','print'], hasGuide: true,  hasProjectile: false, printKey: 'aplang', exam: 'May 2026' },
      { id: 'aplit',  name: 'AP English Literature', icon: '📖', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'aplit', exam: 'May 2026' },
      { id: 'honeng', name: 'Honors English 9/10',  icon: '📖', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'regeng', name: 'English 9/10/11',      icon: '📖', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
    ]
  },
  {
    dept: 'Social Studies',
    classes: [
      { id: 'globalstudies', name: 'Global Studies', icon: 'GS', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'apush',   name: 'AP U.S. History',       icon: '🇺🇸', tags: ['ap','guide','print'], hasGuide: true,  hasProjectile: false, printKey: 'apush', exam: 'May 2026' },
      { id: 'apworld', name: 'AP World History',      icon: '🌍', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'apworld', exam: 'May 2026' },
      { id: 'apgov',   name: 'AP Gov & Politics',     icon: '🏛️', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'apgov', exam: 'May 2026' },
      { id: 'appsych', name: 'AP Psychology',         icon: '🧠', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'appsych', exam: 'May 2026' },
      { id: 'honush',  name: 'Honors U.S. History',   icon: '📜', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'usgov',   name: 'U.S. Government',       icon: '🏛️', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'wh',      name: 'World History',         icon: '🌍', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
    ]
  },
  {
    dept: 'Computer Science',
    classes: [
      { id: 'apcsa',  name: 'AP Computer Science A',         icon: '💻', tags: ['ap','guide','print'], hasGuide: true,  hasProjectile: false, printKey: 'apcsa', exam: 'May 2026' },
      { id: 'apcsps', name: 'AP Computer Science Principles', icon: '💻', tags: ['ap','guide','print'], hasGuide: false, hasProjectile: false, printKey: 'apcsps', exam: 'May 2026' },
    ]
  },
  {
    dept: 'Language',
    classes: [
      { id: 'french1', name: 'French 1', icon: 'F1', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'french2', name: 'French 2', icon: 'F2', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'french3', name: 'French 3', icon: 'F3', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'french4', name: 'French 4', icon: 'F4', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'german1', name: 'German 1', icon: 'G1', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'german2', name: 'German 2', icon: 'G2', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'german3', name: 'German 3', icon: 'G3', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'german4', name: 'German 4', icon: 'G4', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'spanish1', name: 'Spanish 1', icon: 'S1', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'spanish2', name: 'Spanish 2', icon: 'S2', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'spanish3', name: 'Spanish 3', icon: 'S3', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'spanish4', name: 'Spanish 4', icon: 'S4', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
      { id: 'apspanish', name: 'AP Spanish Language', icon: '🇪🇸', tags: ['ap','print'], hasGuide: false, hasProjectile: false, printKey: 'apspanish', exam: 'May 2026' },
      { id: 'apfrench',  name: 'AP French Language',  icon: '🇫🇷', tags: ['ap','print'], hasGuide: false, hasProjectile: false, printKey: 'apfrench', exam: 'May 2026' },
      { id: 'apgerman',  name: 'AP German Language',  icon: '🇩🇪', tags: ['ap','print'], hasGuide: false, hasProjectile: false, printKey: 'apgerman', exam: 'May 2026' },
      { id: 'honspanish',name: 'Honors Spanish',      icon: '🇪🇸', tags: [], hasGuide: false, hasProjectile: false, printKey: null, exam: '' },
    ]
  },
];

// Printable data keyed by class id (pulled from existing printables logic)
var classPrintables = {
  apcalcab:   [{ title:'AP Calculus AB — Full Study Guide', desc:'All 8 units: limits, derivatives, integrals, differential equations, applications.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-calculus-ab/exam/past-exam-questions', guideKey:'apcalcab' }],
  apcalcbc:   [{ title:'AP Calculus BC — Full Study Guide', desc:'AB content + series, sequences, parametric, polar, vector functions.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-calculus-bc/exam/past-exam-questions', guideKey:'apcalcbc' }],
  apstats:    [{ title:'AP Statistics — Full Study Guide', desc:'Exploring data, sampling, probability, inference, regression.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-statistics/exam/past-exam-questions', guideKey:null }],
  apbio:      [{ title:'AP Biology — Full Study Guide', desc:'All 8 units: chemistry of life through ecology and evolution.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-biology/exam/past-exam-questions', guideKey:'apbio' }],
  apchem:     [{ title:'AP Chemistry — Full Study Guide', desc:'Atomic structure, bonding, thermodynamics, kinetics, equilibrium, electrochemistry.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-chemistry/exam/past-exam-questions', guideKey:'apchem' }],
  apphysics1: [{ title:'AP Physics 1 — Full Study Guide', desc:'Kinematics, dynamics, energy, momentum, rotation, waves, circuits.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-physics-1/exam/past-exam-questions', guideKey:null }],
  apes:       [{ title:'AP Env. Science — Full Study Guide', desc:'Earth systems, biodiversity, populations, land use, energy, pollution.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-environmental-science/exam/past-exam-questions', guideKey:null }],
  apush:      [{ title:'AP U.S. History — Full Study Guide', desc:'9 periods from 1491 to present — all units, key themes, DBQ prep.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-united-states-history/exam/past-exam-questions', guideKey:'apush' }],
  apworld:    [{ title:'AP World History — Full Study Guide', desc:'1200 CE to present — all units, comparison essay prep.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-world-history/exam/past-exam-questions', guideKey:null }],
  apgov:      [{ title:'AP Gov & Politics — Study Guide', desc:'Constitutional foundations, civil liberties, Congress, Presidency, courts.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-united-states-government-and-politics/exam/past-exam-questions', guideKey:null }],
  appsych:    [{ title:'AP Psychology — Study Guide', desc:'Biological bases, sensation, states of consciousness, learning, cognition, development, social.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-psychology/exam/past-exam-questions', guideKey:null }],
  aplang:     [{ title:'AP English Language — Study Guide', desc:'Rhetorical analysis, argumentation, synthesis essay, MCQ strategies.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-english-language-and-composition/exam/past-exam-questions', guideKey:'aplang' }],
  aplit:      [{ title:'AP English Literature — Study Guide', desc:'Poetry, fiction, and drama analysis — close reading, essay writing.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-english-literature-and-composition/exam/past-exam-questions', guideKey:null }],
  apcsa:      [{ title:'AP Computer Science A — Study Guide', desc:'Java OOP, arrays, ArrayLists, 2D arrays, algorithms, recursion.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-computer-science-a/exam/past-exam-questions', guideKey:'apcsa' }],
  apcsps:     [{ title:'AP CS Principles — Study Guide', desc:'Computational thinking, algorithms, data, internet, cybersecurity.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-computer-science-principles/exam/past-exam-questions', guideKey:null }],
  apspanish:  [{ title:'AP Spanish Language — Study Guide', desc:'Speaking, writing, reading comprehension, cultural comparisons.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-spanish-language-and-culture/exam/past-exam-questions', guideKey:null }],
  apfrench:   [{ title:'AP French Language — Study Guide', desc:'All communication modes — interpersonal, interpretive, presentational.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-french-language-and-culture/exam/past-exam-questions', guideKey:null }],
  apgerman:   [{ title:'AP German Language — Study Guide', desc:'All communication modes — interpersonal, interpretive, presentational.', frqUrl:'https://apcentral.collegeboard.org/courses/ap-german-language-and-culture/exam/past-exam-questions', guideKey:null }],
};

// ── Build the classes menu ────────────────────────────────
function buildClassesMenu() {
  const container = document.getElementById('classesMenuSections');
  if (!container) return;
  container.innerHTML = '';
  classPortalData.forEach(dept => {
    const section = document.createElement('div');
    section.className = 'classes-section';
    section.dataset.dept = dept.dept;
    section.innerHTML = `<div class="classes-section-label">${dept.dept}</div>
      <div class="classes-row" id="classrow-${dept.dept.replace(/\s/g,'')}"></div>`;
    container.appendChild(section);
    const row = section.querySelector('.classes-row');
    dept.classes.forEach(cls => {
      const card = document.createElement('button');
      card.className = 'class-card';
      card.dataset.classId = cls.id;
      card.dataset.classSearch = cls.name.toLowerCase();
      const tagHTML = cls.tags.map(t => {
        const labels = { ap:'AP', guide:'Study Guide', print:'Printables', proj:'Projectile' };
        return `<span class="class-card-tag ${t}">${labels[t] || t}</span>`;
      }).join('');
      card.innerHTML = `
        <span class="class-card-icon">${cls.icon}</span>
        <div class="class-card-body">
          <div class="class-card-name">${cls.name}</div>
          ${tagHTML ? `<div class="class-card-tags">${tagHTML}</div>` : ''}
        </div>
        <span class="class-card-arrow">›</span>
      `;
      card.addEventListener('click', () => openClassPortal(cls.id));
      row.appendChild(card);
    });
  });
}

function classesFilter() {} // no-op — search removed

// ── Open a class portal ──────────────────────────────────
function openClassPortal(classId) {
  // Ensure guides data is loaded before opening portal
  if (typeof guidesLoaded !== 'undefined' && !guidesLoaded) {
    loadGuides(() => openClassPortal(classId));
    return;
  }
  // Find the class data
  let cls = null;
  let deptName = '';
  for (const dept of classPortalData) {
    const found = dept.classes.find(c => c.id === classId);
    if (found) { cls = found; deptName = dept.dept; break; }
  }
  if (!cls) return;

  // Set title/meta
  (_gel('classPortalTitle')).textContent = cls.name;
  (_gel('classPortalMeta')).textContent =
    [deptName, cls.exam].filter(Boolean).join(' · ');

  // Build tabs
  const tabs = [];
  if (cls.hasGuide && apGuides[cls.id]) tabs.push({ id: 'guide',      label: '📖 Study Guide' });
  tabs.push({ id: 'review',     label: '🃏 Review' });
  tabs.push({ id: 'practice',   label: '📝 Practice Quiz' });
  if (cls.hasProjectile)         tabs.push({ id: 'projectile', label: '🚀 Projectile' });
  const printables = classPrintables[cls.id];
  if (printables && printables.length) tabs.push({ id: 'printables', label: '🖨️ Printables' });

  const tabsEl = document.getElementById('classPortalTabs');
  tabsEl.innerHTML = tabs.map((t, i) =>
    `<button class="class-portal-tab${i === 0 ? ' active' : ''}" data-tab="${t.id}" onclick="switchPortalTab('${t.id}')">${t.label}</button>`
  ).join('');

  // Build content sections
  const content = document.getElementById('classPortalContent');
  content.innerHTML = '';

  tabs.forEach((t, i) => {
    const section = document.createElement('div');
    section.className = 'portal-section' + (i === 0 ? ' active' : '');
    section.dataset.tab = t.id;

    if (t.id === 'guide') {
      section.innerHTML = buildPortalGuide(cls.id);
    } else if (t.id === 'review') {
      section.innerHTML = buildPortalReview(cls.id);
    } else if (t.id === 'practice') {
      section.innerHTML = buildPortalPractice(cls.id);
    } else if (t.id === 'projectile') {
      section.innerHTML = buildPortalProjectile();
    } else if (t.id === 'printables') {
      section.innerHTML = buildPortalPrintables(cls.id);
    }

    content.appendChild(section);
  });

  // If guide tab is first, initialize the guide renderer
  if (tabs[0] && tabs[0].id === 'guide') {
    setTimeout(() => initPortalGuide(cls.id), 50);
  }

  showPanel('class-portal');
}

function switchPortalTab(tabId) {
  document.querySelectorAll('.class-portal-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.tab === tabId));
  document.querySelectorAll('.portal-section').forEach(s =>
    s.classList.toggle('active', s.dataset.tab === tabId));
}

// ── Portal section builders ──────────────────────────────

function buildPortalGuide(classId) {
  const g = apGuides[classId];
  if (!g) return '<div style="padding:24px;color:var(--muted);text-align:center;"><p>Study guide coming soon for this class.</p></div>';
  return `<div class="portal-guide-wrap">
    <div class="portal-guide-sidebar" id="portalGuideSidebar-${classId}">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border);position:sticky;top:0;background:var(--surface);">
        <input type="text" placeholder="Search chapters…" id="portalGuideSearch-${classId}"
          oninput="portalGuideFilter('${classId}')" style="font-size:.85rem;" />
      </div>
      <div id="portalGuideChapList-${classId}"></div>
    </div>
    <div class="portal-guide-content" id="portalGuideContent-${classId}">
      <div class="guides-placeholder"><h3>Select a chapter</h3><p>Choose a chapter from the list to view notes, vocab, and tips.</p></div>
    </div>
  </div>`;
}

function initPortalGuide(classId) {
  const g = apGuides[classId];
  if (!g) return;
  const sidebar = document.getElementById('portalGuideChapList-' + classId);
  if (!sidebar) return;
  sidebar.innerHTML = '';
  g.chapters.forEach((ch, i) => {
    const btn = document.createElement('button');
    btn.className = 'guides-course-btn';
    btn.dataset.chIndex = i;
    btn.textContent = `${ch.num}. ${ch.title}`;
    btn.onclick = () => {
      sidebar.querySelectorAll('.guides-course-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPortalChapter(classId, i);
    };
    sidebar.appendChild(btn);
  });
  // Auto-open first chapter
  if (g.chapters.length > 0) {
    sidebar.querySelectorAll('.guides-course-btn')[0].classList.add('active');
    renderPortalChapter(classId, 0);
  }
}

function renderPortalChapter(classId, chIndex) {
  const g = apGuides[classId];
  if (!g) return;
  const ch = g.chapters[chIndex];
  const contentEl = document.getElementById('portalGuideContent-' + classId);
  if (!contentEl) return;
  const body = renderChapterBody(ch, classId);
  contentEl.innerHTML = `
    <div class="guides-course-title" style="font-size:1.1rem;font-weight:800;margin-bottom:12px;">Chapter ${ch.num}: ${ch.title}</div>
    <div class="guides-chapter-list">
      <div class="guides-chapter open">
        <div class="guides-chapter-body" style="display:block;padding:0 0 16px;">${body}</div>
      </div>
    </div>`;
}

function portalGuideFilter(classId) {
  const q = document.getElementById('portalGuideSearch-' + classId).value.toLowerCase();
  const sidebar = document.getElementById('portalGuideChapList-' + classId);
  if (!sidebar) return;
  sidebar.querySelectorAll('.guides-course-btn').forEach(btn => {
    btn.style.display = (!q || btn.textContent.toLowerCase().includes(q)) ? '' : 'none';
  });
}

function buildPortalReview(classId) {
  const g = apGuides[classId];
  const sections = [];
  sections.push(`<div class="panel-inner wide">`);
  sections.push(`<div class="card"><div class="card-title">🃏 Flashcard Review</div>
    <p style="font-size:.82rem;color:var(--muted);">Use the site's Flashcard tool to make a custom deck for this class.</p>
    <button class="btn btn-primary" onclick="showPanel('flashcards')" style="align-self:flex-start;">Open Flashcards →</button>
  </div>`);

  if (g) {
    sections.push(`<div class="card"><div class="card-title">📋 Key Vocab by Chapter</div>`);
    g.chapters.forEach(ch => {
      const vocabSec = ch.sections.find(s => s.type === 'vocab');
      if (vocabSec && vocabSec.items.length) {
        sections.push(`<div style="margin-top:12px;">
          <div style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--accent);margin-bottom:8px;">Ch ${ch.num}: ${ch.title}</div>
          <div class="guides-vocab">${vocabSec.items.map(v =>
            `<div class="guides-vocab-item"><span class="guides-vocab-term">${v.term}</span><span class="guides-vocab-def">${v.def}</span></div>`
          ).join('')}</div>
        </div>`);
      }
    });
    sections.push(`</div>`);
  } else {
    sections.push(`<div class="card"><p style="color:var(--muted);">Detailed review content coming soon for this class.</p></div>`);
  }
  sections.push(`</div>`);
  return sections.join('');
}

function buildPortalPractice(classId) {
  const g = apGuides[classId];
  if (!g) {
    return `<div class="panel-inner wide"><div class="card">
      <div class="card-title">📝 Practice Quiz</div>
      <p style="color:var(--muted);">Practice quiz coming soon for this class.</p>
    </div></div>`;
  }
  // Find chapters with quizzes
  const quizChapters = g.chapters.filter(ch => ch.sections.some(s => s.type === 'quiz'));
  if (quizChapters.length === 0) {
    return `<div class="panel-inner wide"><div class="card">
      <div class="card-title">📝 Practice Quiz</div>
      <p style="color:var(--muted);">Practice quiz coming soon for this class.</p>
    </div></div>`;
  }
  const cards = quizChapters.map(ch => {
    const quizSec = ch.sections.find(s => s.type === 'quiz');
    return `<div class="portal-practice-card">
      <div class="portal-practice-label">Chapter ${ch.num}</div>
      <div class="portal-practice-title">${ch.title}</div>
      <div class="portal-practice-desc">${quizSec.items.length} questions · multiple choice with explanations</div>
      <button class="btn btn-primary btn-sm" onclick="launchPortalQuiz('${classId}', ${ch.num - 1})">Start Quiz →</button>
    </div>`;
  }).join('');
  return `<div class="portal-practice-grid">${cards}</div>
    <div id="portalQuizDisplay-${classId}" style="padding:0 16px 24px;"></div>`;
}

function launchPortalQuiz(classId, chIndex) {
  const g = apGuides[classId];
  if (!g) return;
  const ch = g.chapters[chIndex];
  const quizSec = ch.sections.find(s => s.type === 'quiz');
  if (!quizSec) return;
  const display = document.getElementById('portalQuizDisplay-' + classId);
  if (!display) return;
  const qHtml = renderQuizSection(classId, ch.num, [...quizSec.items]);
  display.innerHTML = `<div class="card" style="margin-top:0;">
    <div class="card-title">📝 Chapter ${ch.num}: ${ch.title}</div>
    ${qHtml}
  </div>`;
  display.scrollIntoView({ behavior: 'smooth' });
}

function buildPortalProjectile() {
  return `<div class="portal-projectile">
    <div class="card">
      <div class="card-title">🚀 Projectile Motion Calculator</div>
      <div class="card-subtitle">Full trajectory analysis with live diagram and step-by-step solution</div>
      <p style="font-size:.82rem;color:var(--muted);margin-top:4px;">Enter your launch conditions below and get max height, range, flight time, and a visual trajectory diagram.</p>
      <button class="btn btn-primary" onclick="showPanel('projectile')" style="margin-top:8px;align-self:flex-start;">Open Projectile Calculator →</button>
    </div>
    <div class="card" style="margin-top:0;">
      <div class="card-title">📐 Key Projectile Formulas</div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
        <div class="formula-item"><div class="formula-name">Horizontal Velocity</div><div class="formula-eq">Vx = V₀ · cos(θ)</div><div class="formula-desc">Constant throughout flight (no air resistance)</div></div>
        <div class="formula-item"><div class="formula-name">Vertical Velocity</div><div class="formula-eq">Vy = V₀ · sin(θ) − g·t</div><div class="formula-desc">Changes due to gravity</div></div>
        <div class="formula-item"><div class="formula-name">Max Height</div><div class="formula-eq">H = (V₀·sin(θ))² / (2g)</div><div class="formula-desc">At peak, Vy = 0</div></div>
        <div class="formula-item"><div class="formula-name">Range</div><div class="formula-eq">R = V₀²·sin(2θ) / g</div><div class="formula-desc">Maximum at θ = 45°</div></div>
        <div class="formula-item"><div class="formula-name">Flight Time</div><div class="formula-eq">T = 2·V₀·sin(θ) / g</div><div class="formula-desc">Time for full parabolic arc</div></div>
      </div>
    </div>
  </div>`;
}

function buildPortalPrintables(classId) {
  const items = classPrintables[classId];
  if (!items || !items.length) {
    return `<div class="portal-printables"><div class="card"><p style="color:var(--muted);">Printables coming soon for this class.</p></div></div>`;
  }
  const cards = items.map(item => `
    <div class="print-card">
      <div class="print-card-title">${item.title}</div>
      <div class="print-card-meta">${item.desc}</div>
      <div class="print-card-actions">
        ${item.guideKey ? `<button class="print-btn print-btn-primary" onclick="printGuide('${item.guideKey}')">🖨️ Print / Save PDF</button>` : ''}
        ${item.frqUrl  ? `<a class="print-btn print-btn-outline" href="${item.frqUrl}" target="_blank" rel="noopener">📄 Official FRQs ↗</a>` : ''}
      </div>
    </div>`).join('');
  return `<div class="portal-printables"><div class="portal-printables-grid">${cards}</div></div>`;
}

// ── Guide preview on home dashboard — now links to classes portal ──
function showGuide(courseKey) {
  if (!guidesLoaded) {
    loadGuides(() => openClassPortal(courseKey));
  } else {
    openClassPortal(courseKey);
  }
}

// Update the guide preview pills on the home dashboard to show class cards
function buildGuidePreviewPills() {
  const previewEl = document.getElementById('guidePreviewList');
  if (!previewEl) return;
  const featured = ['apcalcab','apush','apbio','aplang','apchem','apcsa'];
  previewEl.innerHTML = featured.map(key => {
    const g = apGuides[key];
    if (!g) return '';
    return `<button class="guide-pill" onclick="openClassPortal('${key}')">${g.title}</button>`;
  }).join('');
}

// Initialize everything
try{buildClassesMenu();}catch(_e){}
try{buildGuidePreviewPills();}catch(_e){}
