'use strict';
/* Mr. Fantasy — live CAF Confederation Cup player stats.
   Primary source: ESPN (slug caf.confed; scoreboard is single-day
   only, summary carries rosters[].roster[].stats + keyEvents —
   verified 2026-12-16 on event 401932124). FotMob (league 9468)
   answered HTTP 403 TURNSTILE_SILENT from the server, so it is kept
   only as a fallback if ESPN fails outright.
   Only the easy, confirmed stats are taken live, per the owner's call:
   goals, assists, clean sheet, cards (incl. second yellow), minutes
   (60/90), GK saves, own goal, goals conceded for the keeper.
   Penalty missed/saved is parsed only if ESPN actually presents it
   (unverified in ESPN data — never claimed). NOT live (no reliable
   free source): penalty conceded, own-goal assist, penalty-won
   assist, error leading to goal, pass accuracy, recoveries, duels,
   shots, dribbles, rating rank. Those stay out of the live feed; the
   owner's supplied totals remain the base.
   Base points = owner's GW1+GW2 totals in the app snapshot. This feed
   only covers rounds from GW3 on (first match 2026-12-18), so live
   points are added on top of the base and never double-count it.
   Response shape is unchanged from the FotMob version: the app reads
   {ok,source,updatedAt,currentRound,live,matches[],players[] with
   rounds{3:{minutes,goals,assists,cleanSheet,yellow,secondYellow,
   red,saves,ownGoal,penMiss,penSave,goalsConceded,subOn}},notLive[]}.
   subOn (came on as a substitute, not a starter) feeds the weekly
   challenge multiplier ('البديل الذهبي' subGoal) through matchStats,
   so it reaches the installed Android app with no app update.
   crosses is included ONLY if a per-player accurate-crosses stat is
   actually present in the source payload: verified 2026-12-22 that
   ESPN summary roster stats carry no crosses field (accurateCrosses
   exists only in the team boxscore), so crosses is normally omitted
   and the crosses3 challenge cannot trigger from this feed yet. */
const LEAGUE_ID=9468;               // FotMob: CAF Confed Cup (fallback)
const ESPN_SLUG='caf.confed';
const SEASON='2026/2027';
const LIVE_FROM=Date.parse('2026-12-18T00:00:00Z'); // GW3 first match
const BASE='https://www.fotmob.com/api/data';
const ESPN_BASE='https://site.api.espn.com/apis/site/v2/sports/soccer/'+ESPN_SLUG;
const CACHE_MS=45*1000;             // small delay is fine for the owner
const NOT_LIVE=['penConceded','ownGoalAssist','penaltyWonAssist',
  'errorLeadingGoal','pass90','recoveries','duelsWon','shots',
  'dribbles','ratingRank'];

let cache=null, cacheAt=0, inflight=null;
const finishedCache=new Map();      // matchId -> parsed match (immutable)

async function fotmob(path,params){
  const qs=new URLSearchParams(params||{}).toString();
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),9000);
  try{
    const r=await fetch(BASE+'/'+path+(qs?'?'+qs:''),{
      signal:ctrl.signal,
      headers:{'User-Agent':'Mozilla/5.0 (compatible; MrFantasy/1.0)',
        'Accept':'application/json'}});
    if(!r.ok)throw new Error('FotMob HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(timer);}
}

async function espn(path){
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),9000);
  try{
    const r=await fetch(ESPN_BASE+'/'+path,{
      signal:ctrl.signal,
      headers:{'User-Agent':'Mozilla/5.0 (compatible; MrFantasy/1.0)',
        'Accept':'application/json'}});
    if(!r.ok)throw new Error('ESPN HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(timer);}
}

function num(v){const n=parseFloat(v);return Number.isFinite(n)?n:0;}
function normKey(s){return String(s||'').toLowerCase().replace(/[^a-z]/g,'');}

/* FotMob playerStats: object keyed by playerId, each with stat groups
   whose stats are keyed by label -> {key, stat:{value}}. Flatten to a
   {normLabelOrKey: value} map so label wording changes don't break us. */
function flatStats(player){
  const out={};
  for(const group of (player&&player.stats)||[]){
    const stats=group&&group.stats;
    if(!stats||typeof stats!=='object')continue;
    for(const [label,entry] of Object.entries(stats)){
      const value=entry&&entry.stat?entry.stat.value:entry;
      out[normKey(label)]=value;
      if(entry&&entry.key)out[normKey(entry.key)]=value;
    }
  }
  return out;
}
function pick(flat,names){
  for(const n of names){const v=flat[normKey(n)];if(v!=null)return num(v);}
  return null;
}

/* Parse one FotMob matchDetails payload into easy confirmed stats. */
function parseMatch(details,fixture){
  const general=(details&&details.general)||{};
  const header=(details&&details.header)||{};
  const content=(details&&details.content)||{};
  const teams=header.teams||[];
  const homeTeam=general.homeTeam||teams[0]||(fixture&&fixture.home)||{};
  const awayTeam=general.awayTeam||teams[1]||(fixture&&fixture.away)||{};
  const scoreOf=t=>{
    if(t&&t.score!=null)return num(t.score);
    const ht=teams.find(x=>String(x.id)===String(t&&t.id));
    return ht&&ht.score!=null?num(ht.score):null;
  };
  const hs=scoreOf(homeTeam), as=scoreOf(awayTeam);
  const finished=!!(general.finished||(fixture&&fixture.status&&fixture.status.finished));
  const started=finished||!!(general.started||(fixture&&fixture.status&&fixture.status.started));

  const events=((content.matchFacts||{}).events)||[];
  const byId=new Map();
  const ensure=(id,name,teamId,teamName)=>{
    const key=String(id||name);
    if(!byId.has(key))byId.set(key,{fotmobId:id||null,name:name||'',teamId:teamId||null,
      teamName:teamName||'',stats:{minutes:0,goals:0,assists:0,cleanSheet:false,
      yellow:0,secondYellow:0,red:0,saves:0,ownGoal:0,penMiss:0,penSave:0,goalsConceded:0,
      subOn:false}});
    return byId.get(key);
  };

  const playerStats=content.playerStats||{};
  let statsAvailable=false;
  for(const p of Object.values(playerStats)){
    if(!p||!p.name)continue;
    const flat=flatStats(p);
    const minutes=pick(flat,['Minutes played','minutes_played','minutesPlayed']);
    if(minutes==null&&!Object.keys(flat).length)continue;
    statsAvailable=true;
    const rec=ensure(p.id,p.name,p.teamId,p.teamName);
    const st=rec.stats;
    st.minutes=minutes||0;
    st.goals=pick(flat,['Goals','goals'])||0;
    st.assists=pick(flat,['Assists','assists'])||0;
    st.yellow=pick(flat,['Yellow cards','yellow_cards','yellowCards'])||0;
    st.red=pick(flat,['Red cards','red_cards','redCards'])||0;
    st.saves=pick(flat,['Saves','saves'])||0;
    st.ownGoal=pick(flat,['Own goals','own_goals','ownGoals'])||0;
    st.penMiss=pick(flat,['Penalties missed','penalties_missed','penaltyMissed'])||0;
    st.penSave=pick(flat,['Penalties saved','penalties_saved','penaltySaved'])||0;
    /* Challenge event fields. subOn: only from an explicit
       non-starter/subbed-in marker if FotMob presents one (shape
       unverified — FotMob 403s from the server — so absence simply
       leaves subOn to the substitution events below). crosses:
       only if an accurate-crosses stat is actually present. */
    if((p.isStarter===false||p.subbedIn)&&st.minutes>0)st.subOn=true;
    const crosses=pick(flat,['Accurate crosses','accurate_crosses','accurateCrosses']);
    if(crosses!=null)st.crosses=crosses;
    const conceded=pick(flat,['Goals conceded','goals_conceded','goalsConceded']);
    const isHome=String(p.teamId)===String(homeTeam.id);
    const oppScore=isHome?as:hs;
    if(conceded!=null)st.goalsConceded=conceded;
    else if(p.isGoalkeeper&&oppScore!=null&&st.minutes>0)st.goalsConceded=oppScore;
    st.cleanSheet=oppScore===0&&st.minutes>0;
  }

  /* Events fill the gaps playerStats sometimes leaves: own goals,
     second yellows, missed penalties, and scorers when a match has
     no playerStats at all. */
  for(const ev of events){
    if(!ev)continue;
    const type=String(ev.type||'');
    const player=ev.player||{};
    const pid=ev.playerId||player.id;
    const pname=player.name||ev.playerName||'';
    if(!pid&&!pname&&!ev.swap&&!ev.playerIn&&!ev.subIn)continue;
    const teamId=ev.teamId||(ev.isHome!=null?(ev.isHome?homeTeam.id:awayTeam.id):null);
    const teamName=String(teamId)===String(homeTeam.id)?homeTeam.name:
      String(teamId)===String(awayTeam.id)?awayTeam.name:'';
    if(/substitution/i.test(type)){
      /* Incoming player only, and only when the payload actually
         names him as such (swap[0] / playerIn — FotMob shape
         unverified); a lone player on a sub event is not guessed. */
      const inP=(Array.isArray(ev.swap)&&ev.swap[0])||ev.playerIn||ev.subIn||null;
      const inId=inP&&(inP.id||inP.playerId),inName=inP&&(inP.name||inP.playerName);
      if(inId||inName)ensure(inId,inName||'',teamId,teamName).stats.subOn=true;
    }else if(type==='Goal'&&(ev.ownGoal||ev.isOwnGoal)){
      const rec=ensure(pid,pname,teamId,teamName);
      if(!rec.stats.ownGoal)rec.stats.ownGoal=1;
    }else if(type==='Card'){
      const card=String(ev.card||ev.cardType||'');
      const rec=ensure(pid,pname,teamId,teamName);
      if(/yellowred|secondyellow/i.test(card.replace(/[^a-z]/gi,'')))rec.stats.secondYellow=1;
      else if(/red/i.test(card)&&!rec.stats.red&&!statsAvailable)rec.stats.red=1;
      else if(/yellow/i.test(card)&&!rec.stats.yellow&&!statsAvailable)rec.stats.yellow=1;
    }else if(/missedpenalty|penaltymiss/i.test(type.replace(/[^a-z]/gi,''))){
      const rec=ensure(pid,pname,teamId,teamName);
      if(!rec.stats.penMiss)rec.stats.penMiss=1;
    }else if(type==='Goal'&&!statsAvailable&&!(ev.ownGoal||ev.isOwnGoal)){
      const rec=ensure(pid,pname,teamId,teamName);
      rec.stats.goals+=1;
      const assist=ev.assist||ev.assistPlayer||{};
      const aid=ev.assistId||assist.id, aname=assist.name||ev.assistName||'';
      if(aid||aname)ensure(aid,aname,teamId,teamName).stats.assists+=1;
    }
  }
  /* A red that came from two yellows is a second yellow in the rules
     (-1 then -2), not a straight red on top. */
  for(const rec of byId.values()){
    if(rec.stats.secondYellow){rec.stats.red=0;if(!rec.stats.yellow)rec.stats.yellow=1;}
  }

  return {id:String(general.matchId||(fixture&&fixture.id)||''),
    home:{id:homeTeam.id||null,name:homeTeam.name||''},
    away:{id:awayTeam.id||null,name:awayTeam.name||''},
    hs,as,state:finished?'post':started?'in':'pre',statsAvailable,
    players:[...byId.values()]};
}

function leagueFixtures(league){
  const fx=(league&&league.fixtures)||{};
  const all=fx.allMatches||fx.matches||[];
  return all.map(m=>({
    id:m.id,
    round:m.round!=null?m.round:null,
    home:m.home||{},away:m.away||{},
    date:(m.status&&m.status.utcTime)||m.time||null,
    status:m.status||{},
  })).filter(m=>m.id&&m.date&&!m.status.cancelled)
    .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}

/* Rounds from GW3 on: cluster started fixtures by >5-day gaps, first
   cluster is GW3. A postponed match inside a later week joins that
   week's cluster; the owner's base (GW1+GW2) is never touched. */
function roundClusters(fixtures){
  const started=fixtures.filter(m=>Date.parse(m.date)>=LIVE_FROM&&
    (m.status.started||m.status.finished));
  const clusters=[];
  for(const m of started){
    const last=clusters[clusters.length-1];
    if(!last||Date.parse(m.date)-Date.parse(last[last.length-1].date)>5*86400e3)
      clusters.push([m]);
    else last.push(m);
  }
  return clusters.map((matches,i)=>({round:3+i,matches}));
}

async function fetchMatch(fixture){
  const key=String(fixture.id);
  if(finishedCache.has(key))return finishedCache.get(key);
  const details=await fotmob('matchDetails',{matchId:fixture.id});
  const parsed=parseMatch(details,fixture);
  if(parsed.state==='post'&&parsed.statsAvailable)finishedCache.set(key,parsed);
  return parsed;
}

async function buildLiveFotmob(fetchLeague){
  const league=await (fetchLeague?fetchLeague():
    fotmob('leagues',{id:LEAGUE_ID,season:SEASON}));
  const fixtures=leagueFixtures(league);
  const clusters=roundClusters(fixtures);
  const players=new Map();
  const matches=[];
  for(const cluster of clusters){
    for(let i=0;i<cluster.matches.length;i+=6){
      const batch=cluster.matches.slice(i,i+6);
      const parsed=await Promise.all(batch.map(m=>fetchMatch(m).catch(()=>null)));
      parsed.forEach((pm,j)=>{
        if(!pm)return;
        matches.push({id:pm.id,round:cluster.round,home:pm.home,away:pm.away,
          hs:pm.hs,as:pm.as,state:pm.state,statsAvailable:pm.statsAvailable,
          date:batch[j].date});
        for(const p of pm.players){
          const key=(p.fotmobId||p.name)+'|'+(p.teamId||p.teamName);
          if(!players.has(key))players.set(key,{fotmobId:p.fotmobId,name:p.name,
            teamId:p.teamId,teamName:p.teamName,rounds:{}});
          const rec=players.get(key);
          rec.name=p.name||rec.name;rec.teamName=p.teamName||rec.teamName;
          const prev=rec.rounds[cluster.round];
          rec.rounds[cluster.round]=prev?mergeStats(prev,p.stats):p.stats;
        }
      });
    }
  }
  const currentRound=clusters.length?clusters[clusters.length-1].round:3;
  return {ok:true,source:'FotMob',leagueId:LEAGUE_ID,season:SEASON,
    updatedAt:Date.now(),currentRound,
    live:matches.some(m=>m.state==='in'),
    matches,players:[...players.values()],notLive:NOT_LIVE};
}
/* ================= ESPN (primary) =================
   Scoreboard: one day per request (dates=YYYYMMDD; a range is 400).
   Summary: rosters[].roster[] stats (totalGoals, goalAssists,
   yellowCards, redCards, ownGoals, saves, goalsConceded,
   appearances, subIns) + starter/subbedIn/subbedOut/position, and
   keyEvents (goals/cards/subs with minute + player). No explicit
   minutes field: minutes are computed from starter/sub/red-card
   minute and the live match clock. Clean sheet is derived from the
   score and the minutes on the pitch. */
const espnDayCache=new Map();       // yyyymmdd -> {at,fixtures,calendar}

/* ESPN display names -> the team names the app's matcher knows
   (CAFCC_FOTMOB_TEAMS in app.js), so matching stays team-scoped.
   Unknown names pass through; the app then matches by name only. */
const ESPN_TEAM_ALIASES={
  'club sportif sfaxien':'CS Sfaxien','cs sfaxien':'CS Sfaxien',
  'sfaxien':'CS Sfaxien','far rabat':'AS FAR','as far rabat':'AS FAR',
  'belouizdad':'CR Belouizdad','maniema union':'AS Maniema Union',
  'primeiro de agosto':'CD Primeiro de Agosto',
  '1 de agosto':'CD Primeiro de Agosto','real bamako':'Real Bamako',
  'as real bamako':'Real Bamako','black bulls':'Associacao Black Bulls',
  'associacao black bulls':'Associacao Black Bulls','azam':'Azam FC',
  'singida':'Singida Black Stars','asko de kara':'ASKO Kara',
  'asc kara':'ASKO Kara','al ahly sc':'Al Ahly'};
function espnTeamName(name){
  const raw=String(name||'').trim();
  const key=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/\s+/g,' ');
  return ESPN_TEAM_ALIASES[key]||raw;
}

/* "67'" -> 67, "90'+4'" -> 94; fall back to clock seconds. */
function clockMinute(display,seconds){
  const m=String(display||'').match(/(\d+)\s*'(?:\s*\+\s*(\d+)\s*')?/);
  if(m)return parseInt(m[1],10)+(m[2]?parseInt(m[2],10):0);
  const s=num(seconds);
  return s>0?Math.ceil(s/60):null;
}
function espnStatMap(stats){
  const out={};
  if(Array.isArray(stats)){
    for(const s of stats)if(s&&s.name)
      out[s.name]=s.value!=null?num(s.value):num(s.displayValue);
  }else if(stats&&typeof stats==='object'){
    for(const [k,v] of Object.entries(stats))
      out[k]=v&&typeof v==='object'?num(v.value!=null?v.value:v.displayValue):num(v);
  }
  return out;
}
function statOr(map,names){
  for(const n of names)if(Object.prototype.hasOwnProperty.call(map,n))return map[n];
  return null;
}
/* subbedIn/subbedOut may be a boolean or an object carrying a clock. */
function flagMinute(v){
  if(!v||typeof v!=='object')return null;
  const c=v.clock||v;
  return clockMinute(c.displayValue||c.displayClock||v.displayValue,
    c.value!=null?c.value:v.minute!=null?v.minute*60:null);
}

/* Normalise keyEvents (summary) or details (scoreboard) into one
   event list. Penalty missed/saved is recognised only when ESPN
   actually presents it; it is unverified in ESPN data. */
function espnEvents(summary,fixture){
  const raw=(summary&&Array.isArray(summary.keyEvents)&&summary.keyEvents.length)
    ?summary.keyEvents:((fixture&&fixture.details)||[]);
  const out=[];
  for(const ev of raw){
    if(!ev)continue;
    const typeText=String((ev.type&&ev.type.text)||ev.type||'');
    const text=String(ev.text||'');
    const minute=clockMinute(ev.clock&&(ev.clock.displayValue||ev.clock.displayClock),
      ev.clock&&ev.clock.value);
    const parts=(ev.participants||ev.athletesInvolved||[]).map(p=>{
      const a=(p&&p.athlete)||p||{};
      return {id:a.id!=null?String(a.id):null,name:a.displayName||a.name||''};
    }).filter(p=>p.id||p.name);
    const teamId=ev.team&&ev.team.id!=null?String(ev.team.id):null;
    const t=typeText.toLowerCase();
    let kind=null;
    if(/substitution/.test(t))kind='sub';
    else if(ev.ownGoal||/own goal/.test(t))kind='ownGoal';
    else if(/penalty/.test(t)&&/miss/.test(t))kind='penMiss';
    else if(/penalty/.test(t)&&/sav/.test(t))kind='penSave';
    else if(/second yellow/.test(t))kind='secondYellow';
    else if(ev.yellowCard||/yellow card/.test(t))kind='yellow';
    else if(ev.redCard||/red card/.test(t))kind='red';
    else if(/goal/.test(t))kind='goal';
    if(kind)out.push({kind,minute,teamId,parts,text});
  }
  return out;
}

/* Parse one ESPN summary payload into the same match shape the
   FotMob parser returns. */
function parseEspnSummary(summary,fixture){
  const comp=((summary&&summary.header&&summary.header.competitions)||[])[0]||{};
  const competitors=comp.competitors||[];
  const homeC=competitors.find(c=>c.homeAway==='home')||competitors[0]||{};
  const awayC=competitors.find(c=>c.homeAway==='away')||competitors[1]||{};
  const teamOf=(c,fx)=>({
    id:(c.team&&c.team.id)||c.id||(fx&&fx.id)||null,
    name:espnTeamName((c.team&&c.team.displayName)||(fx&&fx.name)||'')});
  const home=teamOf(homeC,fixture&&fixture.home);
  const away=teamOf(awayC,fixture&&fixture.away);
  const scoreOf=(c,fxs)=>c.score!=null&&c.score!==''?num(c.score)
    :(fxs!=null?fxs:null);
  const hs=scoreOf(homeC,fixture&&fixture.hs);
  const as=scoreOf(awayC,fixture&&fixture.as);
  const status=comp.status||(fixture&&fixture.statusRaw)||{};
  const state=(status.type&&status.type.state)||(fixture&&fixture.state)||'pre';
  const period=num(status.period)||(state==='post'?2:1);
  const clockMin=clockMinute(status.displayClock,status.clock);
  const endMinute=state==='post'?(period>2?120:90)
    :(clockMin!=null?clockMin:(state==='in'?0:null));

  const events=espnEvents(summary,fixture);
  const rosterTeam=new Map();       // athleteId -> teamId (from rosters)
  const rosters=(summary&&summary.rosters)||[];
  for(const r of rosters){
    const tid=r.team&&r.team.id!=null?String(r.team.id)
      :(r.homeAway==='home'?String(home.id):String(away.id));
    for(const p of r.roster||[]){
      const aid=p.athlete&&p.athlete.id!=null?String(p.athlete.id):null;
      if(aid)rosterTeam.set(aid,tid);
    }
  }
  /* Per-player event facts + conceded-goal minutes per team. */
  const evByPlayer=new Map();
  const evFor=id=>{
    if(!evByPlayer.has(id))evByPlayer.set(id,{goals:0,assists:0,ownGoals:0,
      yellows:0,secondYellow:0,red:0,redMinute:null,subIn:null,subOut:null,
      penMiss:0,penSave:0});
    return evByPlayer.get(id);
  };
  const conceded={};                // teamId -> [minute,...]
  const concede=(tid,minute)=>{
    if(tid==null)return;
    (conceded[String(tid)]=conceded[String(tid)]||[]).push(minute);
  };
  const otherTeam=tid=>String(tid)===String(home.id)?String(away.id):String(home.id);
  for(const ev of events){
    const first=ev.parts[0],second=ev.parts[1];
    if(ev.kind==='goal'||ev.kind==='ownGoal'){
      if(ev.kind==='ownGoal'){
        const tid=(first&&first.id&&rosterTeam.get(first.id))||otherTeam(ev.teamId);
        concede(tid,ev.minute);
        if(first&&first.id)evFor(first.id).ownGoals+=1;
      }else{
        concede(otherTeam(ev.teamId),ev.minute);
        if(first&&first.id)evFor(first.id).goals+=1;
        if(second&&second.id)evFor(second.id).assists+=1;
      }
    }else if(ev.kind==='yellow'&&first&&first.id){
      evFor(first.id).yellows+=1;
    }else if((ev.kind==='secondYellow'||ev.kind==='red')&&first&&first.id){
      const rec=evFor(first.id);
      if(ev.kind==='secondYellow'){rec.secondYellow=1;rec.yellows+=1;}
      else rec.red=1;
      if(ev.minute!=null)rec.redMinute=ev.minute;
    }else if(ev.kind==='sub'){
      /* "Substitution, X. InName replaces OutName." disambiguates
         participant order; otherwise ESPN lists [in, out]. */
      let inP=first,outP=second;
      const m=ev.text.match(/replaces/i)?ev.text.split(/replaces/i):null;
      if(m&&first&&second){
        const before=m[0].toLowerCase(),after=(m[1]||'').toLowerCase();
        const named=(p,s)=>p.name&&s.includes(p.name.toLowerCase());
        if(named(second,before)&&named(first,after)){inP=second;outP=first;}
      }
      if(inP&&inP.id&&ev.minute!=null)evFor(inP.id).subIn=ev.minute;
      if(outP&&outP.id&&ev.minute!=null)evFor(outP.id).subOut=ev.minute;
    }else if(ev.kind==='penMiss'&&first&&first.id){
      evFor(first.id).penMiss+=1;
    }else if(ev.kind==='penSave'&&first&&first.id){
      /* Taker missed it; credit the save only if a second
         participant (the keeper) is actually named. */
      evFor(first.id).penMiss+=1;
      if(second&&second.id)evFor(second.id).penSave+=1;
    }
  }
  const goalEventsSeen=events.some(e=>e.kind==='goal'||e.kind==='ownGoal');

  const players=[];
  let statsAvailable=false;
  for(const r of rosters){
    const tid=r.team&&r.team.id!=null?String(r.team.id)
      :(r.homeAway==='home'?String(home.id):String(away.id));
    const isHome=String(tid)===String(home.id);
    const teamName=isHome?home.name:away.name;
    const oppScore=isHome?as:hs;
    for(const p of r.roster||[]){
      const athlete=p.athlete||{};
      const name=athlete.displayName||athlete.name||'';
      if(!name)continue;
      const aid=athlete.id!=null?String(athlete.id):null;
      const map=espnStatMap(p.stats);
      if(Object.keys(map).length)statsAvailable=true;
      const ev=(aid&&evByPlayer.get(aid))||{goals:0,assists:0,ownGoals:0,
        yellows:0,secondYellow:0,red:0,redMinute:null,subIn:null,subOut:null,
        penMiss:0,penSave:0};
      const appearances=statOr(map,['appearances']);
      const subIns=statOr(map,['subIns'])||0;
      const starter=!!p.starter;
      const cameOn=starter||subIns>0||!!p.subbedIn||ev.subIn!=null
        ||(appearances!=null&&appearances>0);
      const start=starter?0:(ev.subIn!=null?ev.subIn:flagMinute(p.subbedIn));
      let end=ev.subOut!=null?ev.subOut:flagMinute(p.subbedOut);
      if(end==null&&ev.redMinute!=null)end=ev.redMinute;
      if(end==null)end=endMinute;
      const minutes=(cameOn&&start!=null&&end!=null)
        ?Math.max(0,end-start):0;
      const goalsStat=statOr(map,['totalGoals','goals']);
      const assistsStat=statOr(map,['goalAssists','assists']);
      const yellowStat=statOr(map,['yellowCards'])||0;
      const redStat=statOr(map,['redCards'])||0;
      const yellowCount=Math.max(yellowStat,ev.yellows);
      const secondYellow=(ev.secondYellow||yellowCount>=2)?1:0;
      const isGK=/^(g|gk)$/i.test(String((p.position&&p.position.abbreviation)||''))
        ||/goalkeeper/i.test(String((p.position&&(p.position.name||p.position.displayName))||''));
      const concededMinutes=(conceded[String(tid)]||[])
        .filter(m=>m==null||start==null?true
          :((start===0?m>=0:m>start)&&(end==null||m<=end)));
      const concededStat=statOr(map,['goalsConceded']);
      const st={
        minutes,
        goals:goalsStat!=null?goalsStat:ev.goals,
        assists:assistsStat!=null?assistsStat:ev.assists,
        cleanSheet:minutes>0&&(oppScore===0
          ||(goalEventsSeen&&concededMinutes.length===0&&oppScore!=null)),
        yellow:secondYellow?1:Math.min(yellowCount,1),
        secondYellow,
        red:secondYellow?0:((redStat>0||ev.red)?1:0),
        saves:statOr(map,['saves'])||0,
        ownGoal:Math.max(statOr(map,['ownGoals'])||0,ev.ownGoals),
        penMiss:Math.max(statOr(map,['penaltiesMissed','penaltyKicksMissed',
          'penaltyMissed'])||0,ev.penMiss),
        penSave:Math.max(statOr(map,['penaltiesSaved','penaltyKicksSaved',
          'penaltySaved'])||0,ev.penSave),
        goalsConceded:concededStat!=null?concededStat
          :(goalEventsSeen?concededMinutes.length
            :(isGK&&minutes>0&&oppScore!=null?oppScore:0)),
        /* Challenge event field: came on as a substitute (not a
           starter). ESPN roster stats verified to carry subIns and
           the entry carries starter/subbedIn; the substitution
           keyEvent is the third signal. */
        subOn:!starter&&(subIns>0||!!p.subbedIn||ev.subIn!=null),
      };
      /* Accurate crosses per player: ESPN roster stats have no
         crosses field (verified 2026-12-22; accurateCrosses is
         team-boxscore only), so this stays omitted unless ESPN
         starts presenting it per player. Never invented. */
      const crossesStat=statOr(map,['accurateCrosses']);
      if(crossesStat!=null)st.crosses=crossesStat;
      const played=minutes>0||(appearances!=null&&appearances>0)
        ||st.goals>0||st.assists>0||st.saves>0||st.ownGoal>0
        ||yellowCount>0||st.red>0;
      if(!played)continue;          // unused bench: not in the feed
      players.push({fotmobId:null,espnId:aid,name,teamId:tid,teamName,stats:st});
    }
  }
  return {id:String(comp.id||(summary&&summary.header&&summary.header.id)
      ||(fixture&&fixture.id)||''),
    home,away,hs,as,state,statsAvailable,players};
}

/* Scoreboard payload -> fixtures in the shape roundClusters eats. */
function espnFixtures(scoreboard){
  const out=[];
  for(const ev of (scoreboard&&scoreboard.events)||[]){
    const comp=(ev.competitions||[])[0]||{};
    const competitors=comp.competitors||[];
    const homeC=competitors.find(c=>c.homeAway==='home')||competitors[0]||{};
    const awayC=competitors.find(c=>c.homeAway==='away')||competitors[1]||{};
    const status=comp.status||ev.status||{};
    const state=(status.type&&status.type.state)||'pre';
    const teamOf=c=>({id:(c.team&&c.team.id)||c.id||null,
      name:espnTeamName((c.team&&c.team.displayName)||'')});
    out.push({id:ev.id,date:ev.date||comp.date||null,state,
      status:{started:state!=='pre',finished:state==='post'},
      statusRaw:status,home:teamOf(homeC),away:teamOf(awayC),
      hs:homeC.score!=null&&homeC.score!==''?num(homeC.score):null,
      as:awayC.score!=null&&awayC.score!==''?num(awayC.score):null,
      details:comp.details||[]});
  }
  return out.filter(m=>m.id&&m.date)
    .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
function espnCalendar(scoreboard){
  const cal=((scoreboard&&scoreboard.leagues)||[])[0];
  return (cal&&Array.isArray(cal.calendar))?cal.calendar:[];
}
function yyyymmdd(ms){
  const d=new Date(ms);
  return ''+d.getUTCFullYear()
    +String(d.getUTCMonth()+1).padStart(2,'0')
    +String(d.getUTCDate()).padStart(2,'0');
}

async function buildLiveEspn(deps){
  deps=deps||{};
  const nowMs=deps.now||Date.now();
  const fetchScoreboard=deps.fetchScoreboard
    ||(day=>espn('scoreboard?dates='+day));
  const fetchSummary=deps.fetchSummary
    ||(id=>espn('summary?event='+encodeURIComponent(id)));
  const dayEntry=async day=>{
    const hit=espnDayCache.get(day);
    const dayMs=Date.parse(day.slice(0,4)+'-'+day.slice(4,6)+'-'+day.slice(6,8)+'T00:00:00Z');
    const settled=nowMs-dayMs>36*3600e3;   // past day: immutable here
    if(hit&&(settled||nowMs-hit.at<CACHE_MS))return hit;
    const sb=await fetchScoreboard(day);
    const entry={at:nowMs,fixtures:espnFixtures(sb),calendar:espnCalendar(sb)};
    espnDayCache.set(day,entry);
    return entry;
  };
  /* Probe today first: ESPN scoreboards carry a league calendar of
     match dates, which keeps us to one request per match day. The
     dates parameter follows US/Eastern days, so pad by a day each
     side; fixtures are filtered by their real date afterwards. */
  const probe=await dayEntry(yyyymmdd(nowMs));
  const days=new Set([yyyymmdd(nowMs-86400e3),yyyymmdd(nowMs),yyyymmdd(nowMs+86400e3)]);
  const calDays=probe.calendar.map(d=>yyyymmdd(Date.parse(d)))
    .filter(d=>{const ms=Date.parse(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8)+'T00:00:00Z');
      return ms>=LIVE_FROM-2*86400e3&&ms<=nowMs+2*86400e3;});
  if(calDays.length)calDays.forEach(d=>days.add(d));
  else{
    const span=Math.min(Math.floor((nowMs+86400e3-(LIVE_FROM-86400e3))/86400e3),150);
    for(let i=0;i<=span;i++)days.add(yyyymmdd(LIVE_FROM-86400e3+i*86400e3));
  }
  const byId=new Map();
  let dayFailures=0;
  const dayList=[...days].sort();
  for(let i=0;i<dayList.length;i+=8){
    const entries=await Promise.all(dayList.slice(i,i+8)
      .map(d=>dayEntry(d).catch(()=>{dayFailures++;return null;})));
    for(const e of entries)if(e)for(const f of e.fixtures)
      if(!byId.has(String(f.id)))byId.set(String(f.id),f);
  }
  const fixtures=[...byId.values()]
    .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  const clusters=roundClusters(fixtures);
  const players=new Map();
  const matches=[];
  let summaryFailures=0,summaryOk=0;
  for(const cluster of clusters){
    for(let i=0;i<cluster.matches.length;i+=6){
      const batch=cluster.matches.slice(i,i+6);
      const parsed=await Promise.all(batch.map(async m=>{
        const key='espn:'+m.id;
        if(finishedCache.has(key))return finishedCache.get(key);
        try{
          const pm=parseEspnSummary(await fetchSummary(m.id),m);
          if(pm.state==='post'&&pm.statsAvailable)finishedCache.set(key,pm);
          return pm;
        }catch(e){summaryFailures++;return null;}
      }));
      parsed.forEach((pm,j)=>{
        const fx=batch[j];
        if(!pm){                    // keep the fixture visible
          matches.push({id:String(fx.id),round:cluster.round,home:fx.home,
            away:fx.away,hs:fx.hs,as:fx.as,state:fx.state,
            statsAvailable:false,date:fx.date});
          return;
        }
        summaryOk++;
        matches.push({id:pm.id,round:cluster.round,home:pm.home,away:pm.away,
          hs:pm.hs,as:pm.as,state:pm.state,statsAvailable:pm.statsAvailable,
          date:fx.date});
        for(const p of pm.players){
          const key=(p.espnId||p.name)+'|'+(p.teamId||p.teamName);
          if(!players.has(key))players.set(key,{fotmobId:null,espnId:p.espnId,
            name:p.name,teamId:p.teamId,teamName:p.teamName,rounds:{}});
          const rec=players.get(key);
          rec.name=p.name||rec.name;rec.teamName=p.teamName||rec.teamName;
          const prev=rec.rounds[cluster.round];
          rec.rounds[cluster.round]=prev?mergeStats(prev,p.stats):p.stats;
        }
      });
    }
  }
  /* Every summary failed: surface the error so the caller can fall
     back instead of zeroing the round in the app. */
  if(matches.length&&summaryOk===0&&summaryFailures>0)
    throw new Error('ESPN summaries unavailable');
  const currentRound=clusters.length?clusters[clusters.length-1].round:3;
  const out={ok:true,source:'ESPN',leagueId:ESPN_SLUG,slug:ESPN_SLUG,
    season:SEASON,updatedAt:Date.now(),currentRound,
    live:matches.some(m=>m.state==='in'),
    matches,players:[...players.values()],notLive:NOT_LIVE};
  if(dayFailures||summaryFailures)out.partial=true;
  return out;
}

function mergeStats(a,b){
  const out={...a};
  for(const k of ['minutes','goals','assists','yellow','secondYellow','red',
    'saves','ownGoal','penMiss','penSave','goalsConceded'])out[k]=(a[k]||0)+(b[k]||0);
  out.cleanSheet=!!(a.cleanSheet&&b.cleanSheet);
  out.subOn=!!(a.subOn||b.subOn);
  if(a.crosses!=null||b.crosses!=null)out.crosses=(a.crosses||0)+(b.crosses||0);
  else delete out.crosses;
  return out;
}

/* ESPN primary; FotMob only if ESPN fails outright (it 403s from
   the server, so in practice ESPN or an error). CAFCC_SOURCE=fotmob
   forces the old path for verification. An ESPN answer with no
   started GW3+ matches yet is valid (empty feed), not a failure. */
async function buildLive(){
  const src=String(process.env.CAFCC_SOURCE||'espn').toLowerCase();
  if(src==='fotmob')return buildLiveFotmob();
  try{return await buildLiveEspn();}
  catch(e){
    try{return await buildLiveFotmob();}
    catch(_){throw e;}
  }
}
async function getLive(){
  if(cache&&Date.now()-cacheAt<CACHE_MS)return cache;
  if(inflight)return inflight;
  inflight=buildLive().then(data=>{cache=data;cacheAt=Date.now();inflight=null;return data;})
    .catch(e=>{inflight=null;if(cache)return cache;throw e;});
  return inflight;
}
/* One match by id for verification against the owner's points.
   ESPN event id by default; source='fotmob' for a FotMob match id. */
async function getMatch(matchId,source){
  const src=String(source||process.env.CAFCC_SOURCE||'espn').toLowerCase();
  if(src!=='fotmob'){
    try{
      const summary=await espn('summary?event='+encodeURIComponent(matchId));
      return {ok:true,source:'ESPN',updatedAt:Date.now(),
        match:parseEspnSummary(summary,null)};
    }catch(e){if(src==='espn'&&source)throw e;}
  }
  const details=await fotmob('matchDetails',{matchId});
  return {ok:true,source:'FotMob',updatedAt:Date.now(),match:parseMatch(details,null)};
}

module.exports={getLive,getMatch,parseMatch,parseEspnSummary,espnFixtures,
  espnTeamName,buildLiveEspn,buildLiveFotmob,leagueFixtures,roundClusters,
  mergeStats,LEAGUE_ID,ESPN_SLUG,SEASON,LIVE_FROM,
  _clearCaches:()=>{cache=null;cacheAt=0;finishedCache.clear();espnDayCache.clear();}};
