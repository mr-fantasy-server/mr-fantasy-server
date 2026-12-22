'use strict';
/* Server-side challenge scoring (prepared 2026-12-22, not published).
 *
 * Why: Android 3.9 embeds its UI (assets/www/app.js in the APK), so a
 * server publish cannot add the refreshChallengeStats() population of
 * subOn/crosses to its challenge cards. Its cards and its own
 * "challenge total" stat are computed locally from embedded data and
 * stay unmultiplied for non-Confederation picks. What the server CAN
 * fix for Android is everything Android reads from the server:
 *   - GET /leagues/challenges standings (people[].pts), and
 *   - the participant sheet total (person.pts),
 * by recomputing challenge points here from the stored picks and
 * ignoring the client-reported /me/points total for "challenges".
 * iPhone/web additionally get multiplied cards via public/app.js.
 *
 * Crosses gate: the FotMob "Accurate crosses" field almost certainly
 * includes set pieces, while the challenge text says open play. The
 * owner has not decided the wording yet, so crosses are applied only
 * when crossesEnabled() is true (env CHALLENGE_CROSSES_ENABLED=1).
 * Until then crosses3 never multiplies anywhere from the server and
 * the /challenges/crosses endpoint returns crosses:null.
 */
const CHALLENGE_SCHEDULE=[
 {date:'2026-12-18',event:'subGoal',mult:2},
 {date:'2026-12-25',event:'crosses3',mult:2},
 {date:'2027-01-01',event:'outsideGoal',mult:2},
 {date:'2027-01-08',event:'csSaves5',mult:2},
 {date:'2027-01-15',event:'assists2',mult:2},
 {date:'2027-01-22',event:'headerGoal',mult:2},
 {date:'2027-01-29',event:'topRating',mult:2},
 {date:'2027-02-05',event:'recoveries6',mult:2},
 {date:'2027-02-12',event:'keyPasses5',mult:2},
 {date:'2027-02-19',event:'goals2',mult:2},
 {date:'2027-02-26',event:'cs90',mult:2},
 {date:'2027-03-05',event:'dribbles3',mult:2},
 {date:'2027-03-12',event:'goalAssist',mult:2},
 {date:'2027-03-19',event:'penSave',mult:3},
 {date:'2027-03-26',event:'pass90',mult:2},
 {date:'2027-04-02',event:'subGoal',mult:2},
 {date:'2027-04-09',event:'crosses3',mult:2},
 {date:'2027-04-16',event:'defGoal',mult:3},
 {date:'2027-04-23',event:'shots5',mult:2},
 {date:'2027-04-30',event:'duels6',mult:2},
 {date:'2027-05-07',event:'contrib3',mult:3},
 {date:'2027-05-14',event:'topRatingContrib',mult:3},
];
function challengeDate(ds){const[a,b,c]=String(ds).split('-').map(Number);
  return new Date(a,b-1,c);}
function challengeWindow(ch){const start=challengeDate(ch.date);
  const end=new Date(start);end.setDate(end.getDate()+7);return{start,end};}
function currentChallenge(nowMs){
  const today=new Date(nowMs==null?Date.now():nowMs);today.setHours(0,0,0,0);
  for(let i=0;i<CHALLENGE_SCHEDULE.length;i++){
    const ch=CHALLENGE_SCHEDULE[i],{start,end}=challengeWindow(ch);
    if(today<start)return{ch,idx:i,phase:'upcoming',start,end};
    if(today<end)return{ch,idx:i,phase:'active',start,end};
  }
  const ch=CHALLENGE_SCHEDULE[CHALLENGE_SCHEDULE.length-1];
  return{ch,idx:CHALLENGE_SCHEDULE.length-1,phase:'ended',
    ...challengeWindow(ch)};
}
function challengeByDate(ds){
  return CHALLENGE_SCHEDULE.find(x=>x.date===ds)||null;}
/* Owner reset 2026-12-22: the Golden Substitute multiplier fault gave
   people points that were not theirs, so every challenge week before
   Cross King (2026-12-25) is void: its points never count again, no
   matter what an old client still holds locally or re-uploads.
   Picks already made FOR 2026-12-25 (or later) are kept untouched. */
const CHALLENGE_RESET_BEFORE='2026-12-25';
const challengeWeekVoid=ds=>typeof ds==='string'&&ds<CHALLENGE_RESET_BEFORE;
/* Strip void weeks from a client challenge store. Returns a new
   store; future picks/history survive, void picks are cleared so a
   stale client cannot resurrect them by re-syncing its old state. */
function sanitizeChallengeStore(store){
  const out=(store&&typeof store==='object')?{...store}:{week:'',picks:[],history:{}};
  const history={};
  if(out.history&&typeof out.history==='object')
    for(const[k,v]of Object.entries(out.history))
      if(!challengeWeekVoid(k)&&Number.isFinite(+v))history[k]=+v;
  out.history=history;
  if(challengeWeekVoid(out.week)){out.week='';out.picks=[];}
  if(!Array.isArray(out.picks))out.picks=[];
  if(challengeWeekVoid(out.lastWeek)){delete out.lastWeek;delete out.lastPicks;}
  out.resetEpoch=CHALLENGE_RESET_BEFORE;
  return out;
}

function createChallengeScorer(deps){
  const catalog=deps.catalog||{competitions:[]};
  const fetchImpl=deps.fetchImpl||fetch;
  const crossesEnabled=typeof deps.crossesEnabled==='function'
    ?deps.crossesEnabled:()=>!!deps.crossesEnabled;
  const nowFn=deps.nowFn||(()=>Date.now());
  const cache=new Map(); /* url -> {at,data} last good */
  const pickCache=new Map(); /* week|comp:id -> scored pick */
  const CACHE_MS=deps.cacheMs==null?60000:deps.cacheMs;
  async function fetchJson(url){
    const hit=cache.get(url);
    if(hit&&Date.now()-hit.at<CACHE_MS)return hit.data;
    try{
      const ctrl=new AbortController();
      const timer=setTimeout(()=>ctrl.abort(),12000);
      let r;
      try{r=await fetchImpl(url,{signal:ctrl.signal,
        headers:{'User-Agent':'Mozilla/5.0 MrFantasyServer'}});}
      finally{clearTimeout(timer);}
      if(!r.ok)throw new Error('HTTP '+r.status);
      const data=await r.json();
      cache.set(url,{at:Date.now(),data});
      return data;
    }catch(e){
      if(hit)return hit.data; /* last good beats a frozen/zero total */
      throw e;
    }
  }
  const compOf=id=>catalog.competitions.find(c=>c.id===id)||null;
  const playerOf=(cc,id)=>cc?(cc.players||[]).find(p=>String(p.id)===String(id))||null:null;
  const teamOf=(cc,id)=>cc?(cc.teams||[]).find(t=>String(t.id)===String(id))||null:null;
  function fixtureFor(ch,cc,p){
    const{start,end}=challengeWindow(ch);
    return (cc.fixtures||[]).filter(f=>
      (String(f.home)===String(p.team)||String(f.away)===String(p.team))
      &&new Date(f.date)>=start&&new Date(f.date)<end)
      .sort((a,b)=>new Date(a.date)-new Date(b.date))[0]||null;
  }
  async function crossesFor(ch,cc,p){
    if(!crossesEnabled())return null;
    const f=fixtureFor(ch,cc,p);
    if(!f||new Date(f.date).getTime()>nowFn())return null;
    const home=teamOf(cc,f.home),away=teamOf(cc,f.away),team=teamOf(cc,p.team);
    if(!home||!away||!deps.crosses)return null;
    const data=await deps.crosses.crossesForFixture(
      {comp:cc.id,home:home.name,away:away.name,date:f.date});
    return deps.crosses.playerCrosses(data,p.latinName||p.name,
      team?team.name:'');
  }
  /* One pick -> {comp,id,base,goals,assists,subOn,crosses,eventMet,
     points,unresolved}. Base mirrors the app formula: EPL FPL
     event_points, Confederation server live points, other leagues
     round(snapshot points / team played). */
  async function scorePick(ch,e){
    const out={comp:e.comp,id:e.id,base:0,goals:0,assists:0,
      subOn:false,crosses:null,eventMet:false,points:0,unresolved:false};
    const cc=compOf(e.comp),p=playerOf(cc,e.id);
    if(!cc||!p){out.unresolved=true;return out;}
    const{start,end}=challengeWindow(ch);
    try{
      if(cc.id!=='cafcc'&&deps.scoring&&ch.date>='2026-12-25'){
        /* Confederation points rules for every league: challenge
           base points switch with the 2026-12-25 week; the running
           2026-12-18 week keeps its old base so its published
           standings do not change mid-week. */
        const scored=await deps.scoring.scoreWindow(
          cc.id,start.toISOString(),end.toISOString());
        const row=(scored.players||{})[p.id];
        if(row){out.base=row.points;out.goals=row.goals||0;
          out.assists=row.assists||0;out.subOn=!!row.subOn;
          out.crosses=row.crosses==null?null:row.crosses;}
        if(scored.unresolved)out.unresolved=true;
        if(ch.event==='crosses3'&&out.crosses==null)
          out.crosses=await crossesFor(ch,cc,p);
      }else if(cc.id==='cafcc'){
        const stats=deps.getCafccStats?await deps.getCafccStats():new Map();
        const st=stats.get(String(p.id));
        if(st){out.base=st.base||0;out.goals=st.goals||0;
          out.assists=st.assists||0;out.subOn=!!st.subOn;
          out.crosses=st.crosses==null?null:st.crosses;}
        if(ch.event==='crosses3'&&out.crosses==null)
          out.crosses=await crossesFor(ch,cc,p);
      }else if(cc.id==='epl'){
        const boot=await fetchJson(
          'https://fantasy.premierleague.com/api/bootstrap-static/');
        const fx=await fetchJson(
          'https://fantasy.premierleague.com/api/fixtures/');
        const fplId=p.fplId!=null?p.fplId:String(p.id).replace(/^epl-/,'');
        const el=(boot.elements||[]).find(x=>String(x.id)===String(fplId));
        if(el)out.base=el.event_points||0;
        const curEv=(boot.events||[]).find(x=>x.is_current)
          ||(boot.events||[]).find(x=>x.is_next);
        if(curEv)for(const f of fx.filter(x=>x.event===curEv.id))
          for(const st of f.stats||[]){
            const key=st.identifier==='goals_scored'?'goals'
              :(st.identifier==='assists'?'assists':null);
            if(!key)continue;
            for(const x of [...(st.h||[]),...(st.a||[])])
              if(String(x.element)===String(fplId))out[key]+=x.value||0;
          }
        const d=await fetchJson(
          'https://fantasy.premierleague.com/api/element-summary/'
          +encodeURIComponent(fplId)+'/');
        const rows=(d.history||[]).filter(h=>{
          const k=new Date(h.kickoff_time);return k>=start&&k<end;});
        out.subOn=rows.some(h=>(h.starts||0)===0&&(h.minutes||0)>0);
        if(ch.event==='crosses3')out.crosses=await crossesFor(ch,cc,p);
      }else{
        /* Mirror the app base exactly, including its standings[0]
           played lookup (catalog standings0PlayedByTeam), but refresh
           the player's season points from the ESPN roster with the
           same formula the app refresh uses; snapshot points are the
           fallback when the roster fetch fails. */
        const played=Math.max(1,
          ((cc.standings0PlayedByTeam||cc.playedByTeam||{})[p.team])||1);
        let seasonPoints=p.points||0;
        if(cc.espn){
          try{
            const roster=await fetchJson(
              'https://site.api.espn.com/apis/site/v2/sports/soccer/'
              +cc.espn+'/teams/'+encodeURIComponent(p.team)+'/roster');
            const athleteId=String(p.id).startsWith(cc.espn+'-')
              ?String(p.id).slice(cc.espn.length+1):null;
            const a=(roster.athletes||[])
              .find(x=>String(x.id)===athleteId);
            if(a){
              const sm={};
              try{for(const cat of a.statistics.splits.categories)
                for(const st of cat.stats)sm[st.name]=st.value;}catch(e){}
              const gw={1:6,2:6,3:5,4:4}[p.pos]||4;
              seasonPoints=Math.max(0,Math.round((sm.appearances||0)*2
                +(sm.totalGoals||0)*gw+(sm.goalAssists||0)*3
                +(sm.saves||0)/3-(sm.yellowCards||0)
                -(sm.redCards||0)*3));
            }
          }catch(e){/* snapshot fallback */}
        }
        out.base=Math.round(seasonPoints/played);
        const f=fixtureFor(ch,cc,p);
        if(f&&new Date(f.date).getTime()<=nowFn()&&cc.espn){
          const d=await fetchJson(
            'https://site.api.espn.com/apis/site/v2/sports/soccer/'
            +cc.espn+'/summary?event='+encodeURIComponent(f.id));
          const athleteId=String(p.id).startsWith(cc.espn+'-')
            ?String(p.id).slice(cc.espn.length+1):null;
          let entry=null;
          for(const r of d.rosters||[]){
            entry=(r.roster||[]).find(x=>x.athlete
              &&String(x.athlete.id)===athleteId);
            if(entry)break;
          }
          if(entry){
            const sm={};
            for(const s of entry.stats||[])if(s&&s.name)
              sm[s.name]=s.value!=null?+s.value:+s.displayValue;
            out.subOn=!entry.starter&&((sm.subIns||0)>0||!!entry.subbedIn);
          }
          /* goals/assists in the window from ESPN scoring plays,
             same source the app refresh uses */
          const months=new Set();
          for(const t of [start,new Date(end.getTime()-86400e3)])
            months.add(t.getFullYear()
              +String(t.getMonth()+1).padStart(2,'0'));
          for(const m of months){
            const b=await fetchJson(
              'https://site.api.espn.com/apis/site/v2/sports/soccer/'
              +cc.espn+'/scoreboard?dates='+m);
            for(const ev of b.events||[]){
              const when=new Date(ev.date);
              if(when<start||when>=end)continue;
              for(const det of (ev.competitions&&ev.competitions[0]
                  &&ev.competitions[0].details)||[]){
                const txt=((det.type&&det.type.text)||'').toLowerCase();
                const key=txt.includes('goal')&&!txt.includes('own')?'goals'
                  :(txt.includes('assist')?'assists':null);
                if(!key)continue;
                for(const a of det.athletesInvolved||[])
                  if(String(a.id)===athleteId)out[key]++;
              }
            }
          }
        }
        if(ch.event==='crosses3')out.crosses=await crossesFor(ch,cc,p);
      }
    }catch(err){out.unresolved=true;}
    const g=out.goals,a=out.assists;
    switch(ch.event){
      case 'subGoal':out.eventMet=!!out.subOn&&(g>0||a>0);break;
      case 'crosses3':out.eventMet=crossesEnabled()
        &&out.crosses!=null&&out.crosses>=3;break;
      case 'assists2':out.eventMet=a>=2;break;
      case 'goals2':out.eventMet=g>=2;break;
      case 'goalAssist':out.eventMet=g>=1&&a>=1;break;
      case 'contrib3':out.eventMet=g+a>=3;break;
      case 'defGoal':out.eventMet=p.pos===2&&g>=1;break;
      default:out.eventMet=false;out.unsupportedEvent=true;break;
    }
    out.points=out.eventMet?out.base*(ch.mult||2):out.base;
    return out;
  }
  async function scorePicks(ch,picks){
    const seen=new Set(),list=[];
    for(const e of Array.isArray(picks)?picks:[]){
      if(!e||typeof e.comp!=='string'||typeof e.id!=='string')continue;
      const k=e.comp+':'+e.id;
      if(seen.has(k)||list.length>=6)continue;
      seen.add(k);list.push(e);
    }
    const scored=await Promise.all(list.map(async e=>{
      const k=ch.date+'|'+e.comp+':'+e.id;
      const hit=pickCache.get(k);
      if(hit&&Date.now()-hit.at<CACHE_MS)return hit.data;
      const data=await scorePick(ch,e);
      if(!data.unresolved)pickCache.set(k,{at:Date.now(),data});
      return data;
    }));
    return {week:ch.date,event:ch.event,mult:ch.mult||2,
      total:scored.reduce((s,x)=>s+x.points,0),
      unresolved:scored.some(x=>x.unresolved),picks:scored};
  }
  /* Cumulative official total for one user's challenge store.
     serverScores: {week:points} previously recomputed here; those
     weeks always win over the client-sent history (an Android client
     finalises a finished week with its unmultiplied local total).
     The active week's picks are rescored live; a just-finished week
     (lastWeek/lastPicks, prep phase) is rescored once so its
     multiplier survives into the cumulative total. */
  async function cumulative(store,serverScores,nowMs){
    store=sanitizeChallengeStore(store);
    const history={...store.history};
    for(const[k,v]of Object.entries(serverScores||{}))
      if(!challengeWeekVoid(k)&&Number.isFinite(+v))history[k]=+v;
    const cur=currentChallenge(nowMs);
    let detail=null;
    if(cur.phase==='active'&&!challengeWeekVoid(cur.ch.date)
        &&store&&store.week===cur.ch.date
        &&Array.isArray(store.picks)&&store.picks.length){
      detail=await scorePicks(cur.ch,store.picks);
      if(!detail.unresolved||history[cur.ch.date]==null)
        history[cur.ch.date]=detail.total;
    }else if(store&&store.lastWeek&&Array.isArray(store.lastPicks)
        &&store.lastPicks.length&&challengeByDate(store.lastWeek)
        &&(serverScores||{})[store.lastWeek]==null){
      detail=await scorePicks(challengeByDate(store.lastWeek),
        store.lastPicks);
      if(!detail.unresolved||history[store.lastWeek]==null)
        history[store.lastWeek]=detail.total;
    }
    const total=Object.values(history)
      .reduce((s,v)=>s+(Number.isFinite(+v)?+v:0),0);
    return {total,history,detail,
      week:detail?detail.week:(store&&store.week)||cur.ch.date,
      weekPoints:detail?detail.total
        :(!challengeWeekVoid(cur.ch.date)&&history[cur.ch.date]!=null
          ?+history[cur.ch.date]:0),
      unresolved:!!(detail&&detail.unresolved)};
  }
  return {scorePick,scorePicks,cumulative,crossesFor,
    currentChallenge,challengeByDate};
}
module.exports={CHALLENGE_SCHEDULE,challengeDate,challengeWindow,
  currentChallenge,challengeByDate,createChallengeScorer,
  CHALLENGE_RESET_BEFORE,challengeWeekVoid,sanitizeChallengeStore};
