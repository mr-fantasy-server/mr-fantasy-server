'use strict';
/* Mr. Fantasy — Confederation scoring rules for every league
 * (prepared 2026-12-22, NOT published).
 *
 * Owner decision: points rules only, all seven leagues scored by his
 * Confederation rules (confederation-rules.md). Prices, participants,
 * chips, deadlines and squad mechanics do not change. Confederation
 * itself is untouched: its base + live + owner manual points keep the
 * existing path in server.js/cafcc-live.js. This module scores the
 * other six leagues.
 *
 * Sources (verified live from the server environment 2026-12-22):
 *  - FotMob match page (primary, all six): playerStats carries
 *    minutes/goals/assists/shots/accurate passes/recoveries/duels
 *    won/dribbles/rating/saves/goals conceded and, when they happen,
 *    penalties won/conceded, own goal, missed/saved penalty, error
 *    led to goal, fantasy assists. Cards and clean sheet come from
 *    match events + lineup. CAF Champions League coverage is thinner
 *    (no shotmap; own-goal/missed-penalty/saved-penalty/error/
 *    fantasy-assist fields unproven there) — absent fields count 0,
 *    never estimated.
 *  - ESPN summary (fallback + supplement for players FotMob name
 *    matching misses): goals/assists/cards/own goals/saves/shots/
 *    goals conceded by athlete id; minutes derived from starter/
 *    substitution events; penalty missed/saved from keyEvents;
 *    penalty won/conceded from commentary text (big five only).
 *    ESPN has no pass %, recoveries, duels, dribbles, rating or
 *    error-led-to-goal, so a fallback-scored match misses those
 *    bands instead of inventing them.
 *  - FPL is not needed as a source: FotMob/ESPN cover the EPL bands
 *    FPL has, plus the ones FPL lacks (shots, duels, dribbles,
 *    rating, pass %, penalty conceded, error led to goal).
 *
 * Activation: each league switches at its first round starting after
 * 2026-12-22, so no published historical total changes silently.
 * League standings keep their current meaning (current-round points,
 * not a season cumulative), and challenge base points switch for
 * challenge weeks starting 2026-12-25; the running 2026-12-18
 * Golden Substitute week keeps its old base.
 */
const crosses=require('./challenges-crosses');
const norm=crosses.norm;
const TEAM_ALIASES={
  'bayern munich':'Bayern München','deportivo':'Deportivo A Coruña',
  'rsb berkane':'RS Berkane','esperance sportive de tunis':'Esperance Tunis',
  'al hilal omdurman':'Al Hilal','maghreb as de fes':'Maghreb Fès',
  'colombe sportiv du dja et lobo':'Colombe','wiliete sc':'Wiliete',
  'fc nouadhibou':'Nouadhibou','petro de luanda':'Petro Luanda',
  'borussia monchengladbach':'Borussia Mönchengladbach',
  'fc cologne':'1. FC Köln','tsg hoffenheim':'Hoffenheim',
  'sv elversberg':'Elversberg','1 fc union berlin':'Union Berlin',
  'sc paderborn 07':'Paderborn','sc freiburg':'Freiburg',
  'maghreb as de fes':'MAS Fès','horoya':'Horoya AC',
  'petro de luanda':'Petro de Luanda','al hilal omdurman':'Al Hilal Omdurman',
};
const expandTeam=n=>TEAM_ALIASES[norm(n)]||n;
const teamMatch=(a,b)=>crosses.teamMatch(expandTeam(a),expandTeam(b));

const ACTIVATION={
  epl:'2026-12-26',        /* GW17 */
  laliga:'2027-01-02',
  seriea:'2027-01-02',
  bundesliga:'2027-01-08',
  ligue1:'2027-01-02',
  cafcl:'2027-01-08',
};
const ESPN_SLUGS={epl:'eng.1',laliga:'esp.1',seriea:'ita.1',
  bundesliga:'ger.1',ligue1:'fra.1',cafcl:'caf.champions'};
const NOT_LIVE=['أسيست الارتداد من تصدي أو قائم لا يُحسب؛ أسيست الهدف العكسي والمتحصل على جزاء يُحسبان من أحداث الماتش عند ثبوتهما'];

/* Points formula: identical to cafccMatchPoints in server.js and
   cafccPointsBreakdown in public/app.js. Second yellow totals -3
   (-1 first yellow, -2 second), same as the live Confederation
   calculation. */
function pointsBreakdown(pos,st={}){
  const lines=[];const add=(label,pts)=>{if(pts)lines.push({label,pts});};
  const mins=st.minutes||0;
  if(mins>=90)add('لعب 90 دقيقة',2);else if(mins>=60)add('لعب 60 دقيقة',1);
  add((st.goals||0)>1?st.goals+' أهداف':'هدف',
    (st.goals||0)*({1:10,2:6,3:5,4:4}[pos]||4));
  add((st.assists||0)>1?st.assists+' أسيست':'أسيست',
    (st.assists||0)*({1:6,2:5,3:4,4:3}[pos]||3));
  if(st.cleanSheet&&mins>=60)add('شباك نظيفة',({1:3,2:2,3:1,4:0}[pos]||0));
  if(st.secondYellow)add('بطاقة صفراء ثانية',-3);
  else if(st.yellow)add('بطاقة صفراء',-1);
  if(st.red&&!st.secondYellow)add('بطاقة حمراء',-3);
  add('تضييع ضربة جزاء',-(st.penMiss||0)*2);
  add('تصدي لضربة جزاء',(st.penSave||0)*5);
  add('تسبب في ضربة جزاء',-(st.penConceded||0));
  add('هدف عكسي',-(st.ownGoal||0)*2);
  if(st.saves)add(st.saves+' تصديات',Math.floor(st.saves/3));
  if(st.pass90)add('نسبة تمرير 90%',1);
  if(st.recoveries)add(st.recoveries+' كرات مستردة',
    Math.floor(st.recoveries/3));
  if(st.duelsWon)add(st.duelsWon+' مواجهات مكسوبة',
    Math.floor(st.duelsWon/3));
  if(st.shots)add(st.shots+' تسديدات',Math.floor(st.shots/3));
  if(st.dribbles)add(st.dribbles+' مراوغات',Math.floor(st.dribbles/3));
  if(st.ratingRank===1)add('أعلى تقييم في المباراة',3);
  else if(st.ratingRank===2)add('ثاني أعلى تقييم',2);
  else if(st.ratingRank===3)add('ثالث أعلى تقييم',1);
  if(pos===1&&st.goalsConceded)add('تلقي '+st.goalsConceded+' هدف',
    -st.goalsConceded);
  add('خطأ أدى إلى هدف',-(st.errorLeadingGoal||0));
  return lines;
}
function matchPoints(pos,st){
  return pointsBreakdown(pos,st).reduce((a,l)=>a+l.pts,0);
}

function flatStats(player){
  const out={};
  for(const group of (player&&player.stats)||[]){
    const stats=group&&group.stats;
    if(!stats||typeof stats!=='object')continue;
    for(const entry of Object.values(stats))
      if(entry&&entry.key)out[entry.key]=entry.stat;
  }
  return out;
}
const num=(flat,key)=>flat[key]&&Number.isFinite(+flat[key].value)
  ?+flat[key].value:0;

/* Parse a FotMob match page into normalized per-player match stats.
   Returns players with FotMob identity; catalog matching happens in
   the scorer. Rating rank: competition ranking over rated players
   who played (ties share a rank). Clean sheet: no opponent goal
   while the player was on the pitch, from goal-event times and
   substitution/card times. */
function parseFotmobMatch(html){
  const m=String(html).match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if(!m)throw new Error('FotMob match page has no __NEXT_DATA__');
  const j=JSON.parse(m[1]);
  const pp=(j.props&&j.props.pageProps)||{};
  const content=pp.content||{},general=pp.general||{};
  const events=((content.matchFacts&&content.matchFacts.events
    &&content.matchFacts.events.events)||[])
    .filter(e=>e&&!e.isPenaltyShootoutEvent);
  const lineup=content.lineup||{};
  const starterIds=new Set(),subInAt=new Map(),subOutAt=new Map();
  for(const side of [lineup.homeTeam,lineup.awayTeam]){
    for(const p of (side&&side.starters)||[])starterIds.add(String(p.id));
    for(const p of [...((side&&side.starters)||[]),
        ...((side&&side.subs)||[])])
      for(const ev of (p.performance&&p.performance.substitutionEvents)||[]){
        if(ev.type==='subIn')subInAt.set(String(p.id),+ev.time||0);
        if(ev.type==='subOut')subOutAt.set(String(p.id),+ev.time||0);
      }
  }
  const cards=new Map(); /* id -> {yellow,secondYellow,red,redAt} */
  for(const e of events){
    if(e.type!=='Card'||e.playerId==null)continue;
    const id=String(e.playerId);
    if(!starterIds.has(id)&&!subInAt.has(id)
        &&!Object.prototype.hasOwnProperty.call(
          content.playerStats||{},id))continue; /* coach cards */
    const c=cards.get(id)||{yellow:0,secondYellow:0,red:0,redAt:null};
    if(e.card==='Yellow')c.yellow++;
    else if(e.card==='YellowRed'){c.secondYellow++;c.redAt=+e.time||null;}
    else if(e.card==='Red'){c.red++;c.redAt=+e.time||null;}
    cards.set(id,c);
  }
  const goals=events.filter(e=>e.type==='Goal');
  const players=Object.values(content.playerStats||{})
    .filter(p=>p&&p.name).map(p=>{
      const flat=flatStats(p),id=String(p.id);
      const minutes=num(flat,'minutes_played');
      const onAt=starterIds.has(id)?0:(subInAt.get(id)??null);
      const offAt=subOutAt.get(id)
        ??((cards.get(id)||{}).redAt)
        ??(minutes>0?90:null);
      const isHome=general.homeTeam
        &&String(p.teamId)===String(general.homeTeam.id);
      let concededWhileOn=0;
      if(onAt!=null)for(const g of goals){
        if(!!g.isHome===!!isHome)continue; /* opponent goals only */
        const t=+g.time||0;
        if(t>=onAt&&(offAt==null||t<=offAt))concededWhileOn++;
      }
      const acc=flat.accurate_passes;
      const c=cards.get(id)||{yellow:0,secondYellow:0,red:0};
      return {
        fotmobId:id,name:p.name,teamName:p.teamName||'',
        teamId:p.teamId!=null?String(p.teamId):null,isHome:!!isHome,
        minutes,starter:starterIds.has(id),
        subOn:!starterIds.has(id)&&minutes>0,
        goals:num(flat,'goals'),assists:num(flat,'assists'),
        fantasyAssists:num(flat,'fantasy_assists'),
        penaltiesWon:num(flat,'penalties_won'),
        penConceded:num(flat,'conceded_penalties'),
        ownGoal:num(flat,'owngoal'),
        penMiss:num(flat,'missed_penalty'),
        penSave:num(flat,'saved_penalties'),
        saves:num(flat,'saves'),
        goalsConceded:num(flat,'goals_conceded'),
        shots:num(flat,'total_shots'),
        recoveries:num(flat,'recoveries'),
        duelsWon:num(flat,'duel_won'),
        dribbles:flat.dribbles_succeeded
          ?num(flat,'dribbles_succeeded'):0,
        pass90:!!(acc&&+acc.total>0&&+acc.value/+acc.total>=0.9),
        rating:flat.rating_title&&Number.isFinite(+flat.rating_title.value)
          ?+flat.rating_title.value:null,
        errorLeadingGoal:num(flat,'errors_led_to_goal'),
        yellow:c.yellow?1:0,secondYellow:c.secondYellow?1:0,
        red:c.red?1:0,
        cleanSheet:minutes>=60&&concededWhileOn===0,
        crosses:flat.accurate_crosses
          ?num(flat,'accurate_crosses'):null,
        keyPasses:flat.chances_created
          ?num(flat,'chances_created')
          :(flat.key_passes?num(flat,'key_passes'):null),
        headerGoals:goals.filter(g=>String(g.playerId)===id
          &&/header/i.test(g.goalDescription||'')).length,
        outsideGoals:goals.filter(g=>String(g.playerId)===id
          &&/outside/i.test(g.goalDescription||'')).length,
      };
    });
  /* Extra assists per owner rules: penalty won counts only when the
     penalty was scored by a teammate; own-goal assist goes to the
     last toucher (FotMob fantasy_assists). Rebound fantasy assists
     are not in the rules and are not counted: a fantasy assist is
     credited only when the player's team scored from an own goal or
     a penalty in this match, capped at those events, and never to
     the penalty scorer himself. */
  for(const p of players){
    if(p.minutes<=0)continue;
    const penGoals=goals.filter(g=>!!g.isHome===p.isHome
      &&/penalty/i.test(g.goalDescription||'')
      &&String(g.playerId)!==p.fotmobId).length;
    const ogGoals=goals.filter(g=>!!g.isHome===p.isHome&&g.ownGoal).length;
    let extra=0;
    if(p.penaltiesWon>0&&penGoals>0)
      extra+=Math.min(p.penaltiesWon,penGoals);
    if(ogGoals>0&&p.fantasyAssists>extra)
      extra+=Math.min(p.fantasyAssists-extra,ogGoals);
    p.assists+=extra;p.extraAssists=extra;
  }
  const rated=players.filter(p=>p.minutes>0&&p.rating!=null)
    .sort((a,b)=>b.rating-a.rating);
  rated.forEach((p,i)=>{
    p.ratingRank=i>0&&rated[i-1].rating===p.rating
      ?rated[i-1].ratingRank:i+1;
  });
  for(const p of players)if(p.ratingRank==null)p.ratingRank=null;
  return {source:'fotmob',finished:!!general.finished,
    started:!!general.started,
    homeTeam:general.homeTeam?general.homeTeam.name:null,
    awayTeam:general.awayTeam?general.awayTeam.name:null,players};
}

/* ESPN summary fallback: basic bands by athlete id. Minutes are
   derived from starter/substitution/red-card times, as in
   cafcc-live.js. Bands ESPN does not carry stay 0/absent. */
function parseEspnSummary(d){
  const events=d.keyEvents||[];
  const commentary=d.commentary||[];
  const players=[];
  const byAthlete=new Map();
  for(const r of d.rosters||[]){
    const isHome=r.homeAway==='home';
    for(const e of r.roster||[]){
      if(!e.athlete)continue;
      const sm={};
      for(const s of e.stats||[])if(s&&s.name)
        sm[s.name]=s.value!=null?+s.value:+s.displayValue;
      const p={athleteId:String(e.athlete.id),
        name:e.athlete.displayName||'',isHome,
        starter:!!e.starter,subbedIn:!!e.subbedIn,subbedOut:!!e.subbedOut,
        goals:sm.totalGoals||0,assists:sm.goalAssists||0,
        ownGoal:sm.ownGoals||0,yellow:sm.yellowCards?1:0,
        secondYellow:0,red:sm.redCards?1:0,
        saves:sm.saves||0,goalsConceded:sm.goalsConceded||0,
        shots:sm.totalShots||0,penMiss:0,penSave:0,penConceded:0,
        penaltiesWon:0,recoveries:0,duelsWon:0,dribbles:0,
        pass90:false,rating:null,ratingRank:null,errorLeadingGoal:0,
        crosses:null,_subIns:sm.subIns||0};
      players.push(p);byAthlete.set(p.athleteId,p);
    }
  }
  const minuteOf=e=>{
    const t=e&&e.clock&&e.clock.displayValue;
    const m=t&&String(t).match(/(\d+)/);return m?+m[1]:null;};
  const inAt=new Map(),outAt=new Map(),redAt=new Map();
  for(const e of events){
    const type=((e.type&&e.type.text)||'').toLowerCase();
    const ids=(e.athletesInvolved||[]).map(a=>String(a.id));
    if(type.includes('substitution')&&ids.length>=2){
      inAt.set(ids[0],minuteOf(e));outAt.set(ids[1],minuteOf(e));
    }
    if(type.includes('red card')&&ids[0]){
      redAt.set(ids[0],minuteOf(e));
      const p=byAthlete.get(ids[0]);
      if(p&&/second yellow/i.test(e.text||'')){
        p.secondYellow=1;p.red=0;p.yellow=0;}
    }
    if(type.includes('penalty - missed')
        ||type.includes('penalty - hit woodwork')){
      const p=ids[0]&&byAthlete.get(ids[0]);if(p)p.penMiss++;}
    if(type.includes('penalty - saved')){
      const p=ids[0]&&byAthlete.get(ids[0]);if(p)p.penMiss++;
      /* Keeper is named in text only; credit the opposing keeper
         who was on the pitch. */
      const keeper=players.find(x=>x.isHome!==(p&&p.isHome)
        &&(x.starter||x.subbedIn)&&x.saves>=0
        &&/goalkeeper/i.test(x.name)==false
        &&x._isKeeper);
      if(keeper)keeper.penSave++;
    }
  }
  /* Mark keepers from roster position when present. */
  for(const r of d.rosters||[])for(const e of r.roster||[]){
    const p=e.athlete&&byAthlete.get(String(e.athlete.id));
    if(p&&e.position&&/goalkeeper/i.test(
      e.position.displayName||e.position.name||''))p._isKeeper=true;
  }
  for(const e of events){
    const type=((e.type&&e.type.text)||'').toLowerCase();
    if(!type.includes('penalty - saved'))continue;
    const ids=(e.athletesInvolved||[]).map(a=>String(a.id));
    const shooter=ids[0]&&byAthlete.get(ids[0]);
    const keeper=players.find(x=>x._isKeeper
      &&(!shooter||x.isHome!==shooter.isHome)
      &&(x.starter||x.subbedIn));
    if(keeper&&!keeper._penSaveCredited){
      keeper.penSave++;keeper._penSaveCredited=true;}
  }
  /* Penalty won/conceded + extra assist from commentary (big five). */
  for(const c of commentary){
    const text=c.text||'';
    const ids=(c.athletesInvolved||[]).map(a=>String(a.id));
    if(/penalty conceded by/i.test(text)&&ids.length>=2){
      const conceder=byAthlete.get(ids[0]),winner=byAthlete.get(ids[1]);
      if(conceder)conceder.penConceded++;
      if(winner)winner.penaltiesWon++;
    }
  }
  const penGoalScorers=new Set(events.filter(e=>
    /penalty - scored/i.test((e.type&&e.type.text)||''))
    .flatMap(e=>(e.athletesInvolved||[]).map(a=>String(a.id))));
  for(const p of players){
    if(p.penaltiesWon>0&&penGoalScorers.size
        &&![...penGoalScorers].every(id=>id===p.athleteId))
      p.assists+=Math.min(p.penaltiesWon,1);
    const start=p.starter?0:(inAt.get(p.athleteId)??null);
    const played=p.starter||p.subbedIn||p._subIns>0||p.goals>0
      ||p.assists>0||p.yellow||p.red||p.secondYellow;
    let minutes=0;
    if(played){
      const from=start==null?0:start;
      const to=outAt.get(p.athleteId)??redAt.get(p.athleteId)??90;
      minutes=Math.max(0,Math.min(90,to-from));
      if(p.starter&&!p.subbedOut&&!redAt.has(p.athleteId))minutes=90;
    }
    p.minutes=minutes;
    p.subOn=!p.starter&&minutes>0;
    p.cleanSheet=minutes>=60&&p.goalsConceded===0;
    delete p._subIns;delete p._isKeeper;delete p._penSaveCredited;
  }
  return {source:'espn',players};
}

function nameScore(a,b){
  const x=norm(a),y=norm(b);
  if(!x||!y)return 0;
  if(x===y)return 100;
  const tx=x.split(' '),ty=y.split(' ');
  if(tx.every(t=>ty.includes(t))||ty.every(t=>tx.includes(t)))return 90;
  const lx=tx[tx.length-1],ly=ty[ty.length-1];
  if(lx===ly&&tx[0][0]===ty[0][0])return 80;
  if(lx===ly&&lx.length>3)return 70;
  return 0;
}

function createLeagueScorer(deps){
  const catalog=deps.catalog||{competitions:[]};
  const fetchImpl=deps.fetchImpl||fetch;
  const nowFn=deps.nowFn||(()=>Date.now());
  const cache=new Map();
  const CACHE_MS=deps.cacheMs==null?60000:deps.cacheMs;
  const compOf=id=>catalog.competitions.find(c=>c.id===id)||null;
  const teamOf=(cc,id)=>(cc.teams||[]).find(
    t=>String(t.id)===String(id))||null;

  async function fetchText(url){
    const hit=cache.get(url);
    if(hit&&Date.now()-hit.at<CACHE_MS)return hit.data;
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),12000);
    try{
      const r=await fetchImpl(url,{signal:ctrl.signal,headers:{
        'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) '+
          'AppleWebKit/537.36 Chrome/120 Safari/537.36',
        'Accept':'application/json,text/html'}});
      if(!r.ok)throw new Error('HTTP '+r.status+' '+url);
      const data=await r.text();
      cache.set(url,{at:Date.now(),data});
      return data;
    }catch(e){
      if(hit)return hit.data;
      throw e;
    }finally{clearTimeout(timer);}
  }
  async function fetchJson(url){
    return JSON.parse(await fetchText(url));
  }

  function clusters(cc){
    const fx=[...(cc.fixtures||[])]
      .sort((a,b)=>new Date(a.date)-new Date(b.date));
    const out=[];
    for(const f of fx){
      const last=out[out.length-1];
      if(!last||new Date(f.date)
          -new Date(last[last.length-1].date)>4*86400e3)out.push([f]);
      else last.push(f);
    }
    return out;
  }
  function isActive(comp,nowMs){
    const at=ACTIVATION[comp];
    return !!at&&(nowMs==null?nowFn():nowMs)>=Date.parse(at+'T00:00:00Z');
  }
  /* Current round window: the fixture cluster that has most recently
     started, or the activation cluster before it starts. Owner's rule
     (2026-12-22): points do not open or show until the new round
     actually starts — between rounds there are no displayed points,
     the finished round's numbers are not shown as current. phase:
     'before' (activation round not started), 'live' (round running),
     'between' (round finished, next not started), 'finished'. */
  function currentWindow(comp,nowMs){
    const cc=compOf(comp);if(!cc)return null;
    const now=nowMs==null?nowFn():nowMs;
    const cls=clusters(cc);
    let idx=cls.findIndex(cl=>
      Date.parse(ACTIVATION[comp]+'T00:00:00Z')
        <=new Date(cl[cl.length-1].date).getTime()+3*3600e3
      &&new Date(cl[0].date).getTime()
        >=Date.parse(ACTIVATION[comp]+'T00:00:00Z')-86400e3);
    if(idx<0)idx=cls.length-1;
    for(let i=idx;i<cls.length;i++)
      if(new Date(cls[i][0].date).getTime()<=now)idx=i;
    const cl=cls[idx]||[];
    const startMs=cl.length?new Date(cl[0].date).getTime():null;
    const roundEndMs=cl.length?new Date(cl[cl.length-1].date).getTime()+3*3600e3:null;
    const nextCl=cls[idx+1]||null;
    let phase;
    if(startMs==null)phase='finished';
    else if(now<startMs)phase=idx>0?'between':'before';
    else if(now<=roundEndMs)phase='live';
    else phase=(nextCl&&nextCl.length)?'between':'finished';
    /* When points are closed, nextStart is when they open: the
       upcoming round's first match. */
    const nextStart=(phase==='between'||phase==='before')
      ?(now<startMs?cl[0].date:(nextCl&&nextCl.length?nextCl[0].date:null))
      :(nextCl&&nextCl.length?nextCl[0].date:null);
    return {comp,round:idx+1,active:isActive(comp,now),
      activation:ACTIVATION[comp]||null,phase,nextStart,
      roundEnd:roundEndMs?new Date(roundEndMs).toISOString():null,
      start:cl.length?cl[0].date:null,
      end:cl.length?new Date(new Date(cl[cl.length-1].date)
        .getTime()+86400e3).toISOString():null,
      fixtures:cl};
  }

  async function espnSummaryFor(cc,fixture){
    const slug=ESPN_SLUGS[cc.id]||cc.espn;
    if(!slug)throw new Error('no espn slug '+cc.id);
    let eventId=null;
    if(cc.id!=='epl'&&/^\d+$/.test(String(fixture.id)))
      eventId=String(fixture.id);
    if(!eventId){
      const home=teamOf(cc,fixture.home),away=teamOf(cc,fixture.away);
      const d=new Date(fixture.date);
      const month=d.getUTCFullYear()
        +String(d.getUTCMonth()+1).padStart(2,'0');
      const board=await fetchJson(
        'https://site.api.espn.com/apis/site/v2/sports/soccer/'
        +slug+'/scoreboard?dates='+month);
      const hit=(board.events||[]).find(ev=>{
        if(Math.abs(new Date(ev.date)-d)>36*3600e3)return false;
        const names=((ev.competitions&&ev.competitions[0]
          &&ev.competitions[0].competitors)||[])
          .map(c=>c.team&&(c.team.displayName||c.team.name));
        return names.length>=2&&home&&away
          &&names.some(n=>teamMatch(n,home.name))
          &&names.some(n=>teamMatch(n,away.name));
      });
      if(!hit)throw new Error('espn fixture not found');
      eventId=String(hit.id);
    }
    const d=await fetchJson(
      'https://site.api.espn.com/apis/site/v2/sports/soccer/'
      +slug+'/summary?event='+encodeURIComponent(eventId));
    return parseEspnSummary(d);
  }

  /* Score one fixture into catalog player ids. FotMob primary;
     ESPN supplements catalog players FotMob matching missed and
     replaces FotMob entirely when it cannot be resolved/parsed. */
  async function scoreFixture(cc,fixture){
    const home=teamOf(cc,fixture.home),away=teamOf(cc,fixture.away);
    const out=new Map();let source=null,unresolved=false;
    let fotmob=null;
    try{
      const matchId=await crosses.resolveMatchId({comp:cc.id,
        home:home&&expandTeam(home.name),away:away&&expandTeam(away.name),date:fixture.date});
      if(matchId){
        const html=await fetchText('https://www.fotmob.com/match/'
          +encodeURIComponent(matchId));
        fotmob=parseFotmobMatch(html);source='fotmob';
      }
    }catch(e){fotmob=null;}
    const squad=(cc.players||[]).filter(p=>
      String(p.team)===String(fixture.home)
      ||String(p.team)===String(fixture.away));
    const matched=new Set();
    if(fotmob){
      for(const fp of fotmob.players){
        if(fp.minutes<=0)continue;
        const teamName=fp.isHome?(home&&home.name):(away&&away.name);
        let best=null,bestScore=0,second=0;
        for(const p of squad){
          const pt=teamOf(cc,p.team);
          if(!pt||!teamMatch(pt.name,teamName))continue;
          const sc=Math.max(nameScore(p.full||p.name,fp.name),
            nameScore(p.latinName||'',fp.name),
            nameScore(p.name,fp.name));
          if(sc>bestScore){second=bestScore;bestScore=sc;best=p;}
          else if(sc>second)second=sc;
        }
        if(best&&bestScore>=80&&bestScore>second
            &&!matched.has(best.id)){
          matched.add(best.id);
          out.set(best.id,{player:best,stats:fp,source:'fotmob'});
        }
      }
    }
    /* ESPN supplement only when FotMob is missing or matched too
       few played players to trust (a normal match matches ~28-32);
       otherwise every fixture would pay a second source fetch. */
    if(!fotmob||matched.size<20){
      try{
        const espn=await espnSummaryFor(cc,fixture);
        if(!source)source='espn';
        const slug=ESPN_SLUGS[cc.id]||cc.espn;
        for(const ep of espn.players){
          if(ep.minutes<=0)continue;
          const p=squad.find(x=>String(x.id)===slug+'-'+ep.athleteId)
            ||(cc.id==='epl'?squad.find(x=>
              nameScore(x.full||x.name,ep.name)>=90
              &&teamMatch((teamOf(cc,x.team)||{}).name,
                ep.isHome?(home&&home.name):(away&&away.name))):null);
          if(p&&!out.has(p.id))
            out.set(p.id,{player:p,stats:ep,source:'espn'});
        }
      }catch(e){
        if(!fotmob)unresolved=true;
      }
    }
    return {fixture,source,unresolved,players:out};
  }

  /* All player points for fixtures starting in [start,end). */
  async function scoreWindow(comp,start,end){
    const cc=compOf(comp);
    if(!cc)throw new Error('unknown comp '+comp);
    const s=new Date(start).getTime(),e=new Date(end).getTime();
    const fixtures=(cc.fixtures||[]).filter(f=>{
      const t=new Date(f.date).getTime();return t>=s&&t<e;});
    const players={};let unresolved=false;const sources=new Set();
    const started=fixtures.filter(
      f=>new Date(f.date).getTime()<=nowFn());
    const results=await Promise.all(started.map(f=>scoreFixture(cc,f)));
    for(const r of results){
      if(r.unresolved)unresolved=true;
      if(r.source)sources.add(r.source);
      for(const [id,row] of r.players){
        const pts=matchPoints(row.player.pos,row.stats);
        const cur=players[id]||{id,points:0,goals:0,assists:0,
          minutes:0,subOn:false,crosses:null,matchStats:null,
          breakdown:[],matches:0};
        cur.points+=pts;cur.goals+=row.stats.goals||0;
        cur.assists+=row.stats.assists||0;
        cur.minutes+=row.stats.minutes||0;
        cur.subOn=cur.subOn||!!row.stats.subOn;
        if(row.stats.crosses!=null)
          cur.crosses=(cur.crosses||0)+row.stats.crosses;
        for(const k of ['saves','recoveries','duelsWon','dribbles',
            'shots','penSave','headerGoals','outsideGoals'])
          cur[k]=(cur[k]||0)+(row.stats[k]||0);
        if(row.stats.keyPasses!=null)
          cur.keyPasses=(cur.keyPasses||0)+row.stats.keyPasses;
        cur.cleanSheet=!!(cur.cleanSheet||row.stats.cleanSheet);
        cur.pass90=!!(cur.pass90||row.stats.pass90);
        if(row.stats.ratingRank!=null&&(cur.ratingRank==null
            ||row.stats.ratingRank<cur.ratingRank))
          cur.ratingRank=row.stats.ratingRank;
        cur.matchStats=row.stats;cur.matches++;
        cur.breakdown.push(...pointsBreakdown(row.player.pos,row.stats));
        players[id]=cur;
      }
    }
    return {comp,start:new Date(s).toISOString(),
      end:new Date(e).toISOString(),players,unresolved,
      sources:[...sources],fixtures:fixtures.length};
  }

  async function currentScoring(comp,nowMs){
    const win=currentWindow(comp,nowMs);
    if(!win)return null;
    if(win.phase!=='live')
      /* Between rounds (or before the round starts) the feed is
         authoritative with zero points: clients already in the wild
         (Android 4.0) zero their cards from this instead of showing
         the finished round's points. Stored totals are untouched. */
      return {...win,active:true,players:{},unresolved:false,sources:[],
        notLive:NOT_LIVE};
    if(!win.active)
      return {...win,players:{},unresolved:false,sources:[],
        notLive:NOT_LIVE};
    const scored=await scoreWindow(comp,win.start,win.end);
    return {...win,...scored,notLive:NOT_LIVE};
  }

  /* Mirror totalPoints() for non-Confederation leagues: XI (+ bench
     only with Bench Boost) + captain extra (x2, x3 with triple).
     Incomplete squad: sum of whoever is in the squad. */
  function teamTotal(state,players){
    const pts=id=>(players[id]&&players[id].points)||0;
    const squad=Array.isArray(state.squad)?state.squad:[];
    const xi=Array.isArray(state.xi)?state.xi:[];
    const bench=Array.isArray(state.bench)?state.bench:[];
    if(squad.length<15||xi.length<11)
      return squad.reduce((a,id)=>a+pts(id),0);
    let ids=[...xi];
    if(state.chips&&state.chips.bp&&state.chips.bp.active)
      ids=[...ids,...bench];
    let sum=ids.reduce((a,id)=>a+pts(id),0);
    if(state.captain)
      sum+=pts(state.captain)
        *((state.chips&&state.chips.tc&&state.chips.tc.active)?2:1);
    return sum;
  }

  return {isActive,currentWindow,scoreWindow,currentScoring,
    teamTotal,scoreFixture,ACTIVATION};
}
module.exports={ACTIVATION,ESPN_SLUGS,NOT_LIVE,TEAM_ALIASES,expandTeam,teamMatch,pointsBreakdown,
  matchPoints,parseFotmobMatch,parseEspnSummary,nameScore,
  createLeagueScorer};
