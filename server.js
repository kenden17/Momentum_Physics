const express = require('express');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));
let query;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  query = async (sql, args = []) => (await pool.query(sql, args)).rows;
} else {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(process.env.SQLITE_PATH || 'momentum.sqlite');
  query = async (sql, args = []) => {
    const ordered = [];
    const statement = sql.replace(/\$(\d+)/g, (_, n) => { ordered.push(args[Number(n) - 1]); return '?'; });
    const prepared = db.prepare(statement);
    if (/^\s*SELECT/i.test(statement)) return prepared.all(...ordered);
    prepared.run(...ordered);
    return [];
  };
}
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const initialState = () => ({ classes: [], tasks: [], events: [], notes: '', settings: { name: '', accent: 'indigo', widgets: ['events','classes'] } });
const cookie = req => (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('momentum_session='))?.slice(17) || '';
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
async function session(req, res, next) {
  const token = cookie(req);
  const rows = token ? await query('SELECT user_id FROM sessions WHERE token = $1 AND expires > $2', [digest(token), Date.now()]) : [];
  if (!rows.length) return res.status(401).json({ error: 'Please sign in.' });
  req.userId = rows[0].user_id;
  next();
}
async function issue(res, id) {
  const token = crypto.randomBytes(32).toString('hex');
  await query('INSERT INTO sessions (token, user_id, expires) VALUES ($1,$2,$3)', [digest(token), id, Date.now() + 30 * 86400000]);
  res.cookie('momentum_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 86400000, path: '/' });
}
app.get('/health', (req, res) => res.json({ status: 'ok' }));
function calendarFeedUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash) return null;
    const google = url.hostname === 'calendar.google.com' && /^\/calendar\/ical\/[^/]+\/(?:public|private-[a-zA-Z0-9]+)\/basic\.ics$/.test(url.pathname);
    const outlook = ['outlook.office365.com','outlook.live.com'].includes(url.hostname) && /^\/owa\/calendar\/[^/]+\/[^/]+\/calendar\.ics$/i.test(url.pathname);
    return google || outlook ? url : null;
  } catch (_) { return null; }
}
app.post('/api/calendar/feed', wrap(async (req, res) => {
  const url = calendarFeedUrl(req.body?.url);
  if (!url) return res.status(400).json({error:'Use a Google Calendar or Outlook iCal address, or import an .ics file.'});
  try {
    const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Calendar unavailable');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 4 * 1024 * 1024) throw new Error('Calendar too large');
      chunks.push(chunk);
    }
    const text = Buffer.concat(chunks).toString('utf8');
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Invalid calendar');
    res.set('Cache-Control','no-store').json({text});
  } catch (_) { res.status(502).json({error:'Could not load this calendar. Check the iCal address and sharing settings.'}); }
}));
app.post('/api/register', wrap(async (req, res) => {
  const { email, password, name, classes } = req.body || {};
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 254 || typeof password !== 'string' || password.length < 8 || password.length > 128 || typeof name !== 'string' || !name.trim() || name.length > 80 || !Array.isArray(classes) || classes.length > 30 || classes.some(c => typeof c !== 'string' || !c.trim() || c.length > 100)) return res.status(400).json({ error: 'Enter a name, valid email, password of 8–128 characters, and valid class names.' });
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)).toString('hex');
  const id = crypto.randomUUID();
  const state = initialState();
  state.settings.name = name.trim();
  state.classes = classes.map(n => ({ id: crypto.randomUUID(), name: n.trim(), color: 'indigo' }));
  try { await query('INSERT INTO users (id,email,salt,hash,state) VALUES ($1,$2,$3,$4,$5)', [id, normalized, salt, hash, JSON.stringify(state)]); }
  catch (err) { if (err.code === '23505' || String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'An account with that email already exists.' }); throw err; }
  await issue(res, id);
  res.json({ email: normalized, state });
}));
app.post('/api/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || password.length > 128) return res.status(400).json({ error: 'Enter your email and password.' });
  const [user] = await query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
  const hash = await scrypt(password, user?.salt || '00000000000000000000000000000000', 64);
  if (!user || !crypto.timingSafeEqual(hash, Buffer.from(user.hash, 'hex'))) return res.status(401).json({ error: 'Email or password was incorrect.' });
  await issue(res, user.id);
  res.json({ email: user.email, state: JSON.parse(user.state) });
}));
app.get('/api/me', wrap(session), wrap(async (req, res) => {
  const [user] = await query('SELECT email,state FROM users WHERE id = $1', [req.userId]);
  res.json({ email: user.email, state: JSON.parse(user.state) });
}));
app.put('/api/state', wrap(session), wrap(async (req, res) => {
  const s = req.body;
  if (s?.calendarSources && (!Array.isArray(s.calendarSources) || s.calendarSources.length > 10 ||
    s.calendarSources.some(c => !c || typeof c.id !== 'string' || typeof c.name !== 'string' ||
      c.name.length > 100 || (c.url && !calendarFeedUrl(c.url))))) {
    return res.status(400).json({error:'Invalid calendar source.'});
  }
  if (s?.notebooks && (!Array.isArray(s.notebooks) || s.notebooks.some(n =>
    !n || typeof n.id !== 'string' || typeof n.title !== 'string' || !n.title.trim() || n.title.length > 100 ||
    !Array.isArray(n.pages) || !n.pages.length || n.pages.some(p => !p || typeof p.id !== 'string' ||
      typeof p.title !== 'string' || p.title.length > 100 || typeof p.text !== 'string' || p.text.length > 50000)))) {
    return res.status(400).json({error:'Invalid notebook data.'});
  }
  if (s?.flashcardSets && (!Array.isArray(s.flashcardSets) || s.flashcardSets.some(set =>
    !set || typeof set.id !== 'string' || typeof set.title !== 'string' || !set.title.trim() ||
    set.title.length > 100 || !Array.isArray(set.cards) || set.cards.length > 500 ||
    set.cards.some(c => !c || typeof c.id !== 'string' || typeof c.front !== 'string' ||
      typeof c.back !== 'string' || !c.front.trim() || !c.back.trim() ||
      c.front.length > 2000 || c.back.length > 2000) ||
    (set.progress && (typeof set.progress !== 'object' || Array.isArray(set.progress))) ||
    (set.history && !Array.isArray(set.history))))) {
    return res.status(400).json({error:'Invalid flashcard set.'});
  }
if (!s || !Array.isArray(s.classes) || s.classes.length > 30 || !Array.isArray(s.tasks) || s.tasks.length > 500 || !Array.isArray(s.events) || s.events.length > 5000 || typeof s.notes !== 'string' || s.notes.length > 50000 || !s.settings || typeof s.settings.name !== 'string' || s.settings.name.length > 80 || !['indigo','teal','rose'].includes(s.settings.accent) || !Array.isArray(s.settings.widgets) || s.settings.widgets.some(w => !['tasks','events','classes'].includes(w)) || s.classes.some(c => !c || typeof c.id !== 'string' || typeof c.name !== 'string' || !c.name.trim() || c.name.length > 100) || [...s.tasks,...s.events].some(t => !t || typeof t.id !== 'string' || typeof t.title !== 'string' || !t.title.trim() || t.title.length > 200 || typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date))) return res.status(400).json({ error: 'Invalid dashboard data.' });
  await query('UPDATE users SET state = $1 WHERE id = $2', [JSON.stringify(s), req.userId]);
  res.json({ ok: true });
}));
app.post('/api/logout', wrap(async (req, res) => {
  if (cookie(req)) await query('DELETE FROM sessions WHERE token = $1', [digest(cookie(req))]);
  res.clearCookie('momentum_session', { path: '/' });
  res.json({ ok: true });
}));
// Only browser assets are served. Database and server files remain outside the public routes.
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/vendor/ical.js', (req, res) => res.sendFile(path.join(__dirname,'node_modules','ical.js','dist','ical.js')));
app.get('/calendar-import.mjs', (req, res) => res.sendFile(path.join(__dirname, 'calendar-import.mjs')));
app.get('/:asset', (req, res, next) => {
  const name = req.params.asset;
  if (!/^(app|content[234]|guides-data|math\.min|hub|course-data|flashcard-engine)\.js$|^hub\.css$/.test(name)) return next();
  res.sendFile(path.join(__dirname, name));
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 400 ? 'Invalid request.' : 'Something went wrong.' });
});
async function start() {
  await query('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, state TEXT NOT NULL)');
  await query('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires BIGINT NOT NULL)');
  const port = Number(process.env.PORT || 3000);
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0', () => { console.log(`Momentum listening on ${server.address().port}`); resolve(server); });
    server.once('error', reject);
  });
}
if (require.main === module) start().catch(err => { console.error(err); process.exit(1); });
module.exports = { app, start };
