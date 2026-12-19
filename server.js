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
  created_at INTEGER NOT NULL);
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
CREATE TABLE IF NOT EXISTS download_counter(
  id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER);
CREATE TABLE IF NOT EXISTS cafcc_manual(
  id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER);`;
/* Timestamps are DOUBLE PRECISION (not BIGINT) so pg returns JS numbers. */
const SCHEMA_PG=`
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '', pw_hash TEXT NOT NULL,
  created_at DOUBLE PRECISION NOT NULL);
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
CREATE TABLE IF NOT EXISTS download_counter(
  id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0,
  updated_at DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS cafcc_manual(
  id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL DEFAULT '{}',
  updated_at DOUBLE PRECISION);`;

const DEFAULT_SEED_PEOPLE=[['عبدو مقام',203],['محمد ار ام',200],['بيجا',187],['محمد الكريوي',180],
['عبد السلام',178],['مختار',174],['بشير',168],['طلال',163],['سند الرابطي',160],['آدم',153],
['أصيل',150],['رينهو',141],['أيوب المغربي',126],['عبد الحميد',112],['مالك',103],
['عبد المهيمن',66],['وهيب',63],['أيوب al',47]];
/* One private, single-use claim code per seeded participant. Only SHA-256
   hashes live in code/the database; the owner distributes codes privately. */
const DEFAULT_CLAIM_CODE_HASHES={
'عبدو مقام':'bc56d2d595964a5f37d3cf8ff45beaddc48aaa76ab63fdaaf31ad6a2893893cf',
'محمد ار ام':'75540a5909e4534f6eefbbe25458912512dae8a654e4fe59ccebbef4ce17fded',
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
  for(const [n,pts] of SEED_PEOPLE){
    await dbRun('INSERT INTO seed_people(name,pts,claim_code_hash) VALUES(?,?,?) ON CONFLICT(name) DO NOTHING',
      [n,pts,CLAIM_CODE_HASHES[n]||null]);
    /* Refresh an unclaimed code hash (code rotation); never disturb a claim. */
    if(CLAIM_CODE_HASHES[n])
      await dbRun(`UPDATE seed_people SET claim_code_hash=?
        WHERE name=? AND claimed_by IS NULL`,[CLAIM_CODE_HASHES[n],n]);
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
  const out={id:u.id,email:u.email,name:u.name,avatar:u.avatar||''};
  if(claim){out.claimedParticipant=claim.name;out.basePts=claim.pts;}
  return out;
}
const normalizeClaimCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^MRF/,'');
const claimCodeHash=c=>sha('mr-fantasy-claim:'+normalizeClaimCode(c));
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
function mergeCafccManual(live,manual){
  const rounds=(manual&&manual.rounds)||{};
  const roundNums=Object.keys(rounds).map(Number).filter(r=>r>=3);
  if(!roundNums.length)return live;
  const players=(live.players||[]).map(p=>({...p,rounds:{...(p.rounds||{})}}));
  const keyOf=(name,team)=>String(name||'').toLowerCase()+'|'+String(team||'').toLowerCase();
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

/* ---------- leagues ---------- */
function normName(n){return String(n||'').trim().replace(/\s+/g,' ').toLowerCase();}
async function leaguePeople(compId){
  const users=await dbAll(`SELECT u.id,u.name,u.avatar,u.email,
      COALESCE(p.total,0) AS total,p.gw,p.gw_points,p.updated_at
    FROM users u LEFT JOIN points p ON p.user_id=u.id AND p.comp_id=?`,[compId]);
  const byId=new Map(users.map(u=>[u.id,u]));
  const people=[];const used=new Set();
  if(compId==='cafcc'){
    for(const seed of await dbAll('SELECT * FROM seed_people')){
      const u=seed.claimed_by?byId.get(seed.claimed_by):null;
      if(u)used.add(u.id);
      /* Only an explicit claim links an account to a seeded row. Matching
         a display name alone never grants another participant's points.
         The supplied base total is a floor until cumulative points pass it. */
      const pts=u&&u.updated_at?Math.max(+seed.pts,+u.total||0):seed.pts;
      people.push({name:seed.name,avatar:u?u.avatar||'':'',pts,basePts:seed.pts,
        gw:u?u.gw:null,gwPoints:u?u.gw_points:null,registered:!!u,claimed:!!u});
    }
  }
  for(const u of users){
    if(used.has(u.id))continue;
    people.push({name:u.name||u.email.split('@')[0],avatar:u.avatar||'',
      pts:u.total||0,gw:u.gw,gwPoints:u.gw_points,registered:true,claimed:false});
  }
  return people.sort((a,b)=>b.pts-a.pts);
}
/* deterministic random H2H draw: shuffled once (fixed seed), round-robin,
   GW3..GW19 for 18 participants, everyone plays everyone once. */
function h2hFixtures(participants){
  const names=[...participants];
  let seed=20261214;
  const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  for(let i=names.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[names[i],names[j]]=[names[j],names[i]];}
  if(names.length%2)names.push(null);
  const n=names.length,rounds=[];
  let arr=[...names];
  for(let r=0;r<n-1;r++){
    const fixtures=[];
    for(let i=0;i<n/2;i++){
      const home=arr[i],away=arr[n-1-i];
      if(home&&away)fixtures.push({home,away});
    }
    rounds.push({round:3+r,fixtures});
    arr=[arr[0],arr[n-1],...arr.slice(1,n-1)];
  }
  return rounds;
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
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');
  const p=url.pathname;
  try{
    await dbReady;
    if(req.method==='OPTIONS')return send(res,204,{});
    if(p==='/health'){await q('SELECT 1 AS ok');
      return send(res,200,{ok:true,service:'mr-fantasy',db:USE_PG?'postgres':'sqlite',time:now()});}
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
    /* Owner's manual Confederation stats for a round (defensive
       contributions etc.): stored in the DB and merged into
       /cafcc/live, so installed apps pick them up with no update. */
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
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{ok:true,round,players:players.length,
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
        return send(res,200,mergeCafccManual(live,await cafccManualData()));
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

    if(p==='/auth/register'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      const name=cleanName(b.name);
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
      const ins=await dbRun('INSERT INTO users(email,name,avatar,pw_hash,created_at) VALUES(?,?,?,?,?) RETURNING id',
        [email,name,avatar,hashPassword(b.password),now()]);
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
      return send(res,200,{token:await makeSession(user.id),user:publicUser(user,claim),claim});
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
      const name=b.name!=null?cleanName(b.name):user.name;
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
      return send(res,200,{states});
    }
    const sm=/^\/me\/state\/(.+)$/.exec(p);
    if(sm&&req.method==='PUT'){
      const b=await readBody(req);
      const compId=decodeURIComponent(sm[1]).slice(0,40);
      const updatedAt=+b.updatedAt||now();
      const cur=await dbGet('SELECT updated_at FROM states WHERE user_id=? AND comp_id=?',
        [user.id,compId]);
      if(!cur||updatedAt>=cur.updated_at){
        await dbRun(`INSERT INTO states(user_id,comp_id,state,updated_at) VALUES(?,?,?,?)
          ON CONFLICT(user_id,comp_id) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at`,
          [user.id,compId,JSON.stringify(b.state??{}),updatedAt]);
      }
      broadcast('state',{userId:user.id,compId});
      return send(res,200,{ok:true});
    }
    if(p==='/me/points'&&req.method==='POST'){
      const b=await readBody(req);
      const compId=String(b.compId||'').slice(0,40);
      if(!compId)return send(res,400,{error:'compId مطلوب'});
      const total=+b.total,gw=b.gw==null?null:+b.gw,
        gwPoints=b.gwPoints==null?(b.gw_points==null?null:+b.gw_points):+b.gwPoints;
      if(!Number.isFinite(total))return send(res,400,{error:'النقط لازم رقم'});
      let effectiveTotal=total;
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
    const lm=/^\/leagues\/(.+)$/.exec(p);
    if(lm&&req.method==='GET'){
      const compId=decodeURIComponent(lm[1]);
      return send(res,200,{people:await leaguePeople(compId),
        h2h:compId==='cafcc'?await h2hData():null,updatedAt:now()});
    }
    if(p==='/leagues/cafcc/h2h/scores'&&req.method==='POST'){
      const b=await readBody(req);
      const round=+b.round,scores=b.scores||{};
      if(!Number.isInteger(round)||round<3||round>19)
        return send(res,400,{error:'جولة غير صالحة'});
      const valid=new Set(SEED_PEOPLE.map(x=>x[0]));
      for(const [name,pts] of Object.entries(scores)){
        if(valid.has(name)&&Number.isFinite(+pts))
          await dbRun(`INSERT INTO h2h_scores(round,name,pts,updated_at) VALUES(?,?,?,?)
            ON CONFLICT(round,name) DO UPDATE SET pts=excluded.pts,updated_at=excluded.updated_at`,
            [round,name,+pts,now()]);
      }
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
module.exports={server,dbReady,q,USE_PG,SERVERLESS,mergeCafccManual,cleanManualPlayers,handler:(req,res)=>server.emit('request',req,res)};
