'use strict';
/* Two-client integration test against the real server (temp DB). */
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mf-server-'));
process.env.DB_PATH=path.join(tmp,'test.db');
process.env.RESET_CODE_FILE=path.join(tmp,'reset-codes.jsonl');
/* Synthetic participant only: tests never claim a real seeded row. */
process.env.SEED_PEOPLE_JSON=JSON.stringify([['مشارك تجريبي',123],['مشارك تاني',100]]);
process.env.CLAIM_CODE_HASHES_JSON=JSON.stringify({'مشارك تجريبي':'13f71b912542d314788d76de1404b93df07f1eac1bec8fcc7aa240ab8be4c03f'});
delete process.env.SMTP_HOST;
const {server}=require('../server.js');
const avatar='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
let base;
async function call(method,p,body,token){
  const r=await fetch(base+p,{method,headers:{'Content-Type':'application/json',
    ...(token?{Authorization:'Bearer '+token}:{})},
    body:body!=null?JSON.stringify(body):undefined});
  const data=await r.json().catch(()=>({}));
  return {status:r.status,data};
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  base='http://127.0.0.1:'+server.address().port;
  console.log('server',base);

  let r=await call('GET','/health');assert.strictEqual(r.data.ok,true);

  // client A + B register with name + avatar
  const A=await call('POST','/auth/register',
    {name:'اسم مؤقت',email:'abdou@example.com',password:'secret123',avatar,claimCode:'MRF-TEST-CLAM-1234-ABCD'});
  assert.strictEqual(A.status,200,JSON.stringify(A.data));
  assert.strictEqual(A.data.user.name,'مشارك تجريبي');
  assert.strictEqual(A.data.user.claimedParticipant,'مشارك تجريبي');
  assert.strictEqual(A.data.user.basePts,123);
  assert.strictEqual(A.data.user.avatar,avatar);
  const B=await call('POST','/auth/register',
    {name:'محمد ار ام',email:'mohamed@example.com',password:'secret456',avatar});
  assert.strictEqual(B.status,200);
  const dup=await call('POST','/auth/register',
    {name:'x',email:'abdou@example.com',password:'secret123'});
  assert.strictEqual(dup.status,409);
  const badAvatar=await call('POST','/auth/register',
    {name:'x',email:'x@example.com',password:'secret123',avatar:'data:text/html;base64,AAAA'});
  assert.strictEqual(badAvatar.status,400);

  // claim code is single-use; a bad code leaves no half-created account
  const reused=await call('POST','/auth/register',
    {name:'حرامي',email:'thief@example.com',password:'secret123',claimCode:'MRF-TEST-CLAM-1234-ABCD'});
  assert.strictEqual(reused.status,409,JSON.stringify(reused.data));
  const thiefLogin=await call('POST','/auth/login',{email:'thief@example.com',password:'secret123'});
  assert.strictEqual(thiefLogin.status,401);
  const badClaim=await call('POST','/me/claim',{claimCode:'MRF-XXXX-XXXX-XXXX-XXXX'},B.data.token);
  assert.strictEqual(badClaim.status,400);
  const secondClaim=await call('POST','/me/claim',{claimCode:'MRF-TEST-CLAM-1234-ABCD'},A.data.token);
  assert.strictEqual(secondClaim.status,409);

  // wrong password rejected
  const wrong=await call('POST','/auth/login',{email:'abdou@example.com',password:'wrong123'});
  assert.strictEqual(wrong.status,401);

  // A saves squad + points; B sees A in league with photo/name/points
  const state={squad:['p1','p2'],xi:['p1'],captain:'p1',bank:3.5};
  r=await call('PUT','/me/state/cafcc',{state,updatedAt:Date.now()},A.data.token);
  assert.strictEqual(r.status,200);
  r=await call('GET','/me/state',null,A.data.token);
  assert.deepStrictEqual(r.data.states.cafcc.state,state);
  r=await call('POST','/me/points',{compId:'cafcc',total:25,gw:3,gwPoints:25},A.data.token);
  assert.strictEqual(r.status,200);
  r=await call('POST','/me/points',{compId:'cafcc',total:205,gw:3,gwPoints:20},B.data.token);
  assert.strictEqual(r.status,200);

  r=await call('GET','/leagues/cafcc',null,B.data.token);
  assert.strictEqual(r.status,200);
  const abdou=r.data.people.find(p=>p.name==='مشارك تجريبي');
  assert.ok(abdou,'A visible to B');
  assert.strictEqual(abdou.pts,148,'base 123 preserved + GW3 25');
  assert.strictEqual(abdou.avatar,avatar);
  assert.strictEqual(r.data.people.length,3,'2 synthetic seeds + unclaimed B; no name matching');
  assert.strictEqual(r.data.h2h.startRound,3);
  assert.strictEqual(r.data.h2h.rounds.length,1);
  const seen=new Set();
  for(const round of r.data.h2h.rounds)for(const f of round.fixtures){
    const key=[f.home,f.away].sort().join('|');
    assert.ok(!seen.has(key),'no repeat fixture '+key);seen.add(key);
  }
  assert.strictEqual(seen.size,1);

  // H2H scores sync
  const first=r.data.h2h.rounds[0].fixtures[0];
  r=await call('POST','/leagues/cafcc/h2h/scores',
    {round:3,scores:{[first.home]:60,[first.away]:40}},B.data.token);
  assert.strictEqual(r.status,200);
  const winner=r.data.h2h.table.find(x=>x.name===first.home);
  assert.strictEqual(winner.h2hPts,3);

  // forgot password: code via (debug) email capture, reset, login new pw
  r=await call('POST','/auth/forgot',{email:'abdou@example.com'});
  assert.strictEqual(r.status,200);
  const lines=fs.readFileSync(process.env.RESET_CODE_FILE,'utf8').trim().split('\n');
  const {code}=JSON.parse(lines[lines.length-1]);
  assert.match(code,/^\d{6}$/);
  const badCode=await call('POST','/auth/reset',
    {email:'abdou@example.com',code:'000000',password:'newsecret123'});
  assert.strictEqual(badCode.status,400);
  r=await call('POST','/auth/reset',
    {email:'abdou@example.com',code,password:'newsecret123'});
  assert.strictEqual(r.status,200,JSON.stringify(r.data));
  const oldPw=await call('POST','/auth/login',{email:'abdou@example.com',password:'secret123'});
  assert.strictEqual(oldPw.status,401);
  const newPw=await call('POST','/auth/login',{email:'abdou@example.com',password:'newsecret123'});
  assert.strictEqual(newPw.status,200);
  assert.strictEqual(newPw.data.user.name,'مشارك تجريبي');
  assert.strictEqual(newPw.data.user.basePts,123);

  // profile update + logout invalidates token
  r=await call('PUT','/me/profile',{name:'اسم عرض جديد'},newPw.data.token);
  assert.strictEqual(r.data.user.name,'اسم عرض جديد');
  assert.strictEqual(r.data.user.claimedParticipant,'مشارك تجريبي');
  r=await call('POST','/auth/logout',{},newPw.data.token);
  assert.strictEqual(r.status,200);
  r=await call('GET','/me/profile',null,newPw.data.token);
  assert.strictEqual(r.status,401);

  console.log('ALL SERVER TESTS PASSED');
  server.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
