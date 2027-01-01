'use strict';
/* Mr. Fantasy shared server — accounts (name+avatar+email+password),
   forgot-password code by email, per-user state/squads, live points,
   Confederation classic league + random head-to-head from GW3.
   Database: Neon Postgres (free tier) when DATABASE_URL is set — accounts
   and points then survive Render free-tier restarts/redeploys with no paid
   disk. Without DATABASE_URL it falls back to local SQLite (node:sqlite,
   Node >=22) for development/tests. No secrets in code: env vars only. */
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const cafccLive=require('./cafcc-live');
/* Challenge standings are recomputed on the server (see
   challenges-server.js): Android 3.9 embeds its UI, so its challenge
   cards cannot receive subOn/crosses from a server publish, but the
   standings it reads from here can and must carry the multiplier.
   Crosses stay gated until the owner decides the rule wording
   (source counts accurate crosses incl. set pieces, text says open
   play): set CHALLENGE_CROSSES_ENABLED=1 on the server to enable. */
let challengeCatalog={competitions:[]};
try{challengeCatalog=require('./challenge-catalog');}catch(e){
  console.error('challenge catalog missing',e.message);}
let challengesCrosses=null;
try{challengesCrosses=require('./challenges-crosses');}catch(e){
  console.error('challenges crosses module missing',e.message);}
const {createChallengeScorer,CHALLENGE_RESET_BEFORE,challengeWeekVoid,
  sanitizeChallengeStore,guardChallengeStore}=require('./challenges-server');
/* Challenge deadline lock clock. Production always uses Date.now();
   the override exists only so integration tests can travel across a
   deadline in one process. It is reachable from code/tests only —
   no HTTP route or env var can set it. */
let challengeNowOverride=null;
const challengeNowMs=()=>challengeNowOverride==null
  ?Date.now():challengeNowOverride;
/* Challenges inside every section, ONE shared team (owner
   correction 2027-01-01, superseding per-section picks): making
   a challenge team in any section means the same team is with you
   in every other section. Canonical store is compId 'challenges';
   every section row mirrors it so Android 4.1's embedded
   per-section UI reads the shared team with no APK update. Picks
   may come from ANY section; same subscribers and one global
   ranking in every section; points are computed once per section
   view from the same picks, never accumulated across sections.
   Confederation challenge standings stay private to the claimed
   18: the cafcc mirror exists only for claimed accounts and
   non-claimed accounts can neither write nor read it. */
const CHALLENGE_SECTIONS=['epl','laliga','seriea','bundesliga','ligue1','cafcl','cafcc'];
const challengeSectionOf=compId=>{
  const m=/^challenges:([a-z0-9]+)$/.exec(String(compId||''));
  return m&&CHALLENGE_SECTIONS.includes(m[1])?m[1]:null;
};
const isChallengeCompId=compId=>compId==='challenges'||!!challengeSectionOf(compId);
const challengeCompIdForSection=section=>'challenges:'+section;
/* Confederation points rules for every league (league-scoring.js):
   points only, activation at each league's first round after
   2026-12-22, Confederation itself untouched. Server recomputes
   league standings so Android 3.9 reads correct totals; its local
   cards wait for the bundled APK update. */
let leagueScoring=null;
try{leagueScoring=require('./league-scoring');}catch(e){
  console.error('league scoring module missing',e.message);}
const challengeCrossesEnabled=()=>
  process.env.CHALLENGE_CROSSES_ENABLED==='1';

const PORT=+(process.env.PORT||8787);
const DATABASE_URL=process.env.DATABASE_URL||'';
const USE_PG=/^postgres(ql)?:\/\//.test(DATABASE_URL);
const SERVERLESS=!!(process.env.VERCEL||process.env.SERVERLESS);
const DB_PATH=process.env.DB_PATH||path.join(__dirname,'data','mr-fantasy.db');

const SCHEMA_SQLITE=`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '', pw_hash TEXT NOT NULL,
  recovery_code_hash TEXT, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS states(
  user_id INTEGER NOT NULL REFERENCES users(id), comp_id TEXT NOT NULL,
  state TEXT NOT NULL, updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,comp_id));
CREATE TABLE IF NOT EXISTS points(
  user_id INTEGER NOT NULL REFERENCES users(id), comp_id TEXT NOT NULL,
  total REAL NOT NULL DEFAULT 0, gw INTEGER, gw_points REAL,
  updated_at INTEGER NOT NULL, PRIMARY KEY(user_id,comp_id));
CREATE TABLE IF NOT EXISTS reset_codes(
  email TEXT PRIMARY KEY, code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS seed_people(
  name TEXT PRIMARY KEY, pts REAL NOT NULL,
  claim_code_hash TEXT, claimed_by INTEGER UNIQUE REFERENCES users(id),
  claimed_at INTEGER);
CREATE TABLE IF NOT EXISTS h2h_scores(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at INTEGER NOT NULL, PRIMARY KEY(round,name));
CREATE TABLE IF NOT EXISTS h2h_manual(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at INTEGER NOT NULL, PRIMARY KEY(round,name));
CREATE TABLE IF NOT EXISTS download_counter(
  id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER);
CREATE TABLE IF NOT EXISTS cafcc_manual(
  id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER);
CREATE TABLE IF NOT EXISTS cafcc_history(
  user_id INTEGER NOT NULL, at INTEGER NOT NULL, snapshot TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cafcc_history_user_at ON cafcc_history(user_id,at);
CREATE TABLE IF NOT EXISTS cafcc_locks(
  user_id INTEGER NOT NULL, round INTEGER NOT NULL, snapshot TEXT NOT NULL,
  locked_at INTEGER NOT NULL, PRIMARY KEY(user_id,round));
CREATE TABLE IF NOT EXISTS challenge_scores(
  user_id INTEGER NOT NULL, week TEXT NOT NULL, points REAL NOT NULL,
  detail TEXT, updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,week));
CREATE TABLE IF NOT EXISTS league_round_scores(
  user_id INTEGER NOT NULL, comp_id TEXT NOT NULL, round INTEGER NOT NULL,
  points REAL NOT NULL, updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,comp_id,round));
CREATE TABLE IF NOT EXISTS app_meta(
  key TEXT PRIMARY KEY, value TEXT, updated_at INTEGER);
CREATE TABLE IF NOT EXISTS private_leagues(
  id INTEGER PRIMARY KEY AUTOINCREMENT, comp_id TEXT NOT NULL,
  name TEXT NOT NULL, code TEXT UNIQUE NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS private_league_members(
  league_id INTEGER NOT NULL REFERENCES private_leagues(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  joined_at INTEGER NOT NULL, PRIMARY KEY(league_id,user_id));
CREATE TABLE IF NOT EXISTS transfer_events(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
  comp_id TEXT NOT NULL, player_id TEXT NOT NULL, dir TEXT NOT NULL,
  round_key TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS transfer_events_comp_round
  ON transfer_events(comp_id,round_key);
CREATE TABLE IF NOT EXISTS participant_round_snapshots(
  user_id INTEGER NOT NULL, comp_id TEXT NOT NULL, round_key TEXT NOT NULL,
  snapshot TEXT NOT NULL, points REAL, updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,comp_id,round_key));
`;
/* Timestamps are DOUBLE PRECISION (not BIGINT) so pg returns JS numbers. */
const SCHEMA_PG=`
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '', pw_hash TEXT NOT NULL,
  recovery_code_hash TEXT, created_at DOUBLE PRECISION NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  created_at DOUBLE PRECISION NOT NULL, expires_at DOUBLE PRECISION NOT NULL);
CREATE TABLE IF NOT EXISTS states(
  user_id INTEGER NOT NULL REFERENCES users(id), comp_id TEXT NOT NULL,
  state TEXT NOT NULL, updated_at DOUBLE PRECISION NOT NULL,
  PRIMARY KEY(user_id,comp_id));
CREATE TABLE IF NOT EXISTS points(
  user_id INTEGER NOT NULL REFERENCES users(id), comp_id TEXT NOT NULL,
  total REAL NOT NULL DEFAULT 0, gw INTEGER, gw_points REAL,
  updated_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(user_id,comp_id));
CREATE TABLE IF NOT EXISTS reset_codes(
  email TEXT PRIMARY KEY, code_hash TEXT NOT NULL,
  expires_at DOUBLE PRECISION NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS seed_people(
  name TEXT PRIMARY KEY, pts REAL NOT NULL,
  claim_code_hash TEXT, claimed_by INTEGER UNIQUE REFERENCES users(id),
  claimed_at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS h2h_scores(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(round,name));
CREATE TABLE IF NOT EXISTS h2h_manual(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(round,name));
CREATE TABLE IF NOT EXISTS download_counter(
  id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0,
  updated_at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS cafcc_manual(
  id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL DEFAULT '{}',
  updated_at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS cafcc_history(
  user_id INTEGER NOT NULL, at DOUBLE PRECISION NOT NULL, snapshot TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cafcc_history_user_at ON cafcc_history(user_id,at);
CREATE TABLE IF NOT EXISTS cafcc_locks(
  user_id INTEGER NOT NULL, round INTEGER NOT NULL, snapshot TEXT NOT NULL,
  locked_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(user_id,round));
CREATE TABLE IF NOT EXISTS challenge_scores(
  user_id INTEGER NOT NULL, week TEXT NOT NULL, points REAL NOT NULL,
  detail TEXT, updated_at DOUBLE PRECISION NOT NULL,
  PRIMARY KEY(user_id,week));
CREATE TABLE IF NOT EXISTS league_round_scores(
  user_id INTEGER NOT NULL, comp_id TEXT NOT NULL, round INTEGER NOT NULL,
  points REAL NOT NULL, updated_at DOUBLE PRECISION NOT NULL,
  PRIMARY KEY(user_id,comp_id,round));
CREATE TABLE IF NOT EXISTS app_meta(
  key TEXT PRIMARY KEY, value TEXT, updated_at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS private_leagues(
  id SERIAL PRIMARY KEY, comp_id TEXT NOT NULL,
  name TEXT NOT NULL, code TEXT UNIQUE NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  created_at DOUBLE PRECISION NOT NULL);
CREATE TABLE IF NOT EXISTS private_league_members(
  league_id INTEGER NOT NULL REFERENCES private_leagues(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  joined_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(league_id,user_id));
CREATE TABLE IF NOT EXISTS transfer_events(
  id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL,
  comp_id TEXT NOT NULL, player_id TEXT NOT NULL, dir TEXT NOT NULL,
  round_key TEXT NOT NULL, created_at DOUBLE PRECISION NOT NULL);
CREATE INDEX IF NOT EXISTS transfer_events_comp_round
  ON transfer_events(comp_id,round_key);
CREATE TABLE IF NOT EXISTS participant_round_snapshots(
  user_id INTEGER NOT NULL, comp_id TEXT NOT NULL, round_key TEXT NOT NULL,
  snapshot TEXT NOT NULL, points REAL, updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,comp_id,round_key));
`;

const DEFAULT_SEED_PEOPLE=[['عبدو مقام',203],['محمد Rm',200],['بيجا',187],['محمد الكريوي',180],
['عبد السلام',178],['مختار',174],['بشير',168],['طلال',163],['سند الرابطي',160],['آدم',153],
['أصيل',150],['رينهو',141],['أيوب المغربي',126],['عبد الحميد',112],['مالك',103],
['عبد المهيمن',66],['وهيب',63],['أيوب al',47]];
/* One private, single-use claim code per seeded participant. Only SHA-256
   hashes live in code/the database; the owner distributes codes privately. */
const DEFAULT_CLAIM_CODE_HASHES={
'عبدو مقام':'bc56d2d595964a5f37d3cf8ff45beaddc48aaa76ab63fdaaf31ad6a2893893cf',
'محمد Rm':'75540a5909e4534f6eefbbe25458912512dae8a654e4fe59ccebbef4ce17fded',
'بيجا':'02b044cbde9ed0f8e6be77bbb3f828bc5f82bfe46740710076dac46f07450022',
'محمد الكريوي':'99849a1c4e5119f2c364bbcdfde8a19466b22a570af75eaad368608353131810',
'عبد السلام':'f46439e4dc87c06854f544619350b616ed7dde0f18fa182fb8cafc7d2ce10e8f',
'مختار':'9c1606788a308a040e0a6396c4b028b175e15c890f6617bfa7efc26ca8ca5f65',
'بشير':'ed69e8b72759641c4d3a9804d4b75d719823b0710408929864d32138bf7ed6be',
'طلال':'e43d6c16a8f2ae6226a39120171c3357fe37d44e6012aced94b6e8594852ab2a',
'سند الرابطي':'97c3bb4cdc3cf4d530c897b66c420318ce37910114fcf1b09b09b563c06faebe',
'آدم':'5368cda587610b7380f41b362e10b4f33f7700f63d68120c50154fac16480f1d',
'أصيل':'1b3147427c4c7a2fcf675d7d83aff5c969712951a18d873e4cd4bb2c617f24c9',
'رينهو':'0db7ce5f7e3345e60a0176e1caf28c17dbe4030c9ef8357b29fb6276f27ddbff',
'أيوب المغربي':'916b69f26e722f66d046fbb704c9b508da37977e8841cb0fbe9e8344438e3940',
'عبد الحميد':'c125fc29c6b0d0bd781ce76bc3e37fec9b6683795e2c73742f2e2f8f58f9c149',
'مالك':'3109ae46cd1fe85b4294a58e8c1e0c156fc810de1e031baaaaa2839bb82f5e54',
'عبد المهيمن':'c454b734d0cbc24b17a092d380fd6730b49749e814290728bf4c29ad7d75223d',
'وهيب':'c7ce6d8205d9ef5de523ee1f699eba6fa741486feb3e5d3012f68eb9f8334551',
'أيوب al':'7da1d380e784568ef5553f4bfe83afa60174e8718c0b4ad51d37e9dd802538b9'};
function envJson(name,fallback){
  try{return process.env[name]?JSON.parse(process.env[name]):fallback;}
  catch(e){console.error('invalid '+name);return fallback;}
}
/* Test-only overrides let integration tests claim a synthetic row without
   touching the real 18 participants. Never set these in production. */
const SEED_PEOPLE=envJson('SEED_PEOPLE_JSON',DEFAULT_SEED_PEOPLE);
const CLAIM_CODE_HASHES=envJson('CLAIM_CODE_HASHES_JSON',DEFAULT_CLAIM_CODE_HASHES);
/* Owner-requested display rename (2026-12-22): the seeded row, its claim
   and its H2H scores move to the new name at startup; old Android builds
   may still send the old name as a participant key, so resolve it. */
const PARTICIPANT_RENAMES=[['محمد ار ام','محمد Rm']];
const participantName=n=>{const r=PARTICIPANT_RENAMES.find(x=>x[0]===n);return r?r[1]:n;};
/* Owner-only download/account statistics. Access is limited to the
   account claimed as the league owner, the owner's private claim code
   sent in a header (never in a URL), or an optional ADMIN_STATS_TOKEN
   configured only in the hosting environment. */
const ADMIN_PARTICIPANT_NAME=process.env.ADMIN_PARTICIPANT_NAME||'رينهو';
const ADMIN_STATS_TOKEN=process.env.ADMIN_STATS_TOKEN||'';

let pool=null,sqlite=null;
function pgSql(sql){let i=0;return sql.replace(/\?/g,()=>'$'+(++i));}
async function q(sql,args=[]){
  if(USE_PG){
    const r=await pool.query(pgSql(sql),args);
    return {rows:r.rows,rowCount:r.rowCount};
  }
  const stmt=sqlite.prepare(sql);
  if(/^\s*(SELECT|WITH|PRAGMA)/i.test(sql))return {rows:stmt.all(...args),rowCount:0};
  if(/RETURNING/i.test(sql)){const rows=stmt.all(...args);return {rows,rowCount:rows.length};}
  const info=stmt.run(...args);
  return {rows:[],rowCount:Number(info.changes||0)};
}
const dbGet=async(sql,args)=>(await q(sql,args)).rows[0]||null;
const dbAll=async(sql,args)=>(await q(sql,args)).rows;
const dbRun=async(sql,args)=>q(sql,args);

/* Neon pooled URLs can carry libpq-only params (channel_binding) that
   node-postgres forwards to PgBouncer, which then drops the connection
   ("Connection terminated due to connection timeout" on Vercel). Strip
   them and let the explicit ssl option below govern TLS. */
function pgConnectionString(url){
  try{
    const u=new URL(url);
    u.searchParams.delete('channel_binding');
    u.searchParams.delete('uselibpqcompat');
    return u.toString();
  }catch(e){return url;}
}
async function initDb(){
  if(USE_PG){
    const {Pool}=require('pg');
    const local=/localhost|127\.0\.0\.1/.test(DATABASE_URL);
    pool=new Pool({connectionString:pgConnectionString(DATABASE_URL),
      max:SERVERLESS?1:5,
      idleTimeoutMillis:SERVERLESS?5000:10000,
      connectionTimeoutMillis:30000,
      keepAlive:true,
      allowExitOnIdle:SERVERLESS,
      /* Neon pooled endpoint presents a cert chain node-postgres cannot
         always verify from serverless; keep TLS on (encrypted) without
         rejecting the connection. No forced IP family — DNS picks v4/v6. */
      ssl:local||process.env.DATABASE_SSL==='disable'?false:{rejectUnauthorized:false}});
    pool.on('error',e=>console.error('pg pool error:',e&&e.message));
    try{await pool.query(SCHEMA_PG);}
    catch(e){ /* Neon scale-to-zero wake can drop the first attempt. */
      await new Promise(r=>setTimeout(r,2000));
      await pool.query(SCHEMA_PG);
    }
  }else{
    const {DatabaseSync}=require('node:sqlite');
    fs.mkdirSync(path.dirname(DB_PATH),{recursive:true});
    sqlite=new DatabaseSync(DB_PATH);
    sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'+SCHEMA_SQLITE);
  }
  if(USE_PG){
    await pool.query(`ALTER TABLE seed_people ADD COLUMN IF NOT EXISTS claim_code_hash TEXT;
      ALTER TABLE seed_people ADD COLUMN IF NOT EXISTS claimed_by INTEGER REFERENCES users(id);
      ALTER TABLE seed_people ADD COLUMN IF NOT EXISTS claimed_at DOUBLE PRECISION;
      CREATE UNIQUE INDEX IF NOT EXISTS seed_people_claimed_by_unique
        ON seed_people(claimed_by) WHERE claimed_by IS NOT NULL;`);
  }else{
    const cols=(await dbAll('PRAGMA table_info(seed_people)')).map(r=>r.name);
    if(!cols.includes('claim_code_hash'))sqlite.exec('ALTER TABLE seed_people ADD COLUMN claim_code_hash TEXT');
    if(!cols.includes('claimed_by'))sqlite.exec('ALTER TABLE seed_people ADD COLUMN claimed_by INTEGER REFERENCES users(id)');
    if(!cols.includes('claimed_at'))sqlite.exec('ALTER TABLE seed_people ADD COLUMN claimed_at INTEGER');
    sqlite.exec(`CREATE UNIQUE INDEX IF NOT EXISTS seed_people_claimed_by_unique
      ON seed_people(claimed_by) WHERE claimed_by IS NOT NULL`);
  }
  if(USE_PG){
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_code_hash TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS fpl_team_id INTEGER;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS fpl_plan TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS fpl_verified INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS fpl_session_enc TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique ON users(google_sub) WHERE google_sub IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS users_fpl_verified_team_unique ON users(fpl_team_id) WHERE fpl_verified=1 AND fpl_team_id IS NOT NULL;`);
  }else{
    const ucols=(await dbAll('PRAGMA table_info(users)')).map(r=>r.name);
    if(!ucols.includes('recovery_code_hash'))
      sqlite.exec('ALTER TABLE users ADD COLUMN recovery_code_hash TEXT');
    if(!ucols.includes('google_sub'))
      sqlite.exec('ALTER TABLE users ADD COLUMN google_sub TEXT');
    if(!ucols.includes('fpl_team_id'))
      sqlite.exec('ALTER TABLE users ADD COLUMN fpl_team_id INTEGER');
    if(!ucols.includes('fpl_plan'))
      sqlite.exec('ALTER TABLE users ADD COLUMN fpl_plan TEXT');
    if(!ucols.includes('fpl_verified'))
      sqlite.exec('ALTER TABLE users ADD COLUMN fpl_verified INTEGER NOT NULL DEFAULT 0');
    if(!ucols.includes('fpl_session_enc'))
      sqlite.exec('ALTER TABLE users ADD COLUMN fpl_session_enc TEXT');
    sqlite.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique
      ON users(google_sub) WHERE google_sub IS NOT NULL`);
    sqlite.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_fpl_verified_team_unique
      ON users(fpl_team_id) WHERE fpl_verified=1 AND fpl_team_id IS NOT NULL`);
  }
  /* Owner-ordered one-time cleanup (2026-12-22): delete the «حساب تجربة»
     test account only. Guarded three ways: exact display name, not
     linked to any seeded Confederation row, and a marker so it can
     never run again against a future real account with that name.
     Dependent rows go first; every other account is untouched. */
  const testDelKey='delete_test_account_2026-12-22';
  if(!await dbGet('SELECT value FROM app_meta WHERE key=?',[testDelKey])){
    const testUsers=await dbAll(`SELECT u.id,u.email FROM users u
      WHERE u.name='حساب تجربة'
        AND NOT EXISTS (SELECT 1 FROM seed_people sp WHERE sp.claimed_by=u.id)`);
    for(const tu of testUsers){
      for(const t of ['sessions','states','points','challenge_scores',
          'cafcc_history','cafcc_locks'])
        await dbRun(`DELETE FROM ${t} WHERE user_id=?`,[tu.id]);
      await dbRun('DELETE FROM reset_codes WHERE email=?',[tu.email]);
      await dbRun('DELETE FROM users WHERE id=? AND name=?',
        [tu.id,'حساب تجربة']);
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[testDelKey,'done',Date.now()]);
  }
  for(const [oldName,newName] of PARTICIPANT_RENAMES){
    const oldRow=await dbGet('SELECT * FROM seed_people WHERE name=?',[oldName]);
    if(oldRow){
      const newRow=await dbGet('SELECT * FROM seed_people WHERE name=?',[newName]);
      if(!newRow){
        await dbRun('UPDATE seed_people SET name=? WHERE name=?',[newName,oldName]);
      }else if(!newRow.claimed_by){
        await dbRun('DELETE FROM seed_people WHERE name=?',[newName]);
        await dbRun('UPDATE seed_people SET name=? WHERE name=?',[newName,oldName]);
      }else if(!oldRow.claimed_by){
        await dbRun('DELETE FROM seed_people WHERE name=?',[oldName]);
      }else console.error('participant rename skipped, both rows claimed:',oldName,newName);
    }
    await dbRun(`UPDATE h2h_scores SET name=? WHERE name=? AND NOT EXISTS
      (SELECT 1 FROM h2h_scores h WHERE h.round=h2h_scores.round AND h.name=?)`,
      [newName,oldName,newName]);
    await dbRun('DELETE FROM h2h_scores WHERE name=?',[oldName]);
    /* Owner (2026-12-22): the new name everywhere, no exception. The
       account's own display name was still the old one, so every
       non-Confederation league and the challenges showed it. Rename
       the account itself; claim, points and data are untouched. */
    await dbRun('UPDATE users SET name=? WHERE name=?',[newName,oldName]);
  }
  for(const [n,pts] of SEED_PEOPLE){
    await dbRun('INSERT INTO seed_people(name,pts,claim_code_hash) VALUES(?,?,?) ON CONFLICT(name) DO NOTHING',
      [n,pts,CLAIM_CODE_HASHES[n]||null]);
    /* Refresh an unclaimed code hash (code rotation); never disturb a claim. */
    if(CLAIM_CODE_HASHES[n])
      await dbRun(`UPDATE seed_people SET claim_code_hash=?
        WHERE name=? AND claimed_by IS NULL`,[CLAIM_CODE_HASHES[n],n]);
  }
  /* Owner reset 2026-12-22 (once only, marker-guarded so a later
     restart can never zero legitimate Cross King points): void
     challenge weeks before CHALLENGE_RESET_BEFORE gave people points
     that were not theirs. Zero the official standings, drop the
     per-week server scores, and sanitise every stored challenge
     state (future Cross King picks kept). updated_at is bumped so
     clients pull the sanitised state over their stale local copy.
     Accounts, league squads and Confederation points are untouched. */
  const resetKey='challenge_reset_'+CHALLENGE_RESET_BEFORE;
  const done=await dbGet('SELECT value FROM app_meta WHERE key=?',[resetKey]);
  if(!done){
    await dbRun('DELETE FROM challenge_scores WHERE week<?',
      [CHALLENGE_RESET_BEFORE]);
    await dbRun(`UPDATE points SET total=0,gw_points=0,updated_at=?
      WHERE comp_id='challenges'`,[Date.now()]);
    for(const r of await dbAll(
        "SELECT user_id,state FROM states WHERE comp_id='challenges'")){
      let store=null;try{store=JSON.parse(r.state);}catch(e){}
      await dbRun(`UPDATE states SET state=?,updated_at=?
        WHERE user_id=? AND comp_id='challenges'`,
        [JSON.stringify(sanitizeChallengeStore(store)),Date.now(),r.user_id]);
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[resetKey,'done',Date.now()]);
  }
  /* Per-section challenges migration (once only, marker-guarded):
     existing unified Cross King picks are copied into EVERY section
     (picks may be from any league, so grouping by pick league would
     strand partial teams; duplicating loses nothing and sections
     then diverge independently). Legacy rows stay untouched for
     Android 4.0. Existing per-section rows are never overwritten. */
  const chalSectionKey='challenge_per_section_2026-12-22';
  if(!await dbGet('SELECT value FROM app_meta WHERE key=?',[chalSectionKey])){
    for(const r of await dbAll(
        "SELECT user_id,state,updated_at FROM states WHERE comp_id='challenges'")){
      let store=null;try{store=JSON.parse(r.state);}catch(e){}
      store=sanitizeChallengeStore(store||{});
      for(const section of CHALLENGE_SECTIONS)
        await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at)
          VALUES(?,?,?,?) ON CONFLICT(user_id,comp_id) DO NOTHING`,
          [r.user_id,challengeCompIdForSection(section),
           JSON.stringify({...store,section}),r.updated_at]);
    }
    for(const r of await dbAll(
        "SELECT * FROM points WHERE comp_id='challenges'"))
      for(const section of CHALLENGE_SECTIONS)
        await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
          VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id) DO NOTHING`,
          [r.user_id,challengeCompIdForSection(section),r.total,r.gw,
           r.gw_points,r.updated_at]);
    for(const r of await dbAll(
        'SELECT * FROM challenge_scores WHERE week>=?',[CHALLENGE_RESET_BEFORE])){
      if(String(r.week).includes(':'))continue;
      for(const section of CHALLENGE_SECTIONS)
        await dbRun(`INSERT INTO challenge_scores(user_id,week,points,detail,updated_at)
          VALUES(?,?,?,?,?) ON CONFLICT(user_id,week) DO NOTHING`,
          [r.user_id,section+':'+r.week,r.points,r.detail,r.updated_at]);
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[chalSectionKey,'done',Date.now()]);
  }
  /* Shared challenge team migration (once only, 2027-01-01): picks
     were independent per section; collapse to ONE team. Per user
     the newest updated_at among canonical + section rows wins
     (cafcc row counts only for claimed accounts, so private
     Confederation picks never leak into the shared team of a
     non-claimed account). Winner is written to canonical + every
     section mirror (cafcc only if claimed) with a bumped
     updated_at so clients pull it over stale local copies. */
  const chalSharedKey='challenge_shared_team_2027-01-01';
  if(!await dbGet('SELECT value FROM app_meta WHERE key=?',[chalSharedKey])){
    const rows=await dbAll(`SELECT user_id,comp_id,state,updated_at
      FROM states WHERE comp_id='challenges'
      OR comp_id LIKE 'challenges:%'`);
    const byUser=new Map();
    for(const r of rows){
      if(!byUser.has(r.user_id))byUser.set(r.user_id,[]);
      byUser.get(r.user_id).push(r);
    }
    for(const [uid,list] of byUser){
      const claimed=!!await claimForUser(uid);
      const usable=list.filter(r=>claimed||r.comp_id!=='challenges:cafcc');
      if(!usable.length)continue;
      usable.sort((a,b)=>(b.updated_at||0)-(a.updated_at||0));
      let store=null;try{store=JSON.parse(usable[0].state);}catch(e){}
      store=sanitizeChallengeStore(store||{});
      const at=Math.max(Date.now(),(usable[0].updated_at||0)+1);
      const targets=['challenges',...CHALLENGE_SECTIONS
        .filter(sec=>sec!=='cafcc'||claimed)
        .map(challengeCompIdForSection)];
      for(const compId of targets){
        const sec=challengeSectionOf(compId);
        await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at)
          VALUES(?,?,?,?) ON CONFLICT(user_id,comp_id)
          DO UPDATE SET state=excluded.state,
          updated_at=excluded.updated_at`,
          [uid,compId,JSON.stringify(sec?{...store,section:sec}:store),at]);
      }
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[chalSharedKey,'done',Date.now()]);
  }
  /* Owner correction 2026-12-22 (once only, marker-guarded): سند
     الرابطي never activated his group triple, yet it was counted in
     the round-3 lock — our error, not a pending decision. Remove the
     triple from his round-3 lock and from every recorded snapshot
     (so lock repair can never restore it), and refund it in his
     current state so it stays available for round 4 / the group
     stage, unconsumed. Squad, captain and every other participant
     are untouched; points/H2H are rewritten by the normal league
     recompute on next read, at captain x2 only. */
  const sanadKey='sanad_triple_round3_correction_2026-12-22';
  const sanadDone=await dbGet('SELECT value FROM app_meta WHERE key=?',[sanadKey]);
  if(!sanadDone){
    const seed=await dbGet(
      "SELECT claimed_by FROM seed_people WHERE name='سند الرابطي'");
    const uid=seed&&seed.claimed_by;
    if(uid){
      const off=snap=>{
        const clean=cafccNormalizeSnapshot(snap);
        clean.tripleGroups={active:false,usesLeft:1};
        return clean;
      };
      const lock=await dbGet(
        'SELECT snapshot FROM cafcc_locks WHERE user_id=? AND round=3',[uid]);
      if(lock){
        const snap=cafccParseSnapshot(lock.snapshot);
        if(snap)await dbRun(
          'UPDATE cafcc_locks SET snapshot=?,locked_at=? WHERE user_id=? AND round=3',
          [JSON.stringify(off(snap)),Date.now(),uid]);
      }
      for(const r of await dbAll(
          'SELECT at,snapshot FROM cafcc_history WHERE user_id=?',[uid])){
        const snap=cafccParseSnapshot(r.snapshot);
        if(snap&&(snap.tripleGroups.active||snap.tripleGroups.usesLeft<=0))
          await dbRun(`UPDATE cafcc_history SET snapshot=?
            WHERE user_id=? AND at=? AND snapshot=?`,
            [JSON.stringify(off(snap)),uid,r.at,r.snapshot]);
      }
      const stored=await dbGet(
        "SELECT state FROM states WHERE user_id=? AND comp_id='cafcc'",[uid]);
      if(stored){
        let st=null;try{st=JSON.parse(stored.state);}catch(e){}
        if(st&&typeof st==='object'){
          st.cafcc=st.cafcc||{};
          st.cafcc.tripleGroups={...(st.cafcc.tripleGroups||{}),
            active:false,usesLeft:1};
          await dbRun(`UPDATE states SET state=?,updated_at=?
            WHERE user_id=? AND comp_id='cafcc'`,
            [JSON.stringify(st),Date.now(),uid]);
        }
      }
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[sanadKey,'done',Date.now()]);
  }
  /* Owner round-3 H2H results (2026-12-22, once only): رينهو
     supplied the round points (current total minus the base he sent)
     and ordered them entered. Stored as his protected manual results
     (h2h_manual + h2h_scores) so recompute never overwrites them and
     the owner-only rule is unchanged. Marker-guarded: a restart or a
     later manual correction by رينهو is never reverted. */
  const h2hR3Key='h2h_round3_owner_results_2026-12-22';
  if(!await dbGet('SELECT value FROM app_meta WHERE key=?',[h2hR3Key])){
    const r3={"مختار": 130, "بشير": 128, "عبدو مقام": 125, "محمد Rm": 123, "محمد الكريوي": 109, "سند الرابطي": 106, "رينهو": 105, "عبد السلام": 103, "طلال": 100, "آدم": 98, "بيجا": 92, "أصيل": 91, "مالك": 91, "عبد الحميد": 67, "عبد المهيمن": 46, "أيوب المغربي": 0, "وهيب": 0, "أيوب al": 0};
    for(const [name,pts] of Object.entries(r3)){
      await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at)
        VALUES(3,?,?,?) ON CONFLICT(round,name)
        DO UPDATE SET pts=excluded.pts,updated_at=excluded.updated_at`,
        [name,pts,Date.now()]);
      await dbRun(`INSERT INTO h2h_manual(round,name,pts,updated_at)
        VALUES(3,?,?,?) ON CONFLICT(round,name)
        DO UPDATE SET pts=excluded.pts,updated_at=excluded.updated_at`,
        [name,pts,Date.now()]);
    }
    await dbRun(`INSERT INTO app_meta(key,value,updated_at) VALUES(?,?,?)
      ON CONFLICT(key) DO NOTHING`,[h2hR3Key,'done',Date.now()]);
  }
}
const dbReady=initDb();
dbReady.catch(e=>console.error('database init failed',e));

/* ---------- helpers ---------- */
const now=()=>Date.now();
const sha=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
function hashPassword(pw){
  const salt=crypto.randomBytes(16).toString('hex');
  const hash=crypto.scryptSync(pw,salt,64,{N:16384,r:8,p:1}).toString('hex');
  return `scrypt$16384$8$1$${salt}$${hash}`;
}
function verifyPassword(pw,stored){
  try{
    const [,N,r,p,salt,hash]=stored.split('$');
    const calc=crypto.scryptSync(pw,salt,64,{N:+N,r:+r,p:+p});
    return crypto.timingSafeEqual(calc,Buffer.from(hash,'hex'));
  }catch(e){return false;}
}
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e||'');
function passwordProblem(pw){
  if(!pw||pw.length<8)return 'الباسورد لازم 8 حروف على الأقل';
  if(!/[A-Za-z\u0600-\u06FF]/.test(pw)||!/[0-9]/.test(pw))return 'الباسورد لازم فيه حروف وأرقام';
  return '';
}
function validAvatar(a){
  if(a==null||a==='')return '';
  if(typeof a!=='string'||a.length>400000)return null; // ~300KB image
  if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a))return null;
  return a;
}
const cleanName=n=>String(n||'').trim().replace(/\s+/g,' ').slice(0,40);
function publicUser(u,claim){
  const out={id:u.id,email:u.email,name:participantName(u.name),avatar:u.avatar||'',fplTeamId:u.fpl_team_id||null,fplVerified:!!u.fpl_verified,googleLinked:!!u.google_sub};
  if(claim){out.claimedParticipant=claim.name;out.basePts=claim.pts;}
  return out;
}
const normalizeClaimCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^MRF/,'');
const claimCodeHash=c=>sha('mr-fantasy-claim:'+normalizeClaimCode(c));
/* Personal recovery code for every account (no email needed): shown
   once at registration / regeneration, only its hash is stored. This
   is the free password-recovery path for people outside the 18. */
const normalizeRecoveryCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const recoveryCodeHash=c=>sha('mr-fantasy-recovery:'+normalizeRecoveryCode(c));
function makeRecoveryCode(){
  const part=()=>crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MRF-REC-${part()}-${part()}-${part()}-${part()}`;
}
async function claimForUser(userId){
  return dbGet('SELECT name,pts,claimed_at FROM seed_people WHERE claimed_by=?',[userId]);
}
async function publicUserWithClaim(u){return publicUser(u,await claimForUser(u.id));}
/* Atomically claim exactly one seeded row. The conditional UPDATE is the
   one-time guarantee: a used code, or an account that already claimed a
   row, updates zero rows. Canonical participant name is kept for H2H. */
async function claimParticipant(user,code){
  const existing=await claimForUser(user.id);
  if(existing)return {ok:false,status:409,error:'حسابك مربوط أصلًا بصف '+existing.name};
  const normalized=normalizeClaimCode(code);
  if(normalized.length!==16)return {ok:false,status:400,error:'كود الاستلام غلط، اتأكد منه وحاول تاني'};
  const row=await dbGet('SELECT * FROM seed_people WHERE claim_code_hash=?',[claimCodeHash(code)]);
  if(!row)return {ok:false,status:400,error:'كود الاستلام غلط، اتأكد منه وحاول تاني'};
  if(row.claimed_by)return {ok:false,status:409,error:'الكود ده اتستخدم قبل كده وصف '+row.name+' بقى مربوط بحساب صاحبه'};
  const upd=await dbRun(`UPDATE seed_people SET claimed_by=?,claimed_at=?
    WHERE name=? AND claimed_by IS NULL`,[user.id,now(),row.name]);
  if(!upd.rowCount)return {ok:false,status:409,error:'الكود ده اتستخدم قبل كده'};
  await dbRun('UPDATE users SET name=? WHERE id=?',[row.name,user.id]);
  /* Preserve the supplied cumulative total as the account's starting
     Confederation total. Entering the old squad must never reset it. */
  const cur=await dbGet(`SELECT total FROM points WHERE user_id=? AND comp_id='cafcc'`,[user.id]);
  if(!cur||+cur.total<+row.pts)
    await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
      VALUES(?,'cafcc',?,2,NULL,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
      total=excluded.total,gw=excluded.gw,updated_at=excluded.updated_at`,
      [user.id,row.pts,now()]);
  const fresh=await dbGet('SELECT * FROM users WHERE id=?',[user.id]);
  return {ok:true,user:fresh,claim:{name:row.name,pts:row.pts}};
}
async function makeSession(userId){
  const token=crypto.randomBytes(32).toString('hex');
  await dbRun('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)',
    [sha(token),userId,now(),now()+90*864e5]);
  return token;
}
async function authUser(req){
  const m=/^Bearer\s+(.+)$/.exec(req.headers.authorization||'');
  if(!m)return null;
  const row=await dbGet(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?`,[sha(m[1]),now()]);
  return row||null;
}

/* ---- FPL link (official public API, Team ID only, no password) ----
   Owner request 2027-01-01: import his official FPL squad + points.
   Public endpoints only: entry / history / picks / bootstrap-static.
   Official FPL points are returned separately and never merged into
   Mr. Fantasy points or standings. */
const FPL_BASE='https://fantasy.premierleague.com/api';
let fplBootstrapCache={at:0,data:null};
async function fplJson(pathname,timeoutMs){
  /* Hard timeout so a slow official API never leaves the UI hanging
     on «جار تحميل» (owner 2027-01-02: «سنه عشان يحمل!»). */
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),timeoutMs||7000);
  try{
    const r=await fetch(FPL_BASE+pathname,
      {headers:{'User-Agent':'MrFantasy/4.4'},signal:ctrl.signal});
    if(!r.ok)throw new Error('FPL '+r.status);
    return await r.json();
  }finally{clearTimeout(timer);}
}
async function fplBootstrap(){
  if(fplBootstrapCache.data&&now()-fplBootstrapCache.at<600000)
    return fplBootstrapCache.data;
  const data=await fplJson('/bootstrap-static/');
  fplBootstrapCache={at:now(),data};return data;
}
let fplFixturesCache={at:0,data:null};
async function fplFixtures(){
  if(fplFixturesCache.data&&now()-fplFixturesCache.at<600000)
    return fplFixturesCache.data;
  const data=await fplJson('/fixtures/');
  fplFixturesCache={at:now(),data};return data;
}
async function fplSummary(teamId){
  const [entry,history,boot]=await Promise.all([
    fplJson('/entry/'+teamId+'/'),
    fplJson('/entry/'+teamId+'/history/'),
    fplBootstrap()]);
  const gw=entry.current_event||
    (history.current&&history.current.length?
      history.current[history.current.length-1].event:null);
  let picks=[];
  const nextGwEarly=((boot.events||[]).find(e=>e.is_next)||{}).id||null;
  let nextOpp={};
  try{
    const fx=await fplFixtures();
    const tm0=new Map((boot.teams||[]).map(t=>[t.id,t]));
    (fx||[]).filter(x=>x.event===nextGwEarly).forEach(x=>{
      nextOpp[x.team_h]=(tm0.get(x.team_a)||{}).short_name+' (H)';
      nextOpp[x.team_a]=(tm0.get(x.team_h)||{}).short_name+' (A)';});
  }catch(e){nextOpp={};}
  if(gw){
    const d=await fplJson('/entry/'+teamId+'/event/'+gw+'/picks/');
    const el=new Map((boot.elements||[]).map(e=>[e.id,e]));
    const tm=new Map((boot.teams||[]).map(t=>[t.id,t]));
    picks=(d.picks||[]).map(pk=>{
      const e=el.get(pk.element)||{};
      return {element:pk.element,name:e.web_name||('#'+pk.element),
        pos:e.element_type||null,team:(tm.get(e.team)||{}).short_name||'',
        position:pk.position,isCaptain:!!pk.is_captain,
        isVice:!!pk.is_vice_captain,multiplier:pk.multiplier,
        /* Public picks API omits selling_price; fall back to
           current price as a labelled estimate for planning. */
        sellingPrice:pk.selling_price!=null?pk.selling_price/10:
          (e.now_cost!=null?e.now_cost/10:null),
        price:e.now_cost!=null?e.now_cost/10:null,
        purchasePrice:pk.purchase_price!=null?pk.purchase_price/10:null,
        status:e.status||'a',chance:e.chance_of_playing_next_round,
        news:e.news||'',form:e.form!=null?+e.form:null,
        totalPoints:e.total_points!=null?e.total_points:null,
        nextOpp:nextOpp[e.team]||''};
    });
  }
  const cur=(history.current||[]).find(h=>h.event===gw)||{};
  const next=(boot.events||[]).find(e=>e.is_next)||null;
  /* Full official picture (owner: «يجيب كل حاجه والترتيب العالمي
     كله والدوريات الي فيه»): every classic/H2H league he is in with
     his rank/points/field size, GW-by-GW history, team value/bank,
     transfers + hits, chips used and still available. All from the
     public API by Team ID only; nothing merged into Mr. Fantasy. */
  const lg=entry.leagues||{};
  const mapLeague=(l,kind)=>({id:l.id,name:l.name||'',kind,
    leagueType:l.league_type||'',rank:l.entry_rank!=null?l.entry_rank:null,
    lastRank:l.entry_last_rank!=null?l.entry_last_rank:null,
    rankCount:l.rank_count!=null?l.rank_count:null,
    percentile:l.entry_percentile_rank!=null?l.entry_percentile_rank:null,
    startEvent:l.start_event||null,
    points:l.entry_points!=null?l.entry_points:
      ((l.active_phases&&l.active_phases[0])?l.active_phases[0].total:null)});
  const leagues=[...(lg.classic||[]).map(l=>mapLeague(l,'classic')),
    ...(lg.h2h||[]).map(l=>mapLeague(l,'h2h'))];
  const rounds=(history.current||[]).map(h=>({event:h.event,
    points:h.points,totalPoints:h.total_points,rank:h.rank,
    overallRank:h.overall_rank,bank:h.bank!=null?h.bank/10:null,
    value:h.value!=null?h.value/10:null,transfers:h.event_transfers,
    transfersCost:h.event_transfers_cost,benchPoints:h.points_on_bench}));
  const usedChips=(history.chips||[]).map(c=>({name:c.name,event:c.event}));
  const chipWindows=(boot.chips||[]).map(c=>({name:c.name,
    startEvent:c.start_event,stopEvent:c.stop_event,
    used:usedChips.some(u=>u.name===c.name&&
      u.event>=c.start_event&&u.event<=c.stop_event)}));
  /* Free transfers for next GW, simulated from official history
     (banking up to 5; wildcard/free-hit weeks do not consume FTs).
     Labelled an estimate in the UI; official site is the truth. */
  let freeTransfers=1;
  const chipAt={};(history.chips||[]).forEach(c=>{chipAt[c.event]=c.name;});
  (history.current||[]).slice().sort((a,b)=>a.event-b.event).forEach(h=>{
    if(h.event===1){freeTransfers=1;return;}
    const chip=chipAt[h.event];
    if(chip==='wildcard'||chip==='freehit'){freeTransfers=Math.min(5,freeTransfers+1);return;}
    const used=h.event_transfers||0;
    freeTransfers=used>=freeTransfers?1:Math.min(5,freeTransfers-used+1);
  });
  return {teamId:+teamId,teamName:entry.name||'',freeTransfers,
    manager:((entry.player_first_name||'')+' '+(entry.player_last_name||'')).trim(),
    gameweek:gw,gwPoints:cur.points!=null?cur.points:null,
    totalPoints:entry.summary_overall_points!=null?entry.summary_overall_points:
      (cur.total_points!=null?cur.total_points:null),
    overallRank:entry.summary_overall_rank||null,
    gwRank:entry.summary_event_rank||null,
    teamValue:cur.value!=null?cur.value/10:
      (entry.last_deadline_value!=null?entry.last_deadline_value/10:null),
    bank:cur.bank!=null?cur.bank/10:
      (entry.last_deadline_bank!=null?entry.last_deadline_bank/10:null),
    totalTransfers:entry.last_deadline_total_transfers!=null?
      entry.last_deadline_total_transfers:null,
    leagues,rounds,usedChips,chipWindows,
    pastSeasons:(history.past||[]).map(p=>({season:p.season_name,
      totalPoints:p.total_points,rank:p.rank})),
    nextDeadline:next?next.deadline_time:null,
    nextGameweek:next?next.id:null,picks};
}
/* EPL global ranking = official FPL ranking (owner 2027-01-01:
   «لا خليه ترتيب عالمي fpl» + «مش هتعمل خانتين فيها نقاطنا
   ونقاطهم»). Only linked teams, official points/rank only;
   our-rules points never enter this table. */
const fplEntryCache=new Map();
async function fplEntryCached(teamId){
  const hit=fplEntryCache.get(teamId);
  if(hit&&now()-hit.at<300000)return hit.data;
  const data=await fplJson('/entry/'+teamId+'/');
  fplEntryCache.set(teamId,{at:now(),data});return data;
}
async function fplGlobalRanking(meUserId){
  const rows=await dbAll(
    'SELECT id,name,avatar,fpl_team_id FROM users WHERE fpl_team_id IS NOT NULL',[]);
  const people=[];
  for(const u of rows){
    try{
      const e=await fplEntryCached(+u.fpl_team_id);
      people.push({key:'user:'+u.id,name:participantName(u.name),
        avatar:u.avatar||'',teamName:e.name||'',
        fplTeamId:+u.fpl_team_id,
        gwPoints:e.summary_event_points!=null?e.summary_event_points:null,
        overallPts:e.summary_overall_points!=null?e.summary_overall_points:null,
        overallRank:e.summary_overall_rank||null,
        me:u.id===meUserId});
    }catch(err){/* linked but FPL unreachable: no invented points */}
  }
  people.sort((a,b)=>(b.overallPts??-1)-(a.overallPts??-1)
    ||(a.overallRank||1e12)-(b.overallRank||1e12));
  let rank=0,prev=null;
  people.forEach((p,i)=>{if(prev===null||p.overallPts!==prev){rank=i+1;prev=p.overallPts;}p.rank=rank;});
  const meRow=people.find(p=>p.me)||null;
  const meUser=await dbGet('SELECT fpl_team_id FROM users WHERE id=?',[meUserId]);
  return {source:'fpl-official',participants:people.length,
    meLinked:!!(meUser&&meUser.fpl_team_id),me:meRow,people};
}
/* Easy FPL link (owner 2027-01-01: «انا عايز طريقة سهله اقولها
   للناس»): find a team by its exact-ish name + overall rank in the
   official Overall standings (league 314), so people who do not
   know their Team ID can still link. Bounded search: at most 121
   standings pages around the stated rank, 8 at a time, each page
   cached 5 minutes. Ties on total points can push a team many
   pages past rank/50, hence the wide window. No password ever;
   the user confirms the found team before anything is linked. */
const fplOverallPageCache=new Map();
async function fplOverallPage(page){
  const hit=fplOverallPageCache.get(page);
  if(hit&&now()-hit.at<300000)return hit.rows;
  try{
    const d=await fplJson('/leagues-classic/314/standings/?page_standings='+page,6000);
    const rows=((d.standings||{}).results)||[];
    if(fplOverallPageCache.size>400)fplOverallPageCache.clear();
    fplOverallPageCache.set(page,{at:now(),rows,hasNext:!!(d.standings||{}).has_next});
    return rows;
  }catch(e){
    if(hit)return hit.rows; /* stale page beats a hanging spinner */
    throw e;
  }
}
/* Full official Overall ranking for everyone (owner 2027-01-02:
   «مش لازم الناس تكون منزله اعرض كله»): page through the whole
   FPL Overall league (314), 50 teams a page, not only teams linked
   in Mr. Fantasy. Jump-to-my-page uses the linked entry's official
   rank; ties can shift a team a few pages, so the UI says so. */
async function fplOverallStandings(meTeamId,page,mine){
  let pg=Math.min(300000,Math.max(1,parseInt(page,10)||1));
  /* Ties push a team pages past rank/50 (Omar: rank 557218 sits on
     the page after the estimate), so «روح لصفحتي» searches a few
     pages around the estimate for the exact entry. */
  if(mine&&meTeamId){
    try{const e=await fplEntryCached(+meTeamId);
      const rank=e.summary_overall_rank||0;
      const est=Math.max(1,Math.floor((rank-1)/50)+1);
      /* Omar sat 22 pages past the estimate inside a huge tie
         block, so scan up to 80 pages forward in parallel batches;
         pages are cached 5 minutes. Not found: land on the
         estimate page and the UI pins his row on top. */
      pg=est;
      outer:
      for(let start=est;start<=est+80;start+=16){
        const batch=[];
        for(let cand=start;cand<Math.min(start+16,est+81);cand++)batch.push(cand);
        const pages=await Promise.all(batch.map(async cand=>{
          try{return {cand,rows:await fplOverallPage(cand)};}
          catch(e){return {cand,rows:[]};}}));
        for(const {cand,rows} of pages)
          if(rows.some(x=>+x.entry===+meTeamId)){pg=cand;break outer;}
      }
    }catch(err){/* fall through to the requested page */}
  }
  /* First load must show page 1 immediately: fetch rows and the
     linked entry in parallel, never search the user's tie block
     unless mine=1 was explicitly requested. */
  const [rows,meEntry]=await Promise.all([
    fplOverallPage(pg),
    meTeamId?fplEntryCached(+meTeamId).catch(()=>null):Promise.resolve(null)]);
  const hit=fplOverallPageCache.get(pg);
  let me=null;
  if(meTeamId&&meEntry){
    try{const e=meEntry;
      const rank=e.summary_overall_rank||null;
      const overall=(e.leagues&&e.leagues.classic||[]).find(l=>+l.id===314);
      me={entry:+meTeamId,teamName:e.name||'',
        rank,total:e.summary_overall_points!=null?e.summary_overall_points:null,
        gwPoints:e.summary_event_points!=null?e.summary_event_points:null,
        participants:overall&&overall.rank_count?overall.rank_count:null,
        myPage:rank?Math.max(1,Math.floor((rank-1)/50)+1):null};
    }catch(err){/* official unreachable: page rows still shown */}
  }
  return {page:pg,hasNext:hit?!!hit.hasNext:rows.length===50,me,
    rows:rows.map(r=>({rank:r.rank,lastRank:r.last_rank,entry:r.entry,
      teamName:r.entry_name||'',manager:r.player_name||'',
      gwPoints:r.event_total!=null?r.event_total:null,
      total:r.total!=null?r.total:null,
      isMe:meTeamId!=null&&+r.entry===+meTeamId}))};
}
function fplNormName(v){
  return String(v||'').toLowerCase()
    .replace(/[ً-ٰٟ]/g,'').replace(/ـ/g,'')
    .replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
async function fplFindTeam(teamName,overallRank){
  const want=fplNormName(teamName);
  const center=Math.max(1,Math.floor((overallRank-1)/50)+1);
  const lo=Math.max(1,center-60),hi=center+60;
  const pages=[];for(let p=lo;p<=hi;p++)pages.push(p);
  const matches=[];let searched=0;
  for(let i=0;i<pages.length;i+=8){
    const batch=await Promise.all(pages.slice(i,i+8).map(async p=>{
      try{return await fplOverallPage(p);}catch(e){return[];}}));
    searched+=batch.length;
    for(const rows of batch)for(const r of rows){
      const name=fplNormName(r.entry_name);
      if(name===want||(want.length>=4&&name.includes(want)))
        matches.push({entry:+r.entry,teamName:r.entry_name||'',
          manager:r.player_name||'',total:r.total!=null?r.total:null,
          gwPoints:r.event_total!=null?r.event_total:null,
          rank:r.rank!=null?r.rank:null,
          lastRank:r.last_rank!=null?r.last_rank:null,
          exact:name===want});
    }
  }
  const seen=new Set();
  const out=matches.filter(m=>!seen.has(m.entry)&&seen.add(m.entry))
    .sort((a,b)=>(b.exact-a.exact)||((a.rank||1e12)-(b.rank||1e12)))
    .slice(0,20);
  return {matches:out,searchedPages:searched,centerPage:center};
}
async function fplLeagueStandings(teamId,kind,leagueId,page){
  /* Only leagues the linked team actually belongs to (checked against
     its own entry), one public standings page at a time (50 rows).
     Huge public leagues are paged, never dumped whole. */
  const entry=await fplJson('/entry/'+teamId+'/');
  const mine=[...((entry.leagues||{}).classic||[]).map(l=>({...l,kind:'classic'})),
    ...((entry.leagues||{}).h2h||[]).map(l=>({...l,kind:'h2h'}))];
  const lg=mine.find(l=>+l.id===+leagueId&&l.kind===kind);
  if(!lg)throw Object.assign(new Error('league not yours'),{status:404});
  const pg=Math.min(300000,Math.max(1,parseInt(page,10)||1));
  const d=await fplJson('/leagues-'+kind+'/'+leagueId+
    '/standings/?page_standings='+pg);
  const st=d.standings||{};
  return {leagueId:+leagueId,kind,name:(d.league||{}).name||lg.name||'',
    myRank:lg.entry_rank!=null?lg.entry_rank:null,
    rankCount:lg.rank_count!=null?lg.rank_count:null,
    page:st.page||pg,hasNext:!!st.has_next,
    rows:(st.results||[]).map(r=>({rank:r.rank,lastRank:r.last_rank,
      entry:r.entry,teamName:r.entry_name||'',manager:r.player_name||'',
      gwPoints:r.event_total!=null?r.event_total:null,
      total:r.total!=null?r.total:null,
      played:r.matches_played!=null?r.matches_played:null,
      won:r.matches_won!=null?r.matches_won:null,
      drawn:r.matches_drawn!=null?r.matches_drawn:null,
      lost:r.matches_lost!=null?r.matches_lost:null,
      isMe:+r.entry===+teamId}))};
}
/* ---- FPL team planner (planning only, never sent to FPL) ----
   Owner request 2027-01-01: manage the imported team like the
   planner apps — pitch, captain/vice, swaps, planned transfers
   with bank/hit, saved on our server. No FPL password exists in
   this system, so nothing can or will be submitted to the
   official account; the UI says so plainly. */
async function fplMarket(){
  const boot=await fplBootstrap();
  const tm=new Map((boot.teams||[]).map(t=>[t.id,t]));
  return (boot.elements||[]).map(e=>({element:e.id,name:e.web_name,
    pos:e.element_type,team:(tm.get(e.team)||{}).short_name||'',
    teamId:e.team,price:e.now_cost/10,status:e.status||'a',
    chance:e.chance_of_playing_next_round,news:e.news||'',
    form:e.form!=null?+e.form:null,totalPoints:e.total_points}));
}
function fplPlanCheck(summary,market,body){
  const picks=Array.isArray(body.picks)?body.picks:[];
  if(picks.length!==15)return{error:'الخطة لازم تكون 15 لاعب'};
  const byEl=new Map(market.map(m=>[m.element,m]));
  const seen=new Set(),posCount={},clubCount={};
  let captain=0,vice=0;
  for(const pk of picks){
    const m=byEl.get(+pk.element);
    if(!m)return{error:'لاعب مش موجود في السوق الرسمي'};
    if(seen.has(m.element))return{error:'لاعب مكرر في الخطة'};
    seen.add(m.element);
    if(pk.position>=1&&pk.position<=11)posCount[m.pos]=(posCount[m.pos]||0)+1;
    clubCount[m.teamId]=(clubCount[m.teamId]||0)+1;
    if(clubCount[m.teamId]>3)return{error:'أكتر من 3 لعيبة من '+m.team};
    if(pk.isCaptain)captain++;
    if(pk.isVice)vice++;
    if((pk.isCaptain||pk.isVice)&&pk.position>11)
      return{error:'الكابتن والنائب لازم يكونوا أساسيين'};
  }
  const xi=picks.filter(p=>p.position>=1&&p.position<=11);
  if(xi.length!==11||new Set(picks.map(p=>p.position)).size!==15)
    return{error:'الأساسيين لازم يكونوا 11 بمراكز مظبوطة'};
  if(posCount[1]!==1||(posCount[2]||0)<3||(posCount[3]||0)<2||(posCount[4]||0)<1)
    return{error:'تشكيلة مش قانونية: حارس و3 دفاع و2 وسط ومهاجم على الأقل'};
  if(captain!==1||vice!==1)return{error:'اختار كابتن واحد ونائب واحد'};
  const orig=new Map((summary.picks||[]).map(p=>[p.element,p]));
  const out=[...orig.keys()].filter(el=>!seen.has(el));
  const inn=[...seen].filter(el=>!orig.has(el));
  const sellOut=out.reduce((a,el)=>a+(orig.get(el).sellingPrice||0),0);
  const buyIn=inn.reduce((a,el)=>a+(byEl.get(el).price||0),0);
  const bank=Math.round(((summary.bank||0)+sellOut-buyIn)*10)/10;
  if(bank<0)return{error:'البنك مش مكفي، ناقص '+Math.abs(bank).toFixed(1)};
  const chip=body.chip||null;
  if(chip){
    const w=(summary.chipWindows||[]).find(c=>c.name===chip&&!c.used&&
      summary.nextGameweek>=c.startEvent&&summary.nextGameweek<=c.stopEvent);
    if(!w)return{error:'الخاصية دي مش متاحة للجولة الجاية'};
  }
  const transfers=inn.length;
  const hit=(chip==='wildcard'||chip==='freehit')?0:
    Math.max(0,transfers-(summary.freeTransfers||1))*4;
  return{plan:{teamId:summary.teamId,gameweek:summary.nextGameweek,
    picks:picks.map(p=>({element:+p.element,position:+p.position,
      isCaptain:!!p.isCaptain,isVice:!!p.isVice})),
    chip,transfers,hit,bank,savedAt:now()}};
}
/* ---- FPL official login (email+password, secure box) ----
   Owner approved 2027-01-01 after being told PL bot protection may
   block server login. Password is used in memory only for the
   official Premier League OIDC (PingOne pi.flow) attempt and is
   NEVER stored or logged. Only encrypted tokens are stored
   (AES-256-GCM). Key: explicit FPL_SESSION_KEY env if set
   (32-byte hex/base64), otherwise derived via HKDF-SHA256 from
   the existing DATABASE_URL secret with a feature-specific
   context, so no new env step is needed in production. Rotating
   that secret invalidates stored sessions; users log in again. Current PL flow
   starts with a Protect SDK browser-signal screen; a server cannot
   forge it, so login may stop there with a plain Arabic error and
   nothing is linked. Verified link = team proven by official
   session (/api/me/ + my-team); ID/name link stays unverified. */
const FPL_OIDC={authority:'https://account.premierleague.com/as',
  clientId:'bfcbaf69-aade-4c1b-8f00-c1cb8a193030',
  redirectUri:'https://fantasy.premierleague.com/'};
function fplSessionKey(){
  const raw=process.env.FPL_SESSION_KEY||'';
  if(raw){
    let buf=null;
    if(/^[0-9a-fA-F]{64}$/.test(raw))buf=Buffer.from(raw,'hex');
    else{try{buf=Buffer.from(raw,'base64');}catch(e){buf=null;}}
    return buf&&buf.length===32?buf:null;
  }
  const base=process.env.DATABASE_URL||'';
  if(!base)return null;
  return Buffer.from(crypto.hkdfSync('sha256',base,
    'mr-fantasy-fpl-session-salt-v1','mr-fantasy:fpl-session-key:v1',32));
}
function fplEncryptSession(obj){
  const key=fplSessionKey();if(!key)throw new Error('no-key');
  const iv=crypto.randomBytes(12);
  const c=crypto.createCipheriv('aes-256-gcm',key,iv);
  const enc=Buffer.concat([c.update(JSON.stringify(obj),'utf8'),c.final()]);
  return ['v1',iv.toString('base64'),c.getAuthTag().toString('base64'),
    enc.toString('base64')].join('.');
}
function fplDecryptSession(text){
  const key=fplSessionKey();if(!key||!text)return null;
  try{
    const [v,iv,tag,enc]=String(text).split('.');
    if(v!=='v1')return null;
    const d=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(iv,'base64'));
    d.setAuthTag(Buffer.from(tag,'base64'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(enc,'base64')),
      d.final()]).toString('utf8'));
  }catch(e){return null;}
}
async function fplOfficialLogin(email,password){
  if(!fplSessionKey()){
    const e=new Error('دخول الفانتازي الرسمي لسه مش متفعل على السيرفر، اربط برقم فريقك للعرض دلوقتي');
    e.code='FPL_LOGIN_NOT_CONFIGURED';throw e;}
  const verifier=crypto.randomBytes(32).toString('base64url');
  const challenge=crypto.createHash('sha256').update(verifier)
    .digest('base64url');
  const q=new URLSearchParams({client_id:FPL_OIDC.clientId,
    response_type:'code',scope:'openid profile email offline_access',
    redirect_uri:FPL_OIDC.redirectUri,response_mode:'pi.flow',
    code_challenge:challenge,code_challenge_method:'S256'});
  let step;
  try{
    const r=await fetch(FPL_OIDC.authority+'/authorize?'+q,
      {headers:{'User-Agent':'Mozilla/5.0','Accept':'application/json'}});
    if(!r.ok)throw new Error('oidc '+r.status);
    step=await r.json();
  }catch(e){
    const err=new Error('موقع الدوري الإنجليزي مش بيرد على الدخول دلوقتي، حاول كمان شوية');
    err.code='FPL_LOGIN_UNREACHABLE';throw err;}
  /* DaVinci flow: walk screens. A Protect SDK screen needs a real
     browser signal we cannot and will not forge. Username/password
     screens (if PL ever serves them to pi.flow) are answered in
     memory only; the password variable dies with this call. */
  for(let i=0;i<8;i++){
    const text=JSON.stringify(step||{});
    if(step&&step.code&&step.state!==undefined||step&&step.authorization_code){
      const code=step.code||step.authorization_code;
      const tr=await fetch(FPL_OIDC.authority+'/token',{method:'POST',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({grant_type:'authorization_code',code,
          redirect_uri:FPL_OIDC.redirectUri,client_id:FPL_OIDC.clientId,
          code_verifier:verifier})});
      if(!tr.ok)break;
      const tok=await tr.json();
      if(tok.access_token)return{accessToken:tok.access_token,
        refreshToken:tok.refresh_token||null,
        expiresAt:now()+((tok.expires_in||3600)*1000)};
      break;
    }
    if(/protectsdk/i.test(text)){
      const e=new Error('حماية موقع الدوري الإنجليزي منعت الدخول من السيرفر وطلبت تحقق متصفح، فالدخول بالإيميل والباسورد مش شغال من عندنا دلوقتي. اربط برقم فريقك أو اسم فريقك وترتيبك للعرض، وده غير موثق');
      e.code='FPL_LOGIN_BOT_PROTECTION';throw e;}
    const fields=[];
    const walk=v=>{if(!v||typeof v!=='object')return;
      if(v.propertyName)fields.push(String(v.propertyName));
      Object.values(v).forEach(walk);};
    walk(step&&step.screen);
    const params={};
    let answered=false;
    for(const f of fields){
      if(/user|email|login/i.test(f)){params[f]=email;answered=true;}
      if(/pass/i.test(f)){params[f]=password;answered=true;}
    }
    if(!answered)break;
    const href=step._links&&step._links.self&&step._links.self.href;
    if(!href)break;
    const r=await fetch(href,{method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json',
        'User-Agent':'Mozilla/5.0'},
      body:JSON.stringify({id:step.id,interactionId:step.interactionId,
        eventName:'continue',parameters:params})});
    if(!r.ok)break;
    step=await r.json().catch(()=>null);
    if(!step)break;
  }
  const e=new Error('الدخول الرسمي ما كملش، اتأكد من الإيميل والباسورد أو حماية الموقع منعتنا. مفيش حاجة اتحفظت');
  e.code='FPL_LOGIN_FAILED';throw e;
}
async function fplAccessToken(user){
  const sess=fplDecryptSession(user.fpl_session_enc);
  if(!sess)throw new Error('no-session');
  if(sess.accessToken&&sess.expiresAt&&sess.expiresAt>now()+60000)
    return sess.accessToken;
  if(!sess.refreshToken)throw new Error('session-expired');
  const tr=await fetch(FPL_OIDC.authority+'/token',{method:'POST',
    headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'refresh_token',
      refresh_token:sess.refreshToken,client_id:FPL_OIDC.clientId})});
  if(!tr.ok)throw new Error('session-expired');
  const tok=await tr.json();
  const next={accessToken:tok.access_token,
    refreshToken:tok.refresh_token||sess.refreshToken,
    expiresAt:now()+((tok.expires_in||3600)*1000)};
  await dbRun('UPDATE users SET fpl_session_enc=? WHERE id=?',
    [fplEncryptSession(next),user.id]);
  return next.accessToken;
}
async function fplAuthedJson(user,pathname,opts){
  const token=await fplAccessToken(user);
  const r=await fetch(FPL_BASE+pathname,{method:(opts&&opts.method)||'GET',
    headers:{'User-Agent':'MrFantasy/4.2',
      'X-API-Authorization':'Bearer '+token,
      ...(opts&&opts.body?{'Content-Type':'application/json'}:{})},
    body:opts&&opts.body?JSON.stringify(opts.body):undefined});
  const data=await r.json().catch(()=>null);
  if(!r.ok){const e=new Error('FPL official '+r.status);
    e.status=r.status;e.data=data;throw e;}
  return data;
}
/* ---- Google sign-in (OAuth 2.0 authorization code) ----
   Needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET in Vercel env vars
   (free Google Cloud OAuth client; redirect URI must be
   https://mr-fantasy-server.vercel.app/auth/google/callback).
   Until those exist /auth/google/config reports enabled:false and
   the button stays hidden. No secret ever lives in code. */
const googleCfg=()=>({id:process.env.GOOGLE_CLIENT_ID||'',
  secret:process.env.GOOGLE_CLIENT_SECRET||'',
  redirect:process.env.GOOGLE_REDIRECT_URI||
    'https://mr-fantasy-server.vercel.app/auth/google/callback'});
const googleState=()=>{
  const ts=String(now());
  const mac=crypto.createHmac('sha256',googleCfg().secret)
    .update('mf-google:'+ts).digest('hex');
  return ts+'.'+mac;
};
function googleStateOk(state){
  const [ts,mac]=String(state||'').split('.');
  if(!ts||!mac||now()-+ts>600000)return false;
  const want=crypto.createHmac('sha256',googleCfg().secret)
    .update('mf-google:'+ts).digest('hex');
  return secretEqual(mac,want);
}
async function googleUserFromCode(code){
  const cfg=googleCfg();
  const tr=await fetch('https://oauth2.googleapis.com/token',{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({code,client_id:cfg.id,client_secret:cfg.secret,
      redirect_uri:cfg.redirect,grant_type:'authorization_code'})});
  if(!tr.ok)throw new Error('google token '+tr.status);
  const tok=await tr.json();
  const ur=await fetch('https://openidconnect.googleapis.com/v1/userinfo',
    {headers:{Authorization:'Bearer '+tok.access_token}});
  if(!ur.ok)throw new Error('google userinfo '+ur.status);
  return ur.json();
}
async function linkGoogleUser(profile){
  const email=String(profile.email||'').trim().toLowerCase();
  if(!profile.sub||!validEmail(email)||profile.email_verified===false)
    throw new Error('google profile incomplete');
  let user=await dbGet('SELECT * FROM users WHERE google_sub=?',[profile.sub]);
  if(user)return user;
  user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
  if(user){
    /* Same verified email: link to the existing account so squads,
       points and any claimed Confederation row are preserved. */
    await dbRun(`UPDATE users SET google_sub=?,
      avatar=CASE WHEN avatar='' THEN ? ELSE avatar END WHERE id=?`,
      [profile.sub,String(profile.picture||'').slice(0,500),user.id]);
  }else{
    const ins=await dbRun(`INSERT INTO users(email,name,avatar,pw_hash,
      recovery_code_hash,created_at,google_sub) VALUES(?,?,?,?,?,?,?) RETURNING id`,
      [email,participantName(cleanName(profile.name))||email.split('@')[0],
       String(profile.picture||'').slice(0,500),
       hashPassword(crypto.randomBytes(24).toString('hex')),
       recoveryCodeHash(makeRecoveryCode()),now(),profile.sub]);
    user=await dbGet('SELECT * FROM users WHERE id=?',[ins.rows[0].id]);
    return user;
  }
  return dbGet('SELECT * FROM users WHERE id=?',[user.id]);
}
/* simple rate limit: 20 auth attempts / 10 min / ip+email */
const hits=new Map();
function rateLimited(key){
  const t=now(),arr=(hits.get(key)||[]).filter(x=>t-x<600000);
  arr.push(t);hits.set(key,arr);
  return arr.length>20;
}
function secretEqual(a,b){
  if(!a||!b)return false;
  return crypto.timingSafeEqual(Buffer.from(sha(a),'hex'),Buffer.from(sha(b),'hex'));
}
async function isAdminRequest(req){
  const adminToken=req.headers['x-admin-token']||'';
  if(secretEqual(adminToken,ADMIN_STATS_TOKEN))return true;
  const ownerClaimCode=req.headers['x-owner-claim-code']||'';
  if(ownerClaimCode){
    const row=await dbGet('SELECT claim_code_hash FROM seed_people WHERE name=?',
      [ADMIN_PARTICIPANT_NAME]);
    if(row&&secretEqual(claimCodeHash(ownerClaimCode),row.claim_code_hash))return true;
  }
  const user=await authUser(req);
  if(!user)return false;
  const claim=await claimForUser(user.id);
  return !!claim&&claim.name===ADMIN_PARTICIPANT_NAME;
}
async function isOwnerUser(user){
  if(!user)return false;
  const claim=await claimForUser(user.id);
  return !!claim&&claim.name===ADMIN_PARTICIPANT_NAME;
}
async function writeH2hScores(round,scores){
  const valid=new Set(SEED_PEOPLE.map(x=>x[0]));
  for(const [rawName,pts] of Object.entries(scores||{})){
    const name=participantName(rawName);
    if(valid.has(name)&&Number.isFinite(+pts))
      await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at) VALUES(?,?,?,?)
        ON CONFLICT(round,name) DO UPDATE SET pts=excluded.pts,updated_at=excluded.updated_at`,
        [round,name,+pts,now()]);
      await dbRun(`INSERT INTO h2h_manual(round,name,pts,updated_at) VALUES(?,?,?,?)
        ON CONFLICT(round,name) DO UPDATE SET pts=excluded.pts,updated_at=excluded.updated_at`,
        [round,name,+pts,now()]);
  }
}
/* Android 4.1 embedded UI ignores /leagues/cafcc h2h entirely: its
   table and score inputs read only local state cafcc.h2hScores,
   synced through /me/state. Official results must therefore travel
   inside every user's cafcc state, or Android shows zeros/'—' while
   iPhone/web (which read srv.h2h) show them. Server-authoritative:
   official scores replace whatever the client stored. */
async function officialH2hScores(){
  const scores={};
  for(const row of await dbAll('SELECT round,name,pts FROM h2h_scores')){
    scores[row.round]=scores[row.round]||{};
    scores[row.round][row.name]=+row.pts;
  }
  return scores;
}
async function mergeOfficialH2hIntoState(state){
  const scores=await officialH2hScores();
  if(!Object.keys(scores).length)return state;
  const out=(state&&typeof state==='object')?state:{};
  out.cafcc=(out.cafcc&&typeof out.cafcc==='object')?out.cafcc:{};
  out.cafcc.h2hScores=scores;
  return out;
}
/* ---------- owner's manual Confederation stats (server-driven) ----------
   The non-live scoring items (defensive contributions: recoveries /
   duels, shots, dribbles, pass 90%, rating rank, penalty conceded,
   error leading to goal, own-goal / penalty-won assists) are supplied
   by the league owner each round. They are stored here in the database
   and merged into GET /cafcc/live players[].rounds[round], in exactly
   the stat fields the already-installed app (Android 3.7 / iPhone PWA)
   scores and breaks down line by line. So a round update is one
   owner-only POST to this server: no new APK, no app update, and the
   points appear on the next poll (~15s in app, 45s live cache here
   bypassed because the merge happens after the cached live feed).
   Posting a round replaces that round's manual list wholesale, so
   re-posting the same round is idempotent and corrections are safe. */
const CAFCC_MANUAL_FIELDS=['recoveries','duelsWon','shots','dribbles',
  'pass90','ratingRank','penConceded','errorLeadingGoal','assists'];
async function cafccManualData(){
  try{
    const row=await dbGet('SELECT data,updated_at FROM cafcc_manual WHERE id=1');
    if(!row)return {rounds:{},updatedAt:null};
    const data=JSON.parse(row.data||'{}');
    return {rounds:(data&&data.rounds)||{},
      updatedAt:row.updated_at==null?null:+row.updated_at};
  }catch(e){return {rounds:{},updatedAt:null};}
}
function cleanManualPlayers(list){
  if(!Array.isArray(list)||list.length>600)return null;
  const out=[];
  for(const item of list){
    if(!item||typeof item!=='object')return null;
    const name=String(item.name||'').trim().slice(0,80);
    const teamName=String(item.teamName||'').trim().slice(0,80);
    if(!name||!teamName)return null;
    const stats={};
    for(const f of CAFCC_MANUAL_FIELDS){
      const v=item.stats?item.stats[f]:null;
      if(v==null)continue;
      const n=+v;
      if(!Number.isFinite(n)||n<0||n>200)return null;
      if(f==='ratingRank'&&(!Number.isInteger(n)||n<1||n>3))return null;
      if(f==='pass90')stats[f]=n?1:0;
      else stats[f]=Math.round(n);
    }
    if(!Object.keys(stats).length)continue;
    out.push({name,teamName,stats});
  }
  return out;
}
/* Merge manual stats into a live payload (mutates a copy of players).
   Manual fields are disjoint from the ESPN easy stats except assists,
   where a manual assist (own-goal / penalty-won) adds on top. A manual
   player missing from the live feed is added so the app still scores
   him; the app matches by latin name + team. */
/* Manual names that differ from the ESPN roster name for the same
   player (owner-confirmed similar names, 2026-12-21/22). Keyed by
   normalized manual name, valued by normalized ESPN name. Without
   this the manual record stays separate with minutes 0 and, coming
   last in the feed, overwrites the ESPN record in the app and in
   the league recompute, wiping minutes/goals/assists/clean sheet. */
const CAFCC_MANUAL_ALIASES={
  'fernando lopes de almeida':'fernandinho',
  'tchimba':'dago tshibamba samu',
  'pascal missindo':'pascal gaudence msindo',
  'sidi diara':'sidy diarra',
  'yona jeffrey':'yonna geoffrey amosi',
  'hamad':'said hemed',
  'tylo sanger':'tylo jordan sanger',
  'mokhtar ndiaye':'mouctar ndiaye',
  'abdoul ouattara':'abdoul fatahou ouattara'};
function mergeCafccManual(live,manual){
  const rounds=(manual&&manual.rounds)||{};
  const roundNums=Object.keys(rounds).map(Number).filter(r=>r>=3);
  if(!roundNums.length)return live;
  const players=(live.players||[]).map(p=>({...p,rounds:{...(p.rounds||{})}}));
  /* Team-name variants must merge, not duplicate: the owner posts
     e.g. "Maniema Union" / "Black Bulls" / "Primeiro de Agosto"
     while ESPN says "AS Maniema Union" / "Associacao Black Bulls" /
     "CD Primeiro de Agosto". Key by normalized name + team id. */
  const teamKey=team=>CAFCC_TEAMS[cafccNorm(team)]||cafccNorm(team);
  const keyOf=(name,team)=>{
    const n=cafccNorm(name);
    return (CAFCC_MANUAL_ALIASES[n]||n)+'|'+teamKey(team);
  };
  const byKey=new Map(players.map(p=>[keyOf(p.name,p.teamName),p]));
  for(const r of roundNums){
    for(const mp of rounds[r]||[]){
      let rec=byKey.get(keyOf(mp.name,mp.teamName));
      if(!rec){
        rec={fotmobId:null,espnId:null,name:mp.name,teamId:null,
          teamName:mp.teamName,rounds:{}};
        players.push(rec);byKey.set(keyOf(mp.name,mp.teamName),rec);
      }
      const cur={...(rec.rounds[r]||{minutes:0,goals:0,assists:0,
        cleanSheet:false,yellow:0,secondYellow:0,red:0,saves:0,ownGoal:0,
        penMiss:0,penSave:0,goalsConceded:0})};
      for(const [f,v] of Object.entries(mp.stats||{})){
        if(f==='assists')cur.assists=(cur.assists||0)+v;
        else cur[f]=v;
      }
      rec.rounds[r]=cur;
    }
  }
  return {...live,players,manualUpdatedAt:manual.updatedAt||null,
    manualRounds:roundNums.sort((a,b)=>a-b)};
}
/* ---------- league auto-update: points count in the league at once ----------
   Owner request 2026-12-21: a point uploaded here must count in the
   league immediately, without the participant opening the app.
   The server therefore recomputes every claimed participant's
   Confederation total itself (seed base + current-round squad points,
   captain/triple, bench half rounded up — exactly the app formula)
   whenever manual points are posted, a squad is saved, client points
   arrive, or the league is read (cached). H2H round scores are written
   from the same computation. Catalog: id|latinName|teamId|pos from
   the app snapshot, regenerated when players are added. */
const CAFCC_CATALOG=`caf.confed-299324|Fiston Mayele|18827|4
caf.confed-315381|Monsef Bakrar|10207|4
caf.confed-302508|Mohamed Ali Hamouda|20853|4
caf.confed-333194|Soufiane Benjdida|10207|4
caf.confed-289581|Adel Bettaieb|8618|4
caf.confed-3132092|Mohamed El Amine Ramdaoui|7517|4
caf.confed-229059|Fagrie Lakay|18827|4
caf.confed-276798|Kitambala Jefu|21801|4
caf.confed-398476|Emmanuel Ogbole|8380|4
caf.confed-396060|Beni Namboka|22429|4
caf.confed-422281|Aqtay Abdallah|10207|4
caf.confed-377581|Ezoo El Mariamy|18827|4
caf.confed-393566|Franck Etouga|20853|4
caf.confed-414942|Dramane Kamagate|7517|4
caf.confed-312936|Ismail Khafi|8618|4
caf.confed-342383|Mathias Oyewusi|8618|4
caf.confed-391669|Mohcine Bouriga|21801|4
caf.confed-302500|Joel Beya|21801|4
caf.confed-370026|Jonathan Sowah|131549|4
caf.confed-3132089|Mohamed Amine Gherbi|7517|4
caf.confed-414703|Eliya Mandanji|8062|4
caf.confed-408660|Jean Lwamba|22348|4
caf.confed-369634|Josna Loulendo|8380|4
caf.confed-392361|Mohamed Raafat|10207|4
caf.confed-3122526|Yahya Iguiz|8618|4
caf.confed-3093638|Walid Dhouib|8380|4
caf.confed-393582|Mohamed Kachouri|8380|4
caf.confed-191467|Tashreeq Morris|22348|4
caf.confed-262583|Letsie Koapeng|22348|4
caf.confed-3097629|Hassan Mubiru|131551|4
caf.confed-5333651|Marius Akpaho|21806|4
caf.confed-5334597|Souleymane Coulibaly|21806|4
caf.confed-308388|Joseph Phiri|8062|4
caf.confed-5334761|Florindo Tobe Machado|19159|4
caf.confed-5334735|Babatunde Bright Nurudeen Sikiru|22425|4
caf.confed-396853|Lotfi Boussouar|20853|4
caf.confed-5335691|Dénio Paulo Munhave|22425|4
caf.confed-313961|Obed Mayamba Mukokiani|19159|4
caf.confed-308392|Ricky Banda|8062|4
caf.confed-5334797|Abdoulaye Sissoko|21800|4
caf.confed-5334571|Selyane Raïb|21806|4
caf.confed-5334683|Mathew Tegisi|131549|4
caf.confed-299365|Emam Ashour|10207|3
caf.confed-369593|Jean Girumugisha|18827|3
caf.confed-286088|Youssef Alfahli|21801|3
caf.confed-335702|Mamadou Lamine Camara|18827|3
caf.confed-402580|Ahmed Khaldi|7517|3
caf.confed-357112|Marawan Attia|10207|3
caf.confed-299299|Yousri Bouzok|20853|3
caf.confed-265163|Achraf Bencharki|10207|3
caf.confed-195154|Zizo|10207|3
caf.confed-272019|Feisal Salum|131551|3
caf.confed-272011|Farid El Mellali|20853|3
caf.confed-222954|Hamdou Al Masry|18827|3
caf.confed-230289|Moayad Allafi|18827|3
caf.confed-257368|Moatasem Al-Musrati|18827|3
caf.confed-396854|Anas Bach|21801|3
caf.confed-358956|Houssem Tka|20853|3
caf.confed-321299|Etane Tendeng|7517|3
caf.confed-276110|Houssameddine Ghacha|7517|3
caf.confed-359000|Abdelfattah Hadraf|21801|3
caf.confed-265311|Allan Okello|21801|3
caf.confed-265280|Adam Ennaffati|8618|3
caf.confed-265002|Akram Tawfik|10207|3
caf.confed-256053|Hussein El Shahat|10207|3
caf.confed-5334396|Iddi Selemani Ali Nado|131551|3
caf.confed-313074|Reda Slim|10207|3
caf.confed-396856|Khalid Ait Ouarkhane|21801|3
caf.confed-236604|Merveil Ndockyt|21801|3
caf.confed-266142|Jacques Mbé|8380|3
caf.confed-332382|Travis Mutyaba|8380|3
caf.confed-377324|Ghaith Sghaier|8380|3
caf.confed-237883|Zakaria Draoui|7517|3
caf.confed-204806|Leandro Sirino|22348|3
caf.confed-414901|Abdelmalek Kelaleche|20853|3
caf.confed-206269|Blati Touré|18827|3
cafcc-user-81|Maruwan Alhibeeshi|18827|3
caf.confed-282384|Mehdi Boudjemaa|20853|3
caf.confed-312746|Clement Pitroipa|22429|3
caf.confed-5334657|Mola Otinga|22429|3
caf.confed-347403|Kyle Jurgens|22348|3
caf.confed-359032|Zineddine Derrag|21801|3
caf.confed-273224|Glody Likonza|7517|3
caf.confed-240454|Raouf Benguit|7517|3
caf.confed-418096|Jalal-Eddine El Khfiyef|21801|3
caf.confed-269565|Ahmed Hammoudan|21801|3
caf.confed-408157|Salaheddine Errahouli|21801|3
caf.confed-3142186|Youness Dahmani|8618|3
caf.confed-363825|Michael Agbekpornu|8618|3
caf.confed-249110|Aymen Barkok|8618|3
caf.confed-202224|Bilal Ould-Chikh|8618|3
caf.confed-312563|Ahmed Koka|10207|3
caf.confed-245246|Taher Mohamed|10207|3
caf.confed-111681|Ali Mahmoud|10207|3
caf.confed-172966|Farid Boulaya|7517|3
caf.confed-382564|Omar El Saaiy|10207|3
caf.confed-399690|Ahmed Reda|10207|3
caf.confed-3141795|Ishak Zidani|8618|3
caf.confed-378205|Othmane Chraibi|8618|3
caf.confed-289004|Mohammed Abu Zraiq|8618|3
caf.confed-359029|Soulaimane El Bouchqali|21801|3
caf.confed-3141785|Marouane Oujeddou|21801|3
caf.confed-302115|Mohamed Al Makahasi|8618|3
caf.confed-3122470|Hasamadou Ouédraogo|8380|3
caf.confed-3132091|Dhirar Bensaadallah|7517|3
caf.confed-299289|Ghiles Guenaoui|7517|3
caf.confed-3114095|Tylo Jordan Sanger|22348|3
caf.confed-315414|Kouceila Boualia|20853|3
caf.confed-396832|Kipre Zunon|131551|3
caf.confed-5334394|Enoch Molia|131551|3
caf.confed-396797|Onoya Sangana|22429|3
caf.confed-396814|Obed Mbala|22429|3
caf.confed-290018|Andy Junior Magagula|22429|3
caf.confed-272013|Salim Boukhanchouche|20853|3
caf.confed-396852|Bilal Boukerchaoui|20853|3
caf.confed-240447|Ben Tahar Meziane|20853|3
caf.confed-3141794|Yazid Faffa|21801|3
caf.confed-349141|Belkasim Rajab|18827|3
caf.confed-378628|Faraj Ghaydhan|18827|3
caf.confed-5334596|Claude Klidjé|21806|3
caf.confed-268882|Gibril Sillah|131551|3
caf.confed-336652|Liam De Kock|22348|3
caf.confed-335862|Luphumlo Sifumba|22348|3
caf.confed-3122463|Mohamed Trabelsi|8380|3
caf.confed-247080|Mohamed Magdy|10207|3
caf.confed-3127788|Mahmoud Salah|10207|3
caf.confed-3142188|Luis Felipe Silva Dos Anjos|8618|3
caf.confed-3122471|Mohamed Amine Aidi|8380|3
caf.confed-339821|Iyed Belwafi|8380|3
caf.confed-3127052|Moemen Rahmani|8380|3
caf.confed-397072|Mohamed Abssi|8380|3
caf.confed-3122476|Jasser Maaroufi|8380|3
caf.confed-3122474|Rayen Chaaben|8380|3
caf.confed-3130562|Mohamed Amine Ben Ncir|8380|3
caf.confed-3120841|Hakim Mutebi|8380|3
caf.confed-3132090|Salah Eddine Bouziani|7517|3
caf.confed-420928|Ala Limane|7517|3
caf.confed-313700|Brooklyn Poggenpoel|22348|3
caf.confed-289969|Ethan Duncan Brooks|22348|3
caf.confed-408424|Samkelo Maseko|22348|3
caf.confed-415366|Bongani-Junior Mthembu|22348|3
caf.confed-254480|Himid Mao|131551|3
caf.confed-398181|Zidane Sereri|131551|3
caf.confed-410100|Yahya Omary|131551|3
caf.confed-318700|Sadio Kanoute|131551|3
caf.confed-374524|Nassor Saadun|131551|3
caf.confed-414897|Emmanuel Keyekeh|131549|3
caf.confed-5334689|Ahmed Bakari Pipino|131549|3
caf.confed-359003|Prince Sousou|22429|3
caf.confed-283475|Faride Tchadenou|21806|3
caf.confed-359024|Moucheri Tchakei|21806|3
caf.confed-370698|Soulemane Ouro-Gafo|21806|3
caf.confed-5334574|Abdoul Fatahou Ouattara|21806|3
caf.confed-5334801|Moussa Coulibaly|21800|3
caf.confed-3122533|Onyumbe Cedrick|8062|3
caf.confed-230104|Paul Katema|8062|3
caf.confed-5335337|John Pweto Kanyembo|8062|3
caf.confed-5335336|Munda Field Phiri|8062|3
caf.confed-5332897|Axel Gaudencio|19159|3
caf.confed-273199|José Macaia|19159|3
caf.confed-397082|Hammed Jeleel|22425|3
caf.confed-397079|Cremildo|22425|3
caf.confed-397087|Stephen Seameh|22425|3
caf.confed-414900|Djaber Kaassis|20853|3
caf.confed-403486|Julio Bandessi|20853|3
caf.confed-3122462|Abdelaziz Kahia|20853|3
caf.confed-418026|Omar El-Harek|18827|3
caf.confed-376842|Tareq Bshara|18827|3
caf.confed-296956|Omran Salem|18827|3
caf.confed-5334413|Majdi Ben Hayla|18827|3
caf.confed-320811|Cândinho|22425|3
caf.confed-5334736|António Augusto Sumbane|22425|3
caf.confed-423051|Diego Pelembe|22425|3
caf.confed-5334732|Mouctar Ndiaye|22425|3
caf.confed-5331957|Alírio Cuna Júnior|22425|3
caf.confed-5334739|Fanuel Lucrécia Macuàcua|22425|3
caf.confed-5334741|Fernando Lopes De Almeida|19159|3
caf.confed-3122459|Clíver André Camango|19159|3
caf.confed-5334758|Felix Bulaya|19159|3
caf.confed-3122455|Bruno De Jesus Manuel|19159|3
cafcc-user-195|John Kabwe|8062|3
caf.confed-3122537|Lazarous Chishimba|8062|3
caf.confed-349147|Saddam Phiri|8062|3
caf.confed-3122541|Alassane Diarra|8062|3
caf.confed-315419|Ackim Mumba|8062|3
caf.confed-5334800|Oumar Maiga|21800|3
caf.confed-228553|Bourama Diallo|21800|3
caf.confed-5334799|Fousseyni Tangara|21800|3
caf.confed-5334802|Souraka Camara|21800|3
caf.confed-238440|Aly Keita|21800|3
caf.confed-5334812|Mohamed Coumbassa|21800|3
caf.confed-3122443|Coco Aziadouvo|21806|3
caf.confed-5334584|Wend-Panga Arnauld Bambara|21806|3
caf.confed-5334594|Aude Rodrigue Anani Ahovey|21806|3
caf.confed-5334656|Souleymane Kane|22429|3
caf.confed-396822|Jeancy Mboma|131549|3
caf.confed-5334690|Henry David|131549|3
caf.confed-5334685|Linda Mtange|131549|3
caf.confed-414898|Idriss Diomande|131549|3
caf.confed-396753|Shekhani Khamis|131549|3
caf.confed-273106|Deus Kaseke David|131549|3
caf.confed-396374|Abdulkarim Kiswanya|131551|3
caf.confed-5334388|Donovan Stephane Makoma|131551|3
caf.confed-302665|Athini Jodwana|22348|3
caf.confed-3114096|Junior Papier|22348|3
caf.confed-3114093|Lifa Sylvester Makua|22348|3
caf.confed-225135|Thabo Nodada|22348|3
caf.confed-408411|Seth Green|22348|3
caf.confed-263331|Haashim Domingo|22348|3
caf.confed-408659|Bokang Mokwena|22348|3
caf.confed-415022|Mohamed Bouderbala|7517|3
caf.confed-3122465|Bouara Diara|8380|3
caf.confed-285539|Mohamed Amine Tougai|18827|2
caf.confed-119993|Mohamed Hany|10207|2
caf.confed-265282|Marwan Louadni|21801|2
caf.confed-215336|Ali Maâloul|8380|2
caf.confed-407797|Achraf Abada|7517|2
caf.confed-266798|Badr Benoun|8618|2
caf.confed-284784|Ayoub El Amloud|8618|2
caf.confed-358704|Mohamed Boulacsout|8618|2
caf.confed-263368|Tó Carneiro|21801|2
caf.confed-222468|Mohamed El-Munir|18827|2
caf.confed-315400|Youcef Laouafi|20853|2
caf.confed-5334407|Mostafa Yasser Shakshak|18827|2
caf.confed-287080|Haithem Loucif|7517|2
caf.confed-276109|Saâdi Redouani|7517|2
caf.confed-335891|Abdelaziz|18827|2
caf.confed-357255|Hocine Dehiri|18827|2
caf.confed-335659|Che Malone|7517|2
caf.confed-285551|Imadeddine Azzi|7517|2
caf.confed-358974|Hichem Baccar|8380|2
caf.confed-342781|Marian Huja|8618|2
caf.confed-278235|Ismail Mokadem|8618|2
caf.confed-393692|Youssef Belammari|10207|2
caf.confed-335889|Mohammed Alajnaf|18827|2
caf.confed-255317|Issahaku Yakubu|18827|2
caf.confed-187434|Ahmed El Trbi|18827|2
caf.confed-335595|Riyane Akacem|20853|2
caf.confed-3131296|Fouad Kermiche|20853|2
caf.confed-414905|Yeison Fuentes|131551|2
caf.confed-313435|Siphamandla Ncanana|22348|2
caf.confed-295375|Ilyes Chetti|7517|2
caf.confed-265182|Kévin Mondeko|8380|2
caf.confed-265417|Yasser Ibrahim|10207|2
caf.confed-201181|Hamza Mathlouthi|8380|2
caf.confed-299686|Jamal Ech-Chammakh|21801|2
caf.confed-3141828|Nadir Lougmani|21801|2
caf.confed-3137955|Chemseddine Knaidil|8618|2
caf.confed-260301|Amine Khammas|8618|2
caf.confed-402509|Fallou Mendy|21801|2
caf.confed-335890|Mohamed Mhadhebi|8380|2
caf.confed-397063|Rayane Mahrouz|7517|2
caf.confed-3114090|Siyabonga Vukile Msomi|22348|2
caf.confed-329341|Lusajo Mwaikenda|131551|2
caf.confed-5334389|Nathan Idumba Fasika|131551|2
caf.confed-396824|Exaucia Moanda|22429|2
caf.confed-5334390|Lupini Mawuku Dieumerci|131549|2
caf.confed-284726|Houcine Benayada|20853|2
caf.confed-5334692|James Mwashinga|131549|2
caf.confed-308931|Yassin Marei|10207|2
caf.confed-283557|Achraf Dari|10207|2
caf.confed-5334415|Ahmed Al Haram|18827|2
caf.confed-5334408|Abdullah Farjani Al Huti|18827|2
caf.confed-335897|Mohammed Khaleel|18827|2
caf.confed-313789|Chouaib Keddad|20853|2
caf.confed-214578|Sofiane Bouchar|20853|2
caf.confed-3131295|Mohamed Yasser Chelfaoui|20853|2
caf.confed-320820|Martinho|22425|2
caf.confed-258370|Danilo|22425|2
caf.confed-397086|Rume Akporoh|22425|2
caf.confed-404916|Guebuza|22425|2
caf.confed-273196|Bonifácio Francisco Caetano|19159|2
caf.confed-299828|Peter Kalota|8062|2
caf.confed-5334798|Boubacar Junior Traoré|21800|2
caf.confed-3122451|Koffitsè Georges Adjessi|21806|2
caf.confed-312945|Abdoul-Halimou Sama|21806|2
caf.confed-396815|Abedi Bokomboli|22429|2
caf.confed-396826|Osée Ndombele|22429|2
caf.confed-301005|Ibrahim Imoro|131549|2
caf.confed-418118|Nuru Twalib|131551|2
caf.confed-408408|Henri Stanic|131551|2
cafcc-user-303|John Mokone|22348|2
caf.confed-365572|Mfanafuthi Mkhize|22348|2
caf.confed-181252|Bandile Shandu|22348|2
caf.confed-396764|Alou Doumbia|22348|2
caf.confed-415023|Walid Kourdi|7517|2
caf.confed-3122472|Youssef Habchia|8380|2
caf.confed-397069|Rayen Derbeli|8380|2
caf.confed-393569|Ahmed Ajjal|8380|2
caf.confed-3106978|Nabil Marmouk|21801|2
caf.confed-414813|Ayoub Ait Khassou|21801|2
caf.confed-415134|Hady Reyad|10207|2
caf.confed-3129672|Tawfik Mohamed|10207|2
caf.confed-359261|Karim El Debes|10207|2
caf.confed-308924|Ahmed Eid|10207|2
caf.confed-410345|Amr El Gazar|10207|2
caf.confed-333193|Bouchaib Arrassi|8618|2
caf.confed-3122475|Mohamed Amine Ben Ali|8380|2
caf.confed-404350|Abdessalem Akid|8380|2
caf.confed-3122595|Issam Yasser Bayoud|7517|2
caf.confed-3114092|Kabelo Mofokeng|22348|2
caf.confed-287488|Fezile Gcaba|22348|2
caf.confed-363565|Lameck Lawi|131551|2
caf.confed-414894|Ashrafu Kibeku|131551|2
caf.confed-398466|Taiwo Abdulrafiu|131551|2
caf.confed-401614|Mirajy Hassan|131549|2
caf.confed-382537|Benjamin Tanimu|131549|2
caf.confed-5334684|Rahim Shomari Mkinyangi|131549|2
caf.confed-5334688|Hussein Rashid Bakari|131549|2
caf.confed-5335024|Abdulanasir Muhamed|131549|2
caf.confed-377176|Andé Cirille|131549|2
caf.confed-313917|Kennedy Juma|131549|2
caf.confed-317046|Abdulimalik Zakaria|131549|2
caf.confed-359119|Jeancy Lita|22429|2
caf.confed-256849|Rodrigue Fassinou|22429|2
caf.confed-3122445|Zouminhi Kader Alaba Gueo|21806|2
caf.confed-5334585|Koffi Aimé Agno|21806|2
caf.confed-5334583|Naby Camara|21806|2
caf.confed-5334599|Maurice Dzassi|21806|2
caf.confed-5334808|Souleymane Kaba|21800|2
caf.confed-5334803|Labasse Diallo|21800|2
caf.confed-5334804|Andre Kamate|21800|2
caf.confed-5334809|Mody Abdoulaye Diakité|21800|2
caf.confed-273018|Emile Kone|21800|2
caf.confed-374176|Zephaniah Phiri|8062|2
caf.confed-3122542|Malonga Gesimo|8062|2
caf.confed-386142|Owen Mwamba|8062|2
caf.confed-3122534|Nickson Mubili|8062|2
caf.confed-3122535|Norris Kalamba|8062|2
caf.confed-3122458|Kukila Venancio|19159|2
cafcc-user-357|Afonso Dos Santos Paxe|19159|2
caf.confed-5334759|Paulo De Sousa Lopes Costa|19159|2
caf.confed-5335040|Milton Cândido|19159|2
caf.confed-397084|Khadre Guèye|22425|2
caf.confed-5334730|Pascal Nduka Eze|22425|2
caf.confed-358898|Apataki Tumbola|22429|2
caf.confed-308915|Mostafa Shoubir|10207|1
caf.confed-265272|Aymen Dahmen|8380|1
caf.confed-299346|Oussama Benbot|7517|1
caf.confed-195240|Ahmed Reda Tagnaouti|21801|1
caf.confed-335691|Ayman Altihar|18827|1
caf.confed-205212|Mohamed El Shenawy|10207|1
caf.confed-396846|Mehdi Harrar|8618|1
caf.confed-240453|Farid Chaâl|20853|1
caf.confed-382531|Fredrick Asare|22348|1
caf.confed-247692|José Guirrugo|22425|1
caf.confed-369512|Zuberi Masudi|131551|1
caf.confed-395938|Ayoub El Khayati|21801|1
caf.confed-3122523|Khalid Kbiri Alaoui|8618|1
caf.confed-316984|Muad Allafi|18827|1
caf.confed-407803|Tarek Bousseder|20853|1
caf.confed-3141827|Hakim Mesbahi|21801|1
caf.confed-401814|Abdessalem Hallaoui|8380|1
caf.confed-300987|Mohamed Hadid|7517|1
caf.confed-230569|Jamal Salim|22348|1
caf.confed-230425|Aishi Manula|131551|1
caf.confed-5334687|Yonna Geoffrey Amosi|131549|1
caf.confed-287437|Detan Ogundare|22429|1
caf.confed-5334698|Nader Algandoz|18827|1
caf.confed-397088|Teixeira|22425|1
caf.confed-5334742|Anselmo Mbala Mweni|19159|1
caf.confed-5334743|Benção Nbongo Evaristo Nzinga|19159|1
caf.confed-5334744|Diego Washington Ferreira Lopes|19159|1
caf.confed-337303|Charles Kalumba|8062|1
caf.confed-421216|Luka Mainza|8062|1
caf.confed-274409|Kenny Mumba|8062|1
caf.confed-266634|Youssouf Koita|21800|1
caf.confed-5334810|Ibourahim Sory Diallo|21800|1
caf.confed-350776|Mahadiou Sama|21806|1
caf.confed-5334572|Manane Ouro-Béré|21806|1
caf.confed-5334595|Tawfic Sanoussi|21806|1
caf.confed-297397|Abdelmoumen Sifour|7517|1
caf.confed-265206|Mohamed Hedi Gaaloul|8380|1
caf.confed-3122469|Mohamed Ali Jamia|8380|1
caf.confed-285660|Mohamed Mokhtar|20853|1
caf.confed-326303|Zoubir Yassine|8618|1
caf.confed-332065|Hamza Alaa|10207|1
caf.confed-365580|Aden Dreyer|22348|1
cafcc-user-add-7|Abdoul Ouattara|21806|3
cafcc-user-add-12|Tylo Sanger|22348|3
cafcc-user-add-16|Mudiayi Israël Ekofo|22429|3
cafcc-user-add-18|Wisdom Mpinganjira|22425|3
cafcc-user-add-19|Brian Chilimina|8062|2
cafcc-user-add-22|Taoufiki Zoulazi|21806|2
cafcc-user-add-25|Steve Binene|22429|2
cafcc-user-add-27|Mokhtar Ndiaye|22425|2
cafcc-user-add-28|Celton Jamisse|22425|2
cafcc-user-add-29|Yona Jeffrey|131549|1
cafcc-user-add-30|Sidi Diara|21800|4
cafcc-user-add-31|Tchimba|19159|3
cafcc-user-add-32|Stephen Grito|22425|3
cafcc-user-add-33|Pascal Missindo|131551|2
cafcc-user-add-34|Karim Fouad|10207|2
cafcc-user-add-35|Hamad|131549|2
cafcc-user-add-36|António Mabiná|19159|3
cafcc-user-add-37|Salah Eddin Efrit|19159|3
cafcc-user-add-38|Amadou Traore|21800|2
cafcc-user-8|غاتان لاورا|21801|4
cafcc-user-16|جون مانو|131551|4
cafcc-user-23|روبسون|19159|4
cafcc-user-44|عبدولاي غوي|21800|4
cafcc-user-105|توفيق رازكو|21801|3
cafcc-user-107|أشرف الحباسي|21801|3
cafcc-user-128|عبدالسليمان|131551|3
cafcc-user-134|محمد عبدالله|10207|3
cafcc-user-139|محمد سكرابي|8380|3
cafcc-user-170|مابيلسون|19159|3
cafcc-user-172|باسكال|22425|3
cafcc-user-174|فيديل دي سوزا|22425|3
cafcc-user-191|كاليبي ياندا|19159|3
cafcc-user-193|إسبيرنيا|19159|3
cafcc-user-206|إبراهيم كوليبالي|21800|3
cafcc-user-211|درامان كامبو|131549|3
cafcc-user-214|سيدو ساكو|131549|3
cafcc-user-229|خليل اللومي|8380|3
cafcc-user-230|نور القروي|8380|3
cafcc-user-232|كاباكا|10207|3
cafcc-user-293|مابيلي|19159|2
cafcc-user-313|مهدي المشخشخ|8618|2
cafcc-user-321|آدم سعيدي|8380|2
cafcc-user-327|عبدالله خيري|131551|2
cafcc-user-338|أرستيد كالي|22429|2
cafcc-user-348|إبراهيم ديالو|21800|2
cafcc-user-362|فيرناندو تشابوكو|22425|2
cafcc-user-363|دومينغوس مكانزا|22425|2
cafcc-user-374|أرناني|22425|1
cafcc-user-385|أنتوني مبيمبا|131551|1
cafcc-user-391|أوغستو أركانجو|22425|1
cafcc-user-398|جابين تيمبو|8062|1
cafcc-user-401|عمر كوليبالي|21800|1
cafcc-user-add-1|بانجا أرنود|21806|4
cafcc-user-add-2|Mohamed Lamine Ouattara|21806|4
cafcc-user-add-3|جوناثان مادا|8062|3
cafcc-user-add-4|ويلفريد سيكانيكي|8062|3
cafcc-user-add-5|مانكيندا|20853|3
cafcc-user-add-6|Barclet Bakadi|22429|3
cafcc-user-add-8|زيد يحيى|131551|3
cafcc-user-add-9|سيفومبا|22348|3
cafcc-user-add-10|Saziso Magawana|22348|3
cafcc-user-add-11|بوكانغ موكوانا|22348|3
cafcc-user-add-13|Adam Yusuph|131549|3
cafcc-user-add-14|بومي نزاو|131549|3
cafcc-user-add-15|جيمس موشينغا|131549|3
cafcc-user-add-17|مولت أوتينغا|22429|3
cafcc-user-add-20|Haythem Elkouacheur|20853|2
cafcc-user-add-21|سيماوا ديانزينزا|19159|2
cafcc-user-add-23|Klousseh Agbozo|21806|2
cafcc-user-add-24|Ahounga Mathieu Djakale|22429|2
cafcc-user-add-26|Abdoulaye Sissoko|21800|2
`.split('\n').map(l=>{const[id,latin,team,pos]=l.split('|');
  return {id,latin,team,pos:+pos};});
const CAFCC_TEAMS={'al ahly':'10207','al ahly sc':'10207','raja casablanca':'8618',
  'as far':'21801','as far rabat':'21801','far rabat':'21801','azam':'131551',
  'azam fc':'131551','al ahli tripoli':'18827','durban city':'22348',
  'cr belouizdad':'20853','belouizdad':'20853','maniema union':'22429',
  'as maniema union':'22429','red arrows':'8062','singida black stars':'131549',
  'singida':'131549','usm alger':'7517','cs sfaxien':'8380','sfaxien':'8380',
  'real bamako':'21800','as real bamako':'21800','black bulls':'22425',
  'black bulls maputo':'22425','associacao black bulls':'22425',
  'primeiro de agosto':'19159','1 de agosto':'19159',
  'cd primeiro de agosto':'19159','asko kara':'21806','asc kara':'21806',
  'asko de kara':'21806'};
function cafccNorm(s){return String(s||'').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,' ')
  .replace(/\s+/g,' ').trim();}
function cafccNameScore(a,b){
  if(!a||!b)return 0; if(a===b)return 100;
  const ta=a.split(' '),tb=b.split(' ');
  if(ta.every(t=>tb.includes(t))||tb.every(t=>ta.includes(t)))return 90;
  const la=ta[ta.length-1],lb=tb[tb.length-1];
  if(la===lb&&ta[0][0]===tb[0][0])return 80;
  if(la===lb&&la.length>3)return 70;
  return 0;
}
function cafccMatchPoints(pos,st={}){
  const mins=st.minutes||0; let pts=0;
  if(mins>=90)pts+=2; else if(mins>=60)pts+=1;
  pts+=(st.goals||0)*({1:10,2:6,3:5,4:4}[pos]||0);
  pts+=(st.assists||0)*({1:6,2:5,3:4,4:3}[pos]||0);
  if(st.cleanSheet&&mins>=60)pts+=({1:3,2:2,3:1,4:0}[pos]||0);
  if(st.secondYellow)pts-=3; else if(st.yellow)pts-=1;
  if(st.red&&!st.secondYellow)pts-=3;
  pts-=(st.penMiss||0)*2; pts+=(st.penSave||0)*5;
  pts-=(st.penConceded||0); pts-=(st.ownGoal||0)*2;
  if(st.saves)pts+=Math.floor(st.saves/3);
  if(st.pass90)pts+=1;
  if(st.recoveries)pts+=Math.floor(st.recoveries/3);
  if(st.duelsWon)pts+=Math.floor(st.duelsWon/3);
  if(st.shots)pts+=Math.floor(st.shots/3);
  if(st.dribbles)pts+=Math.floor(st.dribbles/3);
  if(st.ratingRank===1)pts+=3; else if(st.ratingRank===2)pts+=2;
  else if(st.ratingRank===3)pts+=1;
  if(pos===1&&st.goalsConceded)pts-=st.goalsConceded;
  pts-=(st.errorLeadingGoal||0);
  return pts;
}

/* ---------- captain / triple-captain rules, enforced server-side ----------
   Owner rules: captain doubles every round and cannot change after the
   deadline (23:59 Cairo, night before the round's first match); triple
   captain x3 once in the group stage (rounds 3-6) and once in the
   knockouts (round 7+). From the moment a deadline closes, «فريقي» is
   the NEXT round's team: every later squad/captain/vice/chip edit is
   kept for that next round and must never rewrite the round that just
   locked. Every cafcc state save is snapshotted with the server receipt
   time; a round is scored only from the last snapshot at or before its
   deadline (or a state provably last saved by then), frozen into
   cafcc_locks. A post-deadline state is never used as a fallback lock:
   with no pre-deadline proof there is no locked squad for that round,
   rather than counting next-round edits in it. Round 3 is the one
   legacy exception for locks that already existed before this proof
   rule, because history recording itself only started after round 3;
   those locks are kept unless pre-deadline/earlier evidence proves a
   different snapshot. The triple extra counts in the league as soon as
   the captain's live stats arrive, not at round end. */
function cafccCairoOffsetMs(ms){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',
    minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));
  const v={};for(const x of parts)v[x.type]=+x.value;
  return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute,v.second)-Math.floor(ms/1000)*1000;
}
function cafccDeadlineMs(firstMatchMs){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',
    year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(firstMatchMs));
  const v={};for(const x of parts)v[x.type]=+x.value;
  const wall=Date.UTC(v.year,v.month-1,v.day-1,23,59,59);
  return wall-cafccCairoOffsetMs(wall);
}
function cafccRoundWindow(live,round){
  const ms=((live&&live.matches)||[])
    .filter(m=>m.round==null||+m.round===round)
    .map(m=>({t:Date.parse(m.date),state:m.state,home:m.home,away:m.away}))
    .filter(m=>Number.isFinite(m.t)).sort((a,b)=>a.t-b.t);
  if(!ms.length)return null;
  return {round,first:ms[0].t,last:ms[ms.length-1].t,
    deadline:cafccDeadlineMs(ms[0].t),end:ms[ms.length-1].t+3*3600e3,
    allPost:ms.every(m=>m.state==='post'),matches:ms};
}
function cafccSnapshotFromState(raw){
  let s=null;try{s=typeof raw==='string'?JSON.parse(raw):raw;}catch(e){}
  if(!s||typeof s!=='object')s={};
  const ids=(a,max)=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.length<=80).slice(0,max):[];
  const chip=k=>{const c=(s.cafcc&&s.cafcc[k])||{};
    const active=!!c.active;
    const usesLeft=Number.isFinite(+c.usesLeft)?+c.usesLeft:(active?0:1);
    return {active,usesLeft};};
  return {squad:ids(s.squad,15),xi:ids(s.xi,11),bench:ids(s.bench,4),
    captain:typeof s.captain==='string'?s.captain:null,
    vice:typeof s.vice==='string'?s.vice:null,
    tripleGroups:chip('tripleGroups'),tripleKO:chip('tripleKO'),
    wildcard:chip('wildcard'),addition:chip('addition'),
    groupReset:chip('groupReset')};
}
function cafccNormalizeSnapshot(snap){
  const s=snap&&typeof snap==='object'?snap:{};
  const chip=k=>{const c=s[k]||{};const active=!!c.active;
    return {active,usesLeft:Number.isFinite(+c.usesLeft)?+c.usesLeft:(active?0:1)};};
  const ids=(a,max)=>Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,max):[];
  return {squad:ids(s.squad,15),xi:ids(s.xi,11),bench:ids(s.bench,4),
    captain:typeof s.captain==='string'?s.captain:null,
    vice:typeof s.vice==='string'?s.vice:null,
    tripleGroups:chip('tripleGroups'),tripleKO:chip('tripleKO'),
    wildcard:chip('wildcard'),addition:chip('addition'),
    groupReset:chip('groupReset')};
}
function cafccSnapshotKey(snap){
  const s=cafccNormalizeSnapshot(snap);
  return JSON.stringify([s.squad,s.xi,s.bench,s.captain,s.vice,
    s.tripleGroups,s.tripleKO,s.wildcard,s.addition,s.groupReset]);
}
function cafccParseSnapshot(raw){
  try{return cafccNormalizeSnapshot(JSON.parse(raw));}catch(e){return null;}
}
/* What the installed app should treat as the current round. While a
   round is live its points stay on screen; once every match is over,
   the team being edited is the next round's, so the app must stop
   applying the finished round's player points (and any chip just armed
   for the next round) to each other. Internal league scoring keeps
   using the finished round until the next round's feed exists. */
function cafccLiveForApp(live,nowMs){
  if(!live||typeof live!=='object')return live;
  const round=+live.currentRound||3;
  const window=cafccRoundWindow(live,round);
  const at=Number.isFinite(+nowMs)?+nowMs:Date.now();
  const finished=!!(window&&(window.allPost||at>=window.end));
  const afterDeadline=!!(window&&at>window.deadline);
  /* Crosses gate: while CHALLENGE_CROSSES_ENABLED is off, never let
     a crosses field reach the app through the Confederation feed
     (FotMob fallback can carry it), or crosses3 would multiply
     before the owner decides the open-play wording. */
  const players=challengeCrossesEnabled()?live.players
    :(live.players||[]).map(fp=>({...fp,rounds:Object.fromEntries(
      Object.entries(fp.rounds||{}).map(([r,st])=>{
        if(!st||st.crosses==null)return [r,st];
        const clean={...st};delete clean.crosses;return [r,clean];
      }))}));
  return {...live,players,
    currentRound:finished?round+1:round,
    scoringRound:round,
    nextRound:afterDeadline?round+1:round,
    deadline:window?window.deadline:null,
    roundFinished:finished};
}
/* A triple whose use was spent but which is not active was lost by the
   app's confirm-transfers deactivation (a deliberate toggle-off refunds
   usesLeft, so it never looks like this). Re-arm it. A chip already
   consumed in an earlier locked round is expired, never re-armed. */
function cafccRepairTriple(prev,snap,consumed,upcomingRound){
  const repaired=[];
  for(const k of ['tripleGroups','tripleKO']){
    const c=snap[k];if(!c||c.active||c.usesLeft>0)continue;
    if(consumed&&consumed[k]!=null&&consumed[k]<upcomingRound)continue;
    /* Proof of activation is required: only a previous recorded
       snapshot with the chip actually active shows the participant
       armed it and confirm-transfers then dropped it. A first-seen
       spent-but-inactive chip proves nothing — re-arming it invented
       a triple for a participant who never activated one (سند
       الرابطي, round 3). Leave it inactive; the save path refunds
       the use so the chip stays available. */
    if(!prev||!prev[k].active)continue;
    c.active=true;repaired.push(k);
  }
  return repaired;
}
function cafccTripleForRound(snap,round,consumed){
  const k=round<=6?'tripleGroups':'tripleKO';
  if(consumed&&consumed[k]!=null&&consumed[k]<round)return null;
  const c=snap&&snap[k];if(!c)return null;
  /* Only an explicitly active chip in the frozen pre-deadline
     snapshot counts. A spent-but-inactive chip is not proof of
     activation: inferring x3 from usesLeft alone counted a triple
     for سند الرابطي in round 3 that he never activated. A genuinely
     armed triple lost by confirm-transfers is re-armed at save time
     by cafccRepairTriple, which requires a previous active snapshot,
     so it reaches the lock active. */
  if(c.active)return k;
  return null;
}
async function cafccConsumedChips(userId){
  const out={};
  for(const r of await dbAll('SELECT round,snapshot FROM cafcc_locks WHERE user_id=? ORDER BY round',[userId])){
    const snap=cafccParseSnapshot(r.snapshot);if(!snap)continue;
    const k=cafccTripleForRound(snap,+r.round,out);
    if(k&&out[k]==null)out[k]=+r.round;
  }
  return out;
}
/* Resolve (and if needed repair) the frozen snapshot for one round.
   fallbackSnap is the participant's current state and fallbackAt its
   last-save time; it may only stand in for a pre-deadline snapshot when
   that save time proves it predates the deadline. Returns
   {snap,source,repaired} — snap is null when nothing provably
   pre-deadline exists, so next-round edits score nothing in this round
   instead of being frozen into it. */
async function cafccLockSnapshot(userId,round,window,fallbackSnap,fallbackAt){
  const deadline=window?window.deadline:null;
  const row=await dbGet(
    'SELECT snapshot,locked_at FROM cafcc_locks WHERE user_id=? AND round=?',
    [userId,round]);
  const existing=row?cafccParseSnapshot(row.snapshot):null;
  let pre=null;
  if(deadline!=null){
    const h=await dbGet(`SELECT snapshot,at FROM cafcc_history
      WHERE user_id=? AND at<=? ORDER BY at DESC LIMIT 1`,[userId,deadline]);
    if(h)pre={snap:cafccParseSnapshot(h.snapshot),at:+h.at};
  }
  if(pre&&pre.snap){
    if(existing&&cafccSnapshotKey(existing)===cafccSnapshotKey(pre.snap))
      return {snap:existing,source:'pre-deadline-history',repaired:false};
    if(deadline!=null&&Date.now()>deadline){
      await dbRun(`INSERT INTO cafcc_locks(user_id,round,snapshot,locked_at)
        VALUES(?,?,?,?) ON CONFLICT(user_id,round) DO UPDATE SET
        snapshot=excluded.snapshot,locked_at=excluded.locked_at`,
        [userId,round,JSON.stringify(pre.snap),now()]);
    }
    return {snap:pre.snap,source:'pre-deadline-history',
      repaired:!!existing};
  }
  if(existing&&deadline!=null&&Date.now()<=deadline){
    /* A lock must never freeze a round before its deadline. */
    await dbRun('DELETE FROM cafcc_locks WHERE user_id=? AND round=?',
      [userId,round]);
    return {snap:fallbackSnap?cafccNormalizeSnapshot(fallbackSnap):null,
      source:'open-round',repaired:true};
  }
  if(existing&&round>3&&deadline!=null&&Date.now()>deadline){
    /* History recording predates every round after round 3, so a lock
       with no pre-deadline history was frozen from a post-deadline
       state — unless the current state itself provably predates the
       deadline and matches the lock. Remove it rather than score
       next-round edits in this round. */
    const proven=fallbackSnap&&Number.isFinite(+fallbackAt)&&
      +fallbackAt<=deadline&&
      cafccSnapshotKey(fallbackSnap)===cafccSnapshotKey(existing);
    if(!proven){
      await dbRun('DELETE FROM cafcc_locks WHERE user_id=? AND round=?',
        [userId,round]);
      return {snap:null,source:'invalid-post-deadline-lock',repaired:true};
    }
    return {snap:existing,source:'pre-deadline-state',repaired:false};
  }
  if(existing){
    /* No pre-deadline history. If the lock was created after an earlier
       recorded state and differs from it, the lock was frozen from a
       later (next-round) state: restore the earliest recorded state,
       which is the closest evidence to the deadline. A lock created
       before any history is earlier evidence than later edits, so it
       stands — that is the round-3 legacy case. */
    const first=await dbGet(`SELECT snapshot,at FROM cafcc_history
      WHERE user_id=? ORDER BY at ASC LIMIT 1`,[userId]);
    if(first&&+row.locked_at>+first.at){
      const firstSnap=cafccParseSnapshot(first.snapshot);
      if(firstSnap&&cafccSnapshotKey(firstSnap)!==cafccSnapshotKey(existing)){
        await dbRun(`UPDATE cafcc_locks SET snapshot=?,locked_at=?
          WHERE user_id=? AND round=?`,
          [JSON.stringify(firstSnap),now(),userId,round]);
        return {snap:firstSnap,source:'earliest-history',repaired:true};
      }
    }
    return {snap:existing,source:'existing-lock',repaired:false};
  }
  if(deadline==null||Date.now()<=deadline)
    return {snap:fallbackSnap?cafccNormalizeSnapshot(fallbackSnap):null,
      source:'open-round',repaired:false};
  if(fallbackSnap&&Number.isFinite(+fallbackAt)&&+fallbackAt<=deadline){
    const snap=cafccNormalizeSnapshot(fallbackSnap);
    await dbRun(`INSERT INTO cafcc_locks(user_id,round,snapshot,locked_at)
      VALUES(?,?,?,?) ON CONFLICT(user_id,round) DO NOTHING`,
      [userId,round,JSON.stringify(snap),now()]);
    const fresh=await dbGet(
      'SELECT snapshot FROM cafcc_locks WHERE user_id=? AND round=?',
      [userId,round]);
    return {snap:fresh?cafccParseSnapshot(fresh.snapshot):snap,
      source:'pre-deadline-state',repaired:false};
  }
  return {snap:null,source:'no-pre-deadline-proof',repaired:false};
}
/* Record a cafcc state save: snapshot it with the server receipt time
   and repair a lost triple in the stored state (so the app shows x3 on
   next open via pullSync). Once a deadline has closed the saved team
   is the NEXT round's team, so edits are kept exactly as sent — never
   reverted to the frozen round and never refunded — while the locked
   round is resolved only from pre-deadline evidence. */
async function cafccRecordState(userId,stateObj){
  const snap=cafccSnapshotFromState(stateObj);
  let live=null,window=null;
  try{live=await cafccLive.getLive();
    window=cafccRoundWindow(live,live.currentRound||3);}catch(e){}
  const afterDeadline=!!(window&&Date.now()>window.deadline);
  const upcoming=window?(afterDeadline?window.round+1:window.round):3;
  const prevRow=await dbGet(`SELECT snapshot,at FROM cafcc_history
    WHERE user_id=? ORDER BY at DESC LIMIT 1`,[userId]);
  const prev=prevRow?cafccParseSnapshot(prevRow.snapshot):null;
  let lock=null;
  if(afterDeadline){
    /* Prove the locked round from the previous recorded/stored state,
       never from the edit that just arrived for the next round. */
    const stored=await dbGet(
      "SELECT state,updated_at FROM states WHERE user_id=? AND comp_id='cafcc'",
      [userId]);
    const storedSnap=stored?cafccSnapshotFromState(stored.state):null;
    const fallback=prev||storedSnap;
    const fallbackAt=prevRow?+prevRow.at:(stored?+stored.updated_at:null);
    lock=await cafccLockSnapshot(userId,window.round,window,fallback,fallbackAt);
  }
  const consumed=await cafccConsumedChips(userId);
  const repaired=cafccRepairTriple(prev,snap,consumed,upcoming);
  /* A spent-but-inactive triple with no previous active snapshot is
     unproven (never activated, or an old client state): refund the
     use in the stored state so the chip remains available for the
     upcoming round instead of being silently consumed. A chip
     already consumed in an earlier locked round stays spent. */
  const refunded=[];
  for(const k of ['tripleGroups','tripleKO']){
    const c=snap[k];
    if(!c||c.active||c.usesLeft>0||repaired.includes(k))continue;
    if(consumed&&consumed[k]!=null&&consumed[k]<upcoming)continue;
    if(prev&&prev[k].active)continue;
    refunded.push(k);
  }
  let raw=stateObj,changed=repaired.length>0||refunded.length>0;
  if(changed&&raw&&typeof raw==='object'){
    raw=JSON.parse(JSON.stringify(raw));raw.cafcc=raw.cafcc||{};
    for(const k of repaired)raw.cafcc[k]={...(raw.cafcc[k]||{}),active:true,usesLeft:0};
    for(const k of refunded)raw.cafcc[k]={...(raw.cafcc[k]||{}),active:false,usesLeft:1};
    Object.assign(snap,cafccSnapshotFromState(raw));
  }
  await dbRun('INSERT INTO cafcc_history(user_id,at,snapshot) VALUES(?,?,?)',
    [userId,now(),JSON.stringify(snap)]);
  await dbRun('DELETE FROM cafcc_history WHERE user_id=? AND at<?',
    [userId,now()-180*86400e3]);
  return {state:raw,changed,locked:afterDeadline,
    scoringRound:window?window.round:null,nextRound:upcoming,
    lockSource:lock?lock.source:null,repaired,refunded};
}
let cafccRecomputeAt=0,cafccRecomputeKey='',cafccRecomputing=null;
async function recomputeCafccLeague(force,liveOverride){
  if(cafccRecomputing&&!liveOverride)return cafccRecomputing;
  const run=(async()=>{
    const seeds=await dbAll(
      'SELECT name,pts,claimed_by FROM seed_people');
    if(!seeds.length)return {updated:0,skipped:'no-seeds'};
    const states=new Map();
    for(const r of await dbAll(
      "SELECT user_id,state,updated_at FROM states WHERE comp_id='cafcc'"))
      states.set(r.user_id,r);
    const manual=await cafccManualData();
    const live=mergeCafccManual(liveOverride||await cafccLive.getLive(),manual);
    const round=live.currentRound||3;
    if(round<3||!live.matches||!live.matches.length||!live.players.length)
      return {updated:0,skipped:'no-live'};
    const window=cafccRoundWindow(live,round);
    const histMax=await dbGet('SELECT MAX(at) AS m FROM cafcc_history');
    const key=['next-round-lock-v1',manual.updatedAt||'',live.updatedAt||'',round,
      histMax&&histMax.m||''].join('|');
    if(!force&&key===cafccRecomputeKey)
      return {updated:0,skipped:'cached',round};
    const byId=new Map(CAFCC_CATALOG.map(p=>[p.id,p]));
    const roundPts=new Map(),roundMins=new Map(),roundScore=new Map();
    for(const fp of live.players){
      const teamId=CAFCC_TEAMS[cafccNorm(fp.teamName)]||null;
      const target=cafccNorm(fp.name);
      let best=null,bestScore=0;
      for(const p of CAFCC_CATALOG){
        if(teamId&&p.team!==teamId)continue;
        const score=cafccNameScore(cafccNorm(p.latin),target);
        if(score>bestScore){bestScore=score;best=p;}
      }
      if(!best||bestScore<70)continue;
      /* A weaker name match must never overwrite a stronger one for
         the same catalog player (e.g. Mohamed Lamine Ouattara, 70,
         overwriting Abdoul Fatahou Ouattara, 100). */
      if(bestScore<=(roundScore.get(best.id)||0))continue;
      roundScore.set(best.id,bestScore);
      const st=(fp.rounds||{})[round];
      roundPts.set(best.id,st?cafccMatchPoints(best.pos,st):0);
      roundMins.set(best.id,st?(st.minutes||0):0);
    }
    /* Which teams have finished their match this round (vice-captain
       only steps in once the captain's match is over with 0 minutes). */
    const teamPost=new Set();
    for(const m of live.matches){
      if(m.round!=null&&+m.round!==round)continue;
      if(m.state!=='post')continue;
      for(const nm of [m.home,m.away]){
        const tid=CAFCC_TEAMS[cafccNorm(nm)];if(tid)teamPost.add(tid);
      }
    }
    let updated=0,corrected=0,repairedLocks=0,noPreDeadline=0;
    const manualH2h=new Set((await dbAll(
      'SELECT name FROM h2h_manual WHERE round=?',[round])).map(r=>r.name));
    const afterDeadline=!!(window&&Date.now()>window.deadline);
    for(const seed of seeds){
      if(!seed.claimed_by){
        /* Automatic H2H every round (owner 2026-12-22): an unclaimed
           participant has no squad, so once the deadline closes his
           round points are 0 and his fixture completes itself —
           no manual entry. Before the deadline nothing is written,
           so fixtures never show a premature 0-0. A manual owner
           correction is never overwritten. */
        if(afterDeadline&&!manualH2h.has(seed.name))
          await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at)
            VALUES(?,?,0,?) ON CONFLICT(round,name) DO UPDATE SET
            pts=0,updated_at=excluded.updated_at`,
            [round,seed.name,now()]);
        continue;
      }
      const stored=states.get(seed.claimed_by);
      const fallback=cafccSnapshotFromState(stored?stored.state:'{}');
      const lock=await cafccLockSnapshot(seed.claimed_by,round,window,
        fallback,stored?+stored.updated_at:null);
      if(lock.repaired)repairedLocks++;
      const snap=lock.snap;
      const squad=snap?(snap.squad||[]).filter(id=>byId.has(id)):[];
      if(!snap||squad.length<11){
        if(afterDeadline){
          /* No provably pre-deadline squad: remove any points/H2H that
             next-round edits may have contaminated, back to the
             owner's base total. The next-round team itself is kept. */
          noPreDeadline++;
          await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
            VALUES(?,'cafcc',?,?,0,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
            total=excluded.total,gw=excluded.gw,gw_points=0,
            updated_at=excluded.updated_at`,
            [seed.claimed_by,+seed.pts,round,now()]);
          if(!manualH2h.has(seed.name))
          await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at)
            VALUES(?,?,0,?) ON CONFLICT(round,name) DO UPDATE SET
            pts=0,updated_at=excluded.updated_at`,
            [round,seed.name,now()]);
          corrected++;
        }
        continue;
      }
      const consumed=await cafccConsumedChips(seed.claimed_by);
      const ptsOf=id=>roundPts.get(id)||0;
      const xi=(snap.xi||[]).filter(id=>byId.has(id));
      const bench=(snap.bench||[]).filter(id=>byId.has(id));
      /* Captain frozen in the snapshot; vice only if the captain is not
         starting, or his match finished and he played 0 minutes. */
      let effCap=xi.includes(snap.captain)?snap.captain
        :(xi.includes(snap.vice)?snap.vice:null);
      if(effCap&&effCap===snap.captain&&xi.includes(snap.vice)&&snap.vice!==snap.captain){
        const capTeam=byId.get(effCap).team;
        if(teamPost.has(capTeam)&&(roundMins.get(effCap)||0)===0)effCap=snap.vice;
      }
      const triple=cafccTripleForRound(snap,round,consumed);
      const mult=triple?3:2;
      let gwPoints;
      if(xi.length>=11)
        gwPoints=xi.reduce((a,id)=>a+ptsOf(id),0)+
          Math.ceil(bench.reduce((a,id)=>a+ptsOf(id),0)/2)+
          (effCap?ptsOf(effCap)*(mult-1):0);
      else gwPoints=squad.reduce((a,id)=>a+ptsOf(id),0);
      const total=+seed.pts+gwPoints;
      await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
        VALUES(?,'cafcc',?,?,?,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
        total=excluded.total,gw=excluded.gw,gw_points=excluded.gw_points,
        updated_at=excluded.updated_at`,
        [seed.claimed_by,total,round,gwPoints,now()]);
      /* Fixture points only exist once the deadline closes; writing
         pre-deadline zeros would show every fixture as played 0-0. */
      if(afterDeadline&&!manualH2h.has(seed.name))
      await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at)
        VALUES(?,?,?,?) ON CONFLICT(round,name) DO UPDATE SET
        pts=excluded.pts,updated_at=excluded.updated_at`,
        [round,seed.name,gwPoints,now()]);
      updated++;
    }
    /* Automatic H2H finalization of the previous round: the owner's
       extra points for a finished round can arrive after the feed's
       currentRound has advanced, and the loop above only scores the
       current round. Re-derive the previous round's fixture points
       from its deadline locks + live/manual player points so the
       table updates itself with no manual entry. Guarded: only when
       the feed still carries that round's finished matches and
       player rows, so a feed that drops old rounds can never zero
       a settled table. Manual owner corrections stay protected. */
    let finalizedPrev=0;
    const prevRound=round-1;
    if(prevRound>=3){
      const prevWindow=cafccRoundWindow(live,prevRound);
      const prevHasPlayers=(live.players||[]).some(fp=>fp.rounds&&fp.rounds[prevRound]);
      if(prevWindow&&prevWindow.allPost&&prevHasPlayers){
        const prevManual=new Set((await dbAll(
          'SELECT name FROM h2h_manual WHERE round=?',[prevRound])).map(r=>r.name));
        for(const seed of seeds){
          if(prevManual.has(seed.name))continue;
          let pts=0;
          if(seed.claimed_by){
            const lockRow=await dbGet(
              'SELECT snapshot FROM cafcc_locks WHERE user_id=? AND round=?',
              [seed.claimed_by,prevRound]);
            const snap=lockRow?cafccParseSnapshot(lockRow.snapshot):null;
            if(snap&&snap.squad.length>=11)
              pts=(await cafccSquadRoundTotal(
                seed.claimed_by,snap,prevRound,live)).total;
          }
          await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at)
            VALUES(?,?,?,?) ON CONFLICT(round,name) DO UPDATE SET
            pts=excluded.pts,updated_at=excluded.updated_at`,
            [prevRound,seed.name,pts,now()]);
          finalizedPrev++;
        }
      }
    }
    cafccRecomputeAt=Date.now();cafccRecomputeKey=key;
    if(updated||corrected)broadcast('people',{compId:'cafcc'});
    return {updated,corrected,repairedLocks,noPreDeadline,finalizedPrev,round,
      deadline:window?window.deadline:null,locked:afterDeadline,
      nextRound:afterDeadline?round+1:round};
  })();
  if(!liveOverride)cafccRecomputing=run;
  try{return await run;}finally{if(!liveOverride)cafccRecomputing=null;}
}
async function recomputeCafccSafe(force){
  try{return await recomputeCafccLeague(force);}
  catch(e){console.error('cafcc league recompute failed',e);
    return {updated:0,error:e.message};}
}
async function adminStats(){
  const row=await dbGet(`SELECT
    COALESCE((SELECT total FROM download_counter WHERE id=1),0) AS downloads,
    (SELECT updated_at FROM download_counter WHERE id=1) AS downloads_updated_at,
    (SELECT COUNT(*) FROM users) AS accounts,
    (SELECT COUNT(*) FROM seed_people WHERE claimed_by IS NOT NULL) AS claimed_participants,
    (SELECT COUNT(*) FROM seed_people) AS total_participants`);
  const claimed=+row.claimed_participants||0,total=+row.total_participants||0;
  return {ok:true,downloads:+row.downloads||0,accounts:+row.accounts||0,
    claimedParticipants:claimed,totalParticipants:total,
    unclaimedParticipants:Math.max(0,total-claimed),
    downloadsUpdatedAt:row.downloads_updated_at==null?null:+row.downloads_updated_at,
    updatedAt:now()};
}
/* Owner-only audit of deadline locks: names and timestamps only, never
   emails or claim codes. Lets the owner see whose locked round has
   pre-deadline proof, whose is a round-3 legacy lock, and whose
   next-round chip is armed in the current (next-round) team. */
async function cafccAdminAudit(){
  const league=await recomputeCafccSafe(true);
  let live=null,window=null,round=3;
  try{live=await cafccLive.getLive();round=+live.currentRound||3;
    window=cafccRoundWindow(live,round);}catch(e){}
  const participants=[];
  for(const seed of await dbAll(
    'SELECT name,pts,claimed_by FROM seed_people ORDER BY pts DESC')){
    if(!seed.claimed_by){
      participants.push({name:seed.name,claimed:false,basePts:+seed.pts});
      continue;
    }
    const uid=seed.claimed_by;
    const lock=await dbGet(
      'SELECT snapshot,locked_at FROM cafcc_locks WHERE user_id=? AND round=?',
      [uid,round]);
    const lockSnap=lock?cafccParseSnapshot(lock.snapshot):null;
    const hist=await dbGet(`SELECT MIN(at) AS first_at,MAX(at) AS last_at,
      COUNT(*) AS n FROM cafcc_history WHERE user_id=?`,[uid]);
    const pre=window?await dbGet(`SELECT MAX(at) AS at FROM cafcc_history
      WHERE user_id=? AND at<=?`,[uid,window.deadline]):null;
    const stored=await dbGet(
      "SELECT state,updated_at FROM states WHERE user_id=? AND comp_id='cafcc'",
      [uid]);
    const current=stored?cafccSnapshotFromState(stored.state):null;
    const pts=await dbGet(
      "SELECT total,gw,gw_points FROM points WHERE user_id=? AND comp_id='cafcc'",
      [uid]);
    const h2h=await dbGet(
      'SELECT pts FROM h2h_scores WHERE round=? AND name=?',[round,seed.name]);
    participants.push({name:seed.name,claimed:true,basePts:+seed.pts,
      total:pts?+pts.total:null,gw:pts?pts.gw:null,
      gwPoints:pts?+pts.gw_points:null,h2hPoints:h2h?+h2h.pts:null,
      lockAt:lock?+lock.locked_at:null,
      lockCaptain:lockSnap?lockSnap.captain:null,
      lockTriple:lockSnap?!!(lockSnap.tripleGroups.active||
        lockSnap.tripleKO.active):null,
      historyCount:hist?+hist.n||0:0,
      firstHistoryAt:hist&&hist.first_at!=null?+hist.first_at:null,
      lastHistoryAt:hist&&hist.last_at!=null?+hist.last_at:null,
      preDeadlineHistoryAt:pre&&pre.at!=null?+pre.at:null,
      stateUpdatedAt:stored?+stored.updated_at:null,
      currentCaptain:current?current.captain:null,
      currentTriple:current?!!(current.tripleGroups.active||
        current.tripleKO.active):null,
      currentAddition:current?!!current.addition.active:null,
      currentWildcard:current?!!current.wildcard.active:null});
  }
  return {ok:true,round,deadline:window?window.deadline:null,
    nextRound:window&&Date.now()>window.deadline?round+1:round,
    league,participants,updatedAt:now()};
}
/* SSE live updates */
const listeners=new Set();
function broadcast(type,data){
  const msg=`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for(const res of listeners){try{res.write(msg);}catch(e){listeners.delete(res);}}
}
if(!SERVERLESS)setInterval(()=>broadcast('ping',{at:now()}),25000).unref?.();

/* ---------- email (forgot password) ---------- */
async function sendResetEmail(email,code){
  const mins=Math.round((+(process.env.RESET_CODE_TTL_MIN||15)));
  const subject='Mr. Fantasy — كود استرجاع الباسورد';
  const text=`كود استرجاع الباسورد بتاعك في Mr. Fantasy هو: ${code}\nالكود صالح لمدة ${mins} دقيقة. لو ما طلبتش الاسترجاع، تجاهل الرسالة دي.`;
  if(process.env.RESET_CODE_FILE){ // test/debug only, never set in production
    fs.appendFileSync(process.env.RESET_CODE_FILE,JSON.stringify({email,code,at:now()})+'\n');
  }
  const host=process.env.SMTP_HOST;
  if(!host){
    if(process.env.MAIL_DEBUG==='1'||process.env.RESET_CODE_FILE){
      console.log('[mail-debug]',email,code);return true;}
    return false;
  }
  let nodemailer;
  try{nodemailer=require('nodemailer');}
  catch(e){console.error('nodemailer not installed; run npm install');return false;}
  const transporter=nodemailer.createTransport({
    host,port:+(process.env.SMTP_PORT||587),
    secure:process.env.SMTP_SECURE==='1'||+(process.env.SMTP_PORT||587)===465,
    auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS||''}:undefined});
  await transporter.sendMail({
    from:process.env.MAIL_FROM||process.env.SMTP_USER||'Mr. Fantasy <no-reply@example.com>',
    to:email,subject,text});
  return true;
}

/* ---------- challenge standings, recomputed on the server ---------- */
async function cafccChallengeStats(){
  const live=mergeCafccManual(await cafccLive.getLive(),
    await cafccManualData());
  const round=live.currentRound||3;
  const out=new Map(),score=new Map();
  for(const fp of live.players||[]){
    const teamId=CAFCC_TEAMS[cafccNorm(fp.teamName)]||null;
    const target=cafccNorm(fp.name);
    let best=null,bestScore=0;
    for(const pl of CAFCC_CATALOG){
      if(teamId&&pl.team!==teamId)continue;
      const sc=cafccNameScore(cafccNorm(pl.latin),target);
      if(sc>bestScore){bestScore=sc;best=pl;}
    }
    if(!best||bestScore<70)continue;
    if(bestScore<=(score.get(best.id)||0))continue;
    score.set(best.id,bestScore);
    const st=(fp.rounds||{})[round]||null;
    out.set(best.id,{base:st?cafccMatchPoints(best.pos,st):0,
      goals:st?st.goals||0:0,assists:st?st.assists||0:0,
      subOn:!!(st&&st.subOn),
      crosses:st&&st.crosses!=null?st.crosses:null,stats:st||{}});
  }
  return out;
}
const leagueScorer=leagueScoring
  ?leagueScoring.createLeagueScorer({catalog:challengeCatalog}):null;
const challengeScorer=createChallengeScorer({
  catalog:challengeCatalog,crosses:challengesCrosses,
  crossesEnabled:challengeCrossesEnabled,
  scoring:leagueScorer,
  getCafccStats:cafccChallengeStats});
/* ---------- league standings, recomputed on the server ---------- */
const leagueRecomputeAt={},leagueRecomputing={};
async function recomputeLeagueUser(compId,userId,scored){
  if(!leagueScorer||!leagueScorer.ACTIVATION[compId])return null;
  const win0=scored||leaguePhase(compId);
  if(win0&&win0.phase!=='live')
    return {total:0,gwPoints:0,round:win0.round,phase:win0.phase,
      nextStart:win0.nextStart,betweenRounds:true};
  if(!leagueScorer.isActive(compId))return null;
  const row=await dbGet(
    'SELECT state FROM states WHERE user_id=? AND comp_id=?',
    [userId,compId]);
  if(!row)return null;
  let state=null;try{state=JSON.parse(row.state);}catch(e){}
  if(!state||typeof state!=='object')return null;
  const pub=publicSquadState(compId,state);
  const cur=scored||await leagueScorer.currentScoring(compId);
  const total=leagueScorer.teamTotal(pub,cur.players||{});
  const existing=await dbGet(
    'SELECT total,gw FROM points WHERE user_id=? AND comp_id=?',
    [userId,compId]);
  if(cur.unresolved&&existing&&+existing.gw===cur.round){
    /* Source down mid-round: keep the last good published total. */
    return {total:+existing.total,gwPoints:+existing.total,
      round:cur.round,unresolved:true,keptLastGood:true};
  }
  await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
    total=excluded.total,gw=excluded.gw,gw_points=excluded.gw_points,
    updated_at=excluded.updated_at`,
    [userId,compId,total,cur.round,total,now()]);
  /* Cumulative overall for the global ranking: one row per round,
     overwritten live, summed for «أعلى واحد في العموم». */
  /* Per-player points of THIS round travel with the snapshot, so a
     finished round can later be shown card by card with its own
     numbers instead of the current round's feed. */
  pub.playerPoints={};
  for(const id of pub.squad||[]){
    const row=(cur.players||{})[id];
    pub.playerPoints[id]=row?row.points:0;
  }
  await recordRoundSnapshot(userId,compId,cur.round,pub,total);
  await dbRun(`INSERT INTO league_round_scores(user_id,comp_id,round,points,updated_at)
    VALUES(?,?,?,?,?) ON CONFLICT(user_id,comp_id,round) DO UPDATE SET
    points=excluded.points,updated_at=excluded.updated_at`,
    [userId,compId,cur.round,total,now()]);
  return {total,gwPoints:total,round:cur.round,
    unresolved:!!cur.unresolved};
}
async function recomputeLeague(compId,force){
  if(!leagueScorer||!leagueScorer.ACTIVATION[compId])
    return {updated:0,skipped:'not-active'};
  const win0=leaguePhase(compId);
  if(win0&&win0.phase!=='live')
    return {updated:0,skipped:'between-rounds',phase:win0.phase,
      nextStart:win0.nextStart};
  if(!leagueScorer.isActive(compId))
    return {updated:0,skipped:'not-active'};
  if(leagueRecomputing[compId])return leagueRecomputing[compId];
  if(!force&&Date.now()-(leagueRecomputeAt[compId]||0)<45000)
    return {updated:0,skipped:'cached'};
  leagueRecomputeAt[compId]=Date.now();
  leagueRecomputing[compId]=(async()=>{
    const scored=await leagueScorer.currentScoring(compId);
    let updated=0;
    for(const r of await dbAll(
        'SELECT user_id FROM states WHERE comp_id=?',[compId])){
      try{if(await recomputeLeagueUser(compId,r.user_id,scored))
        updated++;}
      catch(e){console.error('league recompute failed',compId,r.user_id,e);}
    }
    return {updated,round:scored.round,unresolved:!!scored.unresolved};
  })();
  try{return await leagueRecomputing[compId];}
  finally{leagueRecomputing[compId]=null;}
}
async function recomputeLeagueSafe(compId,force){
  try{return await recomputeLeague(compId,force);}
  catch(e){console.error('league recompute failed',compId,e);
    return {updated:0,error:e.message};}
}
let challengesRecomputeAt={},challengesRecomputing={};
async function recomputeChallengeUser(userId,compId='challenges'){
  const section=challengeSectionOf(compId);
  const row=await dbGet(
    'SELECT state FROM states WHERE user_id=? AND comp_id=?',
    [userId,compId]);
  if(!row)return null;
  let store=null;try{store=JSON.parse(row.state);}catch(e){}
  if(!store||typeof store!=='object')return null;
  store=sanitizeChallengeStore(store);
  const serverScores={};
  for(const r of await dbAll(
      'SELECT week,points FROM challenge_scores WHERE user_id=?',[userId])){
    const wk=String(r.week);
    if(section){
      if(wk.startsWith(section+':'))serverScores[wk.slice(section.length+1)]=+r.points;
    }else if(!wk.includes(':'))serverScores[wk]=+r.points;
  }
  const out=await challengeScorer.cumulative(store,serverScores);
  const existing=await dbGet(
    'SELECT total FROM points WHERE user_id=? AND comp_id=?',
    [userId,compId]);
  if(out.unresolved&&existing){
    return {...out,total:+existing.total,keptLastGood:true};
  }
  if(out.detail&&!out.detail.unresolved){
    await recordRoundSnapshot(userId,compId,out.detail.week,
      publicSquadState(compId,store),out.detail.total);
    await dbRun(`INSERT INTO challenge_scores(user_id,week,points,detail,updated_at)
      VALUES(?,?,?,?,?) ON CONFLICT(user_id,week) DO UPDATE SET
      points=excluded.points,detail=excluded.detail,
      updated_at=excluded.updated_at`,
      [userId,(section?section+':':'')+out.detail.week,out.detail.total,
       JSON.stringify(out.detail),now()]);}
  const gw=challengeScorer.currentChallenge().idx+1;
  await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
    total=excluded.total,gw=excluded.gw,gw_points=excluded.gw_points,
    updated_at=excluded.updated_at`,
    [userId,compId,out.total,gw,out.weekPoints,now()]);
  return out;
}
async function recomputeChallenges(force,compId='challenges'){
  if(challengesRecomputing[compId])return challengesRecomputing[compId];
  if(!force&&Date.now()-(challengesRecomputeAt[compId]||0)<45000)
    return {updated:0,skipped:'cached'};
  challengesRecomputeAt[compId]=Date.now();
  challengesRecomputing[compId]=(async()=>{
    let updated=0;
    for(const r of await dbAll(
        'SELECT user_id FROM states WHERE comp_id=?',[compId])){
      try{if(await recomputeChallengeUser(r.user_id,compId))updated++;}
      catch(e){console.error('challenge recompute failed',compId,r.user_id,e);}
    }
    return {updated};
  })();
  try{return await challengesRecomputing[compId];}
  finally{challengesRecomputing[compId]=null;}
}
async function recomputeChallengesSafe(force,compId='challenges'){
  try{return await recomputeChallenges(force,compId);}
  catch(e){console.error('challenges recompute failed',compId,e);
    return {updated:0,error:e.message};}
}

/* ---------- leagues ---------- */
function normName(n){return String(n||'').trim().replace(/\s+/g,' ').toLowerCase();}
/* Public squad view: only the picks/lineup a league rival needs to see.
   Never leak the rest of a user's saved state (buy prices, bank, local
   leagues, chips inventory, H2H manual scores, addition snapshot...). */
function publicSquadState(compId,raw){
  let s=null;try{s=typeof raw==='string'?JSON.parse(raw):raw;}catch(e){}
  if(!s||typeof s!=='object')return null;
  const ids=(a,max)=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.length<=80).slice(0,max):[];
  if(isChallengeCompId(compId)){
    s=sanitizeChallengeStore(s);
    const picks=Array.isArray(s.picks)?s.picks
      .filter(e=>e&&typeof e.comp==='string'&&typeof e.id==='string')
      .map(e=>({comp:e.comp.slice(0,40),id:e.id.slice(0,80)})).slice(0,6):[];
    const history={};
    if(s.history&&typeof s.history==='object')
      for(const [k,v] of Object.entries(s.history).slice(0,60))
        if(Number.isFinite(+v))history[String(k).slice(0,20)]=+v;
    return {week:String(s.week||'').slice(0,20),picks,history,
      section:challengeSectionOf(compId)};
  }
  const chipActive=k=>!!(s.chips&&s.chips[k]&&s.chips[k].active);
  const cafActive=k=>!!(s.cafcc&&s.cafcc[k]&&s.cafcc[k].active);
  return {squad:ids(s.squad,15),xi:ids(s.xi,11),bench:ids(s.bench,4),
    captain:typeof s.captain==='string'?s.captain:null,
    vice:typeof s.vice==='string'?s.vice:null,
    chips:{tc:{active:chipActive('tc')},bp:{active:chipActive('bp')},
      fh:{active:chipActive('fh')},wc:{active:chipActive('wc')}},
    cafcc:{tripleGroups:{active:cafActive('tripleGroups')},
      tripleKO:{active:cafActive('tripleKO')},
      wildcard:{active:cafActive('wildcard')},
      addition:{active:cafActive('addition')}}};
}
function stateHasPicks(compId,raw){
  const s=publicSquadState(compId,raw);
  if(!s)return false;
  return isChallengeCompId(compId)?s.picks.length>0:s.squad.length>0;
}
/* Owner's rule (2026-12-22): points do not open or show until the
   new round actually starts. Between rounds a league's standings
   show zero for everyone (order kept from the stored totals, which
   stay untouched in the background); the finished round's numbers
   are never displayed as current points. Confederation standings
   are a cumulative total (base + round) and challenges cumulative,
   so both keep their totals; only their per-round field zeroes. */
function leaguePhase(compId){
  if(!leagueScorer||!leagueScorer.ACTIVATION[compId])return null;
  try{return leagueScorer.currentWindow(compId);}catch(e){return null;}
}
async function leaguePeople(compId){
  if(compId==='cafcc')await recomputeCafccSafe(false);
  if(isChallengeCompId(compId))await recomputeChallengesSafe(false,compId);
  if(leagueScorer&&leagueScorer.ACTIVATION[compId])
    await recomputeLeagueSafe(compId,false);
  const users=await dbAll(`SELECT u.id,u.name,u.avatar,u.email,
      COALESCE(p.total,0) AS total,p.gw,p.gw_points,p.updated_at
    FROM users u LEFT JOIN points p ON p.user_id=u.id AND p.comp_id=?`,[compId]);
  const byId=new Map(users.map(u=>[u.id,u]));
  const squadOf=new Map(),squadSizeOf=new Map();
  for(const r of await dbAll('SELECT user_id,state FROM states WHERE comp_id=?',[compId])){
    squadOf.set(r.user_id,stateHasPicks(compId,r.state));
    const pub=publicSquadState(compId,r.state);
    squadSizeOf.set(r.user_id,pub?(isChallengeCompId(compId)?pub.picks.length:pub.squad.length):0);
  }
  const people=[];const used=new Set();
  if(compId==='challenges:cafcc'){
    /* Confederation challenges: the private 18 only. Points are the
       section's challenge points, never the league base total. */
    for(const seed of await dbAll('SELECT * FROM seed_people')){
      const u=seed.claimed_by?byId.get(seed.claimed_by):null;
      if(u)used.add(u.id);
      people.push({key:'seed:'+seed.name,name:seed.name,
        avatar:u?u.avatar||'':'',pts:u?+u.total||0:0,
        gw:u?u.gw:null,gwPoints:u?u.gw_points:null,
        registered:!!u,claimed:!!u,
        hasSquad:!!(u&&squadOf.get(u.id)),
        squadSize:u?(squadSizeOf.get(u.id)||0):0});
    }
  }else if(compId==='cafcc'){
    for(const seed of await dbAll('SELECT * FROM seed_people')){
      const u=seed.claimed_by?byId.get(seed.claimed_by):null;
      if(u)used.add(u.id);
      /* Only an explicit claim links an account to a seeded row. Matching
         a display name alone never grants another participant's points.
         The supplied base total is a floor until cumulative points pass it. */
      const pts=u&&u.updated_at?Math.max(+seed.pts,+u.total||0):seed.pts;
      people.push({key:'seed:'+seed.name,name:seed.name,avatar:u?u.avatar||'':'',pts,basePts:seed.pts,
        gw:u?u.gw:null,gwPoints:u?u.gw_points:null,registered:!!u,claimed:!!u,
        hasSquad:!!(u&&squadOf.get(u.id)),squadSize:u?(squadSizeOf.get(u.id)||0):0});
    }
  }
  const win=leaguePhase(compId);
  const between=!!(win&&win.phase!=='live'&&!isChallengeCompId(compId));
  let subscriberIds=null;
  if(isChallengeCompId(compId)&&compId!=='challenges:cafcc'){
    /* Same challenge subscribers in every section: anyone who has
       entered the challenges anywhere appears in each section's
       global ranking, with that section's own points. */
    subscriberIds=new Set();
    for(const r of await dbAll(`SELECT DISTINCT user_id FROM states
        WHERE comp_id='challenges' OR comp_id LIKE 'challenges:%'`))
      subscriberIds.add(r.user_id);
    for(const r of await dbAll(`SELECT DISTINCT user_id FROM points
        WHERE comp_id='challenges' OR comp_id LIKE 'challenges:%'`))
      subscriberIds.add(r.user_id);
  }
  for(const u of users){
    if(used.has(u.id))continue;
    if(subscriberIds&&!subscriberIds.has(u.id))continue;
    if(compId==='challenges:cafcc')continue;
    /* Confederation is private to its 18 participants: a registered
       account that never claimed a seed row never appears there. */
    if(compId==='cafcc')continue;
    people.push({key:'user:'+u.id,
      name:participantName(u.name)||u.email.split('@')[0],avatar:u.avatar||'',
      pts:between?0:(u.total||0),gw:u.gw,
      gwPoints:between?0:u.gw_points,registered:true,claimed:false,
      hasSquad:!!squadOf.get(u.id),squadSize:squadSizeOf.get(u.id)||0,_stored:u.total||0});
  }
  people.sort((a,b)=>(between?(b._stored||0)-(a._stored||0):b.pts-a.pts)
    ||String(a.name).localeCompare(String(b.name),'ar'));
  for(const person of people)delete person._stored;
  return people;
}

/* ---------- global ranking (owner request 2026-12-22) ----------
   «ترتيب عالمي عشان الي هيثبت البرنامج وملوش دعوه بدوري
   الكونفدرالية واعلي واحد علي الجولة وافريدج». For the six
   non-Confederation leagues the server standings ARE the global
   ranking: everyone who installs the app and completes a team
   (15 players) in that section, ranked by the round points under
   Confederation scoring rules. Highest of the round + average are
   computed here; between rounds everything is zero (no points on
   the house before the round starts). The Confederation league
   stays private to its 18 participants and never enters the global
   ranking; it only gains a «highest of the round» summary.
   people[] holds real competitors ONLY — highest/average travel in
   structured fields (`global` / roundHighest / highestOverall /
   average) and the PWA renders them as a panel. Android 4.0 has no
   non-person surface, so it shows the real ranking only. */
const GLOBAL_COMPS=['epl','laliga','seriea','bundesliga','ligue1','cafcl'];
function roundSummary(rows,ptsOf){
  const live=rows.filter(r=>ptsOf(r)!=null);
  if(!live.length)return {highest:null,average:0,participants:rows.length};
  const top=[...live].sort((a,b)=>ptsOf(b)-ptsOf(a))[0];
  const avg=live.reduce((a,r)=>a+ptsOf(r),0)/live.length;
  return {highest:{key:top.key,name:top.name,pts:ptsOf(top)},
    average:Math.round(avg*10)/10,participants:rows.length};
}
async function globalRanking(compId,meUserId){
  const people=await leaguePeople(compId);
  const win=leaguePhase(compId);
  const live=!!(win&&win.phase==='live');
  /* Owner correction 2027-01-01: «الأعلى في الجولة» and «الأفريدج»
     are THIS round only — never the cumulative total and never two
     rounds merged. «الأعلى عمومًا» stays the cumulative sum.
     p.pts is points.total, which clients may report cumulatively,
     so round figures come from league_round_scores for one round:
     the live round while it runs, otherwise the latest stored
     (last finished) round. No stored round -> no round figures,
     never the cumulative dressed up as round points. */
  const overallOf=new Map(),roundOf=new Map();
  let latestRound=null;
  for(const r of await dbAll(
      'SELECT user_id,round,points FROM league_round_scores WHERE comp_id=?',
      [compId])){
    overallOf.set(r.user_id,(overallOf.get(r.user_id)||0)+(+r.points||0));
    if(latestRound==null||+r.round>latestRound)latestRound=+r.round;
    roundOf.set(r.user_id+':'+r.round,+r.points||0);
  }
  const liveHasScores=live&&win.round!=null
    &&[...roundOf.keys()].some(k=>k.endsWith(':'+win.round));
  const summaryRound=liveHasScores?+win.round:latestRound;
  const eligible=people.filter(p=>p.squadSize>=15)
    .map(p=>{
      const uid=+p.key.slice(5);
      let roundPts=summaryRound!=null&&roundOf.has(uid+':'+summaryRound)
        ?roundOf.get(uid+':'+summaryRound):null;
      if(roundPts==null&&summaryRound!=null&&+p.gw===summaryRound
          &&p.gwPoints!=null)roundPts=+p.gwPoints||0;
      return {...p,overallPts:overallOf.get(uid)||0,roundPts};
    })
    .sort((a,b)=>b.overallPts-a.overallPts||(b.roundPts||0)-(a.roundPts||0)
      ||String(a.name).localeCompare(String(b.name),'ar'));
  let rank=0,prev=null;
  const ranked=eligible.map((p,i)=>{
    if(prev===null||p.overallPts!==prev){rank=i+1;prev=p.overallPts;}
    return {...p,rank,me:p.key==='user:'+meUserId};
  });
  const sum=roundSummary(ranked,p=>p.roundPts);
  const overallSum=ranked.length&&ranked.some(p=>p.overallPts>0)
    ?roundSummary(ranked,p=>p.overallPts):{highest:null};
  const me=ranked.find(p=>p.me)||null;
  return {comp:compId,phase:win?win.phase:null,round:win?win.round:null,
    summaryRound,nextStart:win?win.nextStart:null,
    participants:ranked.length,
    highest:sum.highest,highestOverall:overallSum.highest,
    average:sum.average,
    me:me?{rank:me.rank,pts:me.pts,roundPts:me.roundPts,
      overallPts:me.overallPts,name:me.name}:null,
    people:ranked};
}
/* Confederation: highest of the round among the private 18, from
   each participant's round points (gwPoints). No global ranking,
   no average — the owner asked for highest only here. */
async function cafccRoundHighest(){
  const people=await leaguePeople('cafcc');
  /* One round only (owner correction 2027-01-01): gwPoints of the
     latest round present, never mixed across rounds and never the
     cumulative pts. Overall stays cumulative. */
  const gws=people.filter(p=>p.gwPoints!=null&&p.gw!=null).map(p=>+p.gw);
  const latestGw=gws.length?Math.max(...gws):null;
  const withRound=people.filter(p=>p.gwPoints!=null
    &&(latestGw==null||+p.gw===latestGw));
  const sum=roundSummary(withRound,p=>+p.gwPoints||0);
  const overall=roundSummary(people,p=>+p.pts||0);
  /* Average of the round among the 18 (0 until round points exist). */
  return {highest:sum.highest,highestOverall:overall.highest,
    average:withRound.length?sum.average:0,people};
}

/* ---------- participant round history (owner request 2026-12-22) ----------
   Tapping a participant must show the PREVIOUS round's frozen squad
   and points, not only the next-round team being prepared. Cafcc
   rounds come from cafcc_locks; other leagues/challenges snapshot
   the public squad per round from now on (league_round_scores /
   challenge_scores already hold the totals). Rounds are labelled
   previous/current/next and a next-round squad never carries the
   previous round's points. */
async function recordRoundSnapshot(userId,compId,roundKey,snapshot,points){
  try{await dbRun(`INSERT INTO participant_round_snapshots
    (user_id,comp_id,round_key,snapshot,points,updated_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id,round_key) DO UPDATE SET
    snapshot=excluded.snapshot,points=excluded.points,
    updated_at=excluded.updated_at`,
    [userId,compId,String(roundKey),JSON.stringify(snapshot),
     points==null?null:+points,now()]);}catch(e){}
}
function cafccRoundPlayerPoints(live,round){
  const byId=new Map(CAFCC_CATALOG.map(pl=>[pl.id,pl]));
  const pts=new Map(),mins=new Map(),score=new Map(),teamPost=new Set();
  for(const fp of live.players||[]){
    const teamId=CAFCC_TEAMS[cafccNorm(fp.teamName)]||null;
    const target=cafccNorm(fp.name);let best=null,bestScore=0;
    for(const pl of CAFCC_CATALOG){
      if(teamId&&pl.team!==teamId)continue;
      const sc=cafccNameScore(cafccNorm(pl.latin),target);
      if(sc>bestScore){bestScore=sc;best=pl;}
    }
    if(!best||bestScore<70||bestScore<=(score.get(best.id)||0))continue;
    score.set(best.id,bestScore);
    const st=(fp.rounds||{})[round];
    pts.set(best.id,st?cafccMatchPoints(best.pos,st):0);
    mins.set(best.id,st?(st.minutes||0):0);
  }
  for(const m of live.matches||[]){
    if(m.round!=null&&+m.round!==round)continue;
    if(m.state!=='post')continue;
    for(const nm of [m.home,m.away]){
      const tid=CAFCC_TEAMS[cafccNorm(nm)];if(tid)teamPost.add(tid);
    }
  }
  return {byId,pts,mins,teamPost};
}
async function cafccSquadRoundTotal(userId,snap,round,live){
  const {byId,pts,mins,teamPost}=cafccRoundPlayerPoints(live,round);
  const squad=(snap.squad||[]).filter(id=>byId.has(id));
  const xi=(snap.xi||[]).filter(id=>byId.has(id));
  const bench=(snap.bench||[]).filter(id=>byId.has(id));
  const consumed=await cafccConsumedChips(userId);
  const triple=cafccTripleForRound(snap,round,consumed);
  let effCap=xi.includes(snap.captain)?snap.captain
    :(xi.includes(snap.vice)?snap.vice:null);
  if(effCap&&effCap===snap.captain&&xi.includes(snap.vice)
      &&snap.vice!==snap.captain){
    if(teamPost.has(byId.get(effCap).team)&&(mins.get(effCap)||0)===0)
      effCap=snap.vice;
  }
  const mult=triple?3:2,ptsOf=id=>pts.get(id)||0;
  const total=squad.length<11?0:(xi.length>=11
    ?xi.reduce((a,id)=>a+ptsOf(id),0)
      +Math.ceil(bench.reduce((a,id)=>a+ptsOf(id),0)/2)
      +(effCap?ptsOf(effCap)*(mult-1):0)
    :squad.reduce((a,id)=>a+ptsOf(id),0));
  const playerPoints={};for(const id of squad)playerPoints[id]=ptsOf(id);
  return {total,playerPoints,captainMultiplier:mult,triple:!!triple,
    effectiveCaptain:effCap};
}
function roundSquadView(compId,snap){
  const base=publicSquadState(compId,'{}')||{};
  return {...base,squad:snap.squad||[],xi:snap.xi||[],bench:snap.bench||[],
    captain:snap.captain||null,vice:snap.vice||null,
    cafcc:{tripleGroups:{active:!!(snap.tripleGroups&&snap.tripleGroups.active)},
      tripleKO:{active:!!(snap.tripleKO&&snap.tripleKO.active)},
      wildcard:{active:!!(snap.wildcard&&snap.wildcard.active)},
      addition:{active:!!(snap.addition&&snap.addition.active)}}};
}
async function participantRounds(compId,userId,person,currentSquad){
  const rounds=[];
  if(compId==='cafcc'){
    let live=null,scoring=null,window=null;
    try{live=mergeCafccManual(await cafccLive.getLive(),
      await cafccManualData());scoring=+live.currentRound||3;
      window=cafccRoundWindow(live,scoring);}catch(e){}
    const locks=await dbAll(`SELECT round,snapshot FROM cafcc_locks
      WHERE user_id=? ORDER BY round`,[userId]);
    for(const l of locks){
      const snap=cafccParseSnapshot(l.snapshot);
      if(!snap||!snap.squad.length)continue;
      const calc=live?await cafccSquadRoundTotal(userId,snap,+l.round,live)
        :{total:null,playerPoints:{},captainMultiplier:2};
      const view=roundSquadView(compId,snap);
      view.playerPoints=calc.playerPoints;
      view.captainMultiplier=calc.captainMultiplier;
      rounds.push({round:+l.round,
        label:+l.round<scoring?'previous':(+l.round===scoring?'current':'next'),
        squad:view,total:calc.total});
    }
    /* Next round: the team being prepared, labelled, no points. */
    const row=await dbGet("SELECT state FROM states WHERE user_id=? AND comp_id='cafcc'",[userId]);
    const cur=row?cafccSnapshotFromState(row.state):null;
    const nextRound=scoring?(window&&Date.now()>window.deadline?scoring+1:scoring):null;
    if(cur&&cur.squad.length&&nextRound
        &&!rounds.some(r=>r.round===nextRound&&r.label!=='previous')){
      const view=roundSquadView(compId,cur);
      rounds.push({round:nextRound,
        label:nextRound>scoring?'next':'current',squad:view,total:null});
    }
    rounds.sort((a,b)=>a.round-b.round);
    return rounds;
  }
  if(isChallengeCompId(compId)){
    const section=challengeSectionOf(compId);
    const snaps=await dbAll(`SELECT round_key,snapshot,points
      FROM participant_round_snapshots WHERE user_id=? AND comp_id=?
      ORDER BY round_key`,[userId,compId]);
    const curWeek=currentSquad&&currentSquad.week;
    for(const r of snaps){
      let snap=null;try{snap=JSON.parse(r.snapshot);}catch(e){}
      if(!snap)continue;
      rounds.push({round:r.round_key,
        label:r.round_key===curWeek?'current':'previous',
        squad:snap,total:r.points==null?null:+r.points});
    }
    if(currentSquad&&curWeek&&!rounds.some(r=>r.round===curWeek))
      rounds.push({round:curWeek,label:'current',squad:currentSquad,
        total:person?person.gwPoints:null});
    /* Past week totals without stored picks: total only, no squad
       invented. */
    const hist=(currentSquad&&currentSquad.history)||{};
    for(const [wk,pts] of Object.entries(hist)){
      if(wk===curWeek||rounds.some(r=>r.round===wk))continue;
      rounds.push({round:wk,label:'previous',squad:null,total:+pts});
    }
    rounds.sort((a,b)=>String(a.round).localeCompare(String(b.round)));
    return rounds;
  }
  const win=leaguePhase(compId);
  const scores=await dbAll(`SELECT round,points FROM league_round_scores
    WHERE user_id=? AND comp_id=? ORDER BY round`,[userId,compId]);
  const snaps=new Map();
  for(const r of await dbAll(`SELECT round_key,snapshot,points
      FROM participant_round_snapshots WHERE user_id=? AND comp_id=?`,
      [userId,compId])){
    try{snaps.set(String(r.round_key),JSON.parse(r.snapshot));}catch(e){}
  }
  const liveRound=win&&win.phase==='live'?win.round:null;
  for(const sc of scores){
    const snap=snaps.get(String(sc.round))||null;
    rounds.push({round:+sc.round,
      label:+sc.round===liveRound?'current':'previous',
      squad:snap,total:+sc.points});
  }
  if(currentSquad){
    if(liveRound&&!rounds.some(r=>r.round===liveRound))
      rounds.push({round:liveRound,label:'current',squad:currentSquad,
        total:person?person.gwPoints:null});
    else if(!liveRound){
      const nextRound=win?(win.phase==='before'?win.round:win.round+1):null;
      if(nextRound)rounds.push({round:nextRound,label:'next',
        squad:currentSquad,total:null});
    }
  }
  rounds.sort((a,b)=>a.round-b.round);
  return rounds;
}
/* Official Confederation round points for every participant, for
   the owner to read in chat (names + points only). */
async function cafccRoundParticipantPoints(round){
  await recomputeCafccSafe(true);
  const out=[];
  for(const seed of await dbAll('SELECT name,pts,claimed_by FROM seed_people ORDER BY pts DESC')){
    if(!seed.claimed_by){out.push({name:seed.name,claimed:false,
      basePts:+seed.pts,roundPoints:null,total:+seed.pts});continue;}
    const pts=await dbGet(`SELECT total,gw,gw_points FROM points
      WHERE user_id=? AND comp_id='cafcc'`,[seed.claimed_by]);
    const h2h=await dbGet('SELECT pts FROM h2h_scores WHERE round=? AND name=?',
      [round,seed.name]);
    out.push({name:seed.name,claimed:true,basePts:+seed.pts,
      roundPoints:pts&&+pts.gw===round?+pts.gw_points
        :(h2h?+h2h.pts:null),
      total:pts?+pts.total:+seed.pts});
  }
  out.sort((a,b)=>(b.roundPoints??-1)-(a.roundPoints??-1));
  return out;
}
/* One participant's public squad/picks + points, for tapping any name
   in any league (cafcc classic/H2H, every other competition's server
   standings, and the challenges standings). Auth required like the
   rest of /leagues. A seeded participant who has not claimed his row
   yet, or who claimed it but never entered a squad, returns
   squad:null with a reason instead of an error. */
async function participantSquad(compId,key){
  const people=await leaguePeople(compId);
  const person=people.find(p=>p.key===key)
    ||(key.startsWith('seed:')?people.find(p=>p.key==='seed:'+participantName(key.slice(5))):null);
  if(!person)return null;
  let userId=null;
  if(key.startsWith('seed:')){
    const seed=await dbGet('SELECT claimed_by FROM seed_people WHERE name=?',
      [participantName(key.slice(5))]);
    userId=seed?seed.claimed_by:null;
    if(!userId)return {person,squad:null,reason:'unclaimed',updatedAt:null};
  }else if(key.startsWith('user:')){
    userId=+key.slice(5);
    if(!Number.isInteger(userId))return null;
  }else return null;
  const row=await dbGet('SELECT state,updated_at FROM states WHERE user_id=? AND comp_id=?',
    [userId,compId]);
  let squad=row?publicSquadState(compId,row.state):null;
  let reasonOverride=null;
  if(compId==='cafcc'){
    /* After a deadline, rivals see the frozen round as scored — never
       the next-round team being prepared. With no provably
       pre-deadline squad, show no squad instead of leaking next-round
       edits. Before the deadline the current team is the round's. */
    const showFrozen=async(snap,round)=>{
      const consumed=await cafccConsumedChips(userId);
      const triple=cafccTripleForRound(snap,round,consumed);
      squad=squad||publicSquadState(compId,'{}');
      squad.squad=snap.squad;squad.xi=snap.xi;squad.bench=snap.bench;
      squad.captain=snap.captain;squad.vice=snap.vice;
      squad.cafcc={tripleGroups:{active:triple==='tripleGroups'},
        tripleKO:{active:triple==='tripleKO'},
        wildcard:{active:!!snap.wildcard.active},
        addition:{active:!!snap.addition.active}};
      squad.captainMultiplier=triple?3:2;
      squad.lockedRound=round;squad.scoringRound=round;
      squad.nextRound=round+1;
    };
    try{
      const live=await cafccLive.getLive();
      const round=+live.currentRound||3;
      const window=cafccRoundWindow(live,round);
      if(window&&Date.now()>window.deadline){
        const lock=await cafccLockSnapshot(userId,round,window,
          row?cafccSnapshotFromState(row.state):null,
          row?+row.updated_at:null);
        if(lock.snap&&lock.snap.squad.length)await showFrozen(lock.snap,round);
        else{squad=null;reasonOverride='no-locked-squad';}
      }else{
        /* Before this round's deadline the current team is next-round
           preparation once a previous round has locked: rivals keep
           seeing that locked round, not the edits. */
        const latest=await dbGet(`SELECT round,snapshot FROM cafcc_locks
          WHERE user_id=? ORDER BY round DESC LIMIT 1`,[userId]);
        const snap=latest?cafccParseSnapshot(latest.snapshot):null;
        if(snap&&snap.squad.length)await showFrozen(snap,+latest.round);
      }
    }catch(e){
      const latest=await dbGet(`SELECT round,snapshot FROM cafcc_locks
        WHERE user_id=? ORDER BY round DESC LIMIT 1`,[userId]).catch(()=>null);
      const snap=latest?cafccParseSnapshot(latest.snapshot):null;
      if(snap&&snap.squad.length)await showFrozen(snap,+latest.round);
      else{squad=null;reasonOverride='no-locked-squad';}
    }
  }
  if(isChallengeCompId(compId)&&squad){
    /* Android renders the participant cards locally (unmultiplied for
       non-Confederation picks); the totals it reads from here are
       server-recomputed. History is corrected so a finished week's
       total is right, and challengeDetail carries per-pick server
       points for clients that can render them. */
    try{
      const out=await recomputeChallengeUser(userId,compId);
      if(out){squad.history=out.history;squad.challengeDetail=out.detail;
        person.pts=out.total;person.gwPoints=out.weekPoints;}
    }catch(e){console.error('challenge participant recompute failed',e);}
  }
  const sqWin=leaguePhase(compId);
    if(squad&&sqWin&&sqWin.phase!=='live'){person.gwPoints=0;person.pts=0;}
    else if(squad&&leagueScorer&&leagueScorer.isActive(compId)){
    /* Per-player server points for clients that can render them
       (PWA); Android 3.9 ignores the extra fields and reads the
       corrected person.pts. */
    try{
      const cur=await leagueScorer.currentScoring(compId);
      squad.playerPoints={};
      for(const id of squad.squad||[]){
        const row=(cur.players||{})[id];
        squad.playerPoints[id]=row?row.points:0;
      }
      person.gwPoints=leagueScorer.teamTotal(squad,cur.players||{});
      person.pts=person.gwPoints;
    }catch(e){console.error('league participant scoring failed',e);}
  }
  const has=squad&&(isChallengeCompId(compId)?squad.picks.length>0:squad.squad.length>0);
  let rounds=[];try{rounds=await participantRounds(compId,userId,person,squad);}catch(e){console.error('participant rounds failed',e);}
  return {person,squad:has?squad:null,rounds,
    reason:has?null:(reasonOverride||'no-squad'),
    updatedAt:row?row.updated_at:null};
}
/* H2H draw exactly as embedded in the app data (userData.h2h):
   GW3..GW19, 18 participants, everyone plays everyone once.
   The server previously recomputed a different shuffle, so its
   fixtures disagreed with the fixtures رينهو sees in the app. */
const H2H_ROUNDS=[{"round":3,"fixtures":[{"home":"وهيب","away":"بيجا"},{"home":"رينهو","away":"آدم"},{"home":"أيوب المغربي","away":"أصيل"},{"home":"بشير","away":"محمد Rm"},{"home":"طلال","away":"عبدو مقام"},{"home":"سند الرابطي","away":"محمد الكريوي"},{"home":"مختار","away":"أيوب al"},{"home":"عبد الحميد","away":"عبد المهيمن"},{"home":"عبد السلام","away":"مالك"}]},{"round":4,"fixtures":[{"home":"وهيب","away":"آدم"},{"home":"بيجا","away":"أصيل"},{"home":"رينهو","away":"محمد Rm"},{"home":"أيوب المغربي","away":"عبدو مقام"},{"home":"بشير","away":"محمد الكريوي"},{"home":"طلال","away":"أيوب al"},{"home":"سند الرابطي","away":"عبد المهيمن"},{"home":"مختار","away":"مالك"},{"home":"عبد الحميد","away":"عبد السلام"}]},{"round":5,"fixtures":[{"home":"وهيب","away":"أصيل"},{"home":"آدم","away":"محمد Rm"},{"home":"بيجا","away":"عبدو مقام"},{"home":"رينهو","away":"محمد الكريوي"},{"home":"أيوب المغربي","away":"أيوب al"},{"home":"بشير","away":"عبد المهيمن"},{"home":"طلال","away":"مالك"},{"home":"سند الرابطي","away":"عبد السلام"},{"home":"مختار","away":"عبد الحميد"}]},{"round":6,"fixtures":[{"home":"وهيب","away":"محمد Rm"},{"home":"أصيل","away":"عبدو مقام"},{"home":"آدم","away":"محمد الكريوي"},{"home":"بيجا","away":"أيوب al"},{"home":"رينهو","away":"عبد المهيمن"},{"home":"أيوب المغربي","away":"مالك"},{"home":"بشير","away":"عبد السلام"},{"home":"طلال","away":"عبد الحميد"},{"home":"سند الرابطي","away":"مختار"}]},{"round":7,"fixtures":[{"home":"وهيب","away":"عبدو مقام"},{"home":"محمد Rm","away":"محمد الكريوي"},{"home":"أصيل","away":"أيوب al"},{"home":"آدم","away":"عبد المهيمن"},{"home":"بيجا","away":"مالك"},{"home":"رينهو","away":"عبد السلام"},{"home":"أيوب المغربي","away":"عبد الحميد"},{"home":"بشير","away":"مختار"},{"home":"طلال","away":"سند الرابطي"}]},{"round":8,"fixtures":[{"home":"وهيب","away":"محمد الكريوي"},{"home":"عبدو مقام","away":"أيوب al"},{"home":"محمد Rm","away":"عبد المهيمن"},{"home":"أصيل","away":"مالك"},{"home":"آدم","away":"عبد السلام"},{"home":"بيجا","away":"عبد الحميد"},{"home":"رينهو","away":"مختار"},{"home":"أيوب المغربي","away":"سند الرابطي"},{"home":"بشير","away":"طلال"}]},{"round":9,"fixtures":[{"home":"وهيب","away":"أيوب al"},{"home":"محمد الكريوي","away":"عبد المهيمن"},{"home":"عبدو مقام","away":"مالك"},{"home":"محمد Rm","away":"عبد السلام"},{"home":"أصيل","away":"عبد الحميد"},{"home":"آدم","away":"مختار"},{"home":"بيجا","away":"سند الرابطي"},{"home":"رينهو","away":"طلال"},{"home":"أيوب المغربي","away":"بشير"}]},{"round":10,"fixtures":[{"home":"وهيب","away":"عبد المهيمن"},{"home":"أيوب al","away":"مالك"},{"home":"محمد الكريوي","away":"عبد السلام"},{"home":"عبدو مقام","away":"عبد الحميد"},{"home":"محمد Rm","away":"مختار"},{"home":"أصيل","away":"سند الرابطي"},{"home":"آدم","away":"طلال"},{"home":"بيجا","away":"بشير"},{"home":"رينهو","away":"أيوب المغربي"}]},{"round":11,"fixtures":[{"home":"وهيب","away":"مالك"},{"home":"عبد المهيمن","away":"عبد السلام"},{"home":"أيوب al","away":"عبد الحميد"},{"home":"محمد الكريوي","away":"مختار"},{"home":"عبدو مقام","away":"سند الرابطي"},{"home":"محمد Rm","away":"طلال"},{"home":"أصيل","away":"بشير"},{"home":"آدم","away":"أيوب المغربي"},{"home":"بيجا","away":"رينهو"}]},{"round":12,"fixtures":[{"home":"وهيب","away":"عبد السلام"},{"home":"مالك","away":"عبد الحميد"},{"home":"عبد المهيمن","away":"مختار"},{"home":"أيوب al","away":"سند الرابطي"},{"home":"محمد الكريوي","away":"طلال"},{"home":"عبدو مقام","away":"بشير"},{"home":"محمد Rm","away":"أيوب المغربي"},{"home":"أصيل","away":"رينهو"},{"home":"آدم","away":"بيجا"}]},{"round":13,"fixtures":[{"home":"وهيب","away":"عبد الحميد"},{"home":"عبد السلام","away":"مختار"},{"home":"مالك","away":"سند الرابطي"},{"home":"عبد المهيمن","away":"طلال"},{"home":"أيوب al","away":"بشير"},{"home":"محمد الكريوي","away":"أيوب المغربي"},{"home":"عبدو مقام","away":"رينهو"},{"home":"محمد Rm","away":"بيجا"},{"home":"أصيل","away":"آدم"}]},{"round":14,"fixtures":[{"home":"وهيب","away":"مختار"},{"home":"عبد الحميد","away":"سند الرابطي"},{"home":"عبد السلام","away":"طلال"},{"home":"مالك","away":"بشير"},{"home":"عبد المهيمن","away":"أيوب المغربي"},{"home":"أيوب al","away":"رينهو"},{"home":"محمد الكريوي","away":"بيجا"},{"home":"عبدو مقام","away":"آدم"},{"home":"محمد Rm","away":"أصيل"}]},{"round":15,"fixtures":[{"home":"وهيب","away":"سند الرابطي"},{"home":"مختار","away":"طلال"},{"home":"عبد الحميد","away":"بشير"},{"home":"عبد السلام","away":"أيوب المغربي"},{"home":"مالك","away":"رينهو"},{"home":"عبد المهيمن","away":"بيجا"},{"home":"أيوب al","away":"آدم"},{"home":"محمد الكريوي","away":"أصيل"},{"home":"عبدو مقام","away":"محمد Rm"}]},{"round":16,"fixtures":[{"home":"وهيب","away":"طلال"},{"home":"سند الرابطي","away":"بشير"},{"home":"مختار","away":"أيوب المغربي"},{"home":"عبد الحميد","away":"رينهو"},{"home":"عبد السلام","away":"بيجا"},{"home":"مالك","away":"آدم"},{"home":"عبد المهيمن","away":"أصيل"},{"home":"أيوب al","away":"محمد Rm"},{"home":"محمد الكريوي","away":"عبدو مقام"}]},{"round":17,"fixtures":[{"home":"وهيب","away":"بشير"},{"home":"طلال","away":"أيوب المغربي"},{"home":"سند الرابطي","away":"رينهو"},{"home":"مختار","away":"بيجا"},{"home":"عبد الحميد","away":"آدم"},{"home":"عبد السلام","away":"أصيل"},{"home":"مالك","away":"محمد Rm"},{"home":"عبد المهيمن","away":"عبدو مقام"},{"home":"أيوب al","away":"محمد الكريوي"}]},{"round":18,"fixtures":[{"home":"وهيب","away":"أيوب المغربي"},{"home":"بشير","away":"رينهو"},{"home":"طلال","away":"بيجا"},{"home":"سند الرابطي","away":"آدم"},{"home":"مختار","away":"أصيل"},{"home":"عبد الحميد","away":"محمد Rm"},{"home":"عبد السلام","away":"عبدو مقام"},{"home":"مالك","away":"محمد الكريوي"},{"home":"عبد المهيمن","away":"أيوب al"}]},{"round":19,"fixtures":[{"home":"وهيب","away":"رينهو"},{"home":"أيوب المغربي","away":"بيجا"},{"home":"بشير","away":"آدم"},{"home":"طلال","away":"أصيل"},{"home":"سند الرابطي","away":"محمد Rm"},{"home":"مختار","away":"عبدو مقام"},{"home":"عبد الحميد","away":"محمد الكريوي"},{"home":"عبد السلام","away":"أيوب al"},{"home":"مالك","away":"عبد المهيمن"}]}];
function h2hFixtures(participants){
  return H2H_ROUNDS.map(r=>({round:r.round,
    fixtures:r.fixtures.map(f=>({home:f.home,away:f.away}))}));
}
async function h2hData(){
  const participants=SEED_PEOPLE.map(x=>x[0]);
  const people=await leaguePeople('cafcc');
  const avatarOf={};people.forEach(p=>{avatarOf[p.name]=p.avatar||'';});
  const rounds=h2hFixtures(participants);
  const scores={};
  for(const row of await dbAll('SELECT * FROM h2h_scores')){
    scores[row.round]=scores[row.round]||{};
    scores[row.round][row.name]=row.pts;
  }
  const st={};participants.forEach(n=>st[n]={name:n,avatar:avatarOf[n]||'',
    played:0,won:0,drawn:0,lost:0,ptsFor:0,h2hPts:0});
  for(const r of rounds){
    const sc=scores[r.round]||{};
    for(const f of r.fixtures){
      const a=sc[f.home],b=sc[f.away];
      if(a==null||b==null)continue;
      const A=st[f.home],B=st[f.away];
      A.played++;B.played++;A.ptsFor+=+a;B.ptsFor+=+b;
      if(+a>+b){A.won++;B.lost++;A.h2hPts+=3;}
      else if(+a<+b){B.won++;A.lost++;B.h2hPts+=3;}
      else{A.drawn++;B.drawn++;A.h2hPts++;B.h2hPts++;}
    }
  }
  return {startRound:3,participants,rounds,scores,
    table:Object.values(st).sort((x,y)=>y.h2hPts-x.h2hPts||y.ptsFor-x.ptsFor)};
}

/* ---------- bundled 4.1: insights, private leagues, alerts ----------
   Ownership/captain % and transfers in/out are computed from real
   stored squads and recorded squad diffs only — counting starts
   when this publishes, nothing is backfilled or estimated. Dream
   team is the best legal XI by server round points. Fixture
   difficulty comes from the catalog table (EPL official difficulty
   when present, opponent rank otherwise). Private leagues are
   invite-code leagues per section, separate from the global
   ranking. Alerts carry deadline + squad availability news. */
const ALL_COMPS=['epl','laliga','seriea','bundesliga','ligue1','cafcl','cafcc'];
const catalogComp=id=>(challengeCatalog.competitions||[])
  .find(c=>c.id===id)||null;
function roundKeyFor(compId){
  const win=leaguePhase(compId);
  if(win)return compId+':'+(win.phase==='live'?win.round:'next-'+(win.nextStart||''));
  return compId+':current';
}
async function recordTransferDiff(userId,compId,prevState,nextState){
  try{
    if(!ALL_COMPS.includes(compId))return;
    const prev=publicSquadState(compId,prevState||'{}');
    const next=publicSquadState(compId,nextState||{});
    if(!prev||!next)return;
    /* First complete squad is team creation, not transfers. */
    if((prev.squad||[]).length<15||(next.squad||[]).length<15)return;
    const prevSet=new Set(prev.squad),nextSet=new Set(next.squad);
    const rk=roundKeyFor(compId),at=now();
    for(const id of next.squad)if(!prevSet.has(id))
      await dbRun(`INSERT INTO transfer_events
        (user_id,comp_id,player_id,dir,round_key,created_at)
        VALUES(?,?,?,?,?,?)`,[userId,compId,id,'in',rk,at]);
    for(const id of prev.squad)if(!nextSet.has(id))
      await dbRun(`INSERT INTO transfer_events
        (user_id,comp_id,player_id,dir,round_key,created_at)
        VALUES(?,?,?,?,?,?)`,[userId,compId,id,'out',rk,at]);
  }catch(e){console.error('transfer diff failed',e);}
}
function fixtureDifficulty(cc,oppId,fixture){
  if(cc.id==='epl'&&fixture){
    const d=String(fixture.home)===String(oppId)
      ?fixture.adiff:fixture.hdiff;
    if(d)return +d;
  }
  const team=(cc.teams||[]).find(t=>String(t.id)===String(oppId));
  const rank=team&&team.rank?+team.rank:99;
  const ratio=rank/Math.max(1,(cc.teams||[]).length);
  if(ratio<=0.15)return 5;if(ratio<=0.35)return 4;
  if(ratio<=0.65)return 3;if(ratio<=0.85)return 2;return 1;
}
async function roundPlayerPoints(compId){
  /* {playerId:points} for the live round, {} between rounds. */
  if(compId==='cafcc'){
    const stats=await cafccChallengeStats().catch(()=>new Map());
    const out={};
    for(const [id,st] of stats)out[id]=st.base||0;
    return out;
  }
  if(!leagueScorer||!leagueScorer.ACTIVATION[compId])return {};
  const cur=await leagueScorer.currentScoring(compId)
    .catch(()=>null);
  if(!cur||cur.phase!=='live')return {};
  const out={};
  for(const [id,row] of Object.entries(cur.players||{}))
    out[id]=row.points||0;
  return out;
}
function dreamTeamOf(cc,pointsById){
  const byPos={1:[],2:[],3:[],4:[]};
  for(const p of cc.players||[]){
    const pts=pointsById[p.id];
    if(pts==null)continue;
    if(byPos[p.pos])byPos[p.pos].push({id:p.id,pos:p.pos,pts});
  }
  for(const pos of [1,2,3,4])
    byPos[pos].sort((a,b)=>b.pts-a.pts);
  if(!byPos[1].length)return {players:[],total:0,formation:null};
  /* Best legal formation: 1 GK, 3-5 DEF, 2-5 MID, 1-3 FWD. */
  let best=null;
  for(let d=3;d<=5;d++)for(let m=2;m<=5;m++){
    const f=10-d-m;
    if(f<1||f>3)continue;
    if(byPos[2].length<d||byPos[3].length<m||byPos[4].length<f)
      continue;
    const picks=[byPos[1][0],...byPos[2].slice(0,d),
      ...byPos[3].slice(0,m),...byPos[4].slice(0,f)];
    const total=picks.reduce((a,x)=>a+x.pts,0);
    if(!best||total>best.total)
      best={players:picks,total,formation:'1-'+d+'-'+m+'-'+f};
  }
  return best||{players:[],total:0,formation:null};
}
async function insightsFor(compId,meUserId){
  const cc=catalogComp(compId);
  if(!cc)return null;
  const states=await dbAll(
    'SELECT user_id,state FROM states WHERE comp_id=?',[compId]);
  let teams=0;const owned=new Map(),captained=new Map();
  let mySquad=[];
  for(const r of states){
    const pub=publicSquadState(compId,r.state);
    if(!pub||(pub.squad||[]).length<15)continue;
    teams++;
    if(r.user_id===meUserId)mySquad=pub.squad;
    for(const id of pub.squad)
      owned.set(id,(owned.get(id)||0)+1);
    if(pub.captain)
      captained.set(pub.captain,(captained.get(pub.captain)||0)+1);
  }
  const rk=roundKeyFor(compId);
  const tin=new Map(),tout=new Map();
  for(const r of await dbAll(`SELECT player_id,dir,COUNT(*) AS n
      FROM transfer_events WHERE comp_id=? AND round_key=?
      GROUP BY player_id,dir`,[compId,rk])){
    (r.dir==='in'?tin:tout).set(r.player_id,+r.n||0);
  }
  const pct=n=>teams?Math.round(n/teams*1000)/10:0;
  const players={};
  const ids=new Set([...owned.keys(),...captained.keys(),
    ...tin.keys(),...tout.keys()]);
  for(const id of ids)players[id]={
    ownedPct:pct(owned.get(id)||0),
    captainPct:pct(captained.get(id)||0),
    transfersIn:tin.get(id)||0,transfersOut:tout.get(id)||0};
  const topOf=map=>[...map.entries()]
    .sort((a,b)=>b[1]-a[1]).slice(0,5)
    .map(([id,n])=>({id,count:n}));
  const pointsById=await roundPlayerPoints(compId);
  const win=leaguePhase(compId);
  const nowMs=Date.now();
  const upcoming=(cc.fixtures||[])
    .filter(f=>new Date(f.date).getTime()>nowMs-3*3600e3)
    .sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,30)
    .map(f=>({id:String(f.id),date:f.date,round:f.round||null,
      home:String(f.home),away:String(f.away),
      homeDifficulty:fixtureDifficulty(cc,f.away,f),
      awayDifficulty:fixtureDifficulty(cc,f.home,f)}));
  /* Availability alerts for my squad from catalog status/news
     (real source fields; absent fields simply produce no alert). */
  const alerts=[];
  const byId=new Map((cc.players||[]).map(p=>[String(p.id),p]));
  for(const id of mySquad){
    const p=byId.get(String(id));
    if(!p)continue;
    const status=String(p.status||'a');
    if(status!=='a'||p.news)
      alerts.push({playerId:id,name:p.name,status,
        news:p.news||''});
  }
  let deadline=null;
  if(compId==='cafcc'){
    try{
      const live=await cafccLive.getLive();
      const w=cafccRoundWindow(live,+live.currentRound||3);
      if(w&&w.deadline>nowMs)deadline=w.deadline;
    }catch(e){}
  }else if(win&&win.nextStart)deadline=+win.nextStart-90*60000;
  return {comp:compId,teams,roundKey:rk,
    phase:win?win.phase:null,round:win?win.round:null,
    nextStart:win?win.nextStart:null,deadline,
    players,mostIn:topOf(tin),mostOut:topOf(tout),
    dreamTeam:dreamTeamOf(cc,pointsById),
    fixtures:upcoming,alerts,updatedAt:now()};
}
async function privateLeaguesFor(compId,meUserId){
  const rows=await dbAll(`SELECT l.id,l.name,l.code,l.owner_id
    FROM private_leagues l
    JOIN private_league_members m ON m.league_id=l.id
    WHERE l.comp_id=? AND m.user_id=? ORDER BY l.id`,
    [compId,meUserId]);
  const people=await leaguePeople(compId);
  const byKey=new Map(people.map(p=>[p.key,p]));
  const out=[];
  for(const lg of rows){
    const members=await dbAll(`SELECT u.id,u.name,u.avatar
      FROM private_league_members m JOIN users u ON u.id=m.user_id
      WHERE m.league_id=?`,[lg.id]);
    const standings=members.map(u=>{
      const p=byKey.get('user:'+u.id);
      return {key:'user:'+u.id,
        name:participantName(u.name)||u.name,avatar:u.avatar||'',
        pts:p?p.pts:0,gwPoints:p?p.gwPoints:null,
        overallPts:p&&p.overallPts!=null?p.overallPts:null,
        me:u.id===meUserId};
    }).sort((a,b)=>b.pts-a.pts);
    out.push({id:lg.id,name:lg.name,code:lg.code,
      owner:lg.owner_id===meUserId,standings});
  }
  return out;
}

/* ---------- HTTP ---------- */
function send(res,code,obj){
  const body=JSON.stringify(obj);
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8',
    'Access-Control-Allow-Origin':'*',
    'Access-Control-Allow-Headers':'Content-Type,Authorization,X-Admin-Token,X-Owner-Claim-Code',
    'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'});
  res.end(body);
}
function readBody(req){
  return new Promise((resolve,reject)=>{
    let size=0;const chunks=[];
    req.on('data',c=>{size+=c.length;
      if(size>2*1024*1024){reject(new Error('الطلب كبير زيادة'));req.destroy();}
      else chunks.push(c);});
    req.on('end',()=>{
      if(!chunks.length)return resolve({});
      try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}
      catch(e){reject(new Error('JSON غير صالح'));}
    });
    req.on('error',reject);
  });
}
/* Public privacy policy page, required to publish the Google OAuth
   app for everyone. Served before dbReady so it stays up even if the
   database hiccups. Plain honest Arabic, no tracking, no scripts. */
const PRIVACY_HTML=`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>سياسة الخصوصية — Mr. Fantasy</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;background:#07130c;color:#f3ead2;margin:0;padding:24px 16px;line-height:1.9}
main{max-width:720px;margin:0 auto;background:rgba(255,255,255,.04);border:1px solid rgba(212,175,55,.45);border-radius:16px;padding:28px 24px}
h1{color:#d4af37;font-size:26px;margin:0 0 4px}
h2{color:#d4af37;font-size:19px;margin:26px 0 6px}
p{margin:6px 0}
.small{opacity:.75;font-size:14px}
a{color:#ffd95e}
</style>
</head>
<body>
<main>
<h1>سياسة الخصوصية — Mr. Fantasy</h1>
<p class="small">آخر تحديث: 1 يناير 2027</p>

<h2>إحنا مين</h2>
<p>Mr. Fantasy تطبيق فانتازي كرة قدم. الصفحة دي بتشرح ببساطة البيانات اللي التطبيق بيستخدمها وليه.</p>

<h2>الدخول بجوجل</h2>
<p>لو اخترت تسجل دخولك بجوجل، التطبيق بياخد من حساب جوجل بتاعك <strong>الاسم والإيميل والصورة الشخصية بس</strong>، وده عشان ينشئ حسابك في التطبيق ويعرض اسمك وصورتك فيه. التطبيق مش بيطلب باسورد جوجل بتاعك أبدًا، ومش بيقدر يفتح إيميلك أو ملفاتك أو أي حاجة تانية في حساب جوجل.</p>

<h2>بيانات اللعب</h2>
<p>التطبيق بيحفظ بيانات لعبك عشان يشتغل: تشكيلتك ولاعبيك ونقطك وترتيبك والدوريات اللي انت فيها واختياراتك في التحديات. البيانات دي بتظهر لباقي المستخدمين في الترتيب والدوريات بالقدر اللازم للعب، زي اسمك وصورتك ونقطك وتشكيلتك.</p>

<h2>ربط فريق الفانتازي الرسمي</h2>
<p>لو ربطت فريقك في فانتازي الدوري الإنجليزي الرسمي، التطبيق بيجيب بيانات فريقك ونقطك وترتيبك عشان يعرضها لك. لو دخلت بإيميل وباسورد الفانتازي الرسمي، الباسورد بيُستخدم لحظيًا للدخول بس ومش بيتحفظ عندنا أبدًا.</p>

<h2>بيع البيانات والإعلانات</h2>
<p>إحنا <strong>مش بنبيع بياناتك</strong> لأي حد، ومش بنشاركها مع شركات إعلانات. البيانات بتُستخدم لتشغيل التطبيق بس.</p>

<h2>حذف حسابك وبياناتك</h2>
<p>لو عايز تحذف حسابك وكل بياناتك من التطبيق، تواصل مع صاحب التطبيق على الإيميل ده: <a href="mailto:os281849@gmail.com">os281849@gmail.com</a> واطلب حذف الحساب، وهيتم حذف حسابك وبيانات لعبك.</p>

<h2>تغييرات السياسة</h2>
<p>لو السياسة دي اتغيرت، النسخة الجديدة هتتنشر على نفس الصفحة دي بتاريخ تحديث جديد.</p>
</main>
</body>
</html>`;
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');
  const p=url.pathname;
  if((p==='/privacy'||p==='/privacy.html')&&req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'public, max-age=3600',
      'Access-Control-Allow-Origin':'*'});
    return res.end(PRIVACY_HTML);
  }
  try{
    await dbReady;
    if(req.method==='OPTIONS')return send(res,204,{});
    if(p==='/health'){await q('SELECT 1 AS ok');
      /* mailConfigured is a boolean only: lets monitoring catch an
         unconfigured reset-email service without sending any code and
         without exposing any SMTP value. */
      const mailConfigured=!!(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS);
      const googleConfigured=!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);
      const challengesCrossesEnabled=process.env.CHALLENGE_CROSSES_ENABLED==='1';
      return send(res,200,{ok:true,service:'mr-fantasy',db:USE_PG?'postgres':'sqlite',mailConfigured,googleConfigured,challengesCrossesEnabled,time:now()});}
    /* Count every Android download-button click, then redirect to the
       permanent APK file. A counter/database hiccup must never block
       the actual download, so redirect even if incrementing fails. */
    if(p==='/download/apk'&&req.method==='GET'){
      try{
        await dbRun(`INSERT INTO download_counter(id,total,updated_at) VALUES(1,1,?)
          ON CONFLICT(id) DO UPDATE SET total=download_counter.total+1,
          updated_at=excluded.updated_at`,[now()]);
      }catch(e){console.error('download counter failed',e);}
      res.writeHead(302,{Location:'/Mr-Fantasy.apk',
        'Cache-Control':'no-store, max-age=0',
        'Access-Control-Allow-Origin':'*'});
      return res.end();
    }
    if(p==='/admin/stats'&&req.method==='GET'){
      if(!(await isAdminRequest(req))){
        if(rateLimited('admin-stats:'+req.socket.remoteAddress))
          return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
        return send(res,403,{error:'الإحصائيات دي لصاحب الدوري بس'});
      }
      res.setHeader('Cache-Control','no-store');
      return send(res,200,await adminStats());
    }
    if(p==='/admin/cafcc/audit'&&req.method==='GET'){
      if(!(await isAdminRequest(req))){
        if(rateLimited('admin-cafcc-audit:'+req.socket.remoteAddress))
          return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
        return send(res,403,{error:'التدقيق ده لصاحب الدوري بس'});
      }
      res.setHeader('Cache-Control','no-store');
      return send(res,200,await cafccAdminAudit());
    }
    /* Owner's manual Confederation stats for a round (defensive
       contributions etc.): stored in the DB and merged into
       /cafcc/live, so installed apps pick them up with no update. */
    if(p==='/admin/cafcc/round-points'&&req.method==='GET'){
      if(!(await isAdminRequest(req)))
        return send(res,403,{error:'نقط الجولة دي لصاحب الدوري بس'});
      const round=+url.searchParams.get('round')||3;
      res.setHeader('Cache-Control','no-store');
      return send(res,200,{ok:true,round,
        participants:await cafccRoundParticipantPoints(round)});
    }
    if(p==='/cafcc/manual'&&req.method==='GET'){
      res.setHeader('Cache-Control','no-store');
      return send(res,200,{ok:true,...await cafccManualData()});
    }
    if(p==='/admin/cafcc/manual'&&req.method==='POST'){
      if(!(await isAdminRequest(req))){
        if(rateLimited('admin-manual:'+req.socket.remoteAddress))
          return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
        return send(res,403,{error:'تحديث نقط الكونفدرالية لصاحب الدوري بس'});
      }
      const b=await readBody(req);
      const round=+b.round;
      if(!Number.isInteger(round)||round<3||round>40)
        return send(res,400,{error:'رقم الجولة غلط'});
      const players=cleanManualPlayers(b.players);
      if(!players)return send(res,400,{error:'بيانات اللاعبين مش مظبوطة'});
      const manual=await cafccManualData();
      manual.rounds[round]=players;
      await dbRun(`INSERT INTO cafcc_manual(id,data,updated_at) VALUES(1,?,?)
        ON CONFLICT(id) DO UPDATE SET data=excluded.data,
        updated_at=excluded.updated_at`,
        [JSON.stringify({rounds:manual.rounds}),now()]);
      const league=await recomputeCafccSafe(true);
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{ok:true,round,players:players.length,league,
        rounds:Object.keys(manual.rounds).map(Number).sort((a,b)=>a-b),
        updatedAt:now()});
    }
    /* Live Confederation stats (ESPN caf.confed primary, FotMob
       fallback; easy confirmed stats only, rounds from GW3 on;
       owner's GW1+GW2 base is never touched). Public + cached 45s
       in cafcc-live.js. ?matchId=<espn event id> parses one match
       for verification against the owner's points
       (&source=fotmob for a FotMob match id). */
    if(p==='/cafcc/live'&&req.method==='GET'){
      try{
        const matchId=url.searchParams.get('matchId');
        if(matchId)return send(res,200,
          await cafccLive.getMatch(matchId,url.searchParams.get('source')));
        const live=await cafccLive.getLive();
        return send(res,200,cafccLiveForApp(
          mergeCafccManual(live,await cafccManualData())));
      }catch(e){
        return send(res,502,{ok:false,error:'live stats unavailable: '+e.message});
      }
    }
    if(p==='/'&&req.method==='GET')
      return send(res,200,{ok:true,service:'Mr. Fantasy shared server',
        docs:'POST /auth/register {name,email,password,avatar?}'});

    if(p==='/events'&&req.method==='GET'){
      const token=url.searchParams.get('token')||'';
      const row=await dbGet(`SELECT u.id FROM sessions s JOIN users u ON u.id=s.user_id
        WHERE s.token_hash=? AND s.expires_at>?`,[sha(token),now()]);
      if(!row)return send(res,401,{error:'unauthorized'});
      if(SERVERLESS||url.searchParams.get('poll')==='1'){
        const compId=(url.searchParams.get('compId')||'cafcc').slice(0,40);
        return send(res,200,{ok:true,mode:'polling',serverTime:now(),pollAfterMs:15000,
          people:await leaguePeople(compId),
          h2h:compId==='cafcc'?await h2hData():null});
      }
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',
        Connection:'keep-alive','Access-Control-Allow-Origin':'*'});
      res.write('event: ready\ndata: {"ok":true}\n\n');
      listeners.add(res);
      req.on('close',()=>listeners.delete(res));
      return;
    }


    if(p==='/auth/google/config'&&req.method==='GET'){
      const cfg=googleCfg();
      return send(res,200,{enabled:!!(cfg.id&&cfg.secret)});
    }
    if(p==='/auth/google/start'&&req.method==='GET'){
      const cfg=googleCfg();
      if(!cfg.id||!cfg.secret)
        return send(res,503,{error:'تسجيل الدخول بجوجل لسه مش مفعّل على السيرفر'});
      const u='https://accounts.google.com/o/oauth2/v2/auth?'+
        new URLSearchParams({client_id:cfg.id,redirect_uri:cfg.redirect,
          response_type:'code',scope:'openid email profile',
          state:googleState(),prompt:'select_account'});
      res.writeHead(302,{Location:u});return res.end();
    }
    if(p==='/auth/google/callback'&&req.method==='GET'){
      try{
        if(!googleStateOk(url.searchParams.get('state')))
          throw new Error('bad state');
        const profile=await googleUserFromCode(url.searchParams.get('code')||'');
        const user=await linkGoogleUser(profile);
        const token=await makeSession(user.id);
        res.writeHead(302,{Location:'/?google_token='+encodeURIComponent(token)});
        return res.end();
      }catch(e){
        console.error('google callback',e.message);
        res.writeHead(302,{Location:'/?google_error=1'});return res.end();
      }
    }
    if(p==='/me/fpl/link'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      const b=await readBody(req);
      const teamId=parseInt(b.teamId,10);
      if(!teamId||teamId<1||teamId>99999999)
        return send(res,400,{error:'اكتب رقم فريقك في فانتازي الدوري الإنجليزي (Team ID) صح'});
      try{
        const summary=await fplSummary(teamId);
        const keepVerified=user.fpl_verified&&+user.fpl_team_id===teamId;
        await dbRun(`UPDATE users SET fpl_team_id=?,
          fpl_verified=?,fpl_session_enc=? WHERE id=?`,
          [teamId,keepVerified?1:0,
           keepVerified?user.fpl_session_enc:null,user.id]);
        summary.verified=!!keepVerified;
        summary.loginConfigured=!!fplSessionKey();
        return send(res,200,{ok:true,fpl:summary});
      }catch(e){
        return send(res,502,{error:'مش لاقي فريق برقم '+teamId+' في الفانتازي الرسمي، اتأكد من الرقم وحاول تاني'});
      }
    }

    if(p==='/me/fpl/login'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      let password=String(b.password||'');
      if(rateLimited('fpl-login:'+req.socket.remoteAddress+':'+user.id))
        return send(res,429,{error:'محاولات دخول كتير، استنى شوية وحاول تاني'});
      if(!validEmail(email)||!password)
        return send(res,400,{error:'اكتب إيميل وباسورد حسابك في الفانتازي الرسمي'});
      try{
        const sess=await fplOfficialLogin(email,password);
        password='';
        const enc=fplEncryptSession(sess);
        const probe={...user,fpl_session_enc:enc};
        const me=await fplAuthedJson(probe,'/me/');
        const entryId=+(me&&me.player&&me.player.entry)||
          +(me&&me.entry)||0;
        if(!entryId)throw new Error('no-entry');
        const other=await dbGet(`SELECT id FROM users
          WHERE fpl_team_id=? AND fpl_verified=1 AND id<>?`,
          [entryId,user.id]);
        if(other)return send(res,409,{error:'الفريق ده مربوط وموثق بحساب تاني عندنا'});
        await dbRun(`UPDATE users SET fpl_team_id=?,fpl_verified=1,
          fpl_session_enc=? WHERE id=?`,[entryId,enc,user.id]);
        const summary=await fplSummary(entryId);
        summary.verified=true;summary.loginConfigured=true;
        return send(res,200,{ok:true,fpl:summary});
      }catch(e){
        password='';
        const status=e.code==='FPL_LOGIN_NOT_CONFIGURED'?503:
          e.code==='FPL_LOGIN_BOT_PROTECTION'?502:401;
        return send(res,status,{error:e.message,code:e.code||null});
      }
    }
    if(p==='/me/fpl/apply-plan'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      if(!user.fpl_verified||!user.fpl_session_enc)
        return send(res,403,{error:'تنفيذ الخطة على حسابك الرسمي محتاج دخول موثق بالإيميل والباسورد الأول'});
      const b=await readBody(req);
      if(b.confirm!==true)
        return send(res,400,{error:'لازم تأكد تنفيذ الخطة على حسابك الرسمي الأول'});
      try{
        const summary=await fplSummary(user.fpl_team_id);
        if(summary.nextDeadline&&now()>Date.parse(summary.nextDeadline))
          return send(res,400,{error:'ديدلاين الجولة قفل، مش هننفذ حاجة'});
        let plan=null;
        try{plan=user.fpl_plan?JSON.parse(user.fpl_plan):null;}catch(e){}
        if(!plan||plan.teamId!==user.fpl_team_id||
          plan.gameweek!==summary.nextGameweek)
          return send(res,400,{error:'احفظ خطة للجولة الجاية الأول'});
        if(b.expectedHit!=null&&+b.expectedHit!==+plan.hit)
          return send(res,409,{error:'خصم الخطة اتغير وبقى '+plan.hit+' نقطة، راجع الخطة وأكد تاني'});
        const orig=new Map((summary.picks||[]).map(x=>[x.element,x]));
        const cur=new Set(plan.picks.map(x=>x.element));
        const out=[...orig.keys()].filter(el=>!cur.has(el));
        const inn=[...cur].filter(el=>!orig.has(el));
        const market=new Map((await fplMarket()).map(m=>[m.element,m]));
        const transfers=out.map((el,i)=>({element_out:el,
          element_in:inn[i],
          purchase_price:Math.round((market.get(inn[i]).price||0)*10),
          selling_price:Math.round((orig.get(el).sellingPrice||0)*10)}));
        if(transfers.length){
          await fplAuthedJson(user,'/transfers/',{method:'POST',body:{
            confirmed:true,entry:user.fpl_team_id,
            event:summary.nextGameweek,transfers,
            chip:plan.chip||null}});
        }
        await fplAuthedJson(user,'/my-team/'+user.fpl_team_id+'/',{
          method:'PUT',body:{chip:plan.chip||null,
            picks:plan.picks.map(x=>({element:x.element,
              position:x.position,is_captain:!!x.isCaptain,
              is_vice_captain:!!x.isVice}))}});
        await dbRun('UPDATE users SET fpl_plan=NULL WHERE id=?',[user.id]);
        return send(res,200,{ok:true,hit:plan.hit,
          transfers:transfers.length,
          message:'اتنفذت خطتك على حسابك الرسمي، خصم '+plan.hit+' نقطة'});
      }catch(e){
        return send(res,e.status===401||e.status===403?502:502,
          {error:'مش قادر أنفذ الخطة على الحساب الرسمي دلوقتي، راجع حسابك هناك قبل ما تحاول تاني عشان ما تتكررش'});
      }
    }
    if(p==='/me/fpl/find'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      const b=await readBody(req);
      const teamName=String(b.teamName||'').trim();
      const overallRank=parseInt(String(b.overallRank||'').replace(/[^\d]/g,''),10);
      if(teamName.length<2)
        return send(res,400,{error:'اكتب اسم فريقك زي ما هو مكتوب في الفانتازي بالظبط'});
      if(!overallRank||overallRank<1||overallRank>30000000)
        return send(res,400,{error:'اكتب ترتيبك العالمي الحالي في الفانتازي (هتلاقيه في صفحة نقطك)'});
      try{
        const found=await fplFindTeam(teamName,overallRank);
        return send(res,200,{ok:true,...found,
          message:found.matches.length?null:
            'مش لاقي فريق بالاسم ده حوالين ترتيبك، راجع اسم الفريق والترتيب العالمي وحاول تاني'});
      }catch(e){
        return send(res,502,{error:'الفانتازي الرسمي مش بيرد دلوقتي، حاول كمان شوية'});
      }
    }
    if(p==='/me/fpl'&&req.method==='GET'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      if(!user.fpl_team_id)return send(res,200,{ok:true,fpl:null,
        loginConfigured:!!fplSessionKey()});
      try{const fpl=await fplSummary(user.fpl_team_id);
        fpl.verified=!!user.fpl_verified;
        fpl.loginConfigured=!!fplSessionKey();
        return send(res,200,{ok:true,fpl});}
      catch(e){return send(res,502,{error:'الفانتازي الرسمي مش بيرد دلوقتي، حاول كمان شوية'});}
    }
    if(p==='/me/fpl/overall'&&req.method==='GET'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      try{return send(res,200,{ok:true,overall:await fplOverallStandings(
        user.fpl_team_id||null,url.searchParams.get('page'),
        url.searchParams.get('mine')==='1')});}
      catch(e){return send(res,502,{error:'الفانتازي الرسمي مش بيرد دلوقتي، حاول كمان شوية'});}
    }
    if(p==='/me/fpl/league'&&req.method==='GET'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      if(!user.fpl_team_id)return send(res,400,{error:'اربط فريقك الرسمي الأول'});
      const kind=url.searchParams.get('kind')==='h2h'?'h2h':'classic';
      const leagueId=parseInt(url.searchParams.get('id'),10);
      if(!leagueId)return send(res,400,{error:'اختار دوري'});
      try{return send(res,200,{ok:true,league:await fplLeagueStandings(
        user.fpl_team_id,kind,leagueId,url.searchParams.get('page'))});}
      catch(e){return send(res,e.status||502,{error:e.status===404?
        'الدوري ده مش من دوريات فريقك الرسمي':
        'الفانتازي الرسمي مش بيرد دلوقتي، حاول كمان شوية'});}
    }
    if(p==='/me/fpl/unlink'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      await dbRun(`UPDATE users SET fpl_team_id=NULL,fpl_verified=0,
        fpl_session_enc=NULL,fpl_plan=NULL WHERE id=?`,[user.id]);
      return send(res,200,{ok:true});
    }
    if(p==='/me/fpl/plan'&&req.method==='GET'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      if(!user.fpl_team_id)return send(res,400,{error:'اربط فريقك الرسمي الأول'});
      try{
        const summary=await fplSummary(user.fpl_team_id);
        let plan=null;
        try{plan=user.fpl_plan?JSON.parse(user.fpl_plan):null;}catch(e){plan=null;}
        if(plan&&(plan.teamId!==user.fpl_team_id||
          plan.gameweek!==summary.nextGameweek))plan=null;
        return send(res,200,{ok:true,fpl:summary,plan,market:await fplMarket()});
      }catch(e){return send(res,502,{error:'الفانتازي الرسمي مش بيرد دلوقتي، حاول كمان شوية'});}
    }
    if(p==='/me/fpl/plan'&&req.method==='POST'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      if(!user.fpl_team_id)return send(res,400,{error:'اربط فريقك الرسمي الأول'});
      const b=await readBody(req);
      try{
        const summary=await fplSummary(user.fpl_team_id);
        if(summary.nextDeadline&&now()>Date.parse(summary.nextDeadline))
          return send(res,400,{error:'ديدلاين الجولة قفل، الخطة للجولة اللي بعدها'});
        const checked=fplPlanCheck(summary,await fplMarket(),b);
        if(checked.error)return send(res,400,{error:checked.error});
        await dbRun('UPDATE users SET fpl_plan=? WHERE id=?',
          [JSON.stringify(checked.plan),user.id]);
        return send(res,200,{ok:true,plan:checked.plan});
      }catch(e){return send(res,502,{error:'مش قادر أحفظ الخطة دلوقتي'});}
    }
    if(p==='/me/fpl/plan'&&req.method==='DELETE'){
      const user=await authUser(req);
      if(!user)return send(res,401,{error:'unauthorized'});
      await dbRun('UPDATE users SET fpl_plan=NULL WHERE id=?',[user.id]);
      return send(res,200,{ok:true});
    }
    if(p==='/auth/register'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      const name=participantName(cleanName(b.name));
      if(rateLimited(req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      if(!name)return send(res,400,{error:'اكتب اسمك'});
      if(!validEmail(email))return send(res,400,{error:'اكتب إيميل صحيح'});
      const prob=passwordProblem(b.password||'');
      if(prob)return send(res,400,{error:prob});
      const avatar=validAvatar(b.avatar);
      if(avatar===null)return send(res,400,{error:'الصورة كبيرة أو صيغتها مش مدعومة (PNG/JPG/WebP لحد ~300KB)'});
      if(await dbGet('SELECT id FROM users WHERE email=?',[email]))
        return send(res,409,{error:'الإيميل ده مسجل قبل كده، سجل دخول بدل إنشاء حساب'});
      const recoveryCode=makeRecoveryCode();
      const ins=await dbRun('INSERT INTO users(email,name,avatar,pw_hash,recovery_code_hash,created_at) VALUES(?,?,?,?,?,?) RETURNING id',
        [email,name,avatar,hashPassword(b.password),recoveryCodeHash(recoveryCode),now()]);
      let user=await dbGet('SELECT * FROM users WHERE id=?',[ins.rows[0].id]);
      let claim=null;
      if(b.claimCode){
        if(rateLimited('claim:'+req.socket.remoteAddress+':'+email)){
          await dbRun('DELETE FROM users WHERE id=?',[user.id]);
          return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
        }
        const claimed=await claimParticipant(user,b.claimCode);
        if(!claimed.ok){
          /* A bad/used code must not leave a half-created account behind. */
          await dbRun('DELETE FROM users WHERE id=?',[user.id]);
          return send(res,claimed.status,{error:claimed.error});
        }
        user=claimed.user;claim=claimed.claim;
      }
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{token:await makeSession(user.id),user:publicUser(user,claim),claim,recoveryCode});
    }
    if(p==='/auth/login'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      if(rateLimited(req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
      if(!user||!verifyPassword(b.password||'',user.pw_hash))
        return send(res,401,{error:'الإيميل أو الباسورد غلط'});
      return send(res,200,{token:await makeSession(user.id),user:await publicUserWithClaim(user)});
    }
    if(p==='/auth/forgot'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      if(!validEmail(email))return send(res,400,{error:'اكتب إيميل صحيح'});
      if(rateLimited('forgot:'+req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const user=await dbGet('SELECT id FROM users WHERE email=?',[email]);
      /* Always answer the same way so emails can't be enumerated. */
      if(user){
        const code=String(crypto.randomInt(0,1000000)).padStart(6,'0');
        const ttl=(+(process.env.RESET_CODE_TTL_MIN||15))*60000;
        await dbRun(`INSERT INTO reset_codes(email,code_hash,expires_at,attempts)
          VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET
          code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0`,
          [email,sha(email+':'+code),now()+ttl]);
        const sent=await sendResetEmail(email,code).catch(e=>{console.error(e);return false;});
        if(!sent)return send(res,503,{error:'خدمة الإيميل مش مضبوطة على السيرفر لسه (SMTP)، كلم صاحب الدوري'});
      }
      return send(res,200,{ok:true,message:'لو الإيميل مسجل، هيوصلك كود استرجاع على الجيميل'});
    }
    if(p==='/auth/reset'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      const code=String(b.code||'').trim();
      const prob=passwordProblem(b.password||'');
      if(prob)return send(res,400,{error:prob});
      const row=await dbGet('SELECT * FROM reset_codes WHERE email=?',[email]);
      if(!row||row.expires_at<now())
        return send(res,400,{error:'الكود انتهت صلاحيته، اطلب كود جديد'});
      if(row.attempts>=5)return send(res,429,{error:'محاولات غلط كتير، اطلب كود جديد'});
      if(sha(email+':'+code)!==row.code_hash){
        await dbRun('UPDATE reset_codes SET attempts=attempts+1 WHERE email=?',[email]);
        return send(res,400,{error:'الكود غلط'});
      }
      await dbRun('UPDATE users SET pw_hash=? WHERE email=?',[hashPassword(b.password),email]);
      await dbRun('DELETE FROM reset_codes WHERE email=?',[email]);
      const user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
      await dbRun('DELETE FROM sessions WHERE user_id=?',[user.id]);
      return send(res,200,{token:await makeSession(user.id),user:await publicUserWithClaim(user)});
    }

    /* Password recovery with the personal recovery code shown once at
       registration. Works for everyone, no email service needed. */
    if(p==='/auth/reset-recovery'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      if(rateLimited('reset-recovery:'+req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const prob=passwordProblem(b.password||'');
      if(prob)return send(res,400,{error:prob});
      if(!normalizeRecoveryCode(b.code||b.recoveryCode))
        return send(res,400,{error:'اكتب كود الاستعادة بتاعك'});
      const user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
      if(!user||!user.recovery_code_hash||
          !secretEqual(recoveryCodeHash(b.code||b.recoveryCode),user.recovery_code_hash))
        return send(res,403,{error:'كود الاستعادة مش مربوط بالحساب ده. اتأكد من الإيميل والكود، أو كلم صاحب الدوري'});
      const recoveryCode=makeRecoveryCode();
      await dbRun('UPDATE users SET pw_hash=?,recovery_code_hash=? WHERE id=?',
        [hashPassword(b.password),recoveryCodeHash(recoveryCode),user.id]);
      await dbRun('DELETE FROM reset_codes WHERE email=?',[email]);
      await dbRun('DELETE FROM sessions WHERE user_id=?',[user.id]);
      const fresh=await dbGet('SELECT * FROM users WHERE id=?',[user.id]);
      return send(res,200,{token:await makeSession(user.id),
        user:await publicUserWithClaim(fresh),recoveryCode});
    }
    /* Password recovery without email: a Confederation participant can set
       a new password with their private claim code, even after it was used
       to link the account — but only if that code's row is claimed by the
       account with this email. Knowing someone else's code is not enough
       unless it is bound to this exact account. */
    if(p==='/auth/reset-claim'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      const code=b.claimCode||b.code||'';
      if(rateLimited('reset-claim:'+req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const prob=passwordProblem(b.password||'');
      if(prob)return send(res,400,{error:prob});
      if(!normalizeClaimCode(code))return send(res,400,{error:'اكتب كود استلام صفك في الكونفدرالية'});
      const user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
      const row=await dbGet('SELECT * FROM seed_people WHERE claim_code_hash=?',[claimCodeHash(code)]);
      if(!user||!row||row.claimed_by!==user.id)
        return send(res,403,{error:'الكود ده مش مربوط بالحساب ده. اتأكد من الإيميل وكود استلام صفك، أو كلم صاحب الدوري'});
      await dbRun('UPDATE users SET pw_hash=? WHERE id=?',[hashPassword(b.password),user.id]);
      await dbRun('DELETE FROM reset_codes WHERE email=?',[email]);
      await dbRun('DELETE FROM sessions WHERE user_id=?',[user.id]);
      return send(res,200,{token:await makeSession(user.id),user:await publicUserWithClaim(user)});
    }

    const user=await authUser(req);
    if(!user)return send(res,401,{error:'unauthorized'});

    if(p==='/auth/logout'&&req.method==='POST'){
      const m=/^Bearer\s+(.+)$/.exec(req.headers.authorization||'');
      if(m)await dbRun('DELETE FROM sessions WHERE token_hash=?',[sha(m[1])]);
      return send(res,200,{ok:true});
    }
    if(p==='/me/recovery-code'&&req.method==='POST'){
      const b=await readBody(req);
      if(!verifyPassword(b.password||'',user.pw_hash))
        return send(res,401,{error:'اكتب باسوردك الحالي عشان تعمل كود استعادة جديد'});
      const recoveryCode=makeRecoveryCode();
      await dbRun('UPDATE users SET recovery_code_hash=? WHERE id=?',
        [recoveryCodeHash(recoveryCode),user.id]);
      return send(res,200,{ok:true,recoveryCode});
    }
    /* Owner-issued reset code: the league owner generates a one-hour
       6-digit code for a locked-out person and sends it privately
       (e.g. WhatsApp). The person uses the existing reset screen.
       Owner auth only; the code is never shown to anyone else. */
    if(p==='/admin/reset-code'&&req.method==='POST'){
      if(!(await isAdminRequest(req)))
        return send(res,403,{error:'لصاحب الدوري بس'});
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      const target=await dbGet('SELECT id,name FROM users WHERE email=?',[email]);
      if(!target)return send(res,404,{error:'مفيش حساب بالإيميل ده'});
      const code=String(crypto.randomInt(0,1000000)).padStart(6,'0');
      await dbRun(`INSERT INTO reset_codes(email,code_hash,expires_at,attempts)
        VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET
        code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0`,
        [email,sha(email+':'+code),now()+60*60000]);
      return send(res,200,{ok:true,email,name:target.name,code,expiresInMinutes:60});
    }
    if(p==='/me/claim'&&req.method==='POST'){
      const b=await readBody(req);
      if(rateLimited('claim:'+req.socket.remoteAddress+':'+user.email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const claimed=await claimParticipant(user,b.claimCode||b.code);
      if(!claimed.ok)return send(res,claimed.status,{error:claimed.error});
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{ok:true,user:publicUser(claimed.user,claimed.claim),claim:claimed.claim});
    }
    if(p==='/me/profile'&&req.method==='GET')
      return send(res,200,{user:await publicUserWithClaim(user)});
    if(p==='/me/profile'&&req.method==='PUT'){
      const b=await readBody(req);
      const name=participantName(b.name!=null?cleanName(b.name):user.name);
      if(!name)return send(res,400,{error:'اكتب اسمك'});
      let avatar=user.avatar;
      if(b.avatar!=null){avatar=validAvatar(b.avatar);
        if(avatar===null)return send(res,400,{error:'الصورة كبيرة أو صيغتها مش مدعومة'});}
      await dbRun('UPDATE users SET name=?,avatar=? WHERE id=?',[name,avatar,user.id]);
      const fresh=await dbGet('SELECT * FROM users WHERE id=?',[user.id]);
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{user:await publicUserWithClaim(fresh)});
    }
    if(p==='/me/state'&&req.method==='GET'){
      const states={};
      for(const r of await dbAll('SELECT * FROM states WHERE user_id=?',[user.id])){
        try{states[r.comp_id]={state:JSON.parse(r.state),updatedAt:r.updated_at};}catch(e){}
      }
      /* Inject official H2H into the cafcc state Android 4.1 reads.
         updatedAt must be now(): the client's pullSync only accepts
         a remote state newer than its local sync meta, and any local
         save (even the startup snapshot) stamps meta=now, which
         would otherwise reject the official scores forever. The
         stored state is the user's own last synced state (PUT below
         keeps official scores merged into it), so accepting it is
         the normal sync, not a reset. */
      /* Shared challenge team: canonical 'challenges' is the truth;
         present it under every section key (cafcc only if claimed)
         with a fresh updatedAt so per-section clients (Android 4.1
         embedded UI included) pull the same team everywhere. */
      try{
        const canon=states.challenges;
        if(canon){
          const claimed=!!await claimForUser(user.id);
          for(const sec of CHALLENGE_SECTIONS){
            if(sec==='cafcc'&&!claimed){delete states['challenges:cafcc'];continue;}
            states['challenges:'+sec]={
              state:{...sanitizeChallengeStore(canon.state),section:sec},
              updatedAt:Math.max(now(),canon.updatedAt||0)};
          }
        }
      }catch(e){console.error('shared challenge inject failed',e);}
      try{
        const scores=await officialH2hScores();
        if(Object.keys(scores).length){
          const cur=states.cafcc||{state:{},updatedAt:0};
          cur.state=await mergeOfficialH2hIntoState(cur.state);
          cur.updatedAt=Math.max(now(),cur.updatedAt||0);
          states.cafcc=cur;
        }
      }catch(e){console.error('h2h state inject failed',e);}
      return send(res,200,{states});
    }
    /* Own round history for «نقاطي» (owner request 2027-01-01):
       flip between rounds at the top of My Points, each finished
       round with its own separate total and frozen squad, never
       accumulated into the current round. Only rounds actually
       stored (cafcc_locks / league_round_scores + snapshots) are
       returned; nothing is invented for unrecorded rounds. The
       next-round team carries total:null, so the between-rounds
       points gate still holds for the upcoming round. */
    const rm=/^\/me\/rounds\/([^/]+)$/.exec(p);
    if(rm&&req.method==='GET'){
      const compId=decodeURIComponent(rm[1]).slice(0,40);
      if(!['epl','laliga','seriea','bundesliga','ligue1','cafcl','cafcc']
          .includes(compId))
        return send(res,404,{error:'الدوري ده مش موجود'});
      if(compId==='cafcc')await recomputeCafccSafe(false);
      else await recomputeLeagueSafe(compId,false);
      const row=await dbGet(
        'SELECT state FROM states WHERE user_id=? AND comp_id=?',
        [user.id,compId]);
      const currentSquad=row?publicSquadState(compId,row.state):null;
      const pts=await dbGet(
        'SELECT gw,gw_points FROM points WHERE user_id=? AND comp_id=?',
        [user.id,compId]);
      const win=leaguePhase(compId);
      const person={gwPoints:win&&win.phase==='live'&&pts
        ?+pts.gw_points:null};
      let rounds=[];
      try{rounds=await participantRounds(compId,user.id,person,
        currentSquad);}
      catch(e){console.error('my rounds failed',compId,e);}
      return send(res,200,{compId,rounds,
        phase:win?win.phase:null,round:win?win.round:null,
        nextStart:win?win.nextStart:null,updatedAt:now()});
    }
    const sm=/^\/me\/state\/(.+)$/.exec(p);
    if(sm&&req.method==='PUT'){
      const b=await readBody(req);
      const compId=decodeURIComponent(sm[1]).slice(0,40);
      let updatedAt=+b.updatedAt||now();
      let stateToStore=b.state??{},cafccInfo=null;
      if(isChallengeCompId(compId)){
        /* The ONLY route that writes challenge picks. The deadline
           lock is enforced here against the stored picks, so an old
           client (Android 3.7/3.9 embedded UI, stale device, forged
           updatedAt) cannot swap picks after the Premier League
           deadline, enter a locked week late, clear locked picks,
           or jump to next week before every picked match finished.
           Rejection is HTTP 200 with ok:false/applied:false and the
           authoritative store: an HTTP error would poison the old
           client's offline sync queue (the failed item stays at its
           head and blocks every later sync), while this clears the
           queue and the next pull overwrites its local picks with
           the locked ones. Official standings are recomputed from
           the authoritative picks either way. */
        const serverNow=challengeNowMs();
        const clientUpdatedAt=+b.updatedAt||serverNow;
        const chalSection=challengeSectionOf(compId);
        if(chalSection==='cafcc'&&!await claimForUser(user.id)){
          return send(res,200,{ok:false,applied:false,locked:false,
            reason:'cafcc-private',section:chalSection,
            state:{week:'',picks:[],history:{},section:chalSection},
            updatedAt:serverNow,
            error:'تحديات الكونفدرالية للمشاركين الـ18 بس'});
        }
        /* Shared team: deadline guard and staleness are judged
           against the canonical store, whichever section wrote. */
        const cur=await dbGet(
          'SELECT state,updated_at FROM states WHERE user_id=? AND comp_id=?',
          [user.id,'challenges']);
        let stored=null;
        if(cur){try{stored=JSON.parse(cur.state);}catch(e){}}
        if(cur&&clientUpdatedAt<cur.updated_at
            &&cur.updated_at<=serverNow+60000){
          /* Stale device sync: a newer save already landed. Keep it.
             A stored timestamp far in the future is treated as
             poisoned and does not block saves forever. */
          return send(res,200,{ok:false,applied:false,stale:true,
            locked:false,reason:'stale-sync',
            state:sanitizeChallengeStore(stored||{}),section:chalSection,
            updatedAt:cur.updated_at});
        }
        const guard=guardChallengeStore(stored,
          (stateToStore&&typeof stateToStore==='object')?stateToStore:{},
          challengeCatalog,serverNow);
        /* Timestamps are server-bounded: a forged future updatedAt
           must not poison later legitimate saves. */
        const effectiveUpdatedAt=guard.applied
          ?Math.max(serverNow,Math.min(clientUpdatedAt,serverNow+60000),
            cur?Math.min(cur.updated_at+1,serverNow+60001):0)
          :Math.max(serverNow,
            cur?Math.min(cur.updated_at,serverNow+60000):0);
        const storeToSave=chalSection?{...guard.store,section:chalSection}:guard.store;
        /* Write canonical + every section mirror (cafcc only for
           claimed accounts) so the same team appears in all
           sections, Android 4.1 embedded UI included. */
        const claimedAcct=!!await claimForUser(user.id);
        const mirrorTargets=['challenges',...CHALLENGE_SECTIONS
          .filter(sec=>sec!=='cafcc'||claimedAcct)
          .map(challengeCompIdForSection)];
        for(const target of mirrorTargets){
          const sec=challengeSectionOf(target);
          await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at)
            VALUES(?,?,?,?) ON CONFLICT(user_id,comp_id)
            DO UPDATE SET state=excluded.state,
            updated_at=excluded.updated_at`,
            [user.id,target,
             JSON.stringify(sec?{...guard.store,section:sec}:guard.store),
             effectiveUpdatedAt]);
        }
        await recomputeChallengesSafe(true,compId);
        if(false&&!chalSection&&guard.applied){
          /* Android 4.0 writes the legacy unified store. Mirror it
             into sections that have not diverged from the previous
             legacy store, so Android picks show in every section;
             a section edited independently on iPhone/web is never
             overwritten by a stale unified sync. */
          const canon=st=>JSON.stringify(sanitizeChallengeStore(st||{}));
          const oldCanon=stored?canon(stored):null;
          for(const section of CHALLENGE_SECTIONS){
            const secComp=challengeCompIdForSection(section);
            const secRow=await dbGet(
              'SELECT state FROM states WHERE user_id=? AND comp_id=?',
              [user.id,secComp]);
            let secStore=null;
            if(secRow){try{secStore=JSON.parse(secRow.state);}catch(e){}}
            if(secRow&&canon(secStore)!==oldCanon)continue;
            if(section==='cafcc'&&!await claimForUser(user.id))continue;
            await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at)
              VALUES(?,?,?,?) ON CONFLICT(user_id,comp_id)
              DO UPDATE SET state=excluded.state,
              updated_at=excluded.updated_at`,
              [user.id,secComp,
               JSON.stringify({...guard.store,section}),effectiveUpdatedAt]);
            await recomputeChallengesSafe(true,secComp);
          }
        }
        if(guard.applied)broadcast('state',{userId:user.id,compId});
        return send(res,200,{ok:guard.applied,applied:guard.applied,
          locked:guard.locked,reason:guard.reason,week:guard.week,
          deadline:guard.deadline,state:storeToSave,section:chalSection,
          updatedAt:effectiveUpdatedAt,
          ...(guard.applied?{}:{error:'ديدلاين التحديات قفل، مفيش تبديل لاعبين'})});
      }
      if(compId==='cafcc'&&stateToStore&&typeof stateToStore==='object'){
        /* H2H results are owner-only (2026-12-22): the owner's
           Android save syncs cafcc.h2hScores in state, so accept it
           as official only from the owner; strip it for everyone
           else so nobody else's entry persists or spreads. */
        try{
          const owner=await isOwnerUser(user);
          const hs=stateToStore.cafcc&&stateToStore.cafcc.h2hScores;
          if(owner&&hs&&typeof hs==='object'){
            for(const [rd,scores] of Object.entries(hs)){
              const round=+rd;
              if(Number.isInteger(round)&&round>=3&&round<=19)
                await writeH2hScores(round,scores);
            }
            broadcast('people',{compId:'cafcc'});
          }else if(!owner&&stateToStore.cafcc){
            delete stateToStore.cafcc.h2hScores;
          }
        }catch(e){console.error('h2h owner gate failed',e);}
        try{cafccInfo=await cafccRecordState(user.id,stateToStore);
          if(cafccInfo.changed){stateToStore=cafccInfo.state;
            updatedAt=Math.max(updatedAt,now());}
        }catch(e){console.error('cafcc state record failed',e);}
        /* Keep official H2H merged into the stored state so a later
           pullSync (which overwrites local state) can never drop the
           results Android 4.1 displays from cafcc.h2hScores. Runs
           after the owner gate above, so an owner's just-saved round
           is included and a non-owner's entry is already stripped. */
        try{stateToStore=await mergeOfficialH2hIntoState(stateToStore);}
        catch(e){console.error('h2h state merge failed',e);}
      }
      const cur=await dbGet('SELECT state,updated_at FROM states WHERE user_id=? AND comp_id=?',
        [user.id,compId]);
      if(!cur||updatedAt>=cur.updated_at){
        await recordTransferDiff(user.id,compId,
          cur?cur.state:null,stateToStore);
        await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at) VALUES(?,?,?,?)
          ON CONFLICT(user_id,comp_id) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at`,
          [user.id,compId,JSON.stringify(stateToStore),updatedAt]);
      }
      if(compId==='cafcc')await recomputeCafccSafe(true);
      if(isChallengeCompId(compId))await recomputeChallengesSafe(true,compId);
      if(leagueScorer&&leagueScorer.isActive(compId))
        await recomputeLeagueSafe(compId,true);
      broadcast('state',{userId:user.id,compId});
      return send(res,200,{ok:true,
        repaired:!!(cafccInfo&&cafccInfo.changed),
        locked:!!(cafccInfo&&cafccInfo.locked),
        scoringRound:cafccInfo?cafccInfo.scoringRound:null,
        nextRound:cafccInfo?cafccInfo.nextRound:null});
    }
    if(p==='/me/points'&&req.method==='POST'){
      const b=await readBody(req);
      const compId=String(b.compId||'').slice(0,40);
      if(!compId)return send(res,400,{error:'compId مطلوب'});
      const total=+b.total,gw=b.gw==null?null:+b.gw,
        gwPoints=b.gwPoints==null?(b.gw_points==null?null:+b.gw_points):+b.gwPoints;
      if(!Number.isFinite(total))return send(res,400,{error:'النقط لازم رقم'});
      let effectiveTotal=total;
      if(isChallengeCompId(compId)){
        /* The client's challenge total is computed in the embedded
           UI; on Android 3.9 it misses the multiplier for
           non-Confederation picks. The server recomputes from the
           stored picks and the client number never overwrites the
           official standings. */
        const out=await recomputeChallengeUser(user.id,compId)
          .catch(e=>{console.error('challenge points recompute failed',e);
            return null;});
        /* Never fall through to the client total: a stale client
           re-reporting its pre-reset cumulative must not refill the
           standings. No stored picks means an official zero. */
        const row=out?null:await dbGet(
          'SELECT total,gw_points FROM points WHERE user_id=? AND comp_id=?',
          [user.id,compId]).catch(()=>null);
        broadcast('people',{compId});
        return send(res,200,{ok:true,
          total:out?out.total:(row?+row.total:0),
          gwPoints:out?out.weekPoints:(row&&row.gw_points!=null?+row.gw_points:0),
          serverComputed:true});
      }
      if(compId==='cafcc'){
        const claim=await claimForUser(user.id);
        if(claim){
          /* Claimed participants are scored by the server from the
             frozen pre-deadline snapshot. The app's local total mixes
             the team being edited (next round after a deadline) with
             the scoring round's player points, so it must never
             overwrite the official total/H2H. */
          const league=await recomputeCafccSafe(true);
          const row=await dbGet(
            "SELECT total FROM points WHERE user_id=? AND comp_id='cafcc'",
            [user.id]);
          const serverTotal=row?+row.total:+claim.pts;
          broadcast('people',{compId});
          return send(res,200,{ok:true,total:serverTotal,league});
        }
      }
      const ptsWin=leaguePhase(compId);
      if(ptsWin&&ptsWin.phase!=='live'){
        /* Between rounds the client's local total is the finished
           round's points; it must not refill the standings or
           overwrite the stored background total. */
        broadcast('people',{compId});
        return send(res,200,{ok:true,total:0,gwPoints:0,
          phase:ptsWin.phase,nextStart:ptsWin.nextStart,
          serverComputed:true});
      }
      if(leagueScorer&&leagueScorer.isActive(compId)){
        /* Confederation rules, server-computed: the embedded Android
           UI still sends its old local total; it must never overwrite
           the official standings. */
        const out=await recomputeLeagueUser(compId,user.id)
          .catch(e=>{console.error('league points recompute failed',e);
            return null;});
        if(out){
          broadcast('people',{compId});
          return send(res,200,{ok:true,total:out.total,
            gwPoints:out.gwPoints,serverComputed:true});
        }
      }
      if(compId==='cafcc'){
        const claim=await claimForUser(user.id);
        if(claim){
          /* App reports current-GW squad points in some flows; never let
             entering the previous squad erase the supplied cumulative
             total. Future GW points are added by the client to basePts. */
          if(gw!=null&&gw>2&&gwPoints!=null&&total<claim.pts)
            effectiveTotal=+claim.pts+gwPoints;
          else if(total<claim.pts)effectiveTotal=+claim.pts;
        }
      }
      await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
        total=excluded.total,gw=excluded.gw,gw_points=excluded.gw_points,updated_at=excluded.updated_at`,
        [user.id,compId,effectiveTotal,gw,gwPoints,now()]);
      broadcast('points',{compId,name:user.name,total:effectiveTotal,gw,gwPoints});
      broadcast('people',{compId});
      return send(res,200,{ok:true,total:effectiveTotal});
    }
    if(p==='/challenges/crosses'&&req.method==='GET'){
      if(!challengeCrossesEnabled()||!challengesCrosses)
        return send(res,200,{ok:true,enabled:false,crosses:null});
      const compId=String(url.searchParams.get('comp')||'').slice(0,40);
      const home=String(url.searchParams.get('home')||'').slice(0,80);
      const away=String(url.searchParams.get('away')||'').slice(0,80);
      const date=String(url.searchParams.get('date')||'').slice(0,40);
      const player=String(url.searchParams.get('player')||'').slice(0,120);
      const team=String(url.searchParams.get('team')||'').slice(0,80);
      if(!compId||!home||!away||!date||!player)
        return send(res,400,{error:'comp/home/away/date/player مطلوبين'});
      try{
        const data=await challengesCrosses.crossesForFixture(
          {comp:compId,home,away,date});
        return send(res,200,{ok:true,enabled:true,
          crosses:challengesCrosses.playerCrosses(data,player,team),
          source:data.source,matchId:data.matchId});
      }catch(e){
        return send(res,200,{ok:true,enabled:true,crosses:null,
          error:'crosses source unavailable'});
      }
    }

    const im=/^\/insights\/([^/]+)$/.exec(p);
    if(im&&req.method==='GET'){
      const compId=decodeURIComponent(im[1]).slice(0,40);
      if(!ALL_COMPS.includes(compId))
        return send(res,404,{error:'القسم ده مش موجود'});
      const out=await insightsFor(compId,user.id);
      if(!out)return send(res,404,{error:'القسم ده مش موجود'});
      return send(res,200,{ok:true,...out});
    }
    const plm=/^\/private-leagues\/([^/]+)$/.exec(p);
    if(plm&&req.method==='GET'){
      const compId=decodeURIComponent(plm[1]).slice(0,40);
      if(!ALL_COMPS.includes(compId))
        return send(res,404,{error:'القسم ده مش موجود'});
      return send(res,200,{ok:true,comp:compId,
        leagues:await privateLeaguesFor(compId,user.id)});
    }
    if(p==='/private-leagues'&&req.method==='POST'){
      const b=await readBody(req);
      const compId=String(b.compId||'').slice(0,40);
      const name=String(b.name||'').trim().slice(0,60);
      if(!ALL_COMPS.includes(compId)||!name)
        return send(res,400,{error:'اكتب اسم الدوري واختار القسم'});
      if(compId==='cafcc'&&!await claimForUser(user.id))
        return send(res,403,{error:'دوريات الكونفدرالية الخاصة للمشاركين الـ18 بس'});
      let code=null;
      for(let i=0;i<20&&!code;i++){
        const cand='MF-'+crypto.randomBytes(3).toString('hex')
          .toUpperCase();
        if(!await dbGet('SELECT id FROM private_leagues WHERE code=?',
          [cand]))code=cand;
      }
      if(!code)return send(res,500,{error:'حاول تاني'});
      let leagueId=null;
      if(USE_PG){
        const ins=await q(`INSERT INTO private_leagues
          (comp_id,name,code,owner_id,created_at)
          VALUES($1,$2,$3,$4,$5) RETURNING id`,
          [compId,name,code,user.id,now()]);
        leagueId=ins.rows[0].id;
      }else{
        await dbRun(`INSERT INTO private_leagues
          (comp_id,name,code,owner_id,created_at) VALUES(?,?,?,?,?)`,
          [compId,name,code,user.id,now()]);
        const row=await dbGet(
          'SELECT id FROM private_leagues WHERE code=?',[code]);
        leagueId=row.id;
      }
      await dbRun(`INSERT INTO private_league_members
        (league_id,user_id,joined_at) VALUES(?,?,?)
        ON CONFLICT(league_id,user_id) DO NOTHING`,
        [leagueId,user.id,now()]);
      broadcast('people',{compId});
      return send(res,200,{ok:true,league:{id:leagueId,name,code,
        comp:compId}});
    }
    if(p==='/private-leagues/join'&&req.method==='POST'){
      const b=await readBody(req);
      const code=String(b.code||'').trim().toUpperCase().slice(0,20);
      const lg=await dbGet(
        'SELECT * FROM private_leagues WHERE code=?',[code]);
      if(!lg)return send(res,404,{error:'كود الدوري ده مش موجود'});
      if(lg.comp_id==='cafcc'&&!await claimForUser(user.id))
        return send(res,403,{error:'دوريات الكونفدرالية الخاصة للمشاركين الـ18 بس'});
      await dbRun(`INSERT INTO private_league_members
        (league_id,user_id,joined_at) VALUES(?,?,?)
        ON CONFLICT(league_id,user_id) DO NOTHING`,
        [lg.id,user.id,now()]);
      broadcast('people',{compId:lg.comp_id});
      return send(res,200,{ok:true,league:{id:lg.id,name:lg.name,
        code:lg.code,comp:lg.comp_id}});
    }
    if(p==='/private-leagues/leave'&&req.method==='POST'){
      const b=await readBody(req);
      const id=+b.id;
      if(!Number.isInteger(id))
        return send(res,400,{error:'الدوري مش موجود'});
      await dbRun(`DELETE FROM private_league_members
        WHERE league_id=? AND user_id=?`,[id,user.id]);
      return send(res,200,{ok:true});
    }
    const scm=/^\/scoring\/([^/]+)\/current$/.exec(p);
    if(scm&&req.method==='GET'){
      const compId=decodeURIComponent(scm[1]).slice(0,40);
      if(!leagueScorer||!leagueScorer.ACTIVATION[compId])
        return send(res,404,{error:'الدوري ده مش موجود'});
      try{
        const cur=await leagueScorer.currentScoring(compId);
        const {fixtures,...rest}=cur;
        return send(res,200,{ok:true,...rest,updatedAt:now()});
      }catch(e){
        return send(res,200,{ok:false,comp:compId,players:{},
          unresolved:true,error:'scoring source unavailable'});
      }
    }
    const pm=/^\/leagues\/([^/]+)\/people\/(.+)\/squad$/.exec(p);
    if(pm&&req.method==='GET'){
      const compId=decodeURIComponent(pm[1]).slice(0,40);
      const key=decodeURIComponent(pm[2]).slice(0,120);
      const out=await participantSquad(compId,key);
      if(!out)return send(res,404,{error:'المشارك ده مش موجود في الدوري ده'});
      return send(res,200,{compId,...out});
    }
    const lm=/^\/leagues\/(.+)$/.exec(p);
    if(lm&&req.method==='GET'){
      const compId=decodeURIComponent(lm[1]);
      const win=leaguePhase(compId);
      if(GLOBAL_COMPS.includes(compId)){
        const global=await globalRanking(compId,user.id);
        const fplGlobal=compId==='epl'
          ?await fplGlobalRanking(user.id).catch(()=>null):null;
        return send(res,200,{people:global.people,
          global,fplGlobal,phase:global.phase,nextStart:global.nextStart,
          round:global.round,h2h:null,updatedAt:now()});
      }
      if(compId==='cafcc'){
        const {highest,highestOverall,average,people}=await cafccRoundHighest();
        return send(res,200,
          {people,
          roundHighest:highest,highestOverall,average,phase:win?win.phase:null,
          nextStart:win?win.nextStart:null,round:win?win.round:null,
          h2h:await h2hData(),updatedAt:now()});
      }
      if(isChallengeCompId(compId)){
        const people=await leaguePeople(compId);
        const wk=roundSummary(people.filter(x=>x.gwPoints!=null),
          x=>+x.gwPoints||0);
        const ov=roundSummary(people,x=>+x.pts||0);
        return send(res,200,{people,section:challengeSectionOf(compId),
          global:true,participants:people.length,
          highest:wk.highest,highestOverall:ov.highest,
          average:wk.average,
          phase:null,nextStart:null,round:null,h2h:null,updatedAt:now()});
      }
      return send(res,200,{people:await leaguePeople(compId),
        phase:win?win.phase:null,nextStart:win?win.nextStart:null,
        round:win?win.round:null,h2h:null,updatedAt:now()});
    }
    if(p==='/leagues/cafcc/h2h/scores'&&req.method==='POST'){
      if(!(await isAdminRequest(req)))
        return send(res,403,{error:'حفظ نتائج واحد ضد واحد للمالك بس'});
      const b=await readBody(req);
      const round=+b.round,scores=b.scores||{};
      if(!Number.isInteger(round)||round<3||round>19)
        return send(res,400,{error:'جولة غير صالحة'});
      await writeH2hScores(round,scores);
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{ok:true,h2h:await h2hData()});
    }
    return send(res,404,{error:'not found'});
  }catch(e){
    console.error(e);
    return send(res,400,{error:e.message||'error'});
  }
});
if(require.main===module){
  dbReady.then(()=>server.listen(PORT,()=>
    console.log(`Mr. Fantasy server on :${PORT} db=${USE_PG?'postgres (DATABASE_URL)':DB_PATH}`)))
    .catch(e=>{console.error('failed to start',e);process.exit(1);});
}
module.exports={server,dbReady,q,USE_PG,SERVERLESS,challengeScorer,leagueScorer,CHALLENGE_SECTIONS,challengeSectionOf,isChallengeCompId,
  __setChallengeNowMsForTest:v=>{challengeNowOverride=v==null?null:+v;},recomputeLeague,recomputeLeagueUser,recomputeChallenges,recomputeChallengeUser,mergeCafccManual,cleanManualPlayers,recomputeCafccLeague,cafccMatchPoints,cafccDeadlineMs,cafccRoundWindow,cafccSnapshotFromState,cafccNormalizeSnapshot,cafccLiveForApp,cafccLockSnapshot,cafccRepairTriple,cafccTripleForRound,participantRounds,cafccRoundParticipantPoints,handler:(req,res)=>server.emit('request',req,res)};
