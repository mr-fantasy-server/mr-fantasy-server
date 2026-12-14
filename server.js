'use strict';
/* Mr. Fantasy shared server — accounts (name+avatar+email+password),
   forgot-password code by email, per-user state/squads, live points,
   Confederation classic league + random head-to-head from GW3.
   Database: Neon Postgres (free tier) when DATABASE_URL is set — accounts
   and points then survive Render free-tier restarts/redeploys with no paid
   disk. Without DATABASE_URL it falls back to local SQLite (node:sqlite,
   Node >=22) for development/tests. No secrets in code: env vars only. */
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');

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
  name TEXT PRIMARY KEY, pts REAL NOT NULL);
CREATE TABLE IF NOT EXISTS h2h_scores(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at INTEGER NOT NULL, PRIMARY KEY(round,name));`;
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
  name TEXT PRIMARY KEY, pts REAL NOT NULL);
CREATE TABLE IF NOT EXISTS h2h_scores(
  round INTEGER NOT NULL, name TEXT NOT NULL, pts REAL NOT NULL,
  updated_at DOUBLE PRECISION NOT NULL, PRIMARY KEY(round,name));`;

const SEED_PEOPLE=[['عبدو مقام',203],['محمد ار ام',200],['بيجا',187],['محمد الكريوي',180],
['عبد السلام',178],['مختار',174],['بشير',168],['طلال',163],['سند الرابطي',160],['آدم',153],
['أصيل',150],['رينهو',141],['أيوب المغربي',126],['عبد الحميد',112],['مالك',103],
['عبد المهيمن',66],['وهيب',63],['أيوب al',47]];

let pool=null,sqlite=null;
function pgSql(sql){let i=0;return sql.replace(/\?/g,()=>'$'+(++i));}
async function q(sql,args=[]){
  if(USE_PG){
    const r=await pool.query(pgSql(sql),args);
    return {rows:r.rows,rowCount:r.rowCount};
  }
  const stmt=sqlite.prepare(sql);
  if(/^\s*(SELECT|WITH)/i.test(sql))return {rows:stmt.all(...args),rowCount:0};
  if(/RETURNING/i.test(sql)){const rows=stmt.all(...args);return {rows,rowCount:rows.length};}
  const info=stmt.run(...args);
  return {rows:[],rowCount:Number(info.changes||0)};
}
const dbGet=async(sql,args)=>(await q(sql,args)).rows[0]||null;
const dbAll=async(sql,args)=>(await q(sql,args)).rows;
const dbRun=async(sql,args)=>q(sql,args);

async function initDb(){
  if(USE_PG){
    const {Pool}=require('pg');
    const local=/localhost|127\.0\.0\.1/.test(DATABASE_URL);
    pool=new Pool({connectionString:DATABASE_URL,max:SERVERLESS?1:5,idleTimeoutMillis:10000,connectionTimeoutMillis:10000,
      ssl:local||process.env.DATABASE_SSL==='disable'?false:{rejectUnauthorized:true}});
    await pool.query(SCHEMA_PG);
  }else{
    const {DatabaseSync}=require('node:sqlite');
    fs.mkdirSync(path.dirname(DB_PATH),{recursive:true});
    sqlite=new DatabaseSync(DB_PATH);
    sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'+SCHEMA_SQLITE);
  }
  for(const [n,pts] of SEED_PEOPLE)
    await dbRun('INSERT INTO seed_people(name,pts) VALUES(?,?) ON CONFLICT(name) DO NOTHING',[n,pts]);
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
function publicUser(u){return {id:u.id,email:u.email,name:u.name,avatar:u.avatar||''};}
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
  const byName=new Map(users.map(u=>[normName(u.name),u]));
  const people=[];const used=new Set();
  if(compId==='cafcc'){
    for(const s of await dbAll('SELECT * FROM seed_people')){
      const u=byName.get(normName(s.name));
      if(u)used.add(u.id);
      people.push({name:u?u.name:s.name,avatar:u?u.avatar||'':'',
        pts:u&&u.updated_at?u.total:s.pts,basePts:s.pts,
        gw:u?u.gw:null,gwPoints:u?u.gw_points:null,registered:!!u});
    }
  }
  for(const u of users){
    if(used.has(u.id))continue;
    people.push({name:u.name||u.email.split('@')[0],avatar:u.avatar||'',
      pts:u.total||0,gw:u.gw,gwPoints:u.gw_points,registered:true});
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
    'Access-Control-Allow-Headers':'Content-Type,Authorization',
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
      const user=await dbGet('SELECT * FROM users WHERE id=?',[ins.rows[0].id]);
      broadcast('people',{compId:'cafcc'});
      return send(res,200,{token:await makeSession(user.id),user:publicUser(user)});
    }
    if(p==='/auth/login'&&req.method==='POST'){
      const b=await readBody(req);
      const email=String(b.email||'').trim().toLowerCase();
      if(rateLimited(req.socket.remoteAddress+':'+email))
        return send(res,429,{error:'محاولات كتير، استنى شوية وحاول تاني'});
      const user=await dbGet('SELECT * FROM users WHERE email=?',[email]);
      if(!user||!verifyPassword(b.password||'',user.pw_hash))
        return send(res,401,{error:'الإيميل أو الباسورد غلط'});
      return send(res,200,{token:await makeSession(user.id),user:publicUser(user)});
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
      return send(res,200,{token:await makeSession(user.id),user:publicUser(user)});
    }

    const user=await authUser(req);
    if(!user)return send(res,401,{error:'unauthorized'});

    if(p==='/auth/logout'&&req.method==='POST'){
      const m=/^Bearer\s+(.+)$/.exec(req.headers.authorization||'');
      if(m)await dbRun('DELETE FROM sessions WHERE token_hash=?',[sha(m[1])]);
      return send(res,200,{ok:true});
    }
    if(p==='/me/profile'&&req.method==='GET')
      return send(res,200,{user:publicUser(user)});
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
      return send(res,200,{user:publicUser(fresh)});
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
      await dbRun(`INSERT INTO points(user_id,comp_id,total,gw,gw_points,updated_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,comp_id) DO UPDATE SET
        total=excluded.total,gw=excluded.gw,gw_points=excluded.gw_points,updated_at=excluded.updated_at`,
        [user.id,compId,total,gw,gwPoints,now()]);
      broadcast('points',{compId,name:user.name,total,gw,gwPoints});
      broadcast('people',{compId});
      return send(res,200,{ok:true});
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
module.exports={server,dbReady,q,USE_PG,SERVERLESS,handler:(req,res)=>server.emit('request',req,res)};
