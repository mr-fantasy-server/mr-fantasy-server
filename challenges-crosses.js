'use strict';
/* Mr. Fantasy — accurate crosses per player for the weekly challenge
   ('ملك الكروسات', crosses3: 3+ accurate open-play crosses => x2).

   Source verified live from the server environment on 2026-12-22:
   FotMob match pages embed __NEXT_DATA__ with
   props.pageProps.content.playerStats keyed by playerId; each player
   carries stat groups whose 'Accurate crosses' entry is
   {key:'accurate_crosses', stat:{value,total}} (value = accurate,
   total = attempted). IMPORTANT: this count almost certainly
   INCLUDES set-piece deliveries (corners/free kicks), so it does not
   literally match an 'accurate open-play crosses' rule; the owner
   must approve dropping 'open-play' from the rule text, or this
   challenge cannot run on a free source. No per-player accurate-
   corners field exists to subtract, and estimating is forbidden.
   The FotMob JSON API (www.fotmob.com/api/data) answers 403
   TURNSTILE_SILENT from the server, but the match page HTML and the
   apigw search suggest endpoint answer 200 with no key/payment.
   Coverage sampled 2026-12-22, one finished match per competition,
   accurate crosses present per player in all seven:
   EPL 47, LaLiga 87, Serie A 55, Bundesliga 54, Ligue 1 53,
   CAF Champions League 526 (group), CAF Confed Cup 9468.

   This module is prepared separately and is NOT part of the Golden
   Substitute publish. Wire-up when approved:
   - server.js: const crosses=require('./challenges-crosses');
     GET /challenges/crosses?comp=epl&home=..&away=..&date=ISO
       -> crosses.crossesForFixture({comp,home,away,date})
   - public/app.js refreshChallengeStats: when ch.event==='crosses3',
     call that endpoint for the pick's fixture and set
     chalStats.crosses from the matched player (name+team).
   Android 3.9 cannot receive this without an APK (embedded UI), the
   same limit as non-Confederation Golden Substitute picks. */
const LEAGUE_IDS={epl:47,laliga:87,seriea:55,bundesliga:54,ligue1:53,
  cafcl:526,cafcc:9468};
const HEADERS={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) '+
  'AppleWebKit/537.36 Chrome/120 Safari/537.36',
  'Accept':'application/json,text/html'};
const CACHE_MS=60*1000;
const cache=new Map(); // fotmob matchId -> {at,data}

function norm(s){
  return String(s||'').replace(/ø/g,'o').replace(/Ø/g,'O')
    .replace(/æ/g,'ae').replace(/Æ/g,'AE').replace(/ß/g,'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}
/* App team names are short forms; FotMob uses full names. Expand the
   known short forms before matching so resolveMatchId does not
   silently return null for these clubs. */
const TEAM_ALIASES={
  'man utd':'manchester united','man city':'manchester city',
  'spurs':'tottenham hotspur','nott m forest':'nottingham forest',
  'internazionale':'inter','leeds':'leeds united',
  'brighton':'brighton hove albion','newcastle':'newcastle united',
  'deportivo':'deportivo la coruna','athletic club':'athletic bilbao',
  'mainz':'mainz 05','cologne':'fc koln','fc cologne':'fc koln',
  'hamburg sv':'hamburger sv','stade rennais':'rennes',
  'aj auxerre':'auxerre','le havre ac':'le havre',
  'al ahly':'al ahly sc','as far':'far rabat',
  'club sportif sfaxien':'cs sfaxien','asko kara':'asc kara',
};
function teamMatch(a,b){
  const expand=s=>TEAM_ALIASES[norm(s)]||norm(s);
  const x=expand(a),y=expand(b);
  if(!x||!y)return false;
  if(x===y)return true;
  const drop=s=>s.replace(/\b(fc|sc|cf|ac|club|de|the)\b/g,'')
    .replace(/\s+/g,' ').trim();
  const dx=drop(x),dy=drop(y);
  return dx===dy||dx.includes(dy)||dy.includes(dx);
}
async function fetchText(url,timeoutMs){
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),timeoutMs||12000);
  try{
    const r=await fetch(url,{headers:HEADERS,signal:ctrl.signal});
    if(!r.ok)throw new Error('FotMob HTTP '+r.status+' '+url);
    return await r.text();
  }finally{clearTimeout(timer);}
}
/* Resolve a fixture to a FotMob matchId via the public search suggest
   endpoint: filter by league id, kickoff within 36h, and both team
   names. Returns null instead of guessing when nothing matches. */
async function resolveMatchId({comp,home,away,date}){
  const leagueId=LEAGUE_IDS[comp];
  if(!leagueId)throw new Error('unknown comp '+comp);
  const when=Date.parse(date);
  for(const term0 of [home,away]){
    if(!term0)continue;
    const term=TEAM_ALIASES[norm(term0)]||term0;
    const text=await fetchText('https://apigw.fotmob.com/searchapi/'+
      'suggest?term='+encodeURIComponent(term)+'&lang=en');
    const j=JSON.parse(text);
    const options=(j.matchSuggest||[]).flatMap(x=>x.options||[])
      .map(o=>o.payload).filter(Boolean);
    const hit=options.find(m=>+m.leagueId===leagueId&&
      Math.abs(Date.parse(m.matchDate)-when)<=36*3600e3&&
      ((teamMatch(m.homeName,home)&&teamMatch(m.awayName,away))||
       (teamMatch(m.homeName,away)&&teamMatch(m.awayName,home))));
    if(hit)return String(hit.id);
  }
  return null;
}
function flatStats(player){
  const out={};
  for(const group of (player&&player.stats)||[]){
    const stats=group&&group.stats;
    if(!stats||typeof stats!=='object')continue;
    for(const [label,entry] of Object.entries(stats)){
      out[label]=entry&&entry.stat?entry.stat:entry;
      if(entry&&entry.key)out[entry.key]=entry.stat;
    }
  }
  return out;
}
/* Parse a FotMob match page HTML string. crosses is null when the
   player has no Accurate crosses entry (no cross attempted in the
   sampled payloads); it is never estimated. */
function parseMatchPage(html){
  const m=String(html).match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if(!m)throw new Error('FotMob match page has no __NEXT_DATA__');
  const j=JSON.parse(m[1]);
  const pp=(j.props&&j.props.pageProps)||{};
  const general=pp.general||{};
  const players=Object.values((pp.content&&pp.content.playerStats)||{})
    .filter(p=>p&&p.name)
    .map(p=>{
      const flat=flatStats(p);
      const acc=flat['Accurate crosses']||flat.accurate_crosses||null;
      return {fotmobId:p.id!=null?String(p.id):null,name:p.name,
        teamId:p.teamId!=null?String(p.teamId):null,
        teamName:p.teamName||'',
        crosses:acc&&Number.isFinite(+acc.value)?+acc.value:null,
        totalCrosses:acc&&Number.isFinite(+acc.total)?+acc.total:null};
    });
  return {leagueName:general.leagueName||null,
    homeTeam:general.homeTeam?general.homeTeam.name:null,
    awayTeam:general.awayTeam?general.awayTeam.name:null,
    finished:!!general.finished,started:!!general.started,players};
}
async function crossesForMatchId(matchId){
  const hit=cache.get(String(matchId));
  if(hit&&Date.now()-hit.at<CACHE_MS)return hit.data;
  const html=await fetchText('https://www.fotmob.com/match/'+
    encodeURIComponent(matchId));
  const data={ok:true,source:'fotmob-match-page',matchId:String(matchId),
    ...parseMatchPage(html),updatedAt:Date.now()};
  cache.set(String(matchId),{at:Date.now(),data});
  return data;
}
async function crossesForFixture(fixture){
  const matchId=await resolveMatchId(fixture);
  if(!matchId)return {ok:true,source:'fotmob-match-page',matchId:null,
    players:[],updatedAt:Date.now()};
  return crossesForMatchId(matchId);
}
/* Match one app player (Latin name + team name) to a crosses row.
   Exact normalized name within the same team only; no fuzzy guess
   across teams. Returns null when unmatched. */
function playerCrosses(data,playerName,teamName){
  const target=norm(playerName);
  const rows=(data&&data.players)||[];
  const exact=rows.filter(p=>norm(p.name)===target);
  const row=exact.find(p=>teamMatch(p.teamName,teamName))||
    (exact.length===1?exact[0]:null);
  return row?row.crosses:null;
}
module.exports={LEAGUE_IDS,resolveMatchId,parseMatchPage,
  crossesForMatchId,crossesForFixture,playerCrosses,norm,teamMatch};
