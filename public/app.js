'use strict';
const MF_UI_VERSION=55; /* heal+leagues retry 2027-01-02 */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L={
 ar:{choose:'اختار القسم',chooseSub:'كل قسم منفصل بلاعيبته وفريقه فقط',points:'نقاطي',team:'فريقي',transfers:'ترانسفير',challenges:'التحديات',leagues:'الدوريات',fixtures:'الماتشات',table:'الترتيب',settings:'الإعدادات',change:'تغيير القسم',bank:'في البنك',free:'تبديلات مجانية',cost:'التكلفة',gw:'الجولة',total:'مجموع النقاط',bench:'الدكة',captain:'كابتن',vice:'نائب الكابتن',sell:'بيع',profile:'بروفايل اللاعب',buy:'شراء',restore:'استرجاع اللاعب',confirm:'تأكيد التبديلات',reset:'إلغاء التغييرات',auto:'اختيار تلقائي',search:'ابحث بالاسم أو الفريق',allTeams:'كل الفرق',maxPrice:'أقصى سعر',sortPoints:'الأعلى نقاطًا',sortPrice:'السعر',language:'اللغة',theme:'المظهر',sunny:'مشمس',dark:'مظلم',refresh:'تحديث البيانات',resetData:'تصفير بيانات القسم',createLeague:'إنشاء دوري',createH2H:'إنشاء دوري واحد ضد واحد',joinLeague:'الانضمام إلى دوري',leagueName:'اسم الدوري',yourName:'اسمك',code:'كود الدوري',create:'إنشاء',join:'انضمام',addMember:'إضافة صديق (نقاط يدوية)',memberName:'اسم الصديق',memberPts:'نقاطه',add:'إضافة',challenge:'تحدي الأسبوع',pick6:'اختار 6 لاعبين — ميزانية مفتوحة',chalLeague:'دوري التحدي',chalAuto:'التحدي بيتحط من عندنا وبيتغير كل أسبوع',chalDone:'فريق التحدي اكتمل ✅',chalRemove:'دوس على أي لاعب عشان تشيله',chalNext:'التحدي الجاي',chalStarts:'يبدأ',chalSchedule:'لستة التحديات لآخر الموسم',chalEnded:'تحديات الموسم خلصت',save:'حفظ',swap:'تبديل مع الدكة',makeCap:'تعيين كابتن',makeVice:'تعيين نائب كابتن',close:'إغلاق',buyPrice:'سعر الشراء',curPrice:'السعر الحالي',sellPrice:'سعر البيع',pointsLbl:'النقاط',goals:'أهداف',assists:'صناعة',apps:'مشاركات',last5:'آخر 5 جولات',upcoming:'الماتشات القادمة',live:'مباشر',noLive:'لا توجد مباريات مباشرة الآن',estimated:'النقاط والأسعار في هذا القسم تقديرية من إحصائيات ESPN، لأن البطولة ليس لها فانتازي رسمي بنفس نظام الإنجليزي.',localLeagues:'حسابك وتشكيلتك ونقطك بتتزامن مع كل اللي في الدوري على طول.',updated:'آخر تحديث',refreshing:'جارٍ التحديث…',refreshOk:'تم تحديث البيانات',refreshFail:'تعذر التحديث، نعرض النسخة المحفوظة',pos:['','حارس','مدافع','وسط','مهاجم'],freeHit:'فري هيت',wildcard:'وايلد كارد',triple:'تريبل كابتن',benchBoost:'بينش بوست',used:'استُخدمت',active:'مفعّلة',played:'لعب',won:'فاز',drawn:'تعادل',lost:'خسر',gf:'له',ga:'عليه',gd:'الفرق',pts:'نقطة'},
 en:{choose:'Choose a competition',chooseSub:'Each section is separate with only its players and team',points:'My Points',team:'My Team',transfers:'Transfers',challenges:'Challenges',leagues:'Leagues',fixtures:'Fixtures',table:'Table',settings:'Settings',change:'Change section',bank:'Bank',free:'Free transfers',cost:'Cost',gw:'Gameweek',total:'Total points',bench:'Bench',captain:'Captain',vice:'Vice-captain',sell:'Sell',profile:'Player profile',buy:'Buy',restore:'Restore player',confirm:'Confirm transfers',reset:'Reset changes',auto:'Auto pick',search:'Search name or team',allTeams:'All teams',maxPrice:'Max price',sortPoints:'Most points',sortPrice:'Price',language:'Language',theme:'Appearance',sunny:'Sunny',dark:'Dark',refresh:'Refresh data',resetData:'Reset section data',createLeague:'Create league',createH2H:'Create head-to-head league',joinLeague:'Join a league',leagueName:'League name',yourName:'Your name',code:'League code',create:'Create',join:'Join',addMember:'Add friend (manual points)',memberName:'Friend name',memberPts:'Their points',add:'Add',challenge:'Weekly challenge',pick6:'Pick 6 players — unlimited budget',chalLeague:'Challenge league',chalAuto:'We set the challenge and it changes every week',chalDone:'Challenge team complete ✅',chalRemove:'Tap a player to remove him',chalNext:'Next challenge',chalStarts:'starts',chalSchedule:'Challenges until the end of the season',chalEnded:'Season challenges are over',save:'Save',swap:'Swap with bench',makeCap:'Make captain',makeVice:'Make vice-captain',close:'Close',buyPrice:'Purchase price',curPrice:'Current price',sellPrice:'Selling price',pointsLbl:'Points',goals:'Goals',assists:'Assists',apps:'Appearances',last5:'Last 5 gameweeks',upcoming:'Upcoming fixtures',live:'LIVE',noLive:'No live matches now',estimated:'Points and prices in this section are estimated from ESPN stats, as this competition has no official fantasy game like the Premier League.',localLeagues:'Your account, squad and points sync live with everyone in the league.',updated:'Last updated',refreshing:'Refreshing…',refreshOk:'Data updated',refreshFail:'Refresh failed, showing saved data',pos:['','Goalkeeper','Defender','Midfielder','Forward'],freeHit:'Free Hit',wildcard:'Wildcard',triple:'Triple Captain',benchBoost:'Bench Boost',used:'Used',active:'Active',played:'P',won:'W',drawn:'D',lost:'L',gf:'GF',ga:'GA',gd:'GD',pts:'Pts'},
 de:{choose:'Wettbewerb wählen',chooseSub:'Jeder Bereich ist getrennt',points:'Meine Punkte',team:'Mein Team',transfers:'Transfers',challenges:'Challenges',leagues:'Ligen',fixtures:'Spiele',table:'Tabelle',settings:'Einstellungen',change:'Bereich wechseln',bank:'Bank',free:'Freie Transfers',cost:'Kosten',gw:'Spieltag',total:'Gesamtpunkte',bench:'Bank',captain:'Kapitän',vice:'Vizekapitän',sell:'Verkaufen',profile:'Spielerprofil',buy:'Kaufen',restore:'Spieler zurückholen',confirm:'Transfers bestätigen',reset:'Änderungen zurücksetzen',auto:'Automatisch wählen',search:'Name oder Team suchen',allTeams:'Alle Teams',maxPrice:'Max. Preis',sortPoints:'Meiste Punkte',sortPrice:'Preis',language:'Sprache',theme:'Darstellung',sunny:'Hell',dark:'Dunkel',refresh:'Daten aktualisieren',resetData:'Bereich zurücksetzen',createLeague:'Liga erstellen',createH2H:'Head-to-Head-Liga erstellen',joinLeague:'Liga beitreten',leagueName:'Liganame',yourName:'Dein Name',code:'Ligacode',create:'Erstellen',join:'Beitreten',addMember:'Freund hinzufügen',memberName:'Name',memberPts:'Punkte',add:'Hinzufügen',challenge:'Wochen-Challenge',pick6:'6 Spieler wählen — unbegrenztes Budget',chalLeague:'Challenge-Liga',chalAuto:'Wir setzen die Challenge, sie wechselt jede Woche',chalDone:'Challenge-Team komplett ✅',chalRemove:'Spieler antippen zum Entfernen',chalNext:'Nächste Challenge',chalStarts:'beginnt',chalSchedule:'Challenges bis Saisonende',chalEnded:'Saison-Challenges vorbei',save:'Speichern',swap:'Mit Bank tauschen',makeCap:'Kapitän machen',makeVice:'Vizekapitän machen',close:'Schließen',buyPrice:'Kaufpreis',curPrice:'Aktueller Preis',sellPrice:'Verkaufspreis',pointsLbl:'Punkte',goals:'Tore',assists:'Vorlagen',apps:'Einsätze',last5:'Letzte 5 Spieltage',upcoming:'Kommende Spiele',live:'LIVE',noLive:'Keine Live-Spiele',estimated:'Punkte und Preise sind aus ESPN-Statistiken geschätzt.',localLeagues:'Konto, Team und Punkte werden live mit allen in der Liga synchronisiert.',updated:'Aktualisiert',refreshing:'Aktualisieren…',refreshOk:'Daten aktualisiert',refreshFail:'Aktualisierung fehlgeschlagen',pos:['','Torwart','Abwehr','Mittelfeld','Sturm'],freeHit:'Free Hit',wildcard:'Wildcard',triple:'Triple Captain',benchBoost:'Bench Boost',used:'Benutzt',active:'Aktiv',played:'Sp',won:'S',drawn:'U',lost:'N',gf:'Tore',ga:'Gegentore',gd:'Diff',pts:'Pkt'},
 es:{choose:'Elige competición',chooseSub:'Cada sección es independiente',points:'Mis puntos',team:'Mi equipo',transfers:'Fichajes',challenges:'Desafíos',leagues:'Ligas',fixtures:'Partidos',table:'Clasificación',settings:'Ajustes',change:'Cambiar sección',bank:'Banco',free:'Fichajes gratis',cost:'Coste',gw:'Jornada',total:'Puntos totales',bench:'Banquillo',captain:'Capitán',vice:'Vicecapitán',sell:'Vender',profile:'Perfil',buy:'Comprar',restore:'Recuperar jugador',confirm:'Confirmar fichajes',reset:'Deshacer cambios',auto:'Elección automática',search:'Buscar nombre o equipo',allTeams:'Todos los equipos',maxPrice:'Precio máximo',sortPoints:'Más puntos',sortPrice:'Precio',language:'Idioma',theme:'Apariencia',sunny:'Claro',dark:'Oscuro',refresh:'Actualizar datos',resetData:'Restablecer sección',createLeague:'Crear liga',createH2H:'Crear liga uno contra uno',joinLeague:'Unirse a una liga',leagueName:'Nombre de la liga',yourName:'Tu nombre',code:'Código',create:'Crear',join:'Unirse',addMember:'Añadir amigo',memberName:'Nombre',memberPts:'Puntos',add:'Añadir',challenge:'Desafío semanal',pick6:'Elige 6 jugadores — presupuesto ilimitado',chalLeague:'Liga del desafío',chalAuto:'Ponemos el desafío y cambia cada semana',chalDone:'Equipo del desafío completo ✅',chalRemove:'Toca un jugador para quitarlo',chalNext:'Próximo desafío',chalStarts:'empieza',chalSchedule:'Desafíos hasta fin de temporada',chalEnded:'Desafíos de la temporada terminados',save:'Guardar',swap:'Cambiar con banquillo',makeCap:'Hacer capitán',makeVice:'Hacer vicecapitán',close:'Cerrar',buyPrice:'Precio de compra',curPrice:'Precio actual',sellPrice:'Precio de venta',pointsLbl:'Puntos',goals:'Goles',assists:'Asistencias',apps:'Partidos',last5:'Últimas 5 jornadas',upcoming:'Próximos partidos',live:'EN VIVO',noLive:'Sin partidos en vivo',estimated:'Puntos y precios estimados desde estadísticas de ESPN.',localLeagues:'Tu cuenta, equipo y puntos se sincronizan en vivo con toda la liga.',updated:'Actualizado',refreshing:'Actualizando…',refreshOk:'Datos actualizados',refreshFail:'No se pudo actualizar',pos:['','Portero','Defensa','Centrocampista','Delantero'],freeHit:'Free Hit',wildcard:'Wildcard',triple:'Triple capitán',benchBoost:'Bench Boost',used:'Usado',active:'Activo',played:'PJ',won:'G',drawn:'E',lost:'P',gf:'GF',ga:'GC',gd:'DG',pts:'Pts'},
 fr:{choose:'Choisissez une compétition',chooseSub:'Chaque section est séparée',points:'Mes points',team:'Mon équipe',transfers:'Transferts',challenges:'Défis',leagues:'Ligues',fixtures:'Matchs',table:'Classement',settings:'Réglages',change:'Changer de section',bank:'Banque',free:'Transferts gratuits',cost:'Coût',gw:'Journée',total:'Points totaux',bench:'Banc',captain:'Capitaine',vice:'Vice-capitaine',sell:'Vendre',profile:'Profil du joueur',buy:'Acheter',restore:'Restaurer le joueur',confirm:'Confirmer les transferts',reset:'Annuler les changements',auto:'Choix automatique',search:'Rechercher nom ou équipe',allTeams:'Toutes les équipes',maxPrice:'Prix max',sortPoints:'Plus de points',sortPrice:'Prix',language:'Langue',theme:'Apparence',sunny:'Clair',dark:'Sombre',refresh:'Actualiser les données',resetData:'Réinitialiser la section',createLeague:'Créer une ligue',createH2H:'Créer une ligue face-à-face',joinLeague:'Rejoindre une ligue',leagueName:'Nom de la ligue',yourName:'Votre nom',code:'Code de la ligue',create:'Créer',join:'Rejoindre',addMember:'Ajouter un ami',memberName:'Nom',memberPts:'Points',add:'Ajouter',challenge:'Défi hebdomadaire',pick6:'Choisissez 6 joueurs — budget illimité',chalLeague:'Ligue du défi',chalAuto:'Nous fixons le défi, il change chaque semaine',chalDone:'Équipe du défi complète ✅',chalRemove:'Touchez un joueur pour le retirer',chalNext:'Prochain défi',chalStarts:'commence',chalSchedule:'Défis jusqu’à la fin de la saison',chalEnded:'Défis de la saison terminés',save:'Enregistrer',swap:'Échanger avec le banc',makeCap:'Nommer capitaine',makeVice:'Nommer vice-capitaine',close:'Fermer',buyPrice:'Prix d’achat',curPrice:'Prix actuel',sellPrice:'Prix de vente',pointsLbl:'Points',goals:'Buts',assists:'Passes décisives',apps:'Matchs',last5:'5 dernières journées',upcoming:'Prochains matchs',live:'EN DIRECT',noLive:'Aucun match en direct',estimated:'Points et prix estimés à partir des statistiques ESPN.',localLeagues:'Votre compte, équipe et points se synchronisent en direct avec toute la ligue.',updated:'Mis à jour',refreshing:'Actualisation…',refreshOk:'Données actualisées',refreshFail:'Échec de l’actualisation',pos:['','Gardien','Défenseur','Milieu','Attaquant'],freeHit:'Free Hit',wildcard:'Wildcard',triple:'Triple capitaine',benchBoost:'Bench Boost',used:'Utilisé',active:'Actif',played:'J',won:'G',drawn:'N',lost:'P',gf:'BP',ga:'BC',gd:'Diff',pts:'Pts'}
};
let DATA=window.DATA;
let settings={lang:'ar',theme:'dark'};
let compId='';
let tab='points';
const t=()=>L[settings.lang]||L.ar;
const comp=()=>DATA.competitions.find(c=>c.id===compId);
const teamOf=(c,id)=>c.teams.find(x=>x.id===id)||{name:'?',short:'?',logo:''};
const playerOf=(c,id)=>c.players.find(p=>p.id===id);
function saveSettings(){if(currentUser)localStorage.setItem(userPrefix()+'mf-settings',JSON.stringify(settings));document.documentElement.lang=settings.lang;document.documentElement.dir=settings.lang==='ar'?'rtl':'ltr';document.body.classList.toggle('light',settings.theme==='sunny');}
function stateKey(cid){return userPrefix()+'mf-state-'+(cid||compId);}
function loadState(cid){try{return JSON.parse(localStorage.getItem(stateKey(cid)));}catch(e){return null;}}
function saveState(s,cid){localStorage.setItem(stateKey(cid),JSON.stringify(s));queueStateSync(cid||compId,s);}
function sellPrice(buy,cur){if(compId==='cafcc')return round1(cur);if(cur<=buy)return round1(cur);return round1(buy+Math.floor((cur-buy)*10/2)/10);}
function round1(x){return Math.round(x*10)/10;}
function fmt(x){return compId==='cafcc'?Number(x).toFixed(1)+' نقطة':'£'+Number(x).toFixed(1)+'m';}
function toast(msg){const d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.remove(),2600);}

/* ---------- 2.0: local email/password accounts ----------
   Local-only accounts on this device (no account server yet):
   no email confirmation, no password recovery, no cross-device sync.
   Passwords are never stored in plain text: salted, iterated SHA-256.
   Each account's data (settings, chosen section, squads/leagues/chips
   per section) lives under its own localStorage namespace. The first
   account created on a device claims the pre-2.0 data by copying it
   into its namespace; the legacy keys are left untouched as a backup
   and are never handed to a second account. */
const ACCOUNTS_KEY='mf-accounts-v1', SESSION_KEY='mf-session-v1', LEGACY_CLAIMED_KEY='mf-legacy-claimed-v1';
let currentUser=null, authMode='login', authError='', authBusy=false;
let currentProfile={name:'',avatar:'',claimedParticipant:'',basePts:null}, pendingAvatar='', authNotice='';
function saveProfileLocal(){try{localStorage.setItem('mf-profile-v1',JSON.stringify({email:currentUser,...currentProfile}));}catch(e){}}
function renameMohamedRmName(n){return n==='محمد ار ام'?'محمد Rm':n;}
function loadProfileLocal(){try{const p=JSON.parse(localStorage.getItem('mf-profile-v1'));
  if(p&&p.email===currentUser)currentProfile={name:renameMohamedRmName(p.name||''),avatar:p.avatar||'',claimedParticipant:renameMohamedRmName(p.claimedParticipant||''),basePts:p.basePts??null};}catch(e){}}
function avatarHtml(name,avatar,cls){return avatar?`<img class="avatar ${cls||''}" src="${avatar}" alt="">`:`<span class="avatar avatarInit ${cls||''}">${esc((name||'?').trim().charAt(0)||'?')}</span>`;}
function loadAccounts(){try{return JSON.parse(localStorage.getItem(ACCOUNTS_KEY))||{};}catch(e){return {};}}
function saveAccounts(a){localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(a));}
function userPrefix(email){return 'mf-u:'+encodeURIComponent(email||currentUser||'')+':';}
function randHex(n){
  const b=new Uint8Array(n);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(b);
  else for(let i=0;i<n;i++)b[i]=Math.floor(Math.random()*256);
  return [...b].map(x=>x.toString(16).padStart(2,'0')).join('');
}
/* Compact SHA-256 (pure JS; crypto.subtle is not guaranteed on file:// WebViews) */
function sha256Hex(ascii){
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const rr=(v,a)=>(v>>>a)|(v<<(32-a));
  let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bytes=[];const utf=unescape(encodeURIComponent(ascii));
  for(let i=0;i<utf.length;i++)bytes.push(utf.charCodeAt(i));
  const bitLen=bytes.length*8;
  bytes.push(0x80);
  while(bytes.length%64!==56)bytes.push(0);
  for(let i=7;i>=0;i--)bytes.push(Math.floor(bitLen/Math.pow(2,i*8))%256);
  const w=new Array(64);
  for(let b=0;b<bytes.length;b+=64){
    for(let i=0;i<16;i++)w[i]=(bytes[b+i*4]<<24)|(bytes[b+i*4+1]<<16)|(bytes[b+i*4+2]<<8)|bytes[b+i*4+3];
    for(let i=16;i<64;i++){
      const s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3);
      const s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10);
      w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
    }
    let[a,bb,c,d,e,f,g,h]=H;
    for(let i=0;i<64;i++){
      const S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e&f)^(~e&g);
      const t1=(h+S1+ch+K[i]+w[i])|0;
      const S0=rr(a,2)^rr(a,13)^rr(a,22),maj=(a&bb)^(a&c)^(bb&c);
      const t2=(S0+maj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=c;c=bb;bb=a;a=(t1+t2)|0;
    }
    H=[(H[0]+a)|0,(H[1]+bb)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
  }
  return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
const PW_ITERATIONS=20000;
function hashPassword(password,salt,iterations){
  let h=sha256Hex(salt+':'+password);
  for(let i=1;i<iterations;i++)h=sha256Hex(h+':'+salt);
  return h;
}
function validEmail(email){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);}
function passwordProblem(pw){
  if(pw.length<8)return 'الباسورد لازم 8 حروف على الأقل';
  if(!/[A-Za-z\u0600-\u06FF]/.test(pw)||!/[0-9]/.test(pw))return 'الباسورد لازم فيه حروف وأرقام';
  return '';
}
function claimLegacyData(email){
  if(localStorage.getItem(LEGACY_CLAIMED_KEY))return;
  const pre=userPrefix(email);
  const legacy=['mf-settings','mf-comp'];
  DATA.competitions.forEach(c=>legacy.push('mf-state-'+c.id));
  let copied=0;
  legacy.forEach(k=>{
    const v=localStorage.getItem(k);
    if(v!=null&&localStorage.getItem(pre+k)==null){localStorage.setItem(pre+k,v);copied++;}
  });
  localStorage.setItem(LEGACY_CLAIMED_KEY,email);
  return copied;
}
function loadUserPrefs(){
  const pre=userPrefix();
  try{settings=JSON.parse(localStorage.getItem(pre+'mf-settings'))||{lang:'ar',theme:'dark'};}
  catch(e){settings={lang:'ar',theme:'dark'};}
  compId=localStorage.getItem(pre+'mf-comp')||'';
  tab='points';
}
function startSession(email){
  currentUser=email;loadProfileLocal();
  localStorage.setItem(SESSION_KEY,JSON.stringify({email,token:randHex(16),at:Date.now()}));
  loadUserPrefs();
}
function initAuth(){
  try{
    const qp=new URLSearchParams(location.search);
    if(qp.get('google_error')){authError='تسجيل الدخول بجوجل ما كملش، حاول تاني أو ادخل بالإيميل والباسورد';
      history.replaceState(null,'',location.pathname);}
    const gt=qp.get('google_token');
    if(gt){
      history.replaceState(null,'',location.pathname);
      localStorage.setItem(SESSION_KEY,JSON.stringify({email:'',token:gt,server:true,apiBase:apiBase(),at:Date.now()}));
      apiFetch('/me/profile').then(d=>{
        const u=(d&&d.user)||{};
        currentUser=u.email||'';
        currentProfile={name:u.name||'',avatar:u.avatar||'',claimedParticipant:u.claimedParticipant||'',basePts:u.basePts!=null?u.basePts:null};
        saveProfileLocal();
        localStorage.setItem(SESSION_KEY,JSON.stringify({email:currentUser,token:gt,server:true,apiBase:apiBase(),at:Date.now()}));
        claimLegacyData(currentUser);loadUserPrefs();pullSync();render();
        toast('دخلت بجوجل 👑 أهلًا بيك في Mr. Fantasy');
      }).catch(()=>{localStorage.removeItem(SESSION_KEY);currentUser=null;
        authError='تسجيل الدخول بجوجل ما كملش، حاول تاني';render();});
      currentUser=null;return;
    }
  }catch(e){}
  try{
    const s=JSON.parse(localStorage.getItem(SESSION_KEY));
    if(s&&s.email&&s.server&&s.token&&apiBase()){currentUser=s.email;loadProfileLocal();loadUserPrefs();return;}
  }catch(e){}
  currentUser=null;
}
window.setAuthMode=function(m){authMode=m;authError='';render();};
window.togglePw=function(id,btn){
  const el=document.getElementById(id);if(!el)return;
  el.type=el.type==='password'?'text':'password';
  if(btn)btn.textContent=el.type==='password'?'👁️':'🙈';
};
window.pickAvatar=function(input){
  const file=input.files&&input.files[0];if(!file)return;
  if(file.type&&!/^image\//.test(file.type)){toast('اختار صورة من جهازك');input.value='';return;}
  const reader=new FileReader();
  reader.onload=()=>{
    const img=new Image();
    img.onload=()=>{
      const size=256,canvas=document.createElement('canvas');
      canvas.width=size;canvas.height=size;
      const ctx=canvas.getContext('2d');
      const scale=Math.max(size/img.width,size/img.height);
      const w=img.width*scale,h=img.height*scale;
      ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);
      pendingAvatar=canvas.toDataURL('image/jpeg',0.85);
      const prev=document.getElementById('avatarPreview');
      if(prev)prev.innerHTML=`<img class="avatar big" src="${pendingAvatar}" alt="">`;
      input.value='';
      toast('اتحطت صورتك 📸 دوس حفظ الاسم والصورة');
    };
    img.onerror=()=>{toast('الصورة دي ما اتفتحتش، جرب صورة تانية');input.value='';};
    img.src=reader.result;
  };
  reader.onerror=()=>{toast('الصورة دي ما اتفتحتش، جرب صورة تانية');input.value='';};
  reader.readAsDataURL(file);
};
function showRecoveryCode(code,msg){
  if(!code)return;
  openSheet(`<h3>🔑 كود الاستعادة الشخصي</h3>
  <p class="note">${esc(msg||'احفظ الكود ده عندك في مكان آمن. بيه ترجع حسابك لو نسيت الباسورد، ومش هيظهر تاني.')}</p>
  <input id="recoveryCodeOut" dir="ltr" readonly value="${esc(code)}" style="width:100%;text-align:center;font-weight:900;letter-spacing:1px" onclick="this.select()">
  <div class="flex mt"><button class="btn gold" onclick="copyRecoveryCode()">انسخ الكود</button></div>`);
}
window.copyRecoveryCode=function(){
  const el=document.getElementById('recoveryCodeOut');if(!el)return;
  el.select();el.setSelectionRange&&el.setSelectionRange(0,el.value.length);
  const done=()=>toast('اتنسخ كود الاستعادة 🔑 احفظه عندك');
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(el.value).then(done).catch(()=>{try{document.execCommand('copy');done();}catch(e){toast('دوس مطولًا على الكود وانسخه');}});
  else{try{document.execCommand('copy');done();}catch(e){toast('دوس مطولًا على الكود وانسخه');}}
};
window.generateRecoveryCode=async function(){
  const pw=(($('#recoveryPw')||{}).value||'');
  if(!pw){toast('اكتب باسوردك الحالي عشان تعمل كود استعادة جديد');return;}
  try{
    const d=await apiFetch('/me/recovery-code',{method:'POST',body:{password:pw}});
    render();showRecoveryCode(d&&d.recoveryCode,'ده كود الاستعادة الجديد بتاعك، والقديم ما بقاش شغال. احفظه عندك في مكان آمن.');
  }catch(e){toast('مش قادر أعمل كود استعادة: '+((e&&e.message)||e));}
};
window.resetWithRecovery=function(){
  if(authBusy)return;
  const email=($('#authEmail').value||'').trim().toLowerCase();
  const code=(($('#authRecoveryReset')||{}).value||'').trim();
  const pw=($('#authPwRecovery')||{}).value||'';
  const fail=m=>{authError=m;render();const e1=$('#authEmail');if(e1)e1.value=email;};
  if(!validEmail(email))return fail('اكتب إيميل حسابك صحيح');
  if(!code)return fail('اكتب كود الاستعادة بتاعك');
  const prob=passwordProblem(pw);if(prob)return fail(prob);
  authBusy=true;authError='';render();{const e1=$('#authEmail');if(e1)e1.value=email;}
  apiFetch('/auth/reset-recovery',{method:'POST',body:{email,code,password:pw}})
    .then(data=>{authBusy=false;authError='';authNotice='';
      currentUser=(data.user&&data.user.email)||email;
      currentProfile={name:(data.user&&data.user.name)||'',avatar:(data.user&&data.user.avatar)||'',claimedParticipant:(data.user&&data.user.claimedParticipant)||'',basePts:data.user&&data.user.basePts!=null?data.user.basePts:null};
      saveProfileLocal();
      localStorage.setItem(SESSION_KEY,JSON.stringify({email:currentUser,token:data.token,server:true,apiBase:apiBase(),at:Date.now()}));
      claimLegacyData(currentUser);loadUserPrefs();pullSync();render();
      toast('اتغير الباسورد ودخلت 👑');
      showRecoveryCode(data.recoveryCode,'ده كود الاستعادة الجديد بتاعك، والقديم ما بقاش شغال. احفظه عندك في مكان آمن، بيه ترجع حسابك لو نسيت الباسورد.');})
    .catch(e=>{authBusy=false;fail('مش قادر أكمل: '+((e&&e.message)||e));});
};
window.resetWithClaim=function(){
  if(authBusy)return;
  const email=($('#authEmail').value||'').trim().toLowerCase();
  const claimCode=(($('#authClaimReset')||{}).value||'').trim();
  const pw=($('#authPwClaim')||{}).value||'';
  const fail=m=>{authError=m;render();const e1=$('#authEmail');if(e1)e1.value=email;};
  if(!validEmail(email))return fail('اكتب إيميل حسابك صحيح');
  if(!claimCode)return fail('اكتب كود استلام صفك في الكونفدرالية');
  const prob=passwordProblem(pw);if(prob)return fail(prob);
  authBusy=true;authError='';render();{const e1=$('#authEmail');if(e1)e1.value=email;}
  apiFetch('/auth/reset-claim',{method:'POST',body:{email,claimCode,password:pw}})
    .then(data=>{authBusy=false;authError='';authNotice='';
      currentUser=(data.user&&data.user.email)||email;
      currentProfile={name:(data.user&&data.user.name)||'',avatar:(data.user&&data.user.avatar)||'',claimedParticipant:(data.user&&data.user.claimedParticipant)||'',basePts:data.user&&data.user.basePts!=null?data.user.basePts:null};
      saveProfileLocal();
      localStorage.setItem(SESSION_KEY,JSON.stringify({email:currentUser,token:data.token,server:true,apiBase:apiBase(),at:Date.now()}));
      claimLegacyData(currentUser);loadUserPrefs();pullSync();render();
      toast('اتغير الباسورد ودخلت 👑');})
    .catch(e=>{authBusy=false;fail('مش قادر أكمل: '+((e&&e.message)||e));});
};
window.submitAuth=function(ev){
  if(ev)ev.preventDefault();
  if(authBusy)return false;
  const email=($('#authEmail').value||'').trim().toLowerCase();
  const pw=$('#authPw').value||'';
  const fail=m=>{authError=m;render();
    const e1=$('#authEmail'),e2=$('#authPw');
    if(e1)e1.value=email;if(e2)e2.value=pw;return false;};
  if(!validEmail(email))return fail('اكتب إيميل صحيح زي name@example.com');
  if(authMode==='forgot'||authMode==='reset'){
    
    authBusy=true;authError='';render();
    const done=(fn)=>{authBusy=false;fn();render();
      const e1=$('#authEmail');if(e1)e1.value=email;};
    if(authMode==='forgot'){
      apiFetch('/auth/forgot',{method:'POST',body:{email}})
        .then(()=>done(()=>{authMode='reset';
          authNotice='لو الإيميل مسجل، هيوصلك كود من 6 أرقام على الجيميل. اكتبه هنا وحط باسورد جديد';}))
        .catch(e=>done(()=>{authError='مش قادر أبعت الكود: '+((e&&e.message)||e);}));
    }else{
      const code=(($('#authCode')||{}).value||'').trim();
      const prob=passwordProblem(pw);
      if(!/^\d{6}$/.test(code)){authBusy=false;return fail('اكتب الكود اللي وصلك على الجيميل (6 أرقام)');}
      if(prob){authBusy=false;return fail(prob);}
      apiFetch('/auth/reset',{method:'POST',body:{email,code,password:pw}})
        .then(data=>{authBusy=false;authError='';authNotice='';
          currentUser=(data.user&&data.user.email)||email;
          currentProfile={name:(data.user&&data.user.name)||'',avatar:(data.user&&data.user.avatar)||'',claimedParticipant:(data.user&&data.user.claimedParticipant)||'',basePts:data.user&&data.user.basePts!=null?data.user.basePts:null};
          saveProfileLocal();
          localStorage.setItem(SESSION_KEY,JSON.stringify({email:currentUser,token:data.token,server:true,apiBase:apiBase(),at:Date.now()}));
          claimLegacyData(currentUser);loadUserPrefs();pullSync();render();
          toast('اتغير الباسورد ودخلت 👑');})
        .catch(e=>done(()=>{authError='مش قادر أكمل: '+((e&&e.message)||e);}));
    }
    return false;
  }
  const regName=authMode==='register'?((($('#authName')||{}).value||'').trim()):'';
  const claimCode=authMode==='register'?((($('#authClaimCode')||{}).value||'').trim()):'';
  if(authMode==='register'&&!regName)return fail('اكتب اسمك، هيظهر مع صورتك في الدوريات');
  if(apiBase()){
    if(authMode==='register'){
      const pw2=($('#authPw2')||{}).value||'';
      const prob=passwordProblem(pw);if(prob)return fail(prob);
      if(pw!==pw2)return fail('الباسورد وتأكيده مش زي بعض');
    }else if(!pw)return fail('اكتب الباسورد');
    authBusy=true;render();{const e1=$('#authEmail');if(e1)e1.value=email;}
    serverAuth(email,pw,authMode==='register',regName,pendingAvatar,claimCode).then(data=>{
      authBusy=false;authError='';render();if(compId)refreshData(false);
      toast(currentProfile.claimedParticipant?('أهلًا بيك 👑 اتربط حسابك بصف '+currentProfile.claimedParticipant+' ونقطك '+currentProfile.basePts+' محفوظة، حط تشكيلتك بنفسك'):'أهلًا بيك 👑 حسابك مربوط بالسيرفر');
      if(data&&data.recoveryCode)showRecoveryCode(data.recoveryCode);
    }).catch(e=>{
      authBusy=false;
      authError='مش قادر أكمل مع السيرفر: '+((e&&e.message)||e);
      render();const e1=$('#authEmail');if(e1)e1.value=email;
    });
    return false;
  }
  const accounts=loadAccounts();
  if(authMode==='register'){
    const pw2=($('#authPw2')||{}).value||'';
    const prob=passwordProblem(pw);if(prob)return fail(prob);
    if(pw!==pw2)return fail('الباسورد وتأكيده مش زي بعض');
    if(accounts[email])return fail('الإيميل ده مسجل قبل كده، سجل دخول بدل إنشاء حساب');
    authBusy=true;render();{const e1=$('#authEmail');if(e1)e1.value=email;}
    setTimeout(()=>{
      const salt=randHex(16);
      const acc=loadAccounts();
      acc[email]={email,name:regName,avatar:pendingAvatar,salt,hash:hashPassword(pw,salt,PW_ITERATIONS),
        iterations:PW_ITERATIONS,algo:'sha256-iter',createdAt:new Date().toISOString()};
      currentProfile={name:regName,avatar:pendingAvatar};
      saveAccounts(acc);
      const copied=claimLegacyData(email);
      authBusy=false;authError='';
      startSession(email);render();if(compId)refreshData(false);
      toast(copied?'أهلًا بيك 👑 حسابك اتعمل وبياناتك اللي كانت على الجهاز اتربطت بيه':'أهلًا بيك في Mr. Fantasy 👑');
    },30);
  }else{
    const acc=accounts[email];
    if(!acc)return fail('مفيش حساب بالإيميل ده على الجهاز، اعمل حساب جديد الأول');
    if(!pw)return fail('اكتب الباسورد');
    authBusy=true;render();{const e1=$('#authEmail');if(e1)e1.value=email;}
    setTimeout(()=>{
      authBusy=false;
      if(hashPassword(pw,acc.salt,acc.iterations||PW_ITERATIONS)!==acc.hash){
        authError='الإيميل أو الباسورد غلط';render();
        const e1=$('#authEmail');if(e1)e1.value=email;
        return;
      }
      authError='';
      currentProfile={name:acc.name||'',avatar:acc.avatar||''};saveProfileLocal();
      startSession(email);render();if(compId)refreshData(false);
      toast('أهلًا بيك تاني 👑');
    },30);
  }
  return false;
};
window.logout=function(){
  if(typeof stopLeaguePolling==='function')stopLeaguePolling();
  if(apiBase()&&sessionData()&&sessionData().server)apiFetch('/auth/logout',{method:'POST'}).catch(()=>{});
  localStorage.removeItem(SESSION_KEY);
  currentUser=null;compId='';tab='points';authMode='login';authError='';
  if(typeof transferWork!=='undefined')transferWork=null;
  closeSheet();render();
  toast('تم تسجيل الخروج 👋');
};

/* ---------- shared-server API layer ----------
   Every installed copy links through ONE public server (accounts,
   squads, leagues, live points). The server address is fixed in
   code and is never shown in or changeable from the UI.
   Contract: hidden_files/SERVER-API.md
     POST /auth/register {email,password} -> {token,user:{email}}
     POST /auth/login    {email,password} -> {token,user:{email}}
     POST /auth/logout   (Bearer)
     GET  /health -> {ok:true}
     GET  /me/state -> {states:{compId:{state,updatedAt}}}
     PUT  /me/state/:compId {state,updatedAt}
     POST /me/points {compId,total,gw,at}
     GET  /leagues/:compId -> {people,h2h}   (server-computed)
     GET  /leagues/:compId/people/:key/squad -> {person,squad,reason}
       (tap any participant in any league / challenges: his lineup
        or challenge picks + points; squad is a whitelisted view)
   Auth is server-authoritative and every state change is queued
   and synced (offline queue included). */
const DEFAULT_API_BASE='https://mr-fantasy-server.vercel.app';
let syncTimer=null, syncing=false;
function apiBase(){return DEFAULT_API_BASE;}
function hasServerSession(){const s=sessionData();return !!(s&&s.server&&s.token);}
function sessionData(){try{return JSON.parse(localStorage.getItem(SESSION_KEY));}catch(e){return null;}}
async function apiFetch(path,opts={}){
  const base=apiBase();if(!base)throw new Error('no-server');
  const s=sessionData();
  const ctrl=(typeof AbortController!=='undefined')?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),12000):null;
  try{
    const r=await fetch(base+path,{
      method:opts.method||'GET',
      headers:{'Content-Type':'application/json',
        ...(s&&s.token?{'Authorization':'Bearer '+s.token}:{})},
      body:opts.body!=null?JSON.stringify(opts.body):undefined,
      signal:ctrl?ctrl.signal:undefined});
    let data=null;try{data=await r.json();}catch(e){}
    if(!r.ok)throw new Error((data&&data.error)||('HTTP '+r.status));
    return data;
  }finally{if(timer)clearTimeout(timer);}
}
function syncQueueKey(){return userPrefix()+'mf-sync-queue';}
function loadSyncQueue(){try{return JSON.parse(localStorage.getItem(syncQueueKey()))||[];}catch(e){return [];}}
function saveSyncQueue(q){localStorage.setItem(syncQueueKey(),JSON.stringify(q));}
function queueSync(item){
  if(!currentUser||!apiBase()||!hasServerSession())return;
  const q=loadSyncQueue().filter(x=>!(x.type===item.type&&x.compId===item.compId));
  q.push({...item,at:Date.now()});
  saveSyncQueue(q);
  clearTimeout(syncTimer);syncTimer=setTimeout(()=>flushSync(),700);
}
async function flushSync(){
  if(syncing||!currentUser||!apiBase()||!hasServerSession())return;
  syncing=true;
  try{
    let q=loadSyncQueue();
    while(q.length){
      const item=q[0];
      if(item.type==='state')
        await apiFetch('/me/state/'+encodeURIComponent(item.compId),
          {method:'PUT',body:{state:item.state,updatedAt:item.updatedAt}});
      else if(item.type==='points')
        await apiFetch('/me/points',{method:'POST',
          body:{compId:item.compId,total:item.total,gw:item.gw,gwPoints:item.gwPoints,at:item.at}});
      q=loadSyncQueue();q.shift();saveSyncQueue(q);
    }
  }catch(e){/* stays queued; retried on next change/login/online */}
  syncing=false;
}
async function pullSync(){
  if(!currentUser||!apiBase()||!hasServerSession())return;
  try{
    const data=await apiFetch('/me/state');
    const states=(data&&data.states)||{};
    const pre=userPrefix();
    let meta={};try{meta=JSON.parse(localStorage.getItem(pre+'mf-sync-meta'))||{};}catch(e){}
    Object.keys(states).forEach(cid=>{
      const remote=states[cid];
      if(remote&&remote.state&&(!meta[cid]||(remote.updatedAt||0)>meta[cid])){
        localStorage.setItem(pre+'mf-state-'+cid,JSON.stringify(remote.state));
        meta[cid]=remote.updatedAt||Date.now();
      }
    });
    localStorage.setItem(pre+'mf-sync-meta',JSON.stringify(meta));
  }catch(e){}
  flushSync();connectEvents();refreshServerLeague(true);
}
function queueStateSync(cid,state){
  if(!currentUser)return;
  const pre=userPrefix();const now=Date.now();
  let meta={};try{meta=JSON.parse(localStorage.getItem(pre+'mf-sync-meta'))||{};}catch(e){}
  meta[cid]=now;localStorage.setItem(pre+'mf-sync-meta',JSON.stringify(meta));
  queueSync({type:'state',compId:cid,state,updatedAt:now});
}
function queuePointsSync(){
  if(!currentUser||!compId||!comp())return;
  try{
    const c=comp(),s=pointsViewState(c,getState(c)),gwPts=totalPoints(c,s);
    let total=gwPts,gw=c.gw||null;
    if(compId==='cafcc'&&currentProfile.claimedParticipant&&currentProfile.basePts!=null){
      gw=c.gw||2;
      /* Base total already includes GW1+GW2. Entering the previous squad
         must not erase or double-count it; later rounds add on top. */
      total=gw>2?+currentProfile.basePts+gwPts:+currentProfile.basePts;
    }
    queueSync({type:'points',compId:compId,total,gw,gwPoints:gwPts});
  }catch(e){}
}
window.addEventListener&&window.addEventListener('online',()=>flushSync());
async function serverAuth(email,pw,reg,name,avatar,claimCode){
  const data=await apiFetch(reg?'/auth/register':'/auth/login',
    {method:'POST',body:reg?{name,email,password:pw,avatar:avatar||'',claimCode:claimCode||undefined}:{email,password:pw}});
  if(!data||!data.token)throw new Error('رد السيرفر مش مفهوم');
  currentUser=(data.user&&data.user.email)||email;
  currentProfile={name:(data.user&&data.user.name)||name||'',
    avatar:(data.user&&data.user.avatar)||avatar||'',
    claimedParticipant:(data.user&&data.user.claimedParticipant)||'',
    basePts:data.user&&data.user.basePts!=null?data.user.basePts:null};
  saveProfileLocal();
  localStorage.setItem(SESSION_KEY,JSON.stringify(
    {email:currentUser,token:data.token,server:true,apiBase:apiBase(),at:Date.now()}));
  claimLegacyData(currentUser);
  loadUserPrefs();
  await pullSync();
  return data;
}
/* ---------- H2H draft protection (2026-12-22) ----------
   Owner typing H2H scores must never be wiped by polling: every
   keystroke is saved to a local draft (separate from synced state,
   so pullSync/server data cannot overwrite it), the draft wins over
   server scores until saved, and background refreshes never
   re-render the leagues screen while a draft is unsaved or an
   H2H input is focused. Fast polling runs only while a match is
   actually live; otherwise refresh is slow and render-on-change. */
let h2hEditing=false, h2hRenderDeferred=false;
function h2hDraftKey(){return userPrefix()+'mf-h2h-draft';}
function loadH2hDraft(){try{return JSON.parse(localStorage.getItem(h2hDraftKey()))||{};}catch(e){return {};}}
function saveH2hDraft(d){try{localStorage.setItem(h2hDraftKey(),JSON.stringify(d));}catch(e){}}
function h2hDraftFor(round){const d=loadH2hDraft();return (d&&d[round])||null;}
function h2hDraftDirty(){
  const d=loadH2hDraft();
  return Object.values(d).some(r=>r&&Object.keys(r).length);
}
window.h2hDraftInput=function(el){
  const round=el.getAttribute('data-round'),name=el.getAttribute('data-name');
  if(!round||!name)return;
  const d=loadH2hDraft();d[round]=d[round]||{};
  d[round][name]=el.value; /* keep '' so clearing a score sticks */
  saveH2hDraft(d);
};
window.h2hDraftFocus=function(){h2hEditing=true;};
window.h2hDraftBlur=function(){
  setTimeout(()=>{
    const a=document.activeElement;
    if(a&&a.classList&&a.classList.contains('h2hscore'))return;
    h2hEditing=false;
    if(h2hRenderDeferred&&!h2hDraftDirty()){h2hRenderDeferred=false;render();}
  },50);
};
window.clearH2hDraft=function(round){
  const d=loadH2hDraft();delete d[round];saveH2hDraft(d);
  h2hRenderDeferred=false;render();
};
function h2hGuardActive(){
  return tab==='leagues'&&compId==='cafcc'&&(h2hEditing||h2hDraftDirty());
}
/* Background (polling) renders go through here: never rebuild the
   screen under the owner's fingers. Data still updates in memory;
   the deferred render flushes after save/clear/blur. */
function backgroundRender(){
  if(h2hGuardActive()){h2hRenderDeferred=true;return;}
  render();
}
function anyLiveMatch(){
  const now=Date.now();
  try{
    return DATA.competitions.some(c=>{
      if(c.liveMatches&&c.liveMatches.some(m=>m.state==='in'))return true;
      return (c.fixtures||[]).some(f=>f.state==='in'
        &&new Date(f.date).getTime()<=now
        &&now-new Date(f.date).getTime()<3*3600e3);
    });
  }catch(e){return false;}
}
/* Live league sync: server people/H2H via polling
   (Vercel serverless: no long-lived SSE connections).
   Fast (5s) only while a match is live; slow (60s) otherwise,
   and re-render only when the payload actually changed. */
let serverLeague=null, serverLeagueAt=0, leaguePollTimer=null;
const serverLeagues={}, serverLeaguesAt={};
async function refreshServerLeague(force,cid){
  cid=cid||'cafcc';
  if(!apiBase()||!currentUser||!hasServerSession())return;
  if(!force&&Date.now()-(serverLeaguesAt[cid]||0)<10000)return;
  serverLeaguesAt[cid]=Date.now();
  try{
    const data=await apiFetch('/leagues/'+encodeURIComponent(cid));
    const changed=JSON.stringify(serverLeagues[cid]||null)!==JSON.stringify(data);
    serverLeagues[cid]=data;
    if(cid==='cafcc'){serverLeague=data;serverLeagueAt=Date.now();}
    if(changed&&tab==='leagues')backgroundRender();
  }catch(e){}
}
function stopLeaguePolling(){
  if(leaguePollTimer&&typeof clearInterval!=='undefined')clearInterval(leaguePollTimer);
  leaguePollTimer=null;
}
function connectEvents(){
  stopLeaguePolling();
  if(!apiBase()||typeof setInterval==='undefined')return;
  const s=sessionData();if(!s||!s.token||!s.server)return;
  let tick=0;
  leaguePollTimer=setInterval(()=>{
    if(typeof document!=='undefined'&&document.hidden)return;
    if(!currentUser||!apiBase()){stopLeaguePolling();return;}
    tick++;
    const live=anyLiveMatch();
    /* No live match: one slow refresh a minute, no fast polling
       and (via change detection + draft guard) no screen rebuild
       while the owner is typing H2H scores. */
    if(!live&&tick%12!==0)return;
    refreshServerLeague(true,compId||'cafcc');
    if(compId&&compId!=='cafcc')refreshServerLeague(true,'cafcc');
    refreshCafccLive(false);
    if(compId)refreshLeagueScoring(compId,false);
    if(compId&&tab==='points')fetchMyRounds(compId,false);
    if(tab==='challenges'){refreshChallengeLeague(true);refreshChallengeStats(false);}
  },5000);
}
if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&currentUser&&apiBase())refreshServerLeague(true);
  });
}
window.saveProfile=async function(){
  const name=(($('#profileName')||{}).value||'').trim();
  if(!name){toast('اكتب اسمك');return;}
  currentProfile={...currentProfile,name,avatar:pendingAvatar||currentProfile.avatar||''};
  saveProfileLocal();
  const accounts=loadAccounts();
  if(accounts[currentUser]){accounts[currentUser].name=name;
    accounts[currentUser].avatar=currentProfile.avatar;saveAccounts(accounts);}
  if(apiBase()&&sessionData()&&sessionData().server){
    try{const d=await apiFetch('/me/profile',{method:'PUT',body:currentProfile});
      if(d&&d.user)currentProfile={...currentProfile,name:d.user.name||name,avatar:d.user.avatar||currentProfile.avatar,claimedParticipant:d.user.claimedParticipant||currentProfile.claimedParticipant||'',basePts:d.user.basePts!=null?d.user.basePts:currentProfile.basePts};
      saveProfileLocal();refreshServerLeague(true);
    }catch(e){toast('اتحفظ على الجهاز، والسيرفر مش بيرد دلوقتي');render();return;}
  }
  pendingAvatar='';render();toast('اتحفظ اسمك وصورتك 👑 هيظهروا في الدوريات');
};
window.claimParticipant=async function(){
  const el=document.getElementById('claimCodeInput');
  const claimCode=((el&&el.value)||'').trim();
  if(!claimCode){toast('اكتب كود الاستلام اللي صاحب الدوري بعتهولك');return;}
  try{
    const d=await apiFetch('/me/claim',{method:'POST',body:{claimCode}});
    if(d&&d.user)currentProfile={...currentProfile,name:d.user.name||currentProfile.name,
      avatar:d.user.avatar||currentProfile.avatar,
      claimedParticipant:d.user.claimedParticipant||'',basePts:d.user.basePts??null};
    saveProfileLocal();refreshServerLeague(true);render();
    toast('اتربط حسابك بصف '+currentProfile.claimedParticipant+' ونقطك '+currentProfile.basePts+' محفوظة 👑 حط تشكيلتك بنفسك');
  }catch(e){toast('مش قادر أربط الحساب: '+((e&&e.message)||e));}
};
function claimBoxHtml(){
  if(!hasServerSession())return '';
  if(currentProfile.claimedParticipant)
    return `<div class="accountBox" style="display:block">🏆 حسابك مربوط بصف <b>${esc(currentProfile.claimedParticipant)}</b> في دوري الكونفدرالية، ونقطك الحالية <b>${esc(currentProfile.basePts)}</b> محفوظة في الترتيب وواحد ضد واحد. حط تشكيلتك اللي كنت عاملها بنفسك من قسم الكونفدرالية، مفيش ملء تلقائي.</div>`;
  return `<div class="accountBox" style="display:block">
    <div>🏆 لو انت واحد من الـ18 مشاركًا في دوري الكونفدرالية، اكتب كود الاستلام الخاص بيك عشان حسابك يتربط بصفك ونقطك وترتيبك على طول. الكود بيشتغل مرة واحدة بس.</div>
    <div class="flex mt"><input id="claimCodeInput" dir="ltr" style="flex:1;min-width:180px" placeholder="MRF-XXXX-XXXX-XXXX-XXXX" autocomplete="off">
    <button class="btn gold small" onclick="claimParticipant()">ربط حسابي بصفّي</button></div></div>`;
}
let googleEnabled=null;
function fetchGoogleConfig(){
  if(googleEnabled!==null)return;
  googleEnabled=false;
  fetch(apiBase()+'/auth/google/config').then(r=>r.json())
    .then(d=>{if(d&&d.enabled){googleEnabled=true;if(!currentUser)render();}})
    .catch(()=>{});
}
function renderAuth(){
  fetchGoogleConfig();
  const reg=authMode==='register';
  const forgot=authMode==='forgot', reset=authMode==='reset';
  const hasAccounts=Object.keys(loadAccounts()).length>0;
  $('#app').innerHTML=headerHtml()+`<main class="picker authMain">
  <div class="pickerIn">${starsBgHtml()}
    <div class="hero"><img src="icon.jpg" alt="Mr. Fantasy"><h2>Mr. Fantasy</h2>
    <p>👑 دوري النجوم مستنيك — سجل دخولك عشان تدخل</p></div>
    <form class="panel glass authCard" onsubmit="return submitAuth(event)" autocomplete="on">
      <div class="authTabs">
        <button type="button" class="${reg?'':'on'}" onclick="setAuthMode('login')">تسجيل الدخول</button>
        <button type="button" class="${reg?'on':''}" onclick="setAuthMode('register')">حساب جديد</button>
      </div>
      ${authError?`<p class="authErr">⚠️ ${esc(authError)}</p>`:''}
      ${authNotice?`<p class="authNotice">📧 ${esc(authNotice)}</p>`:''}
      ${reg?`<div class="avatarPick">
        <span id="avatarPreview">${pendingAvatar?`<img class="avatar big" src="${pendingAvatar}" alt="">`:'<span class="avatar big avatarInit">📸</span>'}</span>
        <label class="btn ghost small avatarBtn">حط صورتك
          <input type="file" accept="image/*" hidden onchange="pickAvatar(this)"></label>
        <span class="note">صورتك هتظهر معاك في الدوريات</span></div>
      <label>الاسم</label>
      <input id="authName" type="text" autocomplete="name" placeholder="اسمك في الدوري" required>
      <label>كود استلام صفك في الكونفدرالية (لو انت من الـ18)</label>
      <input id="authClaimCode" type="text" autocomplete="off" placeholder="MRF-XXXX-XXXX-XXXX-XXXX" dir="ltr">
      <p class="note">لو صاحب الدوري بعتلك كود خاص، اكتبه هنا وحسابك هيتربط بصفك ونقطك وترتيبك على طول. سيبه فاضي لو انت مشارك جديد.</p>`:''}
      <label>الإيميل</label>
      <input id="authEmail" type="email" inputmode="email" autocomplete="email"
        placeholder="name@example.com" dir="ltr" required>
      ${reset?`<label>الكود اللي وصلك على الجيميل</label>
      <input id="authCode" type="text" inputmode="numeric" autocomplete="one-time-code"
        placeholder="123456" dir="ltr" maxlength="6" required>`:''}
      ${forgot?'':`<label>${reset?'الباسورد الجديد':'الباسورد'}</label>`}
      ${forgot?'<input id="authPw" type="hidden" value="">':`<div class="pwWrap"><input id="authPw" type="password"
        autocomplete="${reg?'new-password':'current-password'}"
        placeholder="${reg?'8 حروف على الأقل، حروف وأرقام':'••••••••'}" dir="ltr" required>
        <button type="button" class="pwEye" onclick="togglePw('authPw',this)" aria-label="إظهار الباسورد">👁️</button></div>`}
      ${reg?`<label>تأكيد الباسورد</label>
      <div class="pwWrap"><input id="authPw2" type="password" autocomplete="new-password"
        placeholder="اكتب الباسورد تاني" dir="ltr" required>
        <button type="button" class="pwEye" onclick="togglePw('authPw2',this)" aria-label="إظهار الباسورد">👁️</button></div>`:''}
      <button class="btn gold authGo" type="submit" ${authBusy?'disabled':''}>
        ${authBusy?'ثواني…':(forgot?'ابعت الكود على الجيميل 📧':reset?'غيّر الباسورد وادخل ⚽':reg?'إنشاء الحساب ودخول ⚽':'دخول ⚽')}</button>
      ${forgot?`<div class="accountBox" style="display:block">
        <div>👑 لو انت من الـ18 مشاركًا في الكونفدرالية، تقدر تعيّن باسورد جديد بكود استلام صفك من غير إيميل.</div>
        <label>كود استلام صفك في الكونفدرالية</label>
        <input id="authClaimReset" type="text" autocomplete="off" placeholder="MRF-XXXX-XXXX-XXXX-XXXX" dir="ltr">
        <label>الباسورد الجديد</label>
        <div class="pwWrap"><input id="authPwClaim" type="password" autocomplete="new-password"
          placeholder="8 حروف على الأقل، حروف وأرقام" dir="ltr">
          <button type="button" class="pwEye" onclick="togglePw('authPwClaim',this)" aria-label="إظهار الباسورد">👁️</button></div>
        <button type="button" class="btn gold authGo" ${authBusy?'disabled':''} onclick="resetWithClaim()">غيّر الباسورد بكود الاستلام ⚽</button>
        <div>🔑 أو بكود الاستعادة الشخصي اللي ظهر لك وقت إنشاء الحساب:</div>
        <label>كود الاستعادة</label>
        <input id="authRecoveryReset" type="text" autocomplete="off" placeholder="MRF-REC-XXXX-XXXX-XXXX-XXXX" dir="ltr">
        <label>الباسورد الجديد</label>
        <div class="pwWrap"><input id="authPwRecovery" type="password" autocomplete="new-password"
          placeholder="8 حروف على الأقل، حروف وأرقام" dir="ltr">
          <button type="button" class="pwEye" onclick="togglePw('authPwRecovery',this)" aria-label="إظهار الباسورد">👁️</button></div>
        <button type="button" class="btn gold authGo" ${authBusy?'disabled':''} onclick="resetWithRecovery()">غيّر الباسورد بكود الاستعادة ⚽</button>
        <div>لو ما معكش أي كود، كلم صاحب الدوري وهو يبعتلك كود دخول مؤقت على الخاص.</div>
      </div>`:''}
      ${googleEnabled&&!forgot&&!reset?`<button type="button" class="btn ghost authGo" onclick="location.href=apiBase()+'/auth/google/start'">🔐 الدخول بجوجل على طول</button>`:''}
      ${!forgot&&!reset?`<button type="button" class="forgotLink" onclick="setAuthMode('forgot')">نسيت الرقم السري؟</button>`
        :`<button type="button" class="forgotLink" onclick="setAuthMode('login')">رجوع لتسجيل الدخول</button>`}
      <p class="note authNote">${hasAccounts?'':'أول مرة هنا؟ اعمل حساب جديد بالإيميل والباسورد. '}
        🌐 حسابك مربوط ويسمع عند كل اللي مثبتين البرنامج.
        الباسورد مش بيتحفظ كنص صريح.</p>
    </form>
  </div></main>`;
}


/* ---------- CAF Confederation Cup: user's own league rules ----------
   The user runs his own Confederation Cup fantasy league and will supply
   the real prices/points. Data structure ready in the snapshot:
     competition.userData = {
       prices:   {playerId: price},        // replaces estimated prices
       points:   {playerId: totalPoints},  // replaces estimated points
       gwPoints: {playerId: roundPoints},  // per-round points if supplied
       people:   [{name, pts}]             // other people's points
     }
   Prices/points supplied by the user are applied in the snapshot
   (439 players incl. his additions, GW1+GW2 points, people + H2H);
   ESPN refresh
   never overwrites Confederation Cup prices/points. */
const isCafcc=c=>c&&c.id==='cafcc';
function applyUserData(c){
  if(!isCafcc(c)||!c.userData)return;
  const u=c.userData;
  c.players.forEach(p=>{
    if(u.prices&&u.prices[p.id]!=null)p.price=u.prices[p.id];
    if(u.points&&u.points[p.id]!=null){p.points=u.points[p.id];p.basePoints=u.points[p.id];}
    if(u.gwPoints&&u.gwPoints[p.id]!=null)p.userGwPoints=u.gwPoints[p.id];
  });
}
/* Scoring rules exactly as supplied by the user (2026-12-14).
   stats: {goals,assists,cleanSheet,minutes,yellow,secondYellow,red,
   penMiss,penSave,penConceded,ownGoal,saves,pass90,recoveries,
   duelsWon,shots,dribbles,ratingRank,goalsConceded,errorLeadingGoal} */
/* Per-line breakdown of a Confederation player's round points, exactly
   per the owner's rules: [{label, pts}] e.g. نقطتين لعب 90 دقيقة،
   5 نقاط هدف. cafccMatchPoints is the sum of these lines. */
function cafccPointsBreakdown(p,st={}){
  const pos=p.pos,lines=[];
  const add=(label,pts)=>{if(pts)lines.push({label,pts});};
  const mins=st.minutes||0;
  if(mins>=90)add('لعب 90 دقيقة',2);else if(mins>=60)add('لعب 60 دقيقة',1);
  else if(mins>0)add('لعب '+mins+' دقيقة',0);
  add((st.goals||0)>1?st.goals+' أهداف':'هدف',(st.goals||0)*({1:10,2:6,3:5,4:4}[pos]));
  add((st.assists||0)>1?st.assists+' أسيست':'أسيست',(st.assists||0)*({1:6,2:5,3:4,4:3}[pos]));
  if(st.cleanSheet&&mins>=60)add('شباك نظيفة',({1:3,2:2,3:1,4:0}[pos]));
  if(st.secondYellow)add('بطاقة صفراء ثانية',-3);
  else if(st.yellow)add('بطاقة صفراء',-1);
  if(st.red&&!st.secondYellow)add('بطاقة حمراء',-3);
  add('تضييع ضربة جزاء',-(st.penMiss||0)*2);
  add('تصدي لضربة جزاء',(st.penSave||0)*5);
  add('تسبب في ضربة جزاء',-(st.penConceded||0));
  add('هدف عكسي',-(st.ownGoal||0)*2);
  if(st.saves)add(st.saves+' تصديات',Math.floor(st.saves/3));
  if(st.pass90)add('نسبة تمرير 90%',1);
  if(st.recoveries)add(st.recoveries+' كرات مستردة',Math.floor(st.recoveries/3));
  if(st.duelsWon)add(st.duelsWon+' مواجهات مكسوبة',Math.floor(st.duelsWon/3));
  if(st.shots)add(st.shots+' تسديدات',Math.floor(st.shots/3));
  if(st.dribbles)add(st.dribbles+' مراوغات',Math.floor(st.dribbles/3));
  if(st.ratingRank===1)add('أعلى تقييم في المباراة',3);
  else if(st.ratingRank===2)add('ثاني أعلى تقييم',2);
  else if(st.ratingRank===3)add('ثالث أعلى تقييم',1);
  if(pos===1&&st.goalsConceded)add('تلقي '+st.goalsConceded+' هدف',-st.goalsConceded);
  add('خطأ أدى إلى هدف',-(st.errorLeadingGoal||0));
  return lines;
}
function cafccMatchPoints(p,st={}){
  return cafccPointsBreakdown(p,st).reduce((a,l)=>a+l.pts,0);
}
window.cafccPointsBreakdown=cafccPointsBreakdown;
window.cafccMatchPoints=cafccMatchPoints;
/* ---------- live Confederation stats (FotMob via our server) ----------
   Easy confirmed stats only: goals, assists, clean sheet, cards,
   minutes, saves, own goal, penalty missed/saved. The server feed
   covers rounds from GW3 on; the owner's GW1+GW2 totals stay as
   p.basePoints and live round points are added on top, never
   double-counted. Not live: penalty conceded, own-goal assist,
   penalty-won assist, error leading to goal, pass %, recoveries,
   duels, shots, dribbles, rating rank. */
const CAFCC_FOTMOB_TEAMS={
  'al ahly':'10207','al ahly sc':'10207','raja casablanca':'8618',
  'as far':'21801','as far rabat':'21801','far rabat':'21801',
  'azam':'131551','azam fc':'131551','al ahli tripoli':'18827',
  'durban city':'22348','cr belouizdad':'20853','belouizdad':'20853',
  'maniema union':'22429','as maniema union':'22429',
  'red arrows':'8062','singida black stars':'131549','singida':'131549',
  'usm alger':'7517','cs sfaxien':'8380','sfaxien':'8380',
  'real bamako':'21800','as real bamako':'21800',
  'black bulls':'22425','black bulls maputo':'22425',
  'associacao black bulls':'22425','primeiro de agosto':'19159',
  '1 de agosto':'19159','cd primeiro de agosto':'19159',
  'asko kara':'21806','asc kara':'21806','asko de kara':'21806'};
function cafccNormName(s){
  return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
}
function cafccNameScore(a,b){
  if(!a||!b)return 0;
  if(a===b)return 100;
  const ta=a.split(' '),tb=b.split(' ');
  const lastA=ta[ta.length-1],lastB=tb[tb.length-1];
  if(ta.every(t=>tb.includes(t))||tb.every(t=>ta.includes(t)))return 90;
  if(lastA===lastB&&ta[0][0]===tb[0][0])return 80;
  if(lastA===lastB&&lastA.length>3)return 70;
  return 0;
}
function cafccMatchPlayer(c,feedPlayer){
  const teamId=CAFCC_FOTMOB_TEAMS[cafccNormName(feedPlayer.teamName)]||null;
  const target=cafccNormName(feedPlayer.name);
  let best=null,bestScore=0;
  for(const p of c.players){
    if(teamId&&p.team!==teamId)continue;
    const latin=cafccNormName(p.latinName||((p.full||'').match(/\(([^)]+)\)/)||[])[1]||'');
    if(!latin)continue;
    const score=cafccNameScore(latin,target);
    if(score>bestScore){bestScore=score;best=p;}
  }
  return bestScore>=70?best:null;
}
let cafccLiveAt=0,cafccLiveBusy=false;
async function refreshCafccLive(force){
  const c=DATA.competitions.find(x=>x.id==='cafcc');
  if(!c||cafccLiveBusy||!apiBase())return;
  if(!force&&Date.now()-cafccLiveAt<40000)return;
  cafccLiveBusy=true;cafccLiveAt=Date.now();
  try{
    const data=await apiFetch('/cafcc/live');
    if(!data||!data.ok||!Array.isArray(data.players)||!data.matches||!data.matches.length)return;
    const round=data.currentRound||3;
    if(round<3)return;
    c.gw=round;c.liveUpdatedAt=data.updatedAt;c.liveMatches=data.matches;
    const unmatched=[];
    const seen=new Set();
    for(const fp of data.players){
      const p=cafccMatchPlayer(c,fp);
      if(!p){unmatched.push(fp.name+' ('+fp.teamName+')');continue;}
      seen.add(p.id);
      let liveTotal=0;
      for(const [r,st] of Object.entries(fp.rounds||{}))
        if(+r>=3)liveTotal+=cafccMatchPoints(p,st);
      const cur=(fp.rounds||{})[round]||null;
      p.matchStats=cur;
      p.liveGwPoints=cur?cafccMatchPoints(p,cur):0;
      p.points=(p.basePoints!=null?p.basePoints:p.points)+liveTotal;
      p.gwGoals=cur?cur.goals||0:0;
      p.gwAssists=cur?cur.assists||0:0;
    }
    /* Round is under way: anyone not in the feed scored 0 this round
       (did not play), instead of keeping last round's points. */
    for(const p of c.players){
      if(seen.has(p.id))continue;
      p.matchStats=null;p.liveGwPoints=0;p.gwGoals=0;p.gwAssists=0;
      if(p.basePoints!=null)p.points=p.basePoints;
    }
    window.__cafccUnmatched=unmatched;
    if(compId==='cafcc'){queuePointsSync();backgroundRender();}
  }catch(e){/* feed down: keep owner's base points, retry next poll */}
  cafccLiveBusy=false;
}
window.refreshCafccLive=refreshCafccLive;
/* ---------- Confederation scoring rules for every league ----------
   Server computes round points by the owner's Confederation rules
   (GET /scoring/:comp/current) from each league's activation round.
   PWA cards/points/challenges read them through p.liveGwPoints;
   season points p.points and prices are not touched. */
const leagueScoringAt={};
async function refreshLeagueScoring(cid,force){
  const c=DATA.competitions.find(x=>x.id===cid);
  if(!c||cid==='cafcc'||!apiBase()||!hasServerSession())return;
  if(!force&&Date.now()-(leagueScoringAt[cid]||0)<40000)return;
  leagueScoringAt[cid]=Date.now();
  try{
    const data=await apiFetch('/scoring/'+encodeURIComponent(cid)+'/current');
    if(!data||!data.ok)return; /* source down: keep last points */
    c.scoringPhase=data.phase||null;c.scoringNextStart=data.nextStart||null;
    if(data.phase&&data.phase!=='live'){
      /* Between rounds: no points shown, finished round cleared. */
      for(const pl of c.players){pl.liveGwPoints=0;pl.matchStats=null;
        pl.pointsBreakdown=[];pl.gwGoals=0;pl.gwAssists=0;}
      c.scoringActive=true;
      if(compId===cid)backgroundRender();
      return;
    }
    if(!data.active){c.scoringActive=false;return;} /* before activation: old points stay */
    const seen=new Set();
    for(const [id,row] of Object.entries(data.players||{})){
      const pl=playerOf(c,id);if(!pl)continue;
      seen.add(id);
      pl.liveGwPoints=row.points||0;
      pl.matchStats=row.matchStats||null;
      pl.pointsBreakdown=row.breakdown||[];
      pl.gwGoals=row.goals||0;pl.gwAssists=row.assists||0;
    }
    /* A partial/unresolved feed merges the rows it has and never
       zeroes the rest (the server likewise keeps the last good
       total); only a complete feed proves an unseen player scored 0. */
    if(!data.unresolved)for(const pl of c.players){
      if(seen.has(pl.id))continue;
      pl.liveGwPoints=0;pl.matchStats=null;pl.pointsBreakdown=[];
      pl.gwGoals=0;pl.gwAssists=0;
    }
    c.scoringRound=data.round;c.scoringActive=true;
    c.scoringUnresolved=!!data.unresolved;
    if(compId===cid){if(!data.unresolved)queuePointsSync();backgroundRender();}
  }catch(e){/* feed down: keep last points, retry next poll */}
}
window.refreshLeagueScoring=refreshLeagueScoring;
function cafccDefaults(){
  return {phase:'groups',
    tripleGroups:{usesLeft:1,active:false},
    tripleKO:{usesLeft:1,active:false},
    wildcard:{usesLeft:1,active:false},
    addition:{usesLeft:2,active:false,snapshot:null},
    groupReset:{available:false,active:false,used:false}};
}
function ensureCafcc(s){
  if(!s.cafcc)s.cafcc=cafccDefaults();
  const d=cafccDefaults();
  for(const k in d)if(s.cafcc[k]==null)s.cafcc[k]=d[k];
  return s.cafcc;
}
function cafccUnlimited(s){
  const cf=ensureCafcc(s);
  return cf.wildcard.active||cf.addition.active||cf.groupReset.active;
}
function teamLimit(c,s){
  return (isCafcc(c)&&ensureCafcc(s).addition.active)?5:3;
}
/* Rounds are fixture clusters separated by >4 days; the deadline is the
   night before the round's first match (23:59 local). */
function cafccDeadline(c){
  const fx=[...c.fixtures].sort((a,b)=>new Date(a.date)-new Date(b.date));
  if(!fx.length)return null;
  const clusters=[];let cur=[fx[0]];
  for(let i=1;i<fx.length;i++){
    if(new Date(fx[i].date)-new Date(fx[i-1].date)>4*86400e3){clusters.push(cur);cur=[];}
    cur.push(fx[i]);
  }
  clusters.push(cur);
  const now=Date.now();
  const round=clusters.find(cl=>new Date(cl[cl.length-1].date).getTime()+3*3600e3>now)||clusters[clusters.length-1];
  const first=new Date(round[0].date);
  const deadline=new Date(first.getFullYear(),first.getMonth(),first.getDate()-1,23,59,59);
  const locked=now>deadline.getTime()&&now<new Date(round[round.length-1].date).getTime()+3*3600e3;
  return {first,deadline,locked};
}
function cafccLocked(c,s){
  if(!isCafcc(c))return false;
  const d=cafccDeadline(c);return !!(d&&d.locked);
}
function cafccRulesHtml(){
  return `<h3>📜 قوانين الكونفدرالية</h3>
  <p class="note">دوري الكونفدرالية ده بقوانين خاصة، والأسعار المعروضة هي أسعار صاحب الدوري نفسه (449 لاعبًا)، والنقط هي نقط صاحب الدوري: الجولة الأولى + الجولة التانية.</p>
  <h4>جمع النقاط</h4>
  <p><b>الأهداف:</b> مهاجم 4 · وسط 5 · مدافع 6 · حارس 10</p>
  <p><b>الصناعة:</b> مهاجم 3 · وسط 4 · مدافع 5 · حارس 6<br>
  <span class="note">الهدف العكسي: الأسيست لآخر لاعب لمس الكرة. المتحصل على ضربة جزاء له أسيست لو سُجلت فقط.</span></p>
  <p><b>الشباك النظيفة:</b> حارس 3 · مدافع 2 · وسط 1 <span class="note">(بشرط لعب 60 دقيقة على الأقل)</span></p>
  <p><b>البطاقات:</b> صفراء ‎-1 · صفراء ثانية ‎-2 · حمراء ‎-3</p>
  <p><b>ضربات الجزاء:</b> تضييع ‎-2 · تصدي 5 · تسبب ‎-1</p>
  <p><b>أخرى:</b> هدف عكسي ‎-2 · كل 3 تصديات نقطة · تمرير 90% نقطة · كل 3 كرات مستردة نقطة · كل 3 مواجهات مكسوبة نقطة · كل 3 تسديدات نقطة · كل 3 مراوغات نقطة · أعلى تقييم 3، الثاني 2، الثالث 1 · لعب 90 دقيقة نقطتين، 60 دقيقة نقطة · تلقي هدف ‎-1 للحارس · خطأ يؤدي لهدف ‎-1</p>
  <h4>اختيار التشكيلة</h4>
  <p>100 نقطة على 15 لاعبًا · 11 أساسيين و4 بنش · <b>البنش يأخذ نصف نقاطه مقربة لأعلى</b> (13 نقطة بنش = 7) · <b>3 تغييرات كل جولة</b> · آخر موعد ليلة أول مباراة في الجولة · <b>3 لاعبين بس من كل فريق</b> · بعد نهاية المجموعات تقدر تغير الفريق كله</p>
  <h4>الخواص</h4>
  <p><b>الكابتن:</b> كل جولة، دبل نقاطه، وماينفعش يتغير بعد آخر موعد<br>
  <b>التريبل كابتن:</b> مرة في المجموعات ومرة في الإقصائيات، 3 أضعاف نقاط الكابتن<br>
  <b>الوايلد كارد:</b> مرة واحدة بعد ربع النهائي، تغير فريقك كامل<br>
  <b>الإضافة:</b> مرتين، تختار 5 لاعبين بدل 3 من نفس الفريق، وبعدها ترجع تشكيلتك</p>`;
}
window.showCafccRules=function(){openSheet(cafccRulesHtml());};
function cafccCountdownText(d){
  if(!d)return '—';
  let ms=d.deadline.getTime()-Date.now();
  if(d.locked)return 'الجولة شغالة والتبديلات مقفولة';
  if(ms<=0)return 'الديدلاين قفل';
  const days=Math.floor(ms/86400e3);ms-=days*86400e3;
  const h=Math.floor(ms/3600e3);ms-=h*3600e3;
  const m=Math.floor(ms/60e3);const sec=Math.floor((ms-m*60e3)/1000);
  return (days?days+' يوم و':'')+h+' ساعة و'+m+' دقيقة و'+sec+' ثانية';
}
let cafccCountdownTimer=null;
function cafccStartCountdown(){
  if(cafccCountdownTimer||typeof setInterval==='undefined')return;
  cafccCountdownTimer=setInterval(()=>{
    const el=document.getElementById('cafccCountdown');
    if(el){const c=DATA.competitions.find(x=>x.id==='cafcc');el.textContent=cafccCountdownText(cafccDeadline(c));}
    cafccCheckDeadlineNotice();
  },1000);
}
function cafccNoticeKey(d){return 'mf-cafcc-deadline-notice-'+d.deadline.getTime();}
function cafccNoticeDue(d){
  if(!d||d.locked)return false;
  const noticeAt=d.deadline.getTime()-86400e3;
  return Date.now()>=noticeAt&&Date.now()<d.deadline.getTime();
}
async function cafccShowDeadlineNotice(d){
  const title='⏰ ديدلاين الكونفدرالية بكرة';
  const body='فاضل يوم على قفل التبديلات. دخّل تشكيلتك واختار الكابتن قبل ليلة أول ماتش، عشان مفيش تبديل والجولة شغالة.';
  try{
    if(window.Android&&Android.showDeadlineNotification){Android.showDeadlineNotification(title,body);return true;}
    if('serviceWorker' in navigator&&typeof Notification!=='undefined'&&Notification.permission==='granted'){
      const reg=await navigator.serviceWorker.ready;
      await reg.showNotification(title,{body,icon:'/icon.jpg',tag:'cafcc-deadline'});
      return true;
    }
    if(typeof Notification!=='undefined'&&Notification.permission==='granted'){new Notification(title,{body,icon:'/icon.jpg'});return true;}
  }catch(e){}
  return false;
}
async function cafccCheckDeadlineNotice(){
  const c=DATA.competitions.find(x=>x.id==='cafcc');if(!c)return;
  const d=cafccDeadline(c);if(!cafccNoticeDue(d))return;
  const key=cafccNoticeKey(d);
  if(localStorage.getItem(key))return;
  if(await cafccShowDeadlineNotice(d))localStorage.setItem(key,'1');
}
window.enableCafccDeadlineNotice=async function(){
  const c=DATA.competitions.find(x=>x.id==='cafcc');const d=cafccDeadline(c);
  if(!d){toast('مفيش ديدلاين جاي');return;}
  const noticeAt=d.deadline.getTime()-86400e3;
  const title='⏰ ديدلاين الكونفدرالية بكرة';
  const body='فاضل يوم على قفل التبديلات. دخّل تشكيلتك واختار الكابتن قبل ليلة أول ماتش، عشان مفيش تبديل والجولة شغالة.';
  if(window.Android&&Android.scheduleDeadlineNotification){
    Android.scheduleDeadlineNotification(noticeAt,title,body);
    localStorage.setItem('mf-cafcc-notice-enabled','1');
    toast('تمام، هيوصلك إشعار قبل الديدلاين بيوم');
    render();return;
  }
  if(typeof Notification==='undefined'){toast('الإشعارات مش مدعومة هنا، العد التنازلي ظاهر قدامك');return;}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('لازم تسمح بالإشعارات عشان يوصلك التنبيه');return;}
  localStorage.setItem('mf-cafcc-notice-enabled','1');
  toast('تمام، هيوصلك إشعار قبل الديدلاين بيوم');
  cafccCheckDeadlineNotice();render();
};
function cafccBannerHtml(c,s){
  const d=cafccDeadline(c);
  const dl=d?d.deadline.toLocaleString('ar-EG',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'—';
  cafccStartCountdown();
  const noticeOn=localStorage.getItem('mf-cafcc-notice-enabled')==='1';
  return `<div class="panel"><h3>🏆 الكونفدرالية — قوانين خاصة</h3>
  <p class="note">البنش نص النقط مقربة لأعلى · 3 تغييرات كل جولة · 3 من كل فريق${ensureCafcc(s).addition.active?' (5 دلوقتي بخاصية الإضافة)':''}</p>
  <p class="note">⏰ آخر موعد لتغيير التشكيلة: <b>${dl}</b>${d&&d.locked?' · <span class="liveTag">مقفل دلوقتي</span>':''}</p>
  <p class="note">⏳ فاضل على الديدلاين: <b id="cafccCountdown">${cafccCountdownText(d)}</b></p>
  <button class="btn gold small" onclick="showCafccRules()">📜 القوانين كاملة</button>
  <button class="btn small" onclick="enableCafccDeadlineNotice()">${noticeOn?'🔔 إشعار الديدلاين شغال':'🔔 فعّل إشعار قبل الديدلاين بيوم'}</button></div>`;
}
function cafccChipsHtml(c,s){
  const cf=ensureCafcc(s);
  const phaseBtn=(v,nm)=>`<button class="chip ${cf.phase===v?'on':''}" onclick="setCafccPhase('${v}')">${nm}</button>`;
  const chip=(k,nm,sub,disabled)=>`<button class="chip ${cf[k].active?'on':''} ${disabled?'used':''}" ${disabled&&!cf[k].active?'disabled':''} onclick="toggleCafccChip('${k}')">${nm}<small>${cf[k].active?'مفعّلة':sub}</small></button>`;
  return `<div class="chips">
    <button class="chip on" onclick="showCafccRules()">الكابتن ×2<small>كل جولة</small></button>
    ${chip('tripleGroups','تريبل كابتن (مجموعات)','باقي '+cf.tripleGroups.usesLeft,cf.phase!=='groups'||cf.tripleGroups.usesLeft<=0)}
    ${chip('tripleKO','تريبل كابتن (إقصائيات)','باقي '+cf.tripleKO.usesLeft,cf.phase==='groups'||cf.tripleKO.usesLeft<=0)}
    ${chip('wildcard','وايلد كارد','بعد ربع النهائي · باقي '+cf.wildcard.usesLeft,cf.phase!=='afterQF'||cf.wildcard.usesLeft<=0)}
    ${chip('addition','الإضافة: 5 من فريق','باقي '+cf.addition.usesLeft,cf.addition.usesLeft<=0)}
    ${cf.groupReset.available&&!cf.groupReset.used?chip('groupReset','تغيير الفريق كله','بعد المجموعات',false):''}
  </div>
  <p class="note">مرحلة البطولة:</p>
  <div class="chips">${phaseBtn('groups','المجموعات')}${phaseBtn('knockout','الإقصائيات')}${phaseBtn('afterQF','بعد ربع النهائي')}</div>`;
}
window.setCafccPhase=function(v){
  const c=comp(),s=getState(c);const cf=ensureCafcc(s);
  if(cf.phase==='groups'&&v!=='groups'&&!cf.groupReset.used)cf.groupReset.available=true;
  cf.phase=v;saveState(s);render();
};
window.toggleCafccChip=function(k){
  const c=comp(),s=getState(c);const cf=ensureCafcc(s);const ch=cf[k];
  if(k==='addition'){
    if(ch.active){ // revert to the pre-addition squad
      const snap=ch.snapshot;
      if(snap){s.squad=snap.squad||[];s.xi=snap.xi||[];s.bench=snap.bench||[];s.captain=snap.captain||null;s.vice=snap.vice||null;s.bank=snap.bank;s.buy=snap.buy||{};}
      ch.active=false;ch.snapshot=null;transferWork=null;
      toast('رجعت تشكيلتك اللي قبل الإضافة');
    }else{
      if(ch.usesLeft<=0)return;
      ch.snapshot={squad:[...s.squad],xi:[...s.xi],bench:[...s.bench],captain:s.captain,vice:s.vice,bank:s.bank,buy:{...s.buy}};
      ch.usesLeft--;ch.active=true;
      toast('الإضافة مفعّلة: 5 من نفس الفريق، وبعد إلغائها ترجع تشكيلتك');
    }
    saveState(s);render();return;
  }
  if(ch.active){ch.active=false;if(ch.usesLeft!=null)ch.usesLeft++;}
  else{
    if(ch.usesLeft!=null&&ch.usesLeft<=0)return;
    if(k==='tripleGroups'&&cf.phase!=='groups')return;
    if(k==='tripleKO'&&cf.phase==='groups')return;
    if(k==='wildcard'&&cf.phase!=='afterQF')return;
    ch.active=true;if(ch.usesLeft!=null)ch.usesLeft--;
    if(k==='groupReset'){cf.groupReset.used=true;}
  }
  saveState(s);render();
};

/* 1.9: NO auto-fill. A new user starts with empty slots and picks every
   player himself. A saved squad broken by removed players or position
   reclassification keeps its still-valid players and all other data
   (leagues, chips, challenge, cafcc) and simply shows empty slots to
   refill — nothing is ever auto-picked. */
const SQUAD_NEED={1:2,2:5,3:5,4:3};
function emptyState(c){
  return {squad:[],xi:[],bench:[],captain:null,vice:null,buy:{},bank:100,
    free:c.id==='cafcc'?3:1,hits:0,cafcc:c.id==='cafcc'?cafccDefaults():undefined,
    chips:{tc:{used:false,active:false},bp:{used:false,active:false},fh:{used:false,active:false},wc:{used:false,active:false}},
    challenge:{week:'',comp:'',picks:[]},leagues:[]};
}
function isComplete(c,s){
  return !!(s&&s.squad&&s.squad.length===15&&s.xi&&s.xi.length===11&&s.bench&&s.bench.length===4&&
    [1,2,3,4].every(pos=>s.squad.filter(id=>playerOf(c,id)&&playerOf(c,id).pos===pos).length===SQUAD_NEED[pos]));
}
function sanitizeState(c,s){
  const base=emptyState(c);
  if(!s||typeof s!=='object')return base;
  const out={...base,...s};
  // keep only existing players, no duplicates, never above the position quota
  const seen=new Set(),perPos={1:0,2:0,3:0,4:0},squad=[];
  for(const id of (Array.isArray(s.squad)?s.squad:[])){
    const p=playerOf(c,id);
    if(!p||seen.has(id)||perPos[p.pos]>=SQUAD_NEED[p.pos])continue;
    seen.add(id);perPos[p.pos]++;squad.push(id);
  }
  out.squad=squad;
  const inSquad=id=>squad.includes(id);
  out.xi=(Array.isArray(s.xi)?s.xi:[]).filter((id,i,a)=>inSquad(id)&&a.indexOf(id)===i).slice(0,11);
  out.bench=(Array.isArray(s.bench)?s.bench:[]).filter((id,i,a)=>inSquad(id)&&!out.xi.includes(id)&&a.indexOf(id)===i).slice(0,4);
  // complete squads keep their XI/bench split; missing split members go to bench/XI gaps
  if(squad.length===15){
    for(const id of squad){
      if(out.xi.includes(id)||out.bench.includes(id))continue;
      if(out.xi.length<11)out.xi.push(id);else out.bench.push(id);
    }
  }
  out.captain=out.xi.includes(s.captain)?s.captain:null;
  out.vice=(out.xi.includes(s.vice)&&s.vice!==out.captain)?s.vice:null;
  out.buy={};squad.forEach(id=>{out.buy[id]=(s.buy&&s.buy[id]!=null)?s.buy[id]:playerOf(c,id).price;});
  out.bank=(typeof s.bank==='number'&&isFinite(s.bank))?s.bank:round1(100-squad.reduce((a,id)=>a+out.buy[id],0));
  out.free=(typeof s.free==='number')?s.free:base.free;
  out.hits=s.hits||0;
  out.chips=s.chips||base.chips;
  out.challenge=(s.challenge&&typeof s.challenge==='object')?{week:String(s.challenge.week||''),comp:String(s.challenge.comp||''),picks:(Array.isArray(s.challenge.picks)?s.challenge.picks.filter(x=>typeof x==='string').slice(0,6):[])}:base.challenge;
  out.leagues=Array.isArray(s.leagues)?s.leagues:[];
  if(isCafcc(c))out.cafcc=s.cafcc||base.cafcc;
  return out;
}
function migrateMohamedRm(s){
  let changed=false;
  const fix=n=>{const v=renameMohamedRmName(n);if(v!==n)changed=true;return v;};
  if(s.cafcc&&s.cafcc.h2hScores)
    for(const rd of Object.values(s.cafcc.h2hScores)){
      if(rd&&rd['محمد ار ام']!=null){
        if(rd['محمد Rm']==null)rd['محمد Rm']=rd['محمد ار ام'];
        delete rd['محمد ار ام'];changed=true;
      }
    }
  for(const lg of s.leagues||[]){
    if(lg.you)lg.you=fix(lg.you);
    for(const m of lg.members||[])if(m.name)m.name=fix(m.name);
  }
  return changed;
}
function getState(c){
  const raw=loadState(c.id);
  const s=sanitizeState(c,raw);
  let changed=JSON.stringify(s)!==JSON.stringify(raw);
  if(migrateMohamedRm(s))changed=true;
  if(isComplete(c,s)&&!s.everComplete){s.everComplete=true;changed=true;}
  if(isCafcc(c)){ensureCafcc(s);applyUserData(c);
    if(ensureCafccPointsSnapshot(c,s))changed=true;}
  if(changed)saveState(s,c.id);
  return s;
}
/* Rounds derived from the fixture list itself: a new round starts
   when a team would play twice. This gives real round starts even
   in the festive pile-up (EPL GW17-20 inside 12 days), where a
   simple date-gap cluster would merge four rounds into one. */
function derivedRounds(c){
  const fx=[...(c.fixtures||[])].filter(f=>f&&f.date)
    .sort((a,b)=>new Date(a.date)-new Date(b.date));
  const rounds=[];let cur=[],seen=new Set();
  for(const f of fx){
    if(cur.length&&(seen.has(String(f.home))||seen.has(String(f.away)))){
      rounds.push(cur);cur=[];seen=new Set();
    }
    cur.push(f);seen.add(String(f.home));seen.add(String(f.away));
  }
  if(cur.length)rounds.push(cur);
  return rounds.map(cl=>({start:new Date(cl[0].date),
    end:new Date(new Date(cl[cl.length-1].date).getTime()+3*3600e3),
    fixtures:cl}));
}
function nextRoundStart(c,afterMs){
  const r=derivedRounds(c).find(x=>x.start.getTime()>afterMs);
  return r?r.start:null;
}
/* Owner's rule (generalised 2026-12-22): «نقاطي» does not open and
   shows no points until a round actually starts — for a brand-new
   team, and for every team between a finished round and the next
   one. The finished round's points are not shown as current. */
function pointsGate(c,s,nowMs){
  if(!isComplete(c,s))return{locked:true,building:true};
  const now=nowMs==null?Date.now():nowMs;
  const rounds=derivedRounds(c);
  const started=rounds.filter(r=>r.start.getTime()<=now);
  const last=started[started.length-1]||null;
  const next=rounds.find(r=>r.start.getTime()>now)||null;
  /* Between a finished round and the next: locked for everyone. */
  if(last&&now>last.end.getTime()&&next)
    return{locked:true,opensAt:next.start,reason:'between'};
  /* Brand-new team: locked until the first round that starts after
     it was created (claimed Confederation squads never get a
     teamCreatedAt, so their existing team is not treated as new). */
  /* Imported official FPL team (owner 2027-01-02): it already
     exists and its round is already running, so «نقاطي» opens
     immediately with the live round points — never locked as a
     brand-new team until the next round. */
  if(s.teamCreatedAt&&!s.importedAt){
    const opensAt=nextRoundStart(c,s.teamCreatedAt);
    if(opensAt&&now<opensAt.getTime())
      return{locked:true,opensAt,reason:'new'};
  }
  if(!last&&next)return{locked:true,opensAt:next.start,reason:'before'};
  return{locked:false};
}
/* Own round history in «نقاطي» (owner request 2027-01-01): arrows
   at the top flip between rounds; every finished round keeps its
   own separate total and frozen squad, never accumulated into the
   current round. Data comes from GET /me/rounds/:comp, which only
   returns rounds actually stored on the server. Between rounds the
   latest finished round is shown labelled as previous, while the
   upcoming round still carries no points until it starts. */
const myRoundsCache={},myRoundsAt={},myRoundSel={};
function myRounds(cid){return myRoundsCache[cid]||[];}
async function fetchMyRounds(cid,force){
  if(!cid||!apiBase()||!currentUser||!hasServerSession())return;
  if(!force&&Date.now()-(myRoundsAt[cid]||0)<40000)return;
  myRoundsAt[cid]=Date.now();
  try{
    const data=await apiFetch('/me/rounds/'+encodeURIComponent(cid));
    if(!data||!Array.isArray(data.rounds))return;
    const changed=JSON.stringify(myRoundsCache[cid]||null)
      !==JSON.stringify(data.rounds);
    myRoundsCache[cid]=data.rounds;
    if(changed&&tab==='points'&&compId===cid)backgroundRender();
  }catch(e){/* keep last known rounds */}
}
window.fetchMyRounds=fetchMyRounds;
function myRoundDefaultIdx(rounds){
  let i=rounds.length-1;
  while(i>0&&rounds[i].label==='next')i--;
  return i;
}
function myRoundIdx(cid,rounds){
  const sel=myRoundSel[cid];
  if(sel!=null&&sel>=0&&sel<rounds.length)return sel;
  return myRoundDefaultIdx(rounds);
}
window.myRoundGo=function(idx){
  const rounds=myRounds(compId);
  if(idx<0||idx>=rounds.length)return;
  myRoundSel[compId]=idx;render();window.scrollTo(0,0);
};
function myRoundLabel(r,ar){
  return r.label==='previous'?(ar?'الجولة اللي فاتت':'Previous round')
    :r.label==='next'?(ar?'الجولة اللي جاية':'Next round')
    :(ar?'الجولة الحالية':'Current round');
}
function myRoundSelectorHtml(cid,rounds,idx){
  if(rounds.length<2)return'';
  const ar=settings.lang==='ar',r=rounds[idx];
  return `<div class="flex" style="align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
    <button class="btn ghost" ${idx<=0?'disabled':''} onclick="myRoundGo(${idx-1})">‹</button>
    <b>${myRoundLabel(r,ar)} · ${ar?'جولة':'Round'} ${esc(String(r.round))}${r.total!=null?' · '+r.total+' '+(ar?'نقطة':'pts'):''}</b>
    <button class="btn ghost" ${idx>=rounds.length-1?'disabled':''} onclick="myRoundGo(${idx+1})">›</button>
  </div>`;
}
function myRoundViewHtml(c,rounds,idx,gate){
  const ar=settings.lang==='ar',r=rounds[idx];
  const selector=myRoundSelectorHtml(c.id,rounds,idx);
  const when=gate&&gate.opensAt?gate.opensAt.toLocaleString(
    ar?'ar-EG':settings.lang,{weekday:'long',day:'numeric',
    month:'long',hour:'2-digit',minute:'2-digit'}):'';
  const note=r.label==='previous'
    ?(ar?`📌 دي نقاط جولة ${r.round} لوحدها، مش متجمعة على الجولة الحالية.`
        :`📌 Round ${r.round} points on their own, not added to the current round.`)
    :(ar?('🔒 دي تشكيلة الجولة الجاية، ونقاطها هتتفتح مع بداية الجولة'
        +(when?' ('+when+')':'')+'.')
        :('🔒 Next round squad; its points open when the round starts'
        +(when?' ('+when+')':'')+'.'));
  if(!r.squad||!(r.squad.squad||[]).length){
    return `${selector}<div class="stats">
      <div class="stat"><b>${r.total!=null?r.total:'—'}</b><span>${ar?'نقط الجولة':'Round points'}</span></div>
      <div class="stat"><b>${esc(String(r.round))}</b><span>${ar?'الجولة':'Round'}</span></div></div>
      <p class="note">${note}</p>
      <p class="note">${ar?'تشكيلة الجولة دي مش محفوظة، فالمعروض مجموعها بس.':'This round squad was not stored, so only its total is shown.'}</p>`;
  }
  const vs=sanitizeState(c,r.squad);
  const capP=vs.captain?playerOf(c,vs.captain):null;
  /* Per-player points of that round only; rounds stored before
     player points were snapshotted show — instead of borrowing
     the current round's numbers. */
  const pointsMap=r.label==='next'?{}:(r.squad.playerPoints||{});
  return `${selector}<div class="stats">
    <div class="stat"><b>${r.total!=null?r.total:'—'}</b><span>${ar?'نقط الجولة':'Round points'}</span></div>
    <div class="stat"><b>${esc(String(r.round))}</b><span>${ar?'الجولة':'Round'}</span></div>
    <div class="stat"><b>${capP?esc(capP.name):'—'}</b><span>© ${t().captain}</span></div></div>
    <p class="note">${note}</p>
    ${pitchHtml(c,vs,'view',pointsMap)}`;
}
/* Confederation points view: the server freezes the squad at the
   deadline and scores that; edits after the deadline belong to the
   next round. Mirror that locally with a pending snapshot (kept
   fresh until the deadline, then frozen) that is promoted to the
   scoring snapshot when its round starts, so «نقاطي» during a live
   round never shows next-round edits in front of live points.
   Other leagues are not frozen on the server (their standings use
   the current stored squad), so their points view stays current. */
function cafccClusters(c){
  const fx=[...(c.fixtures||[])].filter(f=>f&&f.date)
    .sort((a,b)=>new Date(a.date)-new Date(b.date));
  if(!fx.length)return[];
  const clusters=[];let cur=[fx[0]];
  for(let i=1;i<fx.length;i++){
    if(new Date(fx[i].date)-new Date(fx[i-1].date)>4*86400e3){
      clusters.push(cur);cur=[];
    }
    cur.push(fx[i]);
  }
  clusters.push(cur);
  return clusters.map(cl=>{
    const first=new Date(cl[0].date);
    return{key:cl[0].date,first,
      deadline:new Date(first.getFullYear(),first.getMonth(),
        first.getDate()-1,23,59,59),
      end:new Date(new Date(cl[cl.length-1].date).getTime()+3*3600e3)};
  });
}
function cafccSnapshotOf(s){
  const cf=ensureCafcc(s);
  return{squad:[...s.squad],xi:[...s.xi],bench:[...s.bench],
    captain:s.captain,vice:s.vice,
    triple:!!(cf.tripleGroups.active||cf.tripleKO.active)};
}
function ensureCafccPointsSnapshot(c,s,nowMs){
  if(!isCafcc(c)||!isComplete(c,s))return false;
  const now=nowMs==null?Date.now():nowMs;
  const cls=cafccClusters(c);if(!cls.length)return false;
  s.cafccSnap=s.cafccSnap||{};
  let changed=false;
  const existedBeforeDeadline=cl=>!s.teamCreatedAt
    ||s.teamCreatedAt<=cl.deadline.getTime()
    ||!!currentProfile.claimedParticipant;
  const scoring=[...cls].reverse().find(cl=>now>=cl.first.getTime());
  /* Promote the frozen pending snapshot first: after kickoff the
     pending slot already belongs to the following round, and
     updating it first would lose the scoring round's frozen team. */
  if(scoring&&(!s.cafccSnap.scoring||s.cafccSnap.scoring.key!==scoring.key)
     &&s.cafccSnap.pending&&s.cafccSnap.pending.key===scoring.key){
    s.cafccSnap.scoring=s.cafccSnap.pending;changed=true;
  }
  const pending=cls.find(cl=>now<cl.first.getTime());
  if(pending){
    if(now<=pending.deadline.getTime()){
      const snap={key:pending.key,...cafccSnapshotOf(s)};
      if(JSON.stringify(s.cafccSnap.pending)!==JSON.stringify(snap)){
        s.cafccSnap.pending=snap;changed=true;
      }
    }else if(!s.cafccSnap.pending||s.cafccSnap.pending.key!==pending.key){
      /* App was closed through the deadline: best-effort snapshot
         only if the team already existed before it. */
      if(existedBeforeDeadline(pending)){
        s.cafccSnap.pending={key:pending.key,...cafccSnapshotOf(s)};
      }else delete s.cafccSnap.pending;
      changed=true;
    }
  }
  if(scoring&&(!s.cafccSnap.scoring||s.cafccSnap.scoring.key!==scoring.key)){
    if(existedBeforeDeadline(scoring))
      s.cafccSnap.scoring={key:scoring.key,...cafccSnapshotOf(s)};
    else delete s.cafccSnap.scoring;
    changed=true;
  }
  return changed;
}
function pointsViewState(c,s,nowMs){
  if(!isCafcc(c))return s;
  if(ensureCafccPointsSnapshot(c,s,nowMs))saveState(s,c.id);
  const snap=s.cafccSnap&&s.cafccSnap.scoring;
  if(!snap||!Array.isArray(snap.squad)||snap.squad.length!==15
     ||!snap.squad.every(id=>playerOf(c,id)))return s;
  const cf=ensureCafcc(s);
  return{...s,squad:[...snap.squad],xi:[...snap.xi],bench:[...snap.bench],
    captain:snap.captain,vice:snap.vice,
    cafcc:{...cf,
      tripleGroups:{...cf.tripleGroups,active:!!snap.triple},
      tripleKO:{...cf.tripleKO,active:false}}};
}
function nextFixture(c,teamId){
  const now=Date.now();
  const fx=c.fixtures.filter(f=>(f.home===teamId||f.away===teamId)&&f.state!=='post'&&new Date(f.date).getTime()>now-3*3600e3).sort((a,b)=>new Date(a.date)-new Date(b.date));
  return fx[0]||null;
}
function isLive(c,teamId){
  const now=Date.now();
  return c.fixtures.some(f=>(f.home===teamId||f.away===teamId)&&f.state==='in'&&new Date(f.date).getTime()<=now&&now-new Date(f.date).getTime()<3*3600e3);
}
function oppLabel(c,p){
  const f=nextFixture(c,p.team);if(!f)return '—';
  const home=f.home===p.team;const opp=teamOf(c,home?f.away:f.home);
  return opp.short+' ('+(home?'H':'A')+')';
}
function gwPoints(c,p){
  /* Confederation rules for every league: once the server scoring
     feed is active for a league, its round points are the card
     points. Before activation the old formula stays untouched. */
  if(p.liveGwPoints!=null)return p.liveGwPoints;
  if(c.id==='epl')return p.gwPoints||0;
  if(isCafcc(c)){
    if(p.userGwPoints!=null)return p.userGwPoints;
    if(p.matchStats)return cafccMatchPoints(p,p.matchStats);
  }
  const played=Math.max(1,(c.standings?.[0]?.entries.find(e=>e.team===p.team)?.played)||1);
  return Math.round(p.points/played);
}
function photoHtml(c,p,ctx){
  const small=ctx==='list';
  /* Confederation Cup: club shirt only, no player faces anywhere */
  if(isCafcc(c))return shirtHtml(p.team,small,c.id);
  if(p.photo){
    const img=`<img class="ph" src="${esc(p.photo)}" alt="" loading="${small?'lazy':'eager'}" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.outerHTML=shirtHtml('${p.team}',${small?'true':'false'},'${c.id}')">`;
    return small?`<span class="thumb">${img}</span>`:img;
  }
  return shirtHtml(p.team,small,c.id);
}
window.shirtHtml=function(teamId,small,cid){
  const c=DATA.competitions.find(x=>x.id===cid)||comp();const tm=c?teamOf(c,teamId):{logo:'',jersey:''};
  const cls=small?'shirtSm':'shirt';
  if(tm.jersey)return `<div class="${cls}"><img class="jersey" src="${esc(tm.jersey)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.outerHTML=crestHtml('${teamId}',${small?'true':'false'},'${c?c.id:''}')"></div>`;
  return crestHtml(teamId,small,c?c.id:'');
};
window.crestHtml=function(teamId,small,cid){
  const c=DATA.competitions.find(x=>x.id===cid)||comp();const tm=c?teamOf(c,teamId):{logo:'',short:'?'};
  const cls=small?'shirtSm':'shirt';
  const col=(tm.color&&tm.color!=='#000000')?tm.color:'#14532d';
  const col2=tm.color2||'#f2c94c';
  const svg=`<svg class="shirtSvg" viewBox="0 0 100 92" aria-hidden="true"><path d="M35 8 L14 18 L4 44 L24 52 L24 86 L76 86 L76 52 L96 44 L86 18 L65 8 Q50 20 35 8 Z" fill="${esc(col)}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><path d="M35 8 Q50 20 65 8 L61 16 Q50 25 39 16 Z" fill="${esc(col2)}"/><rect x="24" y="78" width="52" height="5" fill="${esc(col2)}"/></svg>`;
  const inner=tm.logo?`<img class="crest" src="${esc(tm.logo)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.remove()">`:`<span class="shirtShort">${esc(tm.short||'')}</span>`;
  return `<div class="${cls}">${svg}${inner}</div>`;
};
function gwGoalsOf(p){return p.gwGoals!=null?p.gwGoals:((p.matchStats&&p.matchStats.goals)||0);}
function gwAssistsOf(p){return p.gwAssists!=null?p.gwAssists:((p.matchStats&&p.matchStats.assists)||0);}
/* Captain multiplier as calculated in totalPoints: ×2 every round,
   ×3 when triple captain is active (cafcc chips or the tc chip). */
function captainMult(c,s){
  if(!s)return 1;
  if(isCafcc(c)){const cf=ensureCafcc(s);return (cf.tripleGroups.active||cf.tripleKO.active)?3:2;}
  return (s.chips&&s.chips.tc&&s.chips.tc.active)?3:2;
}
function cardHtml(c,p,opts={}){
  const s=opts.state;const live=isLive(c,p.team);
  const price=opts.price!=null?opts.price:p.price;
  const isCap=!!(s&&s.captain===p.id);
  const capMult=isCap?captainMult(c,s):1;
  /* Captain badge stands alone: a clean gold C (purple when triple).
     The multiplied total is written in the points line, nothing else. */
  const badge=opts.badgeText?`<span class="badge mult">${esc(opts.badgeText)}</span>`:(isCap?`<span class="badge cap${capMult===3?' triple':''}" title="${capMult===3?'تريبل كابتن':'كابتن'}">C</span>`:(s&&s.vice===p.id?'<span class="badge vice" title="نائب الكابتن">V</span>':''));
  /* Points tab only: goal/assist marks + a professional glow effect in the
     card background when the player scored/assisted this round. The card
     shape, photo/shirt, name and points stay exactly as they are. */
  const showMarks=opts.marks!=null?opts.marks:(opts.mode==='points');
  const goals=showMarks?(opts.goalsOverride!=null?opts.goalsOverride:gwGoalsOf(p)):0;
  const assists=showMarks?(opts.assistsOverride!=null?opts.assistsOverride:gwAssistsOf(p)):0;
  const fx=goals>0?' scorer':(assists>0?' assister':'');
  /* Goal ball and assist each stand alone in their own chip, stacked on
     the opposite side from the captain badge. */
  const marks=(goals>0||assists>0)?`<span class="fxmarks">${goals>0?`<span class="fxchip" title="هدف">⚽${goals>1?`<b>${goals}</b>`:''}</span>`:''}${assists>0?`<span class="fxchip" title="أسيست">🅰️${assists>1?`<b>${assists}</b>`:''}</span>`:''}</span>`:'';
  const drag=opts.drag?` data-pid="${p.id}" data-zone="${opts.zone||''}"`:'';
  return `<div class="pcard${fx}"${drag} onclick="${opts.onclick||''}">
    ${opts.showPrice?`<span class="price">${fmt(price)}</span>`:''}${badge}${marks}
    ${photoHtml(c,p)}
    <div class="nm ${live?'live':''}" title="${esc(p.full||p.name)}">${esc(p.name)}</div>
    <div class="opp">${esc(opts.subLabel||oppLabel(c,p))}</div>
    ${opts.showPoints?`<div class="pts ${live?'live':''}">${opts.pointsOverride!=null?opts.pointsOverride:(opts.pointsBaseOverride==='—'?'—':((opts.pointsBaseOverride!=null?opts.pointsBaseOverride:gwPoints(c,p))*(isCap?capMult:1)))} ${opts.pointsLabel||t().pts}</div>`:''}
  </div>`;
}
function pitchHtml(c,s,mode,pointsMap){
  let h='<div class="pitch">';
  if(mode==='transfers'){
    for(const pos of [1,2,3,4]){
      h+='<div class="row">';
      const inPos=transferWork.slots.filter(x=>x.pos===pos);
      for(const slot of inPos){
        if(slot.id){const p=playerOf(c,slot.id);h+=cardHtml(c,p,{state:s,showPrice:true,price:sellPrice(transferWork.buy[slot.id]??p.price,p.price),onclick:`transferTap('${slot.id}')`});}
        else h+=`<div class="pcard empty" onclick="emptyTap(${pos},'${slot.soldId||''}')"><span class="plus">+</span><div class="opp" style="color:#fff">${t().pos[pos]}</div></div>`;
      }
      h+='</div>';
    }
    return h+'</div>';
  }
  const view=mode==='view';
  const tap=id=>view?`profileIn('${c.id}','${id}')`:`playerTap('${id}','${mode}')`;
  if(!isComplete(c,s)){
    /* Building your squad yourself: filled picks + empty + slots per position.
       In read-only view of a rival's partial squad, empty slots are inert. */
    for(const pos of [1,2,3,4]){
      h+='<div class="row">';
      const inPos=s.squad.filter(id=>playerOf(c,id)&&playerOf(c,id).pos===pos);
      for(const id of inPos){const p=playerOf(c,id);
        h+=cardHtml(c,p,{state:s,mode:view?'points':mode,showPoints:mode==='points'||view,pointsBaseOverride:pointsMap?(pointsMap[id]!=null?pointsMap[id]:'—'):null,onclick:tap(id)});}
      for(let i=inPos.length;i<SQUAD_NEED[pos];i++)
        h+=view?`<div class="pcard empty"><span class="plus">·</span><div class="opp" style="color:#fff">${t().pos[pos]}</div></div>`
          :`<div class="pcard empty" onclick="emptySlotTap(${pos})"><span class="plus">+</span><div class="opp" style="color:#fff">${t().pos[pos]}</div></div>`;
      h+='</div>';
    }
    return h+'</div>';
  }
  const rows=[1,2,3,4].map(pos=>s.xi.filter(id=>playerOf(c,id)&&playerOf(c,id).pos===pos));
  for(const row of rows){
    h+='<div class="row">'+row.map(id=>{const p=playerOf(c,id);
      return cardHtml(c,p,{state:s,mode:view?'points':mode,showPoints:mode==='points'||view,pointsBaseOverride:pointsMap?(pointsMap[id]!=null?pointsMap[id]:'—'):null,drag:mode==='team',zone:'xi',onclick:tap(id)});}).join('')+'</div>';
  }
  h+=`<div class="bench"><h4>${t().bench}</h4><div class="row">`+s.bench.filter(id=>playerOf(c,id)).map(id=>{const p=playerOf(c,id);
    return cardHtml(c,p,{state:s,mode:view?'points':mode,showPoints:mode==='points'||view,pointsBaseOverride:pointsMap?(pointsMap[id]!=null?pointsMap[id]:'—'):null,drag:mode==='team',zone:'bench',onclick:tap(id)});}).join('')+'</div></div>';
  return h+'</div>';
}
window.emptySlotTap=function(pos){
  tab='transfers';render();
  setTimeout(()=>buyList(pos),30);
};
function headerHtml(){
  const c=comp();
  return `<header><img src="icon.jpg" alt=""><div><h1>Mr. Fantasy</h1><div class="sub">${c?esc(c['name_'+settings.lang]||c.name_en):''} · 2026/2027</div></div><div class="sp"></div>
  ${c?`<button class="btn ghost small" onclick="changeComp()">${t().change}</button>`:''}</header>`;
}
function squadBuilding(){const c=comp();return !!c&&!isComplete(c,getState(c));}
function navHtml(){
  const c=comp(),s=c?getState(c):null;
  if(c&&c.id==='epl')fetchFpl();
  const building=!!c&&!isComplete(c,s);
  const gate=c&&!building?pointsGate(c,s):null;
  const items=[['points','⭐',t().points],['team','👕',t().team],['transfers','🔁',t().transfers],...(compId==='epl'?[['challenges','🏆',t().challenges]]:[]),['leagues','👥',t().leagues],['fixtures','📅',t().fixtures],['table','📊',t().table],['settings','⚙️',t().settings]];
  return '<nav>'+items.map(([k,ic,nm])=>{const locked=building&&(k==='points'||k==='team');
    return `<button class="${tab===k?'on':''}${locked?' locked':''}" onclick="go('${k}')"><span class="ni">${locked?'🔒':ic}</span>${nm}</button>`;}).join('')+'</nav>';
}
window.go=function(k){
  if(squadBuilding()&&(k==='points'||k==='team')){
    toast(settings.lang==='ar'?'🔒 كمّل فريقك الأول من الترانسفير، وبعدها يتفتح فريقي ونقاطي':'🔒 Finish your squad in Transfers first — My Team and My Points unlock after that');
    tab='transfers';render();window.scrollTo(0,0);return;
  }
  if(k==='points'){
    const c=comp();
    if(c&&c.id==='epl')fetchFpl();
    if(c){fetchMyRounds(c.id,false);
      if(isCafcc(c))refreshCafccLive(false);else refreshLeagueScoring(c.id,false);}
  }
  if(k==='challenges'&&compId!=='epl'){tab='points';render();window.scrollTo(0,0);return;}
  if(k==='leagues'&&compId==='epl')fetchFpl(true);
  if(k==='challenges'){challengeViewDate=null;refreshChallengeStats(true);refreshChallengeLeague(true);}
  tab=k;render();window.scrollTo(0,0);
};
window.changeComp=function(){compId='';localStorage.removeItem(userPrefix()+'mf-comp');tab='points';render();};
/* Entry background: Premier League + La Liga + Serie A stars, plus
   Mohamed Hany and Ali Maaloul photos supplied by the user filling the
   two empty spots. All embedded in the APK / PWA. */
const STARS_BG=[
 ['هالاند','stars/haaland.png'],['يامال','stars/yamal.png'],['لاوتارو','stars/lautaro.webp'],
 ['برونو','stars/bruno.png'],['مبابي','stars/mbappe.png'],['ديبالا','stars/dybala.webp'],
 ['ساكا','stars/saka.png'],['بيلينجهام','stars/bellingham.png'],['تورام','stars/thuram.webp'],
 ['بالمر','stars/palmer.png'],['رافينيا','stars/raphinha.png'],['باريلا','stars/barella.webp'],
 ['رايس','stars/rice.png'],['فينيسيوس','stars/vinicius.png'],['بوليسيتش','stars/pulisic.webp'],
 ['فان دايك','stars/vandijk.png'],['بيدري','stars/pedri.png'],['مودريتش','stars/modric.webp'],
 ['إيزاك','stars/isak.png'],['خوليان ألفاريز','stars/julian.png'],['يلديز','stars/yildiz.webp'],
 ['فودين','stars/foden.png'],['جابرييل','stars/gabriel.png'],['أوديجارد','stars/odegaard.png'],
 ['فيرتز','stars/wirtz.png'],['جاكسون','stars/jackson.png'],
 ['محمد هاني','stars/hany.png'],['علي معلول','stars/maaloul.png'],
];
function starsBgHtml(){
  return '<section class="starsHero" aria-label="نجوم الفانتازي"><div class="starsTitle">⭐ نجوم الفانتازي ⭐</div><div class="starsbg">'+STARS_BG.map(([nm,src],i)=>
    `<figure class="star s${i%7}"><img src="${src}" alt="${nm}"><figcaption>${nm}</figcaption></figure>`).join('')+'</div></section>';
}
function renderPicker(){
  $('#app').innerHTML=headerHtml()+`<main class="picker"><div class="pickerIn">${starsBgHtml()}<div class="hero"><img src="icon.jpg" alt="Mr. Fantasy"><h2>Mr. Fantasy</h2><p>${t().choose} — ${t().chooseSub}</p>${currentUser?`<p class="welcomeUser">${avatarHtml(currentProfile.name||currentUser,currentProfile.avatar)} 👑 ${esc(currentProfile.name||currentUser)}</p>`:''}</div>
  <div class="compgrid">${DATA.competitions.map(c=>`<button class="comp" onclick="pickComp('${c.id}')"><div class="ic"><img class="compLogo" src="logos/${c.id}.png" alt=""></div><div class="nm">${esc(c['name_'+settings.lang]||c.name_en)}</div><div class="ct">${c.teams.length} · ${c.players.length}</div></button>`).join('')}</div>
  <div class="panel glass"><h3>${t().settings}</h3>${settingsHtml(true)}</div></div></main>`;
}
window.pickComp=function(id){compId=id;localStorage.setItem(userPrefix()+'mf-comp',id);
  const c=comp(),s=getState(c);
  tab=!isComplete(c,s)?'transfers':'points';
  render();refreshData(false);refreshLeagueScoring(id,true);fetchMyRounds(id,true);if(isCafcc(c))refreshCafccLive(false);};

/* ---- Official FPL link (Team ID only, no password ever) ---- */
let fplData=undefined; /* undefined=not fetched, null=not linked */
let fplFetchAt=0,fplFetchBusy=false;
function fetchFpl(force){
  if(!hasServerSession()||fplFetchBusy)return;
  if(!force&&fplData!==undefined&&Date.now()-fplFetchAt<60000)return;
  fplFetchBusy=true;fplFetchAt=Date.now();
  apiFetch('/me/fpl').then(d=>{fplData=(d&&d.fpl)||null;
    /* Heal a squad imported before the importedAt flag existed:
       if the EPL squad is complete and matches the official picks,
       mark it imported so «نقاطي» is not locked as brand-new. */
    try{
      if(fplData&&fplData.picks&&fplData.picks.length===15){
        const c=DATA.competitions.find(x=>x.id==='epl'),st=getState(c);
        const byFpl=new Map(c.players.filter(pl=>pl.fplId!=null).map(pl=>[+pl.fplId,pl.id]));
        const picks=fplData.picks.map(pk=>({...pk,id:byFpl.get(+pk.element)})).filter(pk=>pk.id);
        if(picks.length===15){
          const pickIds=picks.map(pk=>pk.id);
          if(isComplete(c,st)&&pickIds.every(id=>st.squad.includes(id))){
            if(!st.importedAt){st.importedAt=Date.now();st.everComplete=true;
              delete st.teamCreatedAt;saveState(st,'epl');}
          }else if(!isComplete(c,st)&&(st.squad.every(id=>pickIds.includes(id))||st.squad.filter(id=>pickIds.includes(id)).length>=12)){
            /* Heal a squad broken by the old Lewis-Potter position:
               sanitize dropped the 6th defender, leaving 14 and
               «فريقي»/«نقاطي» locked. Rebuild the full official 15
               (XI/bench/captain/vice) from the linked picks. */
            st.squad=pickIds;
            st.xi=picks.filter(pk=>pk.position<=11).map(pk=>pk.id);
            st.bench=picks.filter(pk=>pk.position>11).map(pk=>pk.id);
            st.captain=(picks.find(pk=>pk.isCaptain)||{}).id||st.xi[0];
            st.vice=(picks.find(pk=>pk.isVice)||{}).id||st.xi[1];
            picks.forEach(pk=>{if(pk.sellingPrice!=null)st.buy[pk.id]=pk.sellingPrice;});
            if(fplData.bank!=null)st.bank=fplData.bank;
            st.importedAt=Date.now();st.everComplete=true;delete st.teamCreatedAt;
            saveState(st,'epl');
          }
        }
      }
    }catch(e){}
    render();}).catch(()=>{fplData=undefined;
      setTimeout(()=>fetchFpl(true),5000);})
    .finally(()=>{fplFetchBusy=false;});
}
let fplLeague=null; /* {kind,id,page,rows,...} official standings view */
function fplLeagueHtml(){
  const L=fplLeague;if(!L)return '';
  if(L.loading)return '<p class="note mt">بجيب ترتيب الدوري من الفانتازي الرسمي…</p>';
  const rows=(L.rows||[]).map(r=>`<div class="note" ${r.isMe?'style="font-weight:bold"':''}>${r.rank}. ${esc(r.teamName)} (${esc(r.manager)}) — جولة ${r.gwPoints!=null?r.gwPoints:'—'} · مجموع ${r.total!=null?r.total:'—'}${r.played!=null?' · لعب '+r.played+' كسب '+r.won+' اتعادل '+r.drawn+' خسر '+r.lost:''}${r.isMe?' ← انت':''}</div>`).join('');
  return `<div class="accountBox mt" style="display:block"><b>${L.kind==='h2h'?'⚔️':'🏆'} ${esc(L.name)} — الترتيب الرسمي FPL بنقطهم</b>
    <p class="note">ترتيبك ${L.myRank!=null?L.myRank:'—'}${L.rankCount?' من '+L.rankCount:''} · صفحة ${L.page} (كل صفحة 50 فريق)</p>
    ${rows||'<p class="note">مفيش صفوف في الصفحة دي.</p>'}
    <div class="flex mt">${L.page>1?`<button class="btn ghost small" onclick="openFplLeague('${L.kind}',${L.leagueId},${L.page-1})">الصفحة اللي فاتت</button>`:''}
    ${L.hasNext?`<button class="btn ghost small" onclick="openFplLeague('${L.kind}',${L.leagueId},${L.page+1})">الصفحة اللي جاية</button>`:''}
    <button class="btn ghost small" onclick="fplLeague=null;render()">اقفل الترتيب</button></div></div>`;
}
window.openFplLeague=async function(kind,id,page){
  fplLeague={loading:true,kind,leagueId:id,page:page||1};render();
  try{
    const d=await apiFetch('/me/fpl/league?kind='+kind+'&id='+id+'&page='+(page||1));
    fplLeague=d.league;render();
  }catch(e){fplLeague=null;render();toast((e&&e.message)||'مش قادر أجيب ترتيب الدوري');}
};
/* Full official Overall ranking (owner 2027-01-02: «مش لازم الناس
   تكون منزله اعرض كله») + his own official leagues with his friends
   («ودورياتي مجتش الي فيها انا وصحابي هناك»), both inside the
   Leagues tab of the EPL section, not only in Settings. */
let fplOverall=null; /* {loading,page,rows,hasNext,me,error} */
function fplOverallCached(page){
  try{const v=JSON.parse(localStorage.getItem(userPrefix()+'mf-overall-'+page));
    return v&&v.rows&&v.rows.length?v:null;}catch(e){return null;}
}
window.openFplOverall=async function(page){
  page=page||1;
  const cached=fplOverallCached(page);
  fplOverall=cached||{loading:true,page};render();
  try{
    const d=await apiFetch('/me/fpl/overall?page='+page);
    fplOverall=d.overall;
    try{localStorage.setItem(userPrefix()+'mf-overall-'+page,JSON.stringify(d.overall));}catch(e){}
    render();
  }catch(e){
    if(cached){fplOverall=cached;render();toast('الفانتازي الرسمي بطيء دلوقتي، دي آخر نسخة عندنا');}
    else{fplOverall={error:'الفانتازي الرسمي بطيء ومش بيرد دلوقتي، دوس حاول تاني كمان شوية',page};render();}
  }
};
window.openFplOverallMine=async function(){
  fplOverall={loading:true,page:1};render();
  try{
    const d=await apiFetch('/me/fpl/overall?mine=1');
    fplOverall=d.overall;render();
  }catch(e){fplOverall={error:'الفانتازي الرسمي بطيء ومش بيرد دلوقتي، دوس «روح لصفحتي» تاني كمان شوية',page:1};render();}
};
window.fplOverallGoPage=function(){
  const v=parseInt(String((($('#fplOverallPage')||{}).value)||'').replace(/[^\d]/g,''),10);
  if(!v||v<1){toast('اكتب رقم صفحة صحيح');return;}
  openFplOverall(v);
};
function fplOverallHtml(fg){
  if(!fplOverall&&hasServerSession()){fplOverall={loading:true,page:1};
    setTimeout(()=>openFplOverall(1),0);}
  const o=fplOverall||{loading:true,page:1};
  const me=o.me||(fg&&fg.me?{rank:fg.me.overallRank,total:fg.me.overallPts,
    gwPoints:fg.me.gwPoints,myPage:fg.me.overallRank?Math.max(1,Math.floor((fg.me.overallRank-1)/50)+1):null}:null);
  const head=`<h3>🌍 الترتيب العالمي FPL — كل الناس</h3><p class="note">واجهة v${MF_UI_VERSION}</p>
    <p class="note">ده ترتيب Overall الرسمي كله من الفانتازي الرسمي، كل اللي بيلعبوا فانتازي مش بس اللي منزّلين Mr. Fantasy، بنقطهم الرسمية. كل صفحة 50 فريق.</p>
    ${me&&me.rank?`<p class="note">ترتيبك العالمي الرسمي: <b>#${me.rank.toLocaleString('en')}</b>${me.participants?' من '+me.participants.toLocaleString('en'):''} · نقطك الرسمية <b>${me.total??'—'}</b></p>`
      :`<p class="note"><b>انت لسه مش رابط فريقك الرسمي.</b> اربطه من الإعدادات عشان نعلّم على صفك ونوديك لصفحتك على طول.</p>`}`;
  if(o.loading)return `<div class="panel">${head}<p class="note">بجيب الترتيب العالمي الرسمي…</p></div>`;
  if(o.error)return `<div class="panel">${head}<p class="note">${esc(o.error)}</p>
    <button class="btn ghost small" onclick="openFplOverall(${o.page||1})">حاول تاني</button></div>`;
  const rows=(o.rows||[]).map(r=>`<tr ${r.isMe?'style="font-weight:bold"':''}>
    <td>${r.rank!=null?r.rank.toLocaleString('en'):'—'}</td>
    <td style="text-align:right">${esc(r.teamName)}<br><span class="note">${esc(r.manager)}${r.isMe?' ← انت ⭐':''}</span></td>
    <td><b>${r.gwPoints??'—'}</b></td><td>${r.total??'—'}</td></tr>`).join('');
  return `<div class="panel">${head}
    <p class="note">صفحة ${o.page.toLocaleString('en')}${me&&me.participants?' من حوالي '+Math.ceil(me.participants/50).toLocaleString('en')+' صفحة':''}</p>
    ${rows?`<table><tr><th>الترتيب</th><th>الفريق والمدير</th><th>الجولة</th><th>المجموع</th></tr>${rows}</table>`
      :'<p class="note">مفيش فرق في الصفحة دي.</p>'}
    <div class="flex mt">
      ${o.page>1?`<button class="btn ghost small" onclick="openFplOverall(${o.page-1})">⬅️ اللي فاتت</button>`:''}
      ${o.hasNext?`<button class="btn ghost small" onclick="openFplOverall(${o.page+1})">اللي جاية ➡️</button>`:''}
      ${me&&me.myPage?`<button class="btn gold small" onclick="openFplOverallMine()">⭐ روح لصفحتي</button>`:''}
    </div>
    <div class="flex mt">
      <input id="fplOverallPage" type="number" inputmode="numeric" placeholder="رقم الصفحة" dir="ltr" style="max-width:140px">
      <button class="btn ghost small" onclick="fplOverallGoPage()">روح للصفحة</button>
    </div>
    <p class="note">ملحوظة: تساوي النقط ممكن يزحزح فريقك صفحة أو اتنين عن صفحته المحسوبة من ترتيبه، فلو ما لقيتش نفسك جرّب اللي قبلها واللي بعدها.</p>
  </div>`;
}
function fplMyLeaguesHtml(){
  fetchFpl();
  if(fplData===undefined)
    return `<div class="panel"><h3>🏆 دورياتي الرسمية — أنا وصحابي</h3>
      <p class="note">بجيب دورياتك من الفانتازي الرسمي…</p></div>`;
  if(!fplData)return `<div class="panel"><h3>🏆 دورياتي الرسمية — أنا وصحابي</h3>
    <p class="note"><b>انت لسه مش رابط فريقك الرسمي.</b> اربطه من الإعدادات وهتلاقي هنا كل دورياتك اللي انت وصحابك فيها بترتيبك فيها.</p></div>`;
  const leagues=(fplData.leagues||[]).filter(l=>+l.id!==314);
  const btns=leagues.map(l=>`<button class="btn ghost small" style="display:block;width:100%;text-align:right;margin-top:6px" onclick="openFplLeague('${l.kind}',${l.id})">${l.kind==='h2h'?'⚔️':'🏆'} ${esc(l.name)} — ترتيبك ${l.rank!=null?l.rank.toLocaleString('en'):'—'}${l.rankCount?' من '+l.rankCount.toLocaleString('en')+' مشارك':''}${l.points!=null?' · نقطك '+l.points:''}</button>`).join('');
  return `<div class="panel"><h3>🏆 دورياتي الرسمية — أنا وصحابي (${leagues.length})</h3>
    <p class="note">كل دورياتك في الفانتازي الرسمي، كلاسيك وواحد ضد واحد، دوس على أي دوري تشوف ترتيبه كامل وصفك مميز.</p>
    ${btns||'<p class="note">مفيش دوريات ظاهرة في حسابك الرسمي غير الترتيب العالمي.</p>'}
    ${fplLeagueHtml()}
  </div>`;
}
let fplFind=null; /* {loading} | {matches:[...]} easy-link results */
function fplFindHtml(){
  if(!fplFind)return '';
  if(fplFind.loading)return '<p class="note mt">بدور على فريقك في الترتيب العالمي الرسمي…</p>';
  if(!fplFind.matches||!fplFind.matches.length)
    return '<p class="note mt">مش لاقي فريق بالاسم ده حوالين ترتيبك 😕 راجع اسم الفريق زي ما هو مكتوب في الفانتازي والترتيب العالمي، وحاول تاني.</p>';
  return '<p class="note mt"><b>لقيت '+(fplFind.matches.length===1?'فريقك':'الفرق دي')+' — اتأكد إنه فريقك قبل الربط:</b></p>'+
    fplFind.matches.map(m=>`<div class="accountBox mt" style="display:block">
      <b>${esc(m.teamName)}</b> (${esc(m.manager)})<br>
      <span class="note">المجموع الرسمي ${m.total!=null?m.total:'—'} · نقط الجولة ${m.gwPoints!=null?m.gwPoints:'—'} · الترتيب العالمي ${m.rank!=null?m.rank:'—'}</span><br>
      <button class="btn gold small mt" onclick="linkFpl(${m.entry})">ده فريقي، اربطه ✅</button></div>`).join('');
}
window.findFplTeam=async function(){
  const teamName=((($('#fplTeamName')||{}).value)||'').trim();
  const overallRank=parseInt(String((($('#fplOverallRank')||{}).value)||'').replace(/[^\d]/g,''),10);
  if(teamName.length<2){toast('اكتب اسم فريقك زي ما هو في الفانتازي');return;}
  if(!overallRank){toast('اكتب ترتيبك العالمي الحالي');return;}
  fplFind={loading:true};render();
  try{
    const d=await apiFetch('/me/fpl/find',{method:'POST',body:{teamName,overallRank}});
    fplFind={matches:d.matches||[]};render();
    if(!fplFind.matches.length)toast('مش لاقي الفريق، راجع الاسم والترتيب');
  }catch(e){fplFind=null;render();toast((e&&e.message)||'مش قادر أدور دلوقتي');}
};
function fplBoxHtml(){
  fetchFpl();
  if(!fplData)return `<p class="note"><b>🔐 الدخول الموثق بالإيميل والباسورد:</b><br>
    ادخل بإيميل وباسورد حسابك في الفانتازي الرسمي عشان نثبت إن الفريق بتاعك ونقدر ننفذ خطتك على حسابك بتأكيد منك.
    الباسورد بيتبعت مشفر ومش بيتحفظ عندنا أبدًا. حماية موقع الدوري الإنجليزي ممكن تمنع الدخول من السيرفر وتطلب تحقق متصفح.</p>
    <label>إيميل الفانتازي الرسمي</label>
    <input id="fplLoginEmail" type="email" autocomplete="username" placeholder="name@example.com" dir="ltr">
    <label>باسورد الفانتازي الرسمي</label>
    <input id="fplLoginPassword" type="password" autocomplete="current-password" placeholder="••••••••" dir="ltr">
    <button class="btn gold small mt" onclick="loginFpl()">🔐 ادخل ووثّق فريقي</button>
    <p class="note mt">أو اربط للعرض بس من غير توثيق:</p>
    <p class="note">الربط برقم الفريق أو الاسم والترتيب للعرض بس و<b>غير موثق</b>، لأن البيانات دي عامة:</p>
    <p class="note mt"><b>الطريقة السهلة — مش عارف رقم فريقك؟</b><br>
    اكتب اسم فريقك زي ما هو مكتوب في الفانتازي وترتيبك العالمي الحالي
    (هتلاقيه في صفحة نقطك)، وهنلاقي فريقك وانت تأكد قبل الربط.</p>
    <label>اسم فريقك في الفانتازي</label>
    <input id="fplTeamName" type="text" placeholder="مثال: ليفربول زعيم انجلترا">
    <label>ترتيبك العالمي الحالي</label>
    <input id="fplOverallRank" type="number" inputmode="numeric" placeholder="مثال: 475451" dir="ltr">
    <button class="btn gold small mt" onclick="findFplTeam()">دور على فريقي 🔎</button>
    ${fplFindHtml()}
    <p class="note mt"><b>عندي رقم فريقي:</b> هتلاقيه في لينك فريقك على موقع الفانتازي:
    fantasy.premierleague.com/entry/<b>الرقم</b>/event/... الرقم اللي بعد entry هو رقم فريقك.</p>
    <label>رقم فريقك في الفانتازي (Team ID)</label>
    <input id="fplTeamId" type="number" inputmode="numeric" placeholder="مثال: 1234567" dir="ltr">
    <button class="btn gold small mt" onclick="linkFpl()">اربط فريقي الرسمي ⚽</button>`;
  const f=fplData;
  const chipName=n=>({wildcard:'وايلد كارد',freehit:'فري هيت',bboost:'بينش بوست','3xc':'تريبل كابتن'})[n]||n;
  const chipsLeft=(f.chipWindows||[]).filter(c=>!c.used&&
    (!f.gameweek||c.stopEvent>=f.gameweek));
  const leagues=(f.leagues||[]).map(l=>`<button class="btn ghost small" style="display:block;width:100%;text-align:right;margin-top:6px" onclick="openFplLeague('${l.kind}',${l.id})">${l.kind==='h2h'?'⚔️':'🏆'} ${esc(l.name)} — ترتيبك ${l.rank!=null?l.rank:'—'}${l.rankCount?' من '+l.rankCount:''}${l.points!=null?' · نقطك '+l.points:''}</button>`).join('');
  const rounds=(f.rounds||[]).slice().reverse().map(r=>`<div class="note">جولة ${r.event}: <b>${r.points}</b> نقطة · المجموع ${r.totalPoints} · ترتيبك العالمي ${r.overallRank||'—'}${r.transfers?' · ترانسفير '+r.transfers+(r.transfersCost?' (خصم '+r.transfersCost+')':''):''}</div>`).join('');
  return `<p class="note">${f.verified?'✅ <b>موثق بالدخول الرسمي</b>':'⚠️ <b>غير موثق</b> — مربوط للعرض بس'}<br>مربوط بفريق <b>${esc(f.teamName)}</b> (${esc(f.manager)}) ·
    نقط الجولة ${f.gameweek} الرسمية: <b>${f.gwPoints!=null?f.gwPoints:'—'}</b> ·
    المجموع الرسمي: <b>${f.totalPoints!=null?f.totalPoints:'—'}</b>${f.overallRank?' · ترتيبك العالمي '+f.overallRank:''}<br>
    ${f.teamValue!=null?'قيمة فريقك '+f.teamValue+' · البنك '+(f.bank!=null?f.bank:'—')+' · ':''}${f.totalTransfers!=null?'ترانسفيراتك '+f.totalTransfers+' · ':''}
    الخواص اللي لسه معاك: ${chipsLeft.length?chipsLeft.map(c=>chipName(c.name)+' (لحد جولة '+c.stopEvent+')').join('، '):'مفيش'}<br>
    دي بيانات الرسمي FPL، والترتيب العالمي في قسم الإنجليزي هو الترتيب العالمي FPL الرسمي بنقطهم دي نفسها، مفيش ترتيب تاني بنقط تانية يلخبطك.</p>
    <div class="flex mt"><button class="btn gold small" onclick="importFplSquad()">استورد تشكيلتي لقسم الإنجليزي ⬇️</button>
    <button class="btn ghost small" onclick="fplData=undefined;fplLeague=null;fetchFpl();render()">حدّث</button>
    <button class="btn danger small" onclick="unlinkFpl()">فك الربط</button></div>
    ${fplPlannerHtml()}
    <p class="note mt"><b>دورياتك الرسمية FPL (${(f.leagues||[]).length})</b> — دوس على أي دوري تشوف ترتيبه:</p>
    ${leagues||'<p class="note">مفيش دوريات ظاهرة في حسابك الرسمي.</p>'}
    ${fplLeagueHtml()}
    <details class="mt"><summary>نقطك جولة جولة في الفانتازي الرسمي</summary>${rounds}</details>`;
}
window.linkFpl=async function(givenId){
  const id=givenId||parseInt((($('#fplTeamId')||{}).value||''),10);
  if(!id){toast('اكتب رقم فريقك في الفانتازي الأول');return;}
  try{
    const d=await apiFetch('/me/fpl/link',{method:'POST',body:{teamId:id}});
    fplData=d.fpl;fplFind=null;fplPlan=null;fplPlanLoaded=false;fplMarket=null;render();
    toast('اتربط فريقك الرسمي ⚽ '+((d.fpl&&d.fpl.teamName)||''));
  }catch(e){toast((e&&e.message)||'مش قادر أربط الفريق');}
};
window.loginFpl=async function(){
  const email=(($('#fplLoginEmail')||{}).value||'').trim();
  const pwEl=$('#fplLoginPassword');const password=(pwEl||{}).value||'';
  if(!email||!password){toast('اكتب إيميل وباسورد الفانتازي الرسمي');return;}
  try{
    const d=await apiFetch('/me/fpl/login',{method:'POST',body:{email,password}});
    if(pwEl)pwEl.value='';
    fplData=d.fpl;fplFind=null;fplPlan=null;fplPlanLoaded=false;fplMarket=null;render();
    toast('اتوثق فريقك الرسمي ✅ '+((d.fpl&&d.fpl.teamName)||''));
  }catch(e){if(pwEl)pwEl.value='';toast((e&&e.message)||'الدخول الرسمي ما كملش');}
};
window.applyFplPlan=async function(){
  const st=fplPlanStats();
  if(!confirm('تنفيذ الخطة على حسابك الرسمي في الفانتازي؟ الخصم '+st.hit+' نقطة، و'+st.transfers+' ترانسفير. مش هيتنفذ غير بتأكيدك ده.'))return;
  try{
    await fplSavePlan();
    const d=await apiFetch('/me/fpl/apply-plan',{method:'POST',body:{confirm:true,expectedHit:st.hit}});
    toast(d.message||'اتنفذت الخطة على حسابك الرسمي ✅');
    fplData=undefined;fplPlan=null;fplPlanLoaded=false;fetchFpl();render();
  }catch(e){toast((e&&e.message)||'مش قادر أنفذ الخطة دلوقتي');}
};
window.unlinkFpl=async function(){
  try{await apiFetch('/me/fpl/unlink',{method:'POST',body:{}});fplData=null;fplPlan=null;fplPlanLoaded=false;fplMarket=null;render();
    toast('اتفك ربط الفانتازي الرسمي');}catch(e){toast('مش قادر أفك الربط دلوقتي');}
};
window.importFplSquad=function(){
  const f=fplData;if(!f||!f.picks||!f.picks.length){toast('مفيش تشكيلة مستوردة لسه');return;}
  /* Import is allowed any time, including during a running round
     (owner 2027-01-02): it is his real official team, and after
     import he goes straight to «نقاطي» with the live points. */
  const c=DATA.competitions.find(x=>x.id==='epl');
  const byFpl=new Map(c.players.filter(pl=>pl.fplId!=null).map(pl=>[+pl.fplId,pl]));
  const matched=[],unmatched=[];
  f.picks.slice().sort((a,b)=>a.position-b.position).forEach(pk=>{
    const pl=byFpl.get(+pk.element);
    if(pl)matched.push({pl,pk});else unmatched.push(pk.name);});
  /* Official FPL positions rule (owner correction 2027-01-02:
     Lewis-Potter is a midfielder in FPL, not a defender here).
     Import only a complete legal 15 (2 GK / 5 DEF / 5 MID / 3 FWD
     by official element_type); otherwise refuse clearly and never
     leave a broken squad with My Team / My Points locked. */
  const need={1:2,2:5,3:5,4:3},have={1:0,2:0,3:0,4:0};
  matched.forEach(m=>{const pos=m.pk.pos||m.pl.pos;if(have[pos]!=null)have[pos]++;});
  const formationOk=[1,2,3,4].every(pos=>have[pos]===need[pos]);
  if(f.picks.length!==15||matched.length!==15||!formationOk){
    toast('الاستيراد ما كملش: لازم 15 لاعب كاملين (2 حارس و5 دفاع و5 وسط و3 هجوم) بمراكز الفانتازي الرسمي، ومش هسيبلك فريق مكسور.'+
      (unmatched.length?' اللي ما اتطابقش عندنا: '+unmatched.join('، '):'')+
      ' جرّب تحديث الربط وبعدين الاستيراد تاني.');
    return;
  }
  matched.forEach(m=>{if(m.pk.pos)m.pl.pos=m.pk.pos;});
  const s=getState(c);
  s.squad=matched.map(m=>m.pl.id);
  s.xi=matched.filter(m=>m.pk.position<=11).map(m=>m.pl.id);
  s.bench=matched.filter(m=>m.pk.position>11).map(m=>m.pl.id);
  const cap=matched.find(m=>m.pk.isCaptain),vice=matched.find(m=>m.pk.isVice);
  s.captain=cap?cap.pl.id:null;s.vice=vice?vice.pl.id:null;
  s.buy={};matched.forEach(m=>{s.buy[m.pl.id]=m.pk.sellingPrice!=null?m.pk.sellingPrice:m.pl.price;});
  s.bank=round1(100-matched.reduce((a,m)=>a+s.buy[m.pl.id],0));
  s.importedAt=Date.now();s.everComplete=true;delete s.teamCreatedAt;
  saveState(s,'epl');
  toast('استوردت تشكيلتك لقسم الإنجليزي ✅ وترتيبك العالمي هو ترتيب FPL الرسمي ('+matched.length+' لاعب)'+
    (unmatched.length?' — ما اتطابقش: '+unmatched.join('، '):''));
  /* Straight to «نقاطي» — not Transfers (owner 2027-01-02). */
  compId='epl';localStorage.setItem(userPrefix()+'mf-comp','epl');
  tab='points';render();window.scrollTo(0,0);
  fetchMyRounds('epl',true);refreshLeagueScoring('epl',true);refreshData(false);
};
/* ---- FPL team planner: manage the imported official team ----
   Pitch + captain/vice + swaps + planned transfers (bank, free
   transfers, hit) + chip, saved on our server. Planning only:
   nothing is ever sent to the official FPL account (no password
   exists here), and the UI says so. */
let fplPlan=null; /* {picks:[{element,position,isCaptain,isVice}],chip} */
let fplMarket=null,fplPlanLoaded=false,fplSel=null,fplSwap=false,fplTransferOut=null;
function fplPlanInit(){
  if(fplPlanLoaded||!fplData)return;
  fplPlanLoaded=true;
  apiFetch('/me/fpl/plan').then(d=>{
    fplMarket=d.market||[];
    if(d.plan&&d.plan.picks)fplPlan={picks:d.plan.picks,chip:d.plan.chip||null,saved:d.plan};
    else fplPlan={picks:(fplData.picks||[]).map(p=>({element:p.element,position:p.position,isCaptain:p.isCaptain,isVice:p.isVice})),chip:null};
    render();
  }).catch(()=>{fplPlanLoaded=false;});
}
function fplPlayer(el){
  const orig=(fplData.picks||[]).find(p=>p.element===el);
  const m=(fplMarket||[]).find(x=>x.element===el);
  return Object.assign({},m||{},orig||{},{element:el,
    name:(orig&&orig.name)||(m&&m.name)||('#'+el),
    pos:(orig&&orig.pos)||(m&&m.pos),team:(orig&&orig.team)||(m&&m.team)||'',
    price:(m&&m.price!=null)?m.price:(orig&&orig.price)});
}
function fplPlanStats(){
  const f=fplData,orig=new Map((f.picks||[]).map(p=>[p.element,p]));
  const cur=new Set(fplPlan.picks.map(p=>p.element));
  const out=[...orig.keys()].filter(el=>!cur.has(el));
  const inn=[...cur].filter(el=>!orig.has(el));
  const sell=out.reduce((a,el)=>a+(orig.get(el).sellingPrice||0),0);
  const buy=inn.reduce((a,el)=>a+(fplPlayer(el).price||0),0);
  const bank=Math.round(((f.bank||0)+sell-buy)*10)/10;
  const ft=f.freeTransfers||1;
  const hit=(fplPlan.chip==='wildcard'||fplPlan.chip==='freehit')?0:
    Math.max(0,inn.length-ft)*4;
  return{bank,ft,transfers:inn.length,hit,
    out:out.map(el=>orig.get(el).name),inn:inn.map(el=>fplPlayer(el).name)};
}
function fplFormationOk(picks){
  const c={};picks.filter(p=>p.position<=11).forEach(p=>{
    const pos=fplPlayer(p.element).pos;c[pos]=(c[pos]||0)+1;});
  return c[1]===1&&(c[2]||0)>=3&&(c[3]||0)>=2&&(c[4]||0)>=1;
}
window.fplTap=function(el){
  if(fplSwap&&fplSel&&fplSel!==el){
    const a=fplPlan.picks.find(p=>p.element===fplSel);
    const b=fplPlan.picks.find(p=>p.element===el);
    const pa=a.position;a.position=b.position;b.position=pa;
    if(!fplFormationOk(fplPlan.picks)){
      const pb=a.position;a.position=b.position;b.position=pb;
      toast('التبديل ده يبوظ التشكيلة، لازم حارس و3 دفاع و2 وسط ومهاجم على الأقل');
    }else{
      /* captain/vice must stay starters */
      [a,b].forEach(p=>{if(p.position>11){p.isCaptain=false;p.isVice=false;}});
      if(!fplPlan.picks.some(p=>p.isCaptain)){
        const xi=fplPlan.picks.filter(p=>p.position<=11).sort((x,y)=>x.position-y.position);
        if(xi[0])xi[0].isCaptain=true;}
      if(!fplPlan.picks.some(p=>p.isVice)){
        const xi=fplPlan.picks.filter(p=>p.position<=11&&!p.isCaptain);
        if(xi[0])xi[0].isVice=true;}
      toast('اتبدلوا ✅');
    }
    fplSwap=false;fplSel=null;render();return;
  }
  fplSel=(fplSel===el?null:el);render();
};
window.fplSetCap=function(el,vice){
  fplPlan.picks.forEach(p=>{
    if(vice){if(p.element===el){p.isVice=true;p.isCaptain=false;}else p.isVice=false;}
    else{if(p.element===el){p.isCaptain=true;p.isVice=false;}else p.isCaptain=false;}
  });
  if(!fplPlan.picks.some(p=>p.isCaptain))fplPlan.picks.find(p=>p.position<=11&&!p.isVice).isCaptain=true;
  if(!fplPlan.picks.some(p=>p.isVice))fplPlan.picks.find(p=>p.position<=11&&!p.isCaptain).isVice=true;
  render();
};
window.fplDoTransfer=function(inEl){
  const pk=fplPlan.picks.find(p=>p.element===fplTransferOut);
  if(!pk)return;
  const club=fplPlayer(inEl).team;
  const sameClub=fplPlan.picks.filter(p=>p.element!==fplTransferOut&&
    fplPlayer(p.element).team===club).length;
  if(sameClub>=3){toast('عندك 3 لعيبة من '+club+' خلاص، ده الحد الأقصى');return;}
  pk.element=inEl;fplTransferOut=null;fplSel=inEl;render();
};
window.fplSavePlan=async function(){
  try{
    const d=await apiFetch('/me/fpl/plan',{method:'POST',
      body:{picks:fplPlan.picks,chip:fplPlan.chip}});
    fplPlan.saved=d.plan;render();
    toast('اتحفظت خطتك على السيرفر ✅ ترانسفير '+d.plan.transfers+
      (d.plan.hit?' · خصم '+d.plan.hit:' · من غير خصم')+' · البنك '+d.plan.bank);
  }catch(e){toast((e&&e.message)||'مش قادر أحفظ الخطة');}
};
window.fplResetPlan=async function(){
  try{await apiFetch('/me/fpl/plan',{method:'DELETE'});}catch(e){}
  fplPlan={picks:(fplData.picks||[]).map(p=>({element:p.element,position:p.position,isCaptain:p.isCaptain,isVice:p.isVice})),chip:null};
  fplSel=null;fplSwap=false;fplTransferOut=null;render();
  toast('رجعت لتشكيلتك الرسمية زي ما هي');
};
function fplPlannerHtml(){
  fplPlanInit();
  const f=fplData;
  if(!fplPlan||!fplMarket)return '<p class="note mt">بجهز ملعب فريقك الرسمي…</p>';
  const st=fplPlanStats();
  const dl=f.nextDeadline?new Date(f.nextDeadline):null;
  const dlTxt=dl?dl.toLocaleString('ar-EG',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}):'—';
  const card=pk=>{
    const p=fplPlayer(pk.element);
    const sel=fplSel===pk.element;
    return `<button onclick="fplTap(${pk.element})" style="flex:1;min-width:56px;max-width:92px;background:${sel?'#f5c542':'rgba(0,0,0,.55)'};color:${sel?'#111':'#fff'};border:1px solid ${sel?'#f5c542':'rgba(255,255,255,.35)'};border-radius:10px;padding:6px 2px;font-size:11px;line-height:1.35">
      <b>${esc(p.name)}</b>${pk.isCaptain?' ©':''}${pk.isVice?' Ⓥ':''}<br>
      <span style="opacity:.85">${esc(p.team)} · ${p.price!=null?p.price:'—'}</span><br>
      <span style="opacity:.7">${esc(p.nextOpp||'')}</span>
      ${p.status&&p.status!=='a'?'<br>⚠️ '+(p.chance!=null?p.chance+'%':''):''}</button>`;
  };
  const row=pos=>`<div style="display:flex;gap:6px;justify-content:center;margin:6px 0">${
    fplPlan.picks.filter(p=>p.position<=11&&fplPlayer(p.element).pos===pos)
      .sort((a,b)=>a.position-b.position).map(card).join('')}</div>`;
  const bench=fplPlan.picks.filter(p=>p.position>11)
    .sort((a,b)=>a.position-b.position).map(card).join('');
  const selPk=fplPlan.picks.find(p=>p.element===fplSel);
  const selHtml=selPk?`<div class="flex mt" style="flex-wrap:wrap;gap:6px">
    <b>${esc(fplPlayer(selPk.element).name)}</b>
    ${selPk.position<=11?`<button class="btn gold small" onclick="fplSetCap(${selPk.element},false)">© كابتن</button>
    <button class="btn ghost small" onclick="fplSetCap(${selPk.element},true)">Ⓥ نائب</button>`:''}
    <button class="btn ghost small" onclick="fplSwap=true;toast('دوس على اللاعب اللي هيبدل معاه')">🔁 بدّل</button>
    <button class="btn ghost small" onclick="fplTransferOut=${selPk.element};render()">↔️ ترانسفير بره</button></div>`:'';
  let transferHtml='';
  if(fplTransferOut){
    const outP=fplPlayer(fplTransferOut);
    const q=((document.getElementById('fplSearch')||{}).value||'').toLowerCase();
    const list=(fplMarket||[]).filter(m=>m.pos===outP.pos&&
      !fplPlan.picks.some(p=>p.element===m.element)&&
      (!q||m.name.toLowerCase().includes(q)))
      .sort((a,b)=>b.price-a.price).slice(0,40)
      .map(m=>`<button class="btn ghost small" style="display:block;width:100%;text-align:right;margin-top:4px" onclick="fplDoTransfer(${m.element})">${esc(m.name)} (${esc(m.team)}) · ${m.price} · نقط ${m.totalPoints}${m.status!=='a'?' ⚠️':''}</button>`).join('');
    transferHtml=`<div class="accountBox mt" style="display:block"><b>↔️ اختار بديل ${esc(outP.name)}</b>
      <input id="fplSearch" type="text" placeholder="دور على لاعب…" oninput="render()" value="${esc(q)}">
      ${list||'<p class="note">مفيش لعيبة مطابقة.</p>'}
      <button class="btn ghost small mt" onclick="fplTransferOut=null;render()">إلغاء</button></div>`;
  }
  const chipName=n=>({wildcard:'وايلد كارد',freehit:'فري هيت',bboost:'بينش بوست','3xc':'تريبل كابتن'})[n]||n;
  const chips=(f.chipWindows||[]).filter(c=>!c.used&&f.nextGameweek>=c.startEvent&&f.nextGameweek<=c.stopEvent);
  return `<div class="accountBox mt" style="display:block">
    <b>🏟️ إدارة فريقك الرسمي — جولة ${f.nextGameweek||'—'}</b>
    <p class="note">ديدلاين الجولة الجاية: <b>${dlTxt}</b> · البنك (تقدير بسعر البيع الحالي) <b>${st.bank}</b> ·
    ترانسفيرات مجانية (تقدير): <b>${st.ft}</b> · ترانسفيرات الخطة: <b>${st.transfers}</b>${st.hit?' · خصم <b>'+st.hit+'</b> نقطة':' · من غير خصم'}<br>
    ${st.transfers?'بره: '+st.out.map(esc).join('، ')+' ← جوه: '+st.inn.map(esc).join('، ')+'<br>':''}
    ${f.verified?'انت موثق بالدخول الرسمي، تقدر تنفذ الخطة على حسابك الرسمي بزرار التنفيذ وبعد تأكيد الخصم.':'دي خطة تخطيط عندنا بس و<b>مش بتتبعت لحسابك الرسمي</b> لأن ربطك غير موثق. وثّق بالدخول بالإيميل والباسورد أو نفّذها بنفسك على موقع الفانتازي قبل الديدلاين.'}</p>
    <div style="background:linear-gradient(#14532d,#166534);border-radius:14px;padding:10px 6px">
      ${row(1)}${row(2)}${row(3)}${row(4)}
      <div style="border-top:1px dashed rgba(255,255,255,.4);margin-top:8px;padding-top:4px">
      <div style="text-align:center;color:#fff;font-size:11px">الدكة</div>
      <div style="display:flex;gap:6px;justify-content:center;margin:6px 0">${bench}</div></div>
    </div>
    ${selHtml}${transferHtml}
    <div class="flex mt" style="flex-wrap:wrap;gap:6px;align-items:center">
      <label style="margin:0">خاصية الخطة:</label>
      <select onchange="fplPlan.chip=this.value||null;render()">
        <option value="">من غير خاصية</option>
        ${chips.map(c=>`<option value="${c.name}" ${fplPlan.chip===c.name?'selected':''}>${chipName(c.name)}</option>`).join('')}
      </select>
      <button class="btn gold small" onclick="fplSavePlan()">💾 احفظ الخطة</button>
      ${f.verified?'<button class="btn gold small" onclick="applyFplPlan()">🚀 نفّذ على حسابي الرسمي</button>':''}
      <button class="btn ghost small" onclick="fplResetPlan()">↩️ ارجع للرسمي</button>
    </div>
    ${fplPlan.saved?'<p class="note">فيه خطة محفوظة على السيرفر للجولة دي ✅</p>':''}
  </div>`;
}
function settingsHtml(inPicker){
  return `${currentUser?`<div class="accountBox"><span class="profileHead">${avatarHtml(currentProfile.name||currentUser,currentProfile.avatar)}<span><b>${esc(currentProfile.name||'')}</b><br><small dir="ltr">${esc(currentUser)}</small></span></span><button class="btn danger small" onclick="logout()">تسجيل الخروج</button></div>
  <div class="accountBox" style="display:block"><b>صورتك واسمك في الدوريات</b>
    <div class="avatarPick mt"><span id="avatarPreview">${avatarHtml(currentProfile.name||currentUser,pendingAvatar||currentProfile.avatar,'big')}</span>
    <label class="btn ghost small avatarBtn">غيّر صورتك<input type="file" accept="image/*" hidden onchange="pickAvatar(this)"></label></div>
    <label>الاسم</label><input id="profileName" type="text" value="${esc(currentProfile.name||'')}" placeholder="اسمك في الدوري">
    <button class="btn gold small mt" onclick="saveProfile()">حفظ الاسم والصورة</button></div>
  <div class="accountBox" style="display:block"><b>⚽ ربط فانتازي الدوري الإنجليزي الرسمي (FPL)</b>
    ${fplBoxHtml()}</div>
  <div class="accountBox" style="display:block"><b>🔑 كود الاستعادة الشخصي</b>
    <p class="note">لو ما حفظتش الكود اللي ظهر وقت إنشاء الحساب، اعمل كود جديد بباسوردك الحالي واحفظه عندك. الكود الجديد يلغي القديم.</p>
    <label>باسوردك الحالي</label>
    <div class="pwWrap"><input id="recoveryPw" type="password" autocomplete="current-password" placeholder="••••••••" dir="ltr">
    <button type="button" class="pwEye" onclick="togglePw('recoveryPw',this)" aria-label="إظهار الباسورد">👁️</button></div>
    <button class="btn gold small mt" onclick="generateRecoveryCode()">اعمل كود استعادة جديد</button></div>`:''}${claimBoxHtml()}<label>${t().language}</label>
  <select onchange="setLang(this.value)">
    ${[['ar','العربية'],['en','English'],['de','Deutsch'],['es','Español'],['fr','Français']].map(([v,n])=>`<option value="${v}" ${settings.lang===v?'selected':''}>${n}</option>`).join('')}
  </select>
  <div class="flex mt"><button class="btn ghost" onclick="showOnboarding(true)">🎓 ${settings.lang==='ar'?'شوف شرح البداية تاني':'Replay the quick tour'}</button></div>
  <label>${t().theme}</label>
  <div class="flex"><button class="btn ${settings.theme==='sunny'?'gold':'ghost'}" onclick="setTheme('sunny')">☀️ ${t().sunny}</button>
  <button class="btn ${settings.theme==='dark'?'gold':'ghost'}" onclick="setTheme('dark')">🌙 ${t().dark}</button></div>
  ${inPicker?'':`  <p class="note">${t().updated}: ${esc(DATA.generatedAt||'')} · ${esc(comp().source||'')}</p>
  ${comp().id==='cafcc'?'<p class="note">قسم الكونفدرالية بقوانين خاصة وأسعار ونقط صاحب الدوري (449 لاعبًا)؛ كل اللاعبين بتيشيرت النادي.</p><button class="btn gold small" onclick="showCafccRules()">📜 قوانين الكونفدرالية</button>':(comp().estimated?`<p class="note">${t().estimated}</p>`:'')}
  <p class="note">${t().localLeagues}</p>`}`;
}
window.setLang=function(v){settings.lang=v;saveSettings();render();};
window.setTheme=function(v){settings.theme=v;saveSettings();render();};
function totalPoints(c,s){
  if(!isComplete(c,s))return s.squad.reduce((a,id)=>a+gwPoints(c,playerOf(c,id)),0);
  const cap=s.captain&&playerOf(c,s.captain)?gwPoints(c,playerOf(c,s.captain)):0;
  if(isCafcc(c)){
    const cf=ensureCafcc(s);
    const xiSum=s.xi.reduce((a,id)=>a+gwPoints(c,playerOf(c,id)),0);
    const benchSum=s.bench.reduce((a,id)=>a+gwPoints(c,playerOf(c,id)),0);
    const triple=cf.tripleGroups.active||cf.tripleKO.active;
    return xiSum+Math.ceil(benchSum/2)+cap*(triple?2:1);
  }
  let ids=[...s.xi];if(s.chips.bp.active)ids=[...ids,...s.bench];
  let sum=ids.reduce((a,id)=>a+gwPoints(c,playerOf(c,id)),0);
  sum+=cap*(s.chips.tc.active?2:1);
  return sum;
}
function chipsHtml(s,keys){
  const names={tc:t().triple,bp:t().benchBoost,fh:t().freeHit,wc:t().wildcard};
  return '<div class="chips">'+keys.map(k=>{const ch=s.chips[k];
    return `<button class="chip ${ch.active?'on':''} ${ch.used&&!ch.active?'used':''}" ${ch.used&&!ch.active?'disabled':''} onclick="toggleChip('${k}')">${names[k]}<small>${ch.active?t().active:(ch.used?t().used:'')}</small></button>`;}).join('')+'</div>';
}
window.toggleChip=function(k){
  const c=comp(),s=getState(c);const ch=s.chips[k];
  if(ch.used&&!ch.active)return;
  ch.active=!ch.active;if(ch.active)ch.used=true;
  saveState(s);render();
};
let splashDone=false,splashTimer=null;
function renderSplash(){
  $('#app').innerHTML=`<main class="splash" onclick="skipSplash()">${starsBgHtml()}
  <div class="splashBrand"><img src="icon.jpg" alt="Mr. Fantasy"><h2>Mr. Fantasy</h2>
  <p>👑 دوري النجوم</p><div class="splashBar"><span></span></div></div></main>`;
  if(!splashTimer)splashTimer=setTimeout(()=>{splashDone=true;render();},4500);
}
window.skipSplash=function(){if(splashTimer)clearTimeout(splashTimer);splashDone=true;render();};
function render(){
  inject41Styles();
  if(!splashDone){renderSplash();return;}
  saveSettings();
  if(!currentUser){renderAuth();return;}
  if(!compId||!comp()){renderPicker();return;}
  const c=comp(),s=getState(c);
  if(!isComplete(c,s)&&(tab==='points'||tab==='team'))tab='transfers';
  if(tab==='challenges'&&c.id!=='epl')tab='points'; /* owner 2027-01-01: challenges tab in Premier League section only */
  let body='';
  if(tab==='points'){
    const building=!isComplete(c,s);
    const gate=building?null:pointsGate(c,s);
    fetchMyRounds(c.id,false);
    const rounds=myRounds(c.id);
    const rIdx=rounds.length?myRoundIdx(c.id,rounds):-1;
    const selRound=rIdx>=0?rounds[rIdx]:null;
    const hasPast=rounds.some(r=>r.label==='previous'&&r.total!=null);
    if(!building&&selRound&&(selRound.label!=='current'||(gate&&gate.locked))){
      body=myRoundViewHtml(c,rounds,rIdx,gate);
    }else if(gate&&gate.locked&&!hasPast){
      const when=gate.opensAt?gate.opensAt.toLocaleString(settings.lang==='ar'?'ar-EG':settings.lang,{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'';
      body=`<div class="panel" style="text-align:center;padding:28px 16px">
        <div style="font-size:44px">🔒</div>
        <h3>${settings.lang==='ar'?'نقاطي هتتفتح مع بداية الجولة':'My Points opens when the round starts'}</h3>
        <p class="note">${settings.lang==='ar'?('النقاط هتبدأ تتحسب وتظهر من أول ماتش في الجولة الجاية'+(when?' ('+when+')':'')+'. لحد ما الجولة تبدأ رتّب تشكيلتك والكابتن من «فريقي».'):('Points start counting and showing from the first match of the next round'+(when?' ('+when+')':'')+'. Until then, set your lineup and captain in My Team.')}</p>
        <button class="btn gold" onclick="go('team')">${t().team}</button></div>`;
    }else{
    const vs=pointsViewState(c,s);
    const anyLive=vs.squad.some(id=>isLive(c,playerOf(c,id).team));
    const frozenNote=isCafcc(c)&&JSON.stringify([vs.squad,vs.xi,vs.captain])!==JSON.stringify([s.squad,s.xi,s.captain])
      ?`<p class="note">📌 دي تشكيلة الجولة اللي بتتحسب نقطها دلوقتي. تعديلاتك اللي عملتها بعد الديدلاين للجولة الجاية، وهتلاقيها في «فريقي».</p>`:'';
    body=`${myRoundSelectorHtml(c.id,rounds,rIdx)}<div class="stats">
      <div class="stat"><b>${totalPoints(c,vs)}</b><span>${settings.lang==='ar'?'نقط الجولة الحالية':'Current round points'}</span></div>
      <div class="stat"><b>${fmt(s.bank)}</b><span>${t().bank}</span></div>
      <div class="stat"><b>${s.free}</b><span>${t().free}</span></div></div>
      <p class="note">${anyLive?'<span class="liveTag">'+t().live+'</span>':t().noLive}</p>
      ${frozenNote}
      ${building?`<div class="panel"><h3>👕 حط لاعيبتك بنفسك (${s.squad.length}/15)</h3><p class="note">مفيش ملء تلقائي. دوس على أي خانة + واختار اللاعب اللي يعجبك في كل مركز، وبعد ما تكمل 15 لاعب رتّب الأساسيين والدكة والكابتن من «فريقي».</p></div>`:''}
      ${isCafcc(c)?cafccBannerHtml(c,s):''}
      <div class="flex" style="margin:10px 0"><button class="btn gold" onclick="shareSquadImage()">📸 ${settings.lang==='ar'?'شارك تشكيلتي ونقطي كصورة':'Share my squad & points as image'}</button></div>
      ${pitchHtml(c,vs,'points')}`;
    }
  }else if(tab==='team'){
    const capP=s.captain?playerOf(c,s.captain):null, viceP=s.vice?playerOf(c,s.vice):null;
    body=`<div class="panel"><h3>${t().team}</h3>${isCafcc(c)?cafccChipsHtml(c,s):chipsHtml(s,['tc','bp','fh','wc'])}
      ${isComplete(c,s)?`<p class="note">✋ اسحب أي لاعب وحطه على لاعب تاني عشان تبدل بين الأساسيين والدكة، أو دوس عليه للتبديل والكابتن ونائب الكابتن.</p>
      <div class="flex"><span class="stat"><b>${capP?esc(capP.name):'—'}</b><span>© ${t().captain}</span></span>
      <span class="stat"><b>${viceP?esc(viceP.name):'—'}</b><span>Ⓥ ${t().vice}</span></span></div>
      ${!capP||!viceP?'<p class="note">⚠️ اختار الكابتن ونائب الكابتن بنفسك بالضغط على لاعب أساسي.</p>':''}`
      :`<p class="note">حط لاعيبتك بنفسك (${s.squad.length}/15) — دوس على خانة + واختار.</p>`}
      </div>
      ${alertsBannerHtml(c)}<div class="flex" style="margin:10px 0"><button class="btn gold" onclick="shareSquadImage()">📸 ${settings.lang==='ar'?'شارك تشكيلتي كصورة':'Share my squad as image'}</button></div>${pitchHtml(c,s,'team')}`;
  }else if(tab==='transfers'){
    ensureTransferWork(c,s);
    const cost=transferCost(c,s);
    body=`<div class="panel">${isCafcc(c)?cafccBannerHtml(c,s)+cafccChipsHtml(c,s):'<div class="chips">'+chipsHtml(s,['fh','wc'])+'</div>'}
      <div class="stats mt"><div class="stat"><b>${fmt(transferWork.bank)}</b><span>${t().bank}</span></div>
      <div class="stat"><b>${s.free}</b><span>${t().free}</span></div>
      <div class="stat"><b>${cost} ${t().pts}</b><span>${t().cost}</span></div>
      <div class="stat"><b>${transferWork.slots.filter(x=>x.id).length}/15</b><span>${t().team}</span></div></div>
      <div class="mt flex"><button class="btn gold" onclick="confirmTransfers()">${t().confirm}</button>
      <button class="btn ghost" onclick="resetTransfers()">${t().reset}</button></div></div>
      ${pitchHtml(c,s,'transfers')}`;
  }else if(tab==='challenges'){
    body=challengesHtml(c,s);
  }else if(tab==='leagues'){
    body=leaguesHtml(c,s);
  }else if(tab==='fixtures'){
    refreshInsights(false,c.id);
    body=fixturesHtml(c);
  }else if(tab==='table'){
    body=tableHtml(c);
  }else if(tab==='settings'){
    body=`<div class="panel"><h3>${t().settings}</h3>${settingsHtml(false)}</div>`;
  }
  $('#app').innerHTML=headerHtml()+'<main>'+body+'</main>'+navHtml();
  if(tab==='team')attachDrag(c,s);
  maybeShowOnboarding();
}
/* ---------- player tap / profile ---------- */
window.playerTap=function(id,mode){
  if(Date.now()-(window._dragEndedAt||0)<350)return; // a drag just finished, not a tap
  const c=comp(),s=mode==='points'?pointsViewState(c,getState(c)):getState(c),p=playerOf(c,id);
  let actions='';
  if(mode==='team'&&isComplete(c,s)){
    const inXI=s.xi.includes(id);
    actions=`<div class="flex mt">
      <button class="btn small" ${inXI?'':'disabled'} onclick="setCaptain('${id}')">© ${t().makeCap}</button>
      <button class="btn small ghost" ${inXI?'':'disabled'} onclick="setVice('${id}')">Ⓥ ${t().makeVice}</button>
      <button class="btn small ghost" onclick="swapMenu('${id}')">⇄ ${t().swap}</button>
      <button class="btn small ghost" onclick="profile('${id}')">${t().profile}</button></div>
      ${inXI?'':'<p class="note">الكابتن ونائبه من الأساسيين بس — بدّله مع أساسي الأول أو اسحبه.</p>'}`;
  }else{
    actions=`<div class="flex mt"><button class="btn small" onclick="profile('${id}')">${t().profile}</button></div>`;
  }
  let breakdown='';
  if(mode==='points'&&(isCafcc(c)||c.scoringActive||p.matchStats||(p.pointsBreakdown&&p.pointsBreakdown.length))){
    const lines=[...((Array.isArray(p.pointsBreakdown)&&p.pointsBreakdown.length)?p.pointsBreakdown:(p.matchStats?cafccPointsBreakdown(p,p.matchStats):[]))];
    const total=gwPoints(c,p);
    const linesSum=lines.reduce((a,l)=>a+(+l.pts||0),0);
    if(lines.length&&linesSum!==total)
      lines.push({label:isCafcc(c)?'نقط إضافية من صاحب الدوري':'باقي نقط الجولة',pts:total-linesSum});
    breakdown='<h4>تفصيل نقط الجولة</h4>'+(lines.length?
      lines.map(l=>`<div class="flex" style="justify-content:space-between"><span>${esc(l.label)}</span><b>${l.pts>0?'+':''}${l.pts}</b></div>`).join('')+
      `<div class="flex" style="justify-content:space-between;border-top:1px solid var(--line,#444);margin-top:6px;padding-top:6px"><b>المجموع</b><b>${total} نقطة</b></div>`+
      (s.captain===id?`<div class="flex" style="justify-content:space-between"><span>${captainMult(c,s)===3?'تريبل كابتن':'كابتن'} — بعد المضاعفة</span><b>${total*captainMult(c,s)} نقطة</b></div>`:'')
      :`<p class="note">${total?('نقط الجولة دي '+total+' نقطة، وتفصيلها بالإحصائيات هيظهر أول ما توصل إحصائيات الماتش.'):'لسه ما جابش نقط في الجولة دي — التفصيل هيظهر من بداية ماتشه أول ما توصل إحصائياته.'}</p>`);
    if(lines.length)breakdown+=isCafcc(c)
      ?'<p class="note">النقط الحية من الإحصائيات المؤكدة، وأي نقط زيادة من صاحب الدوري بتتضاف على المجموع.</p>'
      :'<p class="note">النقط بقوانين نقاط الكونفدرالية، محسوبة من إحصائيات الماتش على السيرفر.</p>';
  }
  openSheet(`<h3>${esc(p.full)}</h3><div class="flex"><div style="width:110px">${cardHtml(c,p,{state:s,showPrice:true,marks:mode==='points'})}</div>
    <div><p>${esc(teamOf(c,p.team).name)} · ${t().pos[p.pos]}</p>
    <p>${t().pointsLbl}: <b>${p.points}</b>${isCafcc(c)&&p.gw1Points!=null?` <span class="note">(الجولة الأولى ${p.gw1Points}${p.gw2Points!=null?' · الجولة التانية '+p.gw2Points:''})</span>`:''} · ${t().goals}: ${p.goals} · ${t().assists}: ${p.assists}</p>
    ${p.news?`<p class="note">${esc(p.news)}</p>`:''}</div></div>${breakdown}${actions}`);
};
window.setCaptain=function(id){const c=comp(),s=getState(c);if(!s.xi.includes(id)){toast('الكابتن من الأساسيين بس');return;}if(cafccLocked(c,s)){toast('عدى آخر موعد، الكابتن ماينفعش يتغير');return;}if(s.vice===id)s.vice=s.captain;s.captain=id;saveState(s);closeSheet();render();toast('© '+playerOf(c,id).name);};
window.setVice=function(id){const c=comp(),s=getState(c);if(!s.xi.includes(id)){toast('نائب الكابتن من الأساسيين بس');return;}if(cafccLocked(c,s)){toast('عدى آخر موعد لتغيير التشكيلة');return;}if(s.captain===id)s.captain=s.vice;s.vice=id;saveState(s);closeSheet();render();toast('Ⓥ '+playerOf(c,id).name);};
function validXI(c,xi){
  const cnt={1:0,2:0,3:0,4:0};xi.forEach(id=>cnt[playerOf(c,id).pos]++);
  return xi.length===11&&cnt[1]===1&&cnt[2]>=3&&cnt[2]<=5&&cnt[3]>=2&&cnt[3]<=5&&cnt[4]>=1&&cnt[4]<=3;
}
window.swapMenu=function(id){
  const c=comp(),s=getState(c);
  const inXI=s.xi.includes(id);const others=inXI?s.bench:s.xi;
  const opts=others.filter(o=>{const xi=s.xi.map(x=>x===id?o:(x===o?id:x));return validXI(c,xi);});
  openSheet(`<h3>${t().swap}</h3>`+(opts.length?opts.map(o=>{const p=playerOf(c,o);
    return `<button class="listitem" onclick="doSwap('${id}','${o}')">${photoHtml(c,p,'list')}<span class="grow"><b>${esc(p.name)}</b><span>${esc(teamOf(c,p.team).name)} · ${t().pos[p.pos]}</span></span><b>${p.points}</b></button>`;}).join(''):'<p class="note">—</p>'));
};
function swapPlayers(c,s,a,b){
  if(!a||!b||a===b||!isComplete(c,s))return false;
  const aXI=s.xi.includes(a),bXI=s.xi.includes(b);
  if(aXI!==bXI){
    const xi=s.xi.map(x=>x===a?b:(x===b?a:x));
    if(!validXI(c,xi))return false;
    s.xi=xi;
    s.bench=s.bench.map(x=>x===a?b:(x===b?a:x));
    // captaincy follows the incoming starter, never an auto-picked stranger
    if(s.captain===a)s.captain=b;else if(s.captain===b)s.captain=a;
    if(s.vice===a)s.vice=b;else if(s.vice===b)s.vice=a;
    if(s.captain===s.vice)s.vice=null;
  }else{
    const arr=aXI?s.xi:s.bench;
    const ia=arr.indexOf(a),ib=arr.indexOf(b);
    arr[ia]=b;arr[ib]=a;
  }
  return true;
}
window.doSwap=function(a,b){
  const c=comp(),s=getState(c);if(cafccLocked(c,s)){toast('عدى آخر موعد لتغيير التشكيلة');return;}
  if(!swapPlayers(c,s,a,b)){toast('التبديل ده مش صالح لتشكيلة الأساسيين');return;}
  saveState(s);closeSheet();render();
};
/* Drag & drop in «فريقي» (touch + mouse): press-and-hold a card, drag it
   onto another card to swap starters/bench. Plain taps keep working. */
function attachDrag(c,s){
  if(!isComplete(c,s))return;
  document.querySelectorAll('.pcard[data-pid]').forEach(el=>{
    el.addEventListener('pointerdown',ev=>{
      if(ev.button!=null&&ev.button>0)return;
      const pid=el.dataset.pid;
      let started=false,clone=null,target=null;
      const sx=ev.clientX,sy=ev.clientY;
      const timer=setTimeout(start,190);
      function start(){
        started=true;
        const r=el.getBoundingClientRect();
        clone=el.cloneNode(true);
        clone.className+=' dragClone';
        clone.style.width=r.width+'px';clone.style.left=r.left+'px';clone.style.top=r.top+'px';
        document.body.appendChild(clone);
        el.classList.add('dragSrc');
        if(navigator.vibrate)navigator.vibrate(18);
      }
      function move(e){
        if(!started){
          if(Math.hypot(e.clientX-sx,e.clientY-sy)>12)cleanup();
          return;
        }
        e.preventDefault();
        clone.style.transform=`translate(${e.clientX-sx}px,${e.clientY-sy}px) scale(1.06) rotate(-2deg)`;
        clone.style.display='none';
        const under=document.elementFromPoint(e.clientX,e.clientY);
        clone.style.display='';
        const card=under&&under.closest?under.closest('.pcard[data-pid]'):null;
        if(target&&target!==card)target.classList.remove('dropTarget');
        target=(card&&card!==el)?card:null;
        if(target)target.classList.add('dropTarget');
      }
      function up(e){
        const wasStarted=started,dropId=target?target.dataset.pid:null;
        cleanup();
        if(!wasStarted)return;
        window._dragEndedAt=Date.now();
        if(dropId&&dropId!==pid){
          if(cafccLocked(c,s)){toast('عدى آخر موعد لتغيير التشكيلة');return;}
          if(swapPlayers(c,s,pid,dropId)){saveState(s);render();toast('⇄ '+playerOf(c,pid).name+' ⇄ '+playerOf(c,dropId).name);}
          else toast('التبديل ده مش صالح لتشكيلة الأساسيين');
        }
      }
      function cleanup(){
        clearTimeout(timer);
        document.removeEventListener('pointermove',move);
        document.removeEventListener('pointerup',up);
        document.removeEventListener('pointercancel',up);
        if(clone)clone.remove();
        el.classList.remove('dragSrc');
        if(target)target.classList.remove('dropTarget');
      }
      document.addEventListener('pointermove',move,{passive:false});
      document.addEventListener('pointerup',up);
      document.addEventListener('pointercancel',up);
    });
  });
}
function difficulty(c,oppId,fixture){
  if(c.id==='epl'&&fixture){
    const d=fixture.home===oppId?fixture.adiff:fixture.hdiff;
    return d||3;
  }
  const rank=teamOf(c,oppId).rank||99;const n=c.teams.length;
  const ratio=rank/n;
  if(ratio<=0.15)return 5;if(ratio<=0.35)return 4;if(ratio<=0.65)return 3;if(ratio<=0.85)return 2;return 1;
}
window.profileIn=function(cid,id){
  const prev=compId;compId=cid;
  const done=()=>{compId=prev;};
  Promise.resolve(window.profile(id)).finally(done);
};
window.profile=async function(id){
  const c=comp(),s=getState(c),p=playerOf(c,id);
  const owned=s.squad.includes(id);
  const buy=owned?s.buy[id]:null;
  const upcoming=c.fixtures.filter(f=>(f.home===p.team||f.away===p.team)&&f.state!=='post').sort((a,b)=>new Date(a.date)-new Date(b.date));
  const past=c.fixtures.filter(f=>(f.home===p.team||f.away===p.team)&&f.state==='post').sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
  let last5=past.map(f=>{const home=f.home===p.team;const opp=teamOf(c,home?f.away:f.home);
    return `<div class="fixture"><span class="tm">${esc(teamOf(c,f.home).short)}</span><span class="sc">${f.hs} - ${f.as}</span><span class="tm away">${esc(teamOf(c,f.away).short)}</span></div>`;}).join('');
  openSheet(`<h3>${esc(p.full)}</h3>
    <div class="flex"><div style="width:120px">${cardHtml(c,p,{state:s,showPrice:true,marks:true})}</div>
    <div><p>${esc(teamOf(c,p.team).name)} · ${t().pos[p.pos]}</p>
    <p>${t().curPrice}: <b>${fmt(p.price)}</b>${owned?`<br>${t().buyPrice}: <b>${fmt(buy)}</b><br>${t().sellPrice}: <b>${fmt(sellPrice(buy,p.price))}</b>`:''}</p>
    <p>${t().pointsLbl}: <b>${p.points}</b>${isCafcc(c)&&p.gw1Points!=null?` <span class="note">(الجولة الأولى ${p.gw1Points}${p.gw2Points!=null?' · الجولة التانية '+p.gw2Points:''})</span>`:''} · ${t().goals}: ${p.goals} · ${t().assists}: ${p.assists} · ${t().apps}: ${p.apps}</p>
    ${p.news?`<p class="note">${esc(p.news)}</p>`:''}
    ${ownershipLine(c,p)}
    <div class="flex mt"><button class="btn ghost small"
      onclick="comparePlayer('${p.id}')">⚖️ ${settings.lang==='ar'?'قارن مع لاعب':'Compare'}</button></div>
    </div></div>
    <h3 class="mt">${t().last5}</h3><div id="last5">${last5||'<p class="note">—</p>'}</div>
    <h3 class="mt">${t().upcoming}</h3>
    ${upcoming.map(f=>{const home=f.home===p.team;const oppId=home?f.away:f.home;const opp=teamOf(c,oppId);const d=difficulty(c,oppId,f);
      return `<div class="fixture"><span class="dt">${new Date(f.date).toLocaleDateString(settings.lang==='ar'?'ar-EG':settings.lang,{day:'numeric',month:'short'})}</span>
      <span class="diff d${d}">${esc(opp.short)} (${home?'H':'A'})</span>
      <span class="note">${f.round?t().gw+' '+f.round:''}</span></div>`;}).join('')||'<p class="note">—</p>'}`);
  refreshInsights(false,c.id);
  if(c.id==='epl'&&p.fplId){
    try{
      const d=await fetchJson('https://fantasy.premierleague.com/api/element-summary/'+p.fplId+'/');
      const hist=(d.history||[]).slice(-5).reverse();
      if(hist.length&&$('#last5')){
        $('#last5').innerHTML=hist.map(h=>`<div class="fixture"><span class="tm">${t().gw} ${h.round}</span><span class="sc">${h.total_points} ${t().pts}</span><span class="tm away">${h.minutes}' · ⚽${h.goals_scored} · 🅰️${h.assists}</span></div>`).join('');
      }
    }catch(e){}
  }
};
/* ---------- transfers ---------- */
let transferWork=null;
function ensureTransferWork(c,s){
  if(transferWork&&transferWork.comp===c.id)return;
  const need={1:2,2:5,3:5,4:3};const slots=[];
  for(const pos of [1,2,3,4]){
    const ids=s.squad.filter(id=>playerOf(c,id).pos===pos);
    for(let i=0;i<need[pos];i++)slots.push({pos,id:ids[i]||null,soldId:null});
  }
  transferWork={comp:c.id,slots,bank:s.bank,buy:{...s.buy},sold:{},squad:[...s.squad]};
}
window.resetTransfers=function(){transferWork=null;render();};
function transferChanges(c,s){
  const cur=transferWork.slots.map(x=>x.id).filter(Boolean);
  const out=s.squad.filter(id=>!cur.includes(id));
  const inn=cur.filter(id=>!s.squad.includes(id));
  return {cur,out,inn};
}
function transferCost(c,s){
  if(isCafcc(c))return 0;
  if(s.chips.fh.active||s.chips.wc.active)return 0;
  const {inn}=transferChanges(c,s);
  return Math.max(0,inn.length-s.free)*4;
}
window.transferTap=function(id){
  const c=comp(),p=playerOf(c,id);
  openSheet(`<h3>${esc(p.full)}</h3><div style="width:120px">${cardHtml(c,p,{showPrice:true,price:sellPrice(transferWork.buy[id]??p.price,p.price)})}</div>
  <div class="flex mt"><button class="btn danger" onclick="sellPlayer('${id}')">${t().sell}</button>
  <button class="btn ghost" onclick="profile('${id}')">${t().profile}</button></div>`);
};
window.sellPlayer=function(id){
  const c=comp(),p=playerOf(c,id);
  const slot=transferWork.slots.find(x=>x.id===id);
  transferWork.bank=round1(transferWork.bank+sellPrice(transferWork.buy[id]??p.price,p.price));
  transferWork.sold[id]=transferWork.buy[id]??p.price;
  delete transferWork.buy[id];
  slot.id=null;slot.soldId=id;
  closeSheet();render();
};
window.emptyTap=function(pos,soldId){
  const c=comp();
  openSheet(`<h3>${t().pos[pos]}</h3><div class="flex">
    <button class="btn" onclick="buyList(${pos})">${t().buy}</button>
    ${soldId&&soldId!=='undefined'?`<button class="btn ghost" onclick="restorePlayer('${soldId}')">${t().restore}</button>`:''}
  </div>`);
};
window.restorePlayer=function(id){
  const c=comp(),p=playerOf(c,id);
  const slot=transferWork.slots.find(x=>!x.id&&x.pos===p.pos);
  if(!slot)return;
  const buy=transferWork.sold[id]??p.price;
  const cost=sellPrice(buy,p.price);
  if(transferWork.bank<cost){toast(fmt(transferWork.bank));return;}
  transferWork.bank=round1(transferWork.bank-cost);
  transferWork.buy[id]=buy;delete transferWork.sold[id];
  slot.id=id;slot.soldId=null;closeSheet();render();
};
window.buyList=function(pos){
  const c=comp();
  const owned=new Set(transferWork.slots.map(x=>x.id).filter(Boolean));
  const perTeam={};owned.forEach(id=>{const tm=playerOf(c,id).team;perTeam[tm]=(perTeam[tm]||0)+1;});
  openSheet(`<h3>${t().buy} · ${t().pos[pos]}</h3>
    <input id="q" placeholder="${t().search}" oninput="filterBuy(${pos})">
    <div class="filters">
      <select id="fteam" onchange="filterBuy(${pos})"><option value="">${t().allTeams}</option>
      ${c.teams.map(tm=>`<option value="${tm.id}">${esc(tm.name)}</option>`).join('')}</select>
      <select id="fsort" onchange="filterBuy(${pos})"><option value="points">${t().sortPoints}</option><option value="price">${t().sortPrice}</option></select>
    </div>
    <label>${t().maxPrice}: <span id="mpv">${fmt(transferWork.bank)}</span></label>
    <input type="range" id="fprice" min="3.5" max="${Math.max(3.5,transferWork.bank)}" step="0.1" value="${transferWork.bank}" oninput="document.getElementById('mpv').textContent=fmt(this.value);filterBuy(${pos})">
    <div id="buylist"></div>`);
  window._buyCtx={pos,owned,perTeam};
  filterBuy(pos);
};
window.filterBuy=function(pos){
  const c=comp();const {owned,perTeam}=window._buyCtx;
  const q=($('#q')?.value||'').toLowerCase();const ft=$('#fteam')?.value||'';
  const mp=parseFloat($('#fprice')?.value||transferWork.bank);const sort=$('#fsort')?.value||'points';
  let list=c.players.filter(p=>p.pos===pos&&!owned.has(p.id)&&p.price<=mp&&p.price<=transferWork.bank
    &&(perTeam[p.team]||0)<teamLimit(c,getState(c))&&(!ft||p.team===ft)
    &&(!q||p.full.toLowerCase().includes(q)||p.name.toLowerCase().includes(q)||teamOf(c,p.team).name.toLowerCase().includes(q)));
  list.sort((a,b)=>sort==='price'?a.price-b.price:b.points-a.points);
  $('#buylist').innerHTML=list.slice(0,80).map(p=>`<button class="listitem" onclick="buyPlayer('${p.id}')">
    ${photoHtml(c,p,'list')}<span class="grow"><b>${esc(p.name)}</b><span>${esc(teamOf(c,p.team).name)} · ${esc(oppLabel(c,p))}</span></span>
    <span style="text-align:end"><b>${fmt(p.price)}</b><br><span class="note">${p.points} ${t().pts}</span></span></button>`).join('')||'<p class="note">—</p>';
};
window.buyPlayer=function(id){
  const c=comp(),p=playerOf(c,id);
  const slot=transferWork.slots.find(x=>!x.id&&x.pos===p.pos);
  if(!slot||transferWork.bank<p.price)return;
  transferWork.bank=round1(transferWork.bank-p.price);
  transferWork.buy[id]=p.price;slot.id=id;slot.soldId=null;
  closeSheet();render();
};
window.confirmTransfers=function(){
  const c=comp(),s=getState(c);
  const cur=transferWork.slots.map(x=>x.id).filter(Boolean);
  if(cur.length!==15){toast(cur.length+'/15');return;}
  const {inn}=transferChanges(c,s);
  const building=s.squad.length<15; // first squad you pick yourself: free, no hits
  const cost=building?0:transferCost(c,s);
  if(isCafcc(c)){
    if(cafccLocked(c,s)){toast('عدى آخر موعد لتغيير التشكيلة');return;}
    if(!building&&!cafccUnlimited(s)&&inn.length>3){toast('مسموح 3 تغييرات بس كل جولة');return;}
    const perTeam={};let over=false;
    cur.forEach(id=>{const tm=playerOf(c,id).team;perTeam[tm]=(perTeam[tm]||0)+1;if(perTeam[tm]>teamLimit(c,s))over=true;});
    if(over){toast('مسموح '+teamLimit(c,s)+' لاعبين بس من كل فريق');return;}
  }
  s.squad=cur;s.buy={...transferWork.buy};s.bank=transferWork.bank;
  {
    // keep the XI/bench split the user already had; new picks fill the
    // remaining starter slots by position (1-4-4-2), the rest are bench.
    // Captain/vice are never auto-chosen: they stay only if still starting.
    s.xi=s.xi.filter(id=>cur.includes(id));s.bench=s.bench.filter(id=>cur.includes(id));
    const rest=cur.filter(id=>!s.xi.includes(id)&&!s.bench.includes(id));
    const want={1:1,2:4,3:4,4:2};
    for(const id of rest){
      const pos=playerOf(c,id).pos;
      const inXi=s.xi.filter(x=>playerOf(c,x).pos===pos).length;
      if(s.xi.length<11&&inXi<want[pos])s.xi.push(id);else s.bench.push(id);
    }
    while(s.xi.length<11&&s.bench.length){
      const id=s.bench.find(x=>validXI(c,[...s.xi,x,...s.bench.filter(y=>y!==x).slice(0,10-s.xi.length)]));
      if(!id)break;
      s.bench=s.bench.filter(x=>x!==id);s.xi.push(id);
    }
    if(!s.xi.includes(s.captain))s.captain=null;
    if(!s.xi.includes(s.vice)||s.vice===s.captain)s.vice=null;
  }
  if(isCafcc(c)){s.free=3;
    const cf=ensureCafcc(s);
    if(cf.wildcard.active)cf.wildcard.active=false;
    if(cf.groupReset.active){cf.groupReset.active=false;cf.groupReset.available=false;}
    if(cf.tripleGroups.active)cf.tripleGroups.active=false;
    if(cf.tripleKO.active)cf.tripleKO.active=false;
  }
  else if(building){/* first squad: free transfers untouched */}
  else if(!s.chips.fh.active&&!s.chips.wc.active)s.free=Math.max(0,s.free-inn.length);
  else s.free=Math.min(5,s.free+1);
  if(s.chips.fh.active){s.chips.fh.active=false;}
  if(s.chips.wc.active){s.chips.wc.active=false;}
  s.hits=(s.hits||0)+cost;
  if(building&&!s.everComplete&&!(isCafcc(c)&&currentProfile.claimedParticipant))
    s.teamCreatedAt=Date.now();
  s.everComplete=true;
  saveState(s);transferWork=null;render();
  const gate=building?pointsGate(c,s):null;
  toast(building?('👕 فريقك اكتمل! اختار الكابتن ونائبه من «فريقي»'+(gate&&gate.locked?' · ونقاطي هتتفتح مع بداية الجولة':''))
    :t().confirm+(cost?' · -'+cost:''));
};
/* ---------- challenges ----------
   Muse sets the challenge: an approved weekly schedule until the end of
   the season. Each challenge names its event condition and multiplier
   and is OPEN TO ALL LEAGUES: inside every section the user adds
   6 players from any league, unlimited budget. Each section has
   its own picks/points/standings (state compId
   "challenges:<section>"), with the same challenge subscribers in
   every section's global ranking. Confederation challenges are
   private to the claimed 18.
   The six slots sit on a pitch like Transfers: tap + and the player
   filter sheet opens (league + search), tap a player to remove him. */
const CHALLENGE_SIZE=6;
const CHALLENGE_SCHEDULE=[
 {date:'2026-12-18',ar:'البديل الذهبي',en:'Golden Substitute',event:'subGoal',mult:2,ruleAr:'أي لاعب ينزل بديل ويساهم بهدف أو أسيست، نقاطه في التحدي تتضرب في 2',ruleEn:'Any player who comes on as a substitute and scores or assists gets his challenge points doubled (×2)'},
 {date:'2026-12-25',ar:'ملك الكروسات',en:'Cross King',event:'crosses3',mult:2,ruleAr:'أي لاعب يعمل 3 كروسات صحيحة أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 3 or more accurate crosses gets his points doubled (×2)'},
 {date:'2027-01-01',ar:'صاروخ من بره',en:'Rocket From Outside',event:'outsideGoal',mult:2,ruleAr:'أي لاعب يجيب هدف من خارج منطقة الجزاء، نقاطه تتضرب في 2',ruleEn:'Any player who scores from outside the box gets his points doubled (×2)'},
 {date:'2027-01-08',ar:'الجدار الأخير',en:'The Last Wall',event:'csSaves5',mult:2,ruleAr:'أي حارس يطلع بكلين شيت ويعمل 5 تصديات أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any goalkeeper with a clean sheet and 5+ saves gets his points doubled (×2)'},
 {date:'2027-01-15',ar:'صانع الأهداف',en:'The Creator',event:'assists2',mult:2,ruleAr:'أي لاعب يعمل أسيستين في الماتش، نقاطه تتضرب في 2',ruleEn:'Any player with 2 assists in the match gets his points doubled (×2)'},
 {date:'2027-01-22',ar:'رأسية قاتلة',en:'Killer Header',event:'headerGoal',mult:2,ruleAr:'أي لاعب يجيب هدف بالرأس، نقاطه تتضرب في 2',ruleEn:'Any player who scores a header gets his points doubled (×2)'},
 {date:'2027-01-29',ar:'نجم الماتش',en:'Man of the Match',event:'topRating',mult:2,ruleAr:'أي لاعب ياخد أعلى تقييم في ماتشه، نقاطه تتضرب في 2',ruleEn:'Any player with the highest rating in his match gets his points doubled (×2)'},
 {date:'2027-02-05',ar:'ماكينة الاسترجاع',en:'Recovery Machine',event:'recoveries6',mult:2,ruleAr:'أي لاعب يسترجع الكرة 6 مرات أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 6+ ball recoveries gets his points doubled (×2)'},
 {date:'2027-02-12',ar:'المفتاح',en:'The Key',event:'keyPasses5',mult:2,ruleAr:'أي لاعب يعمل 5 تمريرات مفتاحية أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 5+ key passes gets his points doubled (×2)'},
 {date:'2027-02-19',ar:'الثنائية',en:'The Brace',event:'goals2',mult:2,ruleAr:'أي لاعب يجيب هدفين في الماتش، نقاطه تتضرب في 2',ruleEn:'Any player who scores 2 goals gets his points doubled (×2)'},
 {date:'2027-02-26',ar:'تسعين دقيقة صمود',en:'90 Minutes of Steel',event:'cs90',mult:2,ruleAr:'أي لاعب يلعب 90 دقيقة ويطلع بكلين شيت، نقاطه تتضرب في 2',ruleEn:'Any player who plays 90 minutes with a clean sheet gets his points doubled (×2)'},
 {date:'2027-03-05',ar:'المراوغ',en:'The Dribbler',event:'dribbles3',mult:2,ruleAr:'أي لاعب يعمل 3 مراوغات ناجحة أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 3+ successful dribbles gets his points doubled (×2)'},
 {date:'2027-03-12',ar:'هدف وأسيست',en:'Goal and Assist',event:'goalAssist',mult:2,ruleAr:'أي لاعب يجيب هدف ويعمل أسيست في نفس الماتش، نقاطه تتضرب في 2',ruleEn:'Any player with a goal and an assist in the same match gets his points doubled (×2)'},
 {date:'2027-03-19',ar:'قاتل ضربات الجزاء',en:'Penalty Killer',event:'penSave',mult:3,ruleAr:'أي حارس يصد ضربة جزاء، نقاطه تتضرب في 3',ruleEn:'Any goalkeeper who saves a penalty gets his points tripled (×3)'},
 {date:'2027-03-26',ar:'التمرير النضيف',en:'Clean Passing',event:'pass90',mult:2,ruleAr:'أي لاعب يوصل دقة تمريره 90% ويلعب 60 دقيقة على الأقل، نقاطه تتضرب في 2',ruleEn:'Any player with 90% pass accuracy and 60+ minutes gets his points doubled (×2)'},
 {date:'2027-04-02',ar:'البديل الذهبي 2',en:'Golden Substitute 2',event:'subGoal',mult:2,ruleAr:'أي لاعب ينزل بديل ويساهم بهدف أو أسيست، نقاطه تتضرب في 2',ruleEn:'Any substitute who scores or assists gets his points doubled (×2)'},
 {date:'2027-04-09',ar:'ملك الكروسات 2',en:'Cross King 2',event:'crosses3',mult:2,ruleAr:'أي لاعب يعمل 3 كروسات صحيحة أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 3 or more accurate crosses gets his points doubled (×2)'},
 {date:'2027-04-16',ar:'المدافع الهداف',en:'Scoring Defender',event:'defGoal',mult:3,ruleAr:'أي مدافع يجيب هدف، نقاطه تتضرب في 3',ruleEn:'Any defender who scores gets his points tripled (×3)'},
 {date:'2027-04-23',ar:'مهرجان التسديد',en:'Shooting Festival',event:'shots5',mult:2,ruleAr:'أي لاعب يسدد 5 تسديدات أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player with 5+ shots gets his points doubled (×2)'},
 {date:'2027-04-30',ar:'وحش الالتحامات',en:'Duel Monster',event:'duels6',mult:2,ruleAr:'أي لاعب يكسب 6 التحامات أو أكتر، نقاطه تتضرب في 2',ruleEn:'Any player who wins 6+ duels gets his points doubled (×2)'},
 {date:'2027-05-07',ar:'هاتريك المساهمات',en:'Contribution Hat-trick',event:'contrib3',mult:3,ruleAr:'أي لاعب يساهم في 3 أهداف أو أكتر (أهداف + أسيستات)، نقاطه تتضرب في 3',ruleEn:'Any player with 3+ goal contributions gets his points tripled (×3)'},
 {date:'2027-05-14',ar:'نجم الحسم',en:'Decider Star',event:'topRatingContrib',mult:3,ruleAr:'أي لاعب ياخد أعلى تقييم في ماتشه ويساهم بهدف أو أسيست، نقاطه تتضرب في 3',ruleEn:'Any player with the top match rating and a goal or assist gets his points tripled (×3)'},
];
function challengeDate(ds){const[a,b,c]=ds.split('-').map(Number);return new Date(a,b-1,c);}
function currentChallenge(now){
  const today=now?new Date(now):new Date();today.setHours(0,0,0,0);
  for(let i=0;i<CHALLENGE_SCHEDULE.length;i++){
    const ch=CHALLENGE_SCHEDULE[i],start=challengeDate(ch.date),end=new Date(start);end.setDate(end.getDate()+7);
    if(today<start)return{ch,idx:i,phase:'upcoming',start,end,next:CHALLENGE_SCHEDULE[i+1]||null};
    if(today<end)return{ch,idx:i,phase:'active',start,end,next:CHALLENGE_SCHEDULE[i+1]||null};
  }
  const last=CHALLENGE_SCHEDULE[CHALLENGE_SCHEDULE.length-1];
  return{ch:last,idx:CHALLENGE_SCHEDULE.length-1,phase:'ended',start:challengeDate(last.date),end:null,next:null};
}
/* A pick is {comp,id}: any league's player. The store syncs with the
   account under compId "challenges"; history keeps each week's total
   so the standings total is cumulative across the season. */
function challengeEntryOk(e){
  if(!e||typeof e!=='object')return false;
  const cc=DATA.competitions.find(x=>x.id===e.comp);
  return !!cc&&!!playerOf(cc,e.id);
}
const CHALLENGE_RESET_BEFORE='2026-12-25';
function challengeSectionId(section){
  return DATA.competitions.some(c=>c.id===section)?section:(compId||'epl');
}
function challengeStoreKey(section){
  return userPrefix()+'mf-state-challenges:'+challengeSectionId(section);
}
function loadChallengeStore(cur,section){
  section=challengeSectionId(section);
  let store=null,rawStore=null;
  try{rawStore=localStorage.getItem(userPrefix()+'mf-state-challenges');
    store=JSON.parse(rawStore);}catch(e){}
  if(!store||typeof store!=='object'){
    try{rawStore=localStorage.getItem(challengeStoreKey(section));
      store=JSON.parse(rawStore);}catch(e){}
  }
  if(!store||typeof store!=='object'){
    /* Shared team lives under the unified key; section keys are
       mirrors the server also writes for older clients. */
    try{const legacy=JSON.parse(localStorage.getItem(
      userPrefix()+'mf-state-challenges'));
      if(legacy&&typeof legacy==='object')store=legacy;}catch(e){}
  }
  if(!store||typeof store!=='object'){
    store={week:'',picks:[],history:{}};
    /* migrate picks saved by the old single-league version */
    for(const c of DATA.competitions){
      const old=loadState(c.id);
      if(old&&old.challenge&&old.challenge.week===cur.ch.date&&Array.isArray(old.challenge.picks)&&old.challenge.picks.length){
        store.week=cur.ch.date;
        store.picks=old.challenge.picks.map(id=>({comp:c.id,id}));
        break;
      }
    }
  }
  if(!store.history||typeof store.history!=='object')store.history={};
  /* Schedule moved Monday->Friday so a challenge covers the full match
     round from its first match; migrate picks/history saved under the
     old Monday date (+3 days) to the new Friday date. */
  const remapWeek=ds=>{if(!ds||CHALLENGE_SCHEDULE.some(x=>x.date===ds))return ds;
    const d=challengeDate(ds);d.setDate(d.getDate()-3);
    const nd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    return CHALLENGE_SCHEDULE.some(x=>x.date===nd)?nd:ds;};
  store.week=remapWeek(store.week);
  store.history=Object.fromEntries(Object.entries(store.history).map(([k,v])=>[remapWeek(k),v]));
  store.picks=Array.isArray(store.picks)?store.picks:[];
  /* Owner reset 2026-12-22: challenge weeks before Cross King
     (2026-12-25) are void (multiplier fault). Drop their history and
     picks locally too, so this device never re-uploads old points.
     Picks already made for 2026-12-25 or later are kept. */
  store.history=Object.fromEntries(Object.entries(store.history)
    .filter(([k])=>!(k<CHALLENGE_RESET_BEFORE)));
  if(store.week&&store.week<CHALLENGE_RESET_BEFORE){store.week='';store.picks=[];}
  if(store.lastWeek&&store.lastWeek<CHALLENGE_RESET_BEFORE){
    delete store.lastWeek;delete store.lastPicks;}
  store.resetEpoch=CHALLENGE_RESET_BEFORE;
  /* Persist the cleaned store at once: void-week picks/points must
     not sit on the device waiting to be re-uploaded or re-shown. */
  store.section=section;
  if(currentUser&&JSON.stringify(store)!==rawStore){
    try{localStorage.setItem(userPrefix()+'mf-state-challenges',
      JSON.stringify(store));
      localStorage.setItem(challengeStoreKey(section),
        JSON.stringify(store));}catch(e){}
  }
  return store;
}
function saveChallengeStore(store,section){
  section=challengeSectionId(section||store.section);
  store.section=section;
  /* One shared team: write the unified key and every section
     mirror locally, then sync once; the server mirrors it to all
     sections so it is the same team everywhere. */
  try{localStorage.setItem(userPrefix()+'mf-state-challenges',
    JSON.stringify(store));
    for(const c of DATA.competitions)
      localStorage.setItem(userPrefix()+'mf-state-challenges:'+c.id,
        JSON.stringify({...store,section:c.id}));}catch(e){}
  queueStateSync('challenges:'+section,store);
}
function validChallengePicks(list){
  const seen=new Set(),picks=[];
  for(const e of (Array.isArray(list)?list:[])){
    const k=e&&e.comp+':'+e.id;
    if(!challengeEntryOk(e)||seen.has(k)||picks.length>=CHALLENGE_SIZE)continue;
    seen.add(k);picks.push({comp:e.comp,id:e.id});
  }
  return picks;
}
function challengeContext(section){
  section=challengeSectionId(section);
  const cur=currentChallenge();
  const store=loadChallengeStore(cur,section);
  const picks=store.week===cur.ch.date?validChallengePicks(store.picks):[];
  /* Owner's rule: swaps stay shut from the Premier League deadline
     until every picked player has finished his match. Only then does
     swapping reopen — for NEXT week's challenge, so finished picks
     and their points can never be changed retroactively. The finished
     week is finalised into history and kept visible as lastPicks. */
  if(cur.phase==='active'&&cur.next&&challengeDeadlineLocked(cur.ch)&&
     challengeAllFinished(cur.ch,picks)){
    let changed=false;
    if(store.week===cur.ch.date){
      const total=challengeTotal({ch:cur.ch},picks);
      if(store.history[cur.ch.date]!==total){store.history[cur.ch.date]=total;changed=true;}
      if(store.lastWeek!==cur.ch.date){
        store.lastWeek=cur.ch.date;store.lastPicks=picks;changed=true;
      }
    }
    if(changed)saveChallengeStore(store,section);
    const start=challengeDate(cur.next.date),end=new Date(start);
    end.setDate(end.getDate()+7);
    return{ch:cur.next,idx:cur.idx+1,phase:'upcoming',start,end,
      next:CHALLENGE_SCHEDULE[cur.idx+2]||null,store,prep:true,
      finishedWeek:cur.ch,section,
      picks:store.week===cur.next.date?validChallengePicks(store.picks):[]};
  }
  return{...cur,store,picks,section};
}
function challengeRuleText(ch){return settings.lang==='ar'?ch.ruleAr:ch.ruleEn;}
function challengeTitle(ch){return settings.lang==='ar'?ch.ar:ch.en;}
function challengeCompName(cc){return cc['name_'+settings.lang]||cc.name_en;}
function challengeDateLabel(ds){
  return challengeDate(ds).toLocaleDateString(settings.lang==='ar'?'ar-EG':settings.lang,{day:'numeric',month:'numeric'});
}
function challengeRangeLabel(ch){
  const end=challengeDate(ch.date);end.setDate(end.getDate()+6);
  const f=d=>d.toLocaleDateString(settings.lang==='ar'?'ar-EG':settings.lang,{day:'numeric',month:'numeric'});
  return f(challengeDate(ch.date))+' – '+f(end);
}
function challengePickOk(ch,picks){
  const keys=picks.map(e=>e.comp+':'+e.id);
  return picks.length<=CHALLENGE_SIZE&&new Set(keys).size===keys.length&&picks.every(challengeEntryOk);
}
function challengeComplete(ch,picks){
  return picks.length===CHALLENGE_SIZE&&challengePickOk(ch,picks);
}
/* Challenge deadline = the Premier League deadline (owner's rule):
   90 minutes before the first Premier League kickoff in the challenge
   window, exactly like FPL. From that moment no challenge player can
   be swapped, added or removed at all — the six picks are final for
   the round. (Supersedes the old per-player kickoff lock for swaps;
   a player's own kickoff still governs when his points appear under
   his card: only from his match start, never before.) If a week has
   no Premier League fixture in the window, the deadline falls back
   to the challenge window start. */
function challengeWindow(ch){
  const start=challengeDate(ch.date),end=new Date(start);
  end.setDate(end.getDate()+7);
  return{start,end};
}
function challengeFixtureFor(ch,cc,p){
  if(!cc||!p)return null;
  const{start,end}=challengeWindow(ch);
  const fx=(cc.fixtures||[]).filter(f=>(String(f.home)===String(p.team)||String(f.away)===String(p.team))
    &&new Date(f.date)>=start&&new Date(f.date)<end)
    .sort((a,b)=>new Date(a.date)-new Date(b.date));
  return fx[0]||null;
}
function challengeKickoff(ch,e){
  const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
  const f=challengeFixtureFor(ch,cc,p);
  return f?new Date(f.date):null;
}
function challengeLocked(ch,e,now){
  const k=challengeKickoff(ch,e);
  return !!k&&(now?new Date(now):new Date())>=k;
}
function challengeKickoffLabel(ch,e){
  const k=challengeKickoff(ch,e);if(!k)return '';
  return k.toLocaleString(settings.lang==='ar'?'ar-EG':settings.lang,
    {weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
}
function challengeDeadline(ch){
  const{start,end}=challengeWindow(ch);
  const epl=DATA.competitions.find(x=>x.id==='epl');
  const fx=epl?(epl.fixtures||[]).filter(f=>new Date(f.date)>=start&&new Date(f.date)<end)
    .sort((a,b)=>new Date(a.date)-new Date(b.date)):[] ;
  if(!fx.length)return start;
  return new Date(new Date(fx[0].date).getTime()-90*60000);
}
function challengeDeadlineLocked(ch,now){
  return (now?new Date(now):new Date())>=challengeDeadline(ch);
}
function challengeDeadlineLabel(ch){
  return challengeDeadline(ch).toLocaleString(settings.lang==='ar'?'ar-EG':settings.lang,
    {weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
}
function challengeMatchFinished(ch,e,now){
  const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
  const f=challengeFixtureFor(ch,cc,p);
  if(!f)return true; /* no match this week: nothing to wait for */
  if(f.state==='post')return true;
  /* Fixture snapshots may not refresh state promptly; a match is over
     2.5h after kickoff at the latest. */
  return (now?new Date(now):new Date())>=new Date(new Date(f.date).getTime()+150*60000);
}
function challengeAllFinished(ch,picks,now){
  if(picks&&picks.length)return picks.every(e=>challengeMatchFinished(ch,e,now));
  const{start,end}=challengeWindow(ch);
  const epl=DATA.competitions.find(x=>x.id==='epl');
  const fx=epl?(epl.fixtures||[]).filter(f=>new Date(f.date)>=start&&new Date(f.date)<end):[];
  if(!fx.length)return false;
  const t=now?new Date(now):new Date();
  return fx.every(f=>f.state==='post'||t>=new Date(new Date(f.date).getTime()+150*60000));
}
function challengeLockToast(ch,e){
  const ar=settings.lang==='ar';
  toast(ar?`ممنوع تبديل لاعبي التحدي: ديدلاين الدوري الإنجليزي قفل (${challengeDeadlineLabel(ch)})`
          :`No challenge swaps: the Premier League deadline has passed (${challengeDeadlineLabel(ch)})`);
}

/* Event multiplier: a picked player who hits the week's event condition
   gets his round points multiplied. Stats come from whatever the app
   already has for the round: gwGoals/gwAssists (FPL + ESPN scoring
   plays) and matchStats/chalStats event fields (substitute appearance,
   crosses, header/outside-box goals, key passes, saves, clean sheet,
   recoveries, dribbles, duels, shots, pass accuracy, rating rank,
   penalty save) when the data source supplies them.
   subOn is populated for real (2026-12-22 fix): Confederation picks
   get it in matchStats from the server feed (/cafcc/live), EPL picks
   in chalStats from FPL element-summary history (starts/minutes in
   the challenge window), other leagues in chalStats from the ESPN
   summary roster (starter/subbedIn/subIns), and from 2026-12-25
   every league's matchStats comes from the server league-scoring
   feed. Crosses come only from the gated server endpoint
   (refreshChallengeStats), never from matchStats directly. */
function challengeStats(p,ch){
  const chal=(p.chalStats&&(!ch||p.chalStatsWeek===ch.date))?p.chalStats:{};
  const st={...(p.matchStats||{}),...chal};
  if(p.gwGoals!=null)st.goals=p.gwGoals;
  if(p.gwAssists!=null)st.assists=p.gwAssists;
  return st;
}
function challengeEventMet(ch,p){
  if(!ch||!p||ch.date<CHALLENGE_RESET_BEFORE)return false;
  const st=challengeStats(p,ch);
  const g=st.goals||0,a=st.assists||0;
  switch(ch.event){
    case 'subGoal':return !!st.subOn&&(g>0||a>0);
    case 'crosses3':return (st.crosses||0)>=3;
    case 'outsideGoal':return (st.outsideGoals||0)>=1;
    case 'headerGoal':return (st.headerGoals||0)>=1;
    case 'csSaves5':return !!st.cleanSheet&&(st.saves||0)>=5;
    case 'cs90':return !!st.cleanSheet&&(st.minutes||0)>=90;
    case 'assists2':return a>=2;
    case 'goals2':return g>=2;
    case 'goalAssist':return g>=1&&a>=1;
    case 'contrib3':return g+a>=3;
    case 'topRating':return st.ratingRank===1;
    case 'topRatingContrib':return st.ratingRank===1&&(g>0||a>0);
    case 'recoveries6':return (st.recoveries||0)>=6;
    case 'keyPasses5':return (st.keyPasses||0)>=5;
    case 'dribbles3':return (st.dribbles||0)>=3;
    case 'duels6':return (st.duelsWon||0)>=6;
    case 'shots5':return (st.shots||0)>=5;
    case 'penSave':return (st.penSave||0)>=1;
    case 'pass90':return !!st.pass90&&(st.minutes||0)>=60;
    case 'defGoal':return p.pos===2&&g>=1;
    default:return false;
  }
}
function challengeEntryComp(e){return DATA.competitions.find(x=>x.id===e.comp);}
function challengeEntryPlayer(e){const cc=challengeEntryComp(e);return cc?playerOf(cc,e.id):null;}
function challengePlayerPoints(ch,e,now){
  const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
  if(!cc||!p||ch.date<CHALLENGE_RESET_BEFORE)return 0;
  const today=now?new Date(now):new Date();today.setHours(0,0,0,0);
  if(today<challengeDate(ch.date))return 0; /* week not started */
  /* Owner's rule, and the server's base: a player's challenge
     points exist only from his own match kickoff. Before that the
     card shows no points and the total counts 0 for him — never
     last round's points carried over. No fixture = no points. */
  if(!challengeLocked(ch,e,now))return 0;
  const base=gwPoints(cc,p);
  return challengeEventMet(ch,p)?base*(ch.mult||2):base;
}
function challengeTotal(ctx,picks){
  return (picks||ctx.picks).reduce((a,e)=>a+challengePlayerPoints(ctx.ch,e),0);
}
/* Populate chalStats (subOn; crosses only if a source presents it)
   for challenge picks, from data the app can already fetch. Every
   failure is swallowed per player: a dead source leaves chalStats
   untouched and never breaks refresh/render. Confederation picks
   need nothing here — the server feed puts subOn in matchStats.
   Called throttled for my own picks (challenges tab + 15s poll) and
   awaited with explicit picks when viewing a participant. */
let chalStatsAt=0;
async function refreshChallengeStats(force,picksArg,chArg){
  try{
    let picks=picksArg,ch=chArg;
    if(!picks){
      if(!force&&Date.now()-chalStatsAt<40000)return;
      const ctx=challengeContext();
      ch=ctx.prep?ctx.finishedWeek:ctx.ch;
      picks=ctx.prep?validChallengePicks(ctx.store.lastPicks):ctx.picks;
      if(picks.length)chalStatsAt=Date.now();
    }
    if(!ch||!picks||!picks.length||ch.date<CHALLENGE_RESET_BEFORE)return;
    /* No Service Worker involved anywhere here: server data comes
       through apiFetch (absolute server address, CORS-open) and
       FPL/ESPN through fetchJson (the Android bridge on Android,
       plain fetch on PWA/web), so this works identically in the
       Android WebView. */
    if(picks.some(e=>e.comp==='cafcc'))await refreshCafccLive(!!force);
    if(ch.date>='2026-12-25'){
      /* Base points by Confederation rules from the server feed. */
      const comps=[...new Set(picks.map(e=>e.comp).filter(x=>x!=='cafcc'))];
      await Promise.all(comps.map(cid=>refreshLeagueScoring(cid,true)));
      for(const e of picks){
        const cc=challengeEntryComp(e),pl=challengeEntryPlayer(e);
        if(cc&&pl&&pl.matchStats){
          /* Crosses are deliberately not copied from matchStats:
             only the gated server endpoint below may set them, so
             the card multiplier follows the server gate exactly. */
          const{...ms}=pl.matchStats;delete ms.crosses;
          const prev=(pl.chalStats&&pl.chalStatsWeek===ch.date)?pl.chalStats:{};
          pl.chalStats={...prev,...ms,subOn:!!pl.matchStats.subOn};
          if(prev.crosses!=null)pl.chalStats.crosses=prev.crosses;
          pl.chalStatsWeek=ch.date;
        }
      }
    }
    const{start,end}=challengeWindow(ch);
    let changed=false;
    const setChal=(p,next)=>{
      const base=(p.chalStats&&p.chalStatsWeek===ch.date)?p.chalStats:{};
      const merged={...base,...next};
      if(JSON.stringify(p.chalStats||null)!==JSON.stringify(merged)
         ||p.chalStatsWeek!==ch.date){
        p.chalStats=merged;p.chalStatsWeek=ch.date;changed=true;
      }
    };
    await Promise.all(picks.map(async e=>{
      try{
        const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
        if(!cc||!p)return;
        /* Crosses (crosses3): «3 كروسات صحيحة أو أكتر» per player
           come only from the server endpoint, which is gated by
           CHALLENGE_CROSSES_ENABLED on the server; when the gate is
           off it returns enabled:false and any crosses here are
           removed, so the card never multiplies ahead of the
           server. Confederation picks also need this: their
           matchStats has subOn from the server feed. */
        if(ch.event==='crosses3'){
          const f=challengeFixtureFor(ch,cc,p);
          if(f&&new Date(f.date)<=new Date()&&hasServerSession()){
            const tm=id=>(cc.teams||[]).find(x=>String(x.id)===String(id));
            const home=tm(f.home),away=tm(f.away),team=tm(p.team);
            const q=new URLSearchParams({comp:cc.id,
              home:home?home.name:'',away:away?away.name:'',
              date:f.date,player:p.latinName||p.name,
              team:team?team.name:''});
            const d=await apiFetch('/challenges/crosses?'+q.toString())
              .catch(()=>null);
            if(d&&d.enabled&&d.crosses!=null)
              setChal(p,{crosses:d.crosses});
            else if(d&&d.enabled===false&&p.chalStats
                &&p.chalStats.crosses!=null){
              const next={...p.chalStats};delete next.crosses;
              p.chalStats=next;changed=true;
            }
          }
          if(cc.id==='cafcc')return;
        }else if(cc.id==='cafcc')return;
        if(cc.id==='epl'){
          if(!p.fplId)return;
          const d=await fetchJson('https://fantasy.premierleague.com/api/element-summary/'+p.fplId+'/');
          const rows=(d&&d.history||[]).filter(h=>{
            const k=new Date(h.kickoff_time);return k>=start&&k<end;});
          if(!rows.length)return;
          setChal(p,{
            subOn:rows.some(h=>(h.starts||0)===0&&(h.minutes||0)>0),
            minutes:rows.reduce((a,h)=>a+(h.minutes||0),0)});
          return;
        }
        if(!cc.espn)return;
        const f=challengeFixtureFor(ch,cc,p);
        /* Kickoff time, not fixture state: snapshots go stale and a
           played match can still say 'pre' for another league. */
        if(!f||new Date(f.date)>new Date())return;
        const d=await fetchJson('https://site.api.espn.com/apis/site/v2/sports/soccer/'+cc.espn+'/summary?event='+encodeURIComponent(f.id));
        const athleteId=String(p.id).startsWith(cc.espn+'-')
          ?String(p.id).slice(cc.espn.length+1):null;
        if(!athleteId)return;
        let entry=null;
        for(const r of (d&&d.rosters)||[]){
          entry=(r.roster||[]).find(x=>x.athlete&&String(x.athlete.id)===athleteId);
          if(entry)break;
        }
        if(!entry)return;
        const sm={};
        for(const s of entry.stats||[])if(s&&s.name)
          sm[s.name]=s.value!=null?+s.value:+s.displayValue;
        /* crosses deliberately NOT taken from ESPN here: they only
           come through the gated server endpoint above, so the
           multiplier cannot activate before the owner's wording
           decision if ESPN ever adds a per-player field. */
        setChal(p,{
          subOn:!entry.starter&&((sm.subIns||0)>0||!!entry.subbedIn)});
      }catch(err){/* source down: keep whatever we had */}
    }));
    /* Re-render even when chalStats did not change: the league
       scoring feed may have updated the base points on the cards
       (challenge picks are usually outside the open section). */
    if(!picksArg&&tab==='challenges')render();
  }catch(e){/* never break refresh */}
}
window.refreshChallengeStats=refreshChallengeStats;
function challengeCumulative(store){
  return Object.values(store.history||{}).reduce((a,v)=>a+(+v||0),0);
}
/* Report cumulative challenge points to the server standings. Only
   active/ended weeks count; an upcoming week's picks are preparation. */
function syncChallengePoints(ctx){
  if(ctx.phase==='upcoming'&&!ctx.prep)return;
  const total=ctx.prep?(ctx.store.history[ctx.finishedWeek.date]||0):challengeTotal(ctx);
  if(!ctx.prep&&ctx.store.history[ctx.ch.date]!==total){
    ctx.store.history[ctx.ch.date]=total;
    saveChallengeStore(ctx.store,ctx.section);
  }
  queueSync({type:'points',compId:'challenges:'+ctx.section,total:challengeCumulative(ctx.store),
    gw:(ctx.prep?ctx.idx:ctx.idx+1),gwPoints:total});
}
const challengeLeagues={},challengeLeaguesAt={};
async function refreshChallengeLeague(force,section){
  section=challengeSectionId(section);
  if(!apiBase()||!currentUser||!hasServerSession())return;
  if(!force&&Date.now()-(challengeLeaguesAt[section]||0)<10000)return;
  challengeLeaguesAt[section]=Date.now();
  try{
    await flushSync();
    challengeLeagues[section]=await apiFetch(
      '/leagues/challenges:'+encodeURIComponent(section));
    if(tab==='challenges'&&compId===section)render();
  }catch(e){}
}
function challengeStandingsHtml(ctx){
  const ar=settings.lang==='ar';
  const mine=challengeCumulative(ctx.store);
  let rows='';
  const challengeLeague=challengeLeagues[ctx.section];
  if(challengeLeague&&Array.isArray(challengeLeague.people)&&challengeLeague.people.length){
    const people=[...challengeLeague.people].sort((a,b)=>b.pts-a.pts);
    rows=`<table><tr><th>#</th><th></th><th>${t().pts}</th></tr>
      ${people.map((m,i)=>personRowHtml('challenges:'+ctx.section,m,i)).join('')}</table>
      <p class="note">${ar?'دوس على أي مشارك تشوف اختياراته ونقطه':'Tap any participant to see his picks and points'}</p>`;
  }else{
    rows=`<p class="note">${ar?'جارٍ تحميل ترتيب التحديات من السيرفر… نقطك في التحديات لحد دلوقتي':'Loading the challenges standings… your challenge points so far'}: <b>${mine}</b></p>`;
  }
  const secComp=DATA.competitions.find(x=>x.id===ctx.section);
  const boxes=challengeLeague?summaryBoxesHtml('challenges:'+ctx.section,
    challengeLeague.highest,challengeLeague.highestOverall,
    challengeLeague.average,ar):'';
  return `<div class="panel"><h3>🌍 ${ar?'ترتيب التحديات العالمي':'Global challenges ranking'} — ${esc(secComp?challengeCompName(secComp):ctx.section)}</h3>
    ${boxes}
    <p class="note">🌐 ${ctx.section==='cafcc'
      ?(ar?'تحديات الكونفدرالية للمشاركين الـ18 بس، واختياراتك من لاعبي أي قسم':'Confederation challenges are for the 18 participants only; picks may come from any section')
      :(ar?'نفس المشتركين في التحديات في كل قسم، وترتيب القسم ده لوحده، واختياراتك من لاعبي أي قسم':'The same challenge subscribers in every section, ranked separately here; picks may come from any section')}</p>${rows}</div>`;
}

/* One challenge round on screen at a time, flipped with arrows
   (owner's request): the finished round and next week's picks are
   no longer stacked above/below each other enlarging the screen.
   The view defaults to the live/prep round and survives re-renders
   and the 15s poll; standings and the season schedule stay below. */
let challengeViewDate=null;
window.setChallengeView=function(idx){
  const ch=CHALLENGE_SCHEDULE[idx];
  challengeViewDate=ch?ch.date:null;
  render();window.scrollTo(0,0);
};
function challengeNavHtml(viewIdx){
  const ar=settings.lang==='ar';
  const btn='flex:0 0 auto;font-weight:900';
  return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 12px">
    <button class="btn ghost small" style="${btn}${viewIdx<=0?';opacity:.35':''}" ${viewIdx<=0?'disabled':''} onclick="setChallengeView(${viewIdx-1})">${ar?'›':'‹'} ${ar?'الجولة السابقة':'Previous round'}</button>
    <span class="note" style="font-weight:900;text-align:center">${ar?'جولة':'Round'} ${viewIdx+1}/${CHALLENGE_SCHEDULE.length} · ${challengeRangeLabel(CHALLENGE_SCHEDULE[viewIdx])}</span>
    <button class="btn ghost small" style="${btn}${viewIdx>=CHALLENGE_SCHEDULE.length-1?';opacity:.35':''}" ${viewIdx>=CHALLENGE_SCHEDULE.length-1?'disabled':''} onclick="setChallengeView(${viewIdx+1})">${ar?'الجولة التالية':'Next round'} ${ar?'‹':'›'}</button>
  </div>`;
}
function challengeBannerHtml(ch,topLabel,extraNote){
  const ar=settings.lang==='ar';
  return `<div class="chalBanner">
    <div class="chalBannerTop">🏆 ${esc(topLabel)}</div>
    <div class="chalBannerName">⚡ ${esc(challengeTitle(ch))}</div>
    <div class="chalChips">
      <span class="chalChip">🌐 ${ar?'اختيار من أي قسم':'Picks from any section'}</span>
      <span class="chalChip">📅 ${challengeRangeLabel(ch)}</span>
      <span class="chalChip">⏰ ${ar?'الديدلاين':'Deadline'}: ${challengeDeadlineLabel(ch)}</span>
      <span class="chalChip mult">×${ch.mult||2}</span>
    </div>
    <p class="chalBannerRule">${esc(challengeRuleText(ch))}</p>
    ${extraNote||''}
  </div>`;
}
function challengeFinishedHtml(ctx,nav){
  const ar=settings.lang==='ar';
  const ch=ctx.finishedWeek;
  const picks=validChallengePicks(ctx.store.lastPicks);
  const total=ctx.store.history[ch.date]||0;
  const slot=i=>{
    const e=picks[i];
    if(!e)return `<div class="pcard empty"><span class="plus">·</span></div>`;
    const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
    const met=challengeEventMet(ch,p);
    return cardHtml(cc,p,{badgeText:met?'×'+(ch.mult||2):'',marks:true,
      showPoints:true,pointsOverride:challengePlayerPoints(ch,e),
      pointsLabel:ar?'نقطة تحدي':'chal. pts',
      subLabel:challengeCompName(cc),onclick:`profileIn('${e.comp}','${e.id}')`});
  };
  return `<div class="panel blacklist">${nav}
    ${challengeBannerHtml(ch,ar?'اختياراتك اللي خلصت':'Your finished picks',
      `<p class="chalBannerNote">${ar?'مجموع نقط التحدي':'Challenge points total'}: <b>${total}</b></p>`)}
    <div class="pitch chalPitch">${[[0,1],[2,3],[4,5]].map(row=>
      `<div class="row">${row.map(slot).join('')}</div>`).join('')}</div></div>`;
}
function challengeOtherWeekHtml(ctx,viewCh,viewIdx,nav){
  const ar=settings.lang==='ar';
  const isVoid=viewCh.date<CHALLENGE_RESET_BEFORE;
  const isPast=viewIdx<ctx.idx;
  const total=ctx.store.history[viewCh.date];
  let note;
  if(isVoid)
    note=ar?'الجولة دي اتلغت واتصفرت بعد عطل المضاعفة، ونقطها ما بتتحسبش في الترتيب. التحديات بدأت من جديد من «ملك الكروسات».'
      :'This round was voided and reset after the multiplier fault; its points do not count. Challenges restarted from Cross King.';
  else if(isPast)
    note=total!=null
      ?(ar?`مجموع نقطك المسجل في الجولة دي: ${total} نقطة تحدي. اختيارات الجولات اللي فاتت مش محفوظة على الجهاز، والترتيب التراكمي تحت هو الرسمي من السيرفر.`
          :`Your recorded total this round: ${total} challenge points. Past picks are not kept on this device; the cumulative standings below are the server's official ones.`)
      :(ar?'مفيش نقط مسجلة ليك في الجولة دي.'
          :'No points recorded for you this round.');
  else
    note=ar?`اختيارات الجولة دي هتفتح ${viewIdx===ctx.idx+1?'بعد ما كل اللعيبة يخلصوا ماتشات الجولة الحالية':'في وقتها'}، وديدلاينها هو ديدلاين الدوري الإنجليزي (${challengeDeadlineLabel(viewCh)}).`
      :`Picks for this round open ${viewIdx===ctx.idx+1?'once every player has finished the current round':'in its week'}; its deadline is the Premier League deadline (${challengeDeadlineLabel(viewCh)}).`;
  return `<div class="panel blacklist">${nav}
    ${challengeBannerHtml(viewCh,ar?'تحدي':'Challenge',
      `<p class="chalBannerNote">${esc(note)}</p>`)}
    <button class="btn gold small" onclick="setChallengeView(${ctx.idx})">${ar?'ارجع لاختياراتك':'Back to your picks'}</button>
  </div>`;
}

function challengesHtml(c,s){
  const ctx=challengeContext(c.id);const{ch,picks,phase}=ctx;
  const total=challengeTotal(ctx);
  const done=challengeComplete(ch,picks);
  syncChallengePoints(ctx);
  refreshChallengeLeague(false,c.id);
  refreshChallengeStats(false);
  refreshCafccLive(false);
  const ar=settings.lang==='ar';
  let viewIdx=challengeViewDate
    ?CHALLENGE_SCHEDULE.findIndex(x=>x.date===challengeViewDate):ctx.idx;
  if(viewIdx<0)viewIdx=ctx.idx;
  const viewCh=CHALLENGE_SCHEDULE[viewIdx];
  const nav=challengeNavHtml(viewIdx);
  const schedule=CHALLENGE_SCHEDULE.map((x,i)=>
    `<div class="chalSchedRow ${i===viewIdx?'on':''}" onclick="setChallengeView(${i})" style="cursor:pointer"><span>${challengeRangeLabel(x)}</span><span class="grow"><b>${esc(challengeTitle(x))}</b><small>🌐 ${ar?'اختيار من أي قسم':'Picks from any section'} · ${esc(challengeRuleText(x))}</small></span>${i===ctx.idx?'⭐':''}</div>`
  ).join('');
  let panel;
  if(viewIdx!==ctx.idx){
    panel=(ctx.prep&&ctx.finishedWeek&&viewCh.date===ctx.finishedWeek.date
        &&Array.isArray(ctx.store.lastPicks)&&ctx.store.lastPicks.length)
      ?challengeFinishedHtml(ctx,nav)
      :challengeOtherWeekHtml(ctx,viewCh,viewIdx,nav);
  }else{
  const how=ar?`اختار 6 لاعبين من أي قسم بميزانية مفتوحة، وتحدي القسم ده وترتيبه لوحده بنفس المشتركين، واللي فيهم يحقق الشرط ده نقطته في التحدي تتضرب في ${ch.mult||2}. التحدي بيغطي جولة الماتشات من أول ماتش فيها (${challengeRangeLabel(ch)})، ونقطة اللاعب بتظهر تحت الكارت من بداية ماتشه بس ومش قبل كده. وديدلاين التحديات هو ديدلاين الدوري الإنجليزي (${challengeDeadlineLabel(ch)}): مع بداية الجولة ما تقدرش تبدل أي لاعب في التحدي، اختياراتك الستة بتثبت، والتبديل ما يفتحش إلا لما كل اللعيبة يخلصوا ماتشاتهم، وساعتها تختار لتحدي الأسبوع الجاي.`:`Pick 6 players from any section with an unlimited budget; this section's challenge and ranking are its own, with the same subscribers — whoever meets this condition gets his challenge points multiplied by ${ch.mult||2}. The challenge covers the match round from its first match (${challengeRangeLabel(ch)}); a player's points appear under his card only from his match kickoff, never before. The challenge deadline is the Premier League deadline (${challengeDeadlineLabel(ch)}): once the round starts you cannot swap any challenge player — your six picks are final, and swapping only reopens once every player has finished his match — then you pick for next week's challenge.`;
  const slot=i=>{
    const e=picks[i];
    if(!e)return phase==='ended'
      ?`<div class="pcard empty"><span class="plus">+</span></div>`
      :`<div class="pcard empty" onclick="challengePick()"><span class="plus">+</span><div class="opp" style="color:#fff">${ar?'اختار لاعب':'Pick a player'}</div></div>`;
    const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
    const locked=challengeLocked(ch,e),kick=challengeKickoffLabel(ch,e);
    /* Points, multiplier badge and goal/assist marks only from the
       moment his match starts — never before kickoff. */
    const met=locked&&challengeEventMet(ch,p);
    return cardHtml(cc,p,{badgeText:met?'×'+(ch.mult||2):'',marks:locked,
      showPoints:locked,pointsOverride:challengePlayerPoints(ch,e),
      pointsLabel:ar?'نقطة تحدي':'chal. pts',
      subLabel:challengeCompName(cc)+(locked?(ar?' · ماتشه بدأ':' · started'):kick?' · ⏰ '+kick:(ar?' · مالوش ماتش في التحدي ده':' · no match this challenge')),
      onclick:phase==='ended'?'':`challengeTap('${e.comp}','${e.id}')`});
  };
  const pitch=`<div class="pitch chalPitch">${[[0,1],[2,3],[4,5]].map(row=>
    `<div class="row">${row.map(slot).join('')}</div>`).join('')}</div>`;
  panel=`<div class="panel blacklist">${nav}
  ${challengeBannerHtml(ch,ctx.prep?(ar?'تحدي الأسبوع الجاي':t().chalNext):(ar?'تحدي الأسبوع ده':t().challenge),
    `<p class="chalBannerHow">${esc(how)}</p>
     <p class="chalBannerNote">${t().chalAuto}${phase==='upcoming'?` · ⏰ ${t().chalStarts} ${challengeDateLabel(ch.date)}`:''}${phase==='ended'?` · ${t().chalEnded}`:''}</p>
     ${ctx.prep?`<p class="chalBannerNote">✅ ${ar?'كل اللعيبة خلصوا ماتشاتهم، التبديل فتح — دي اختياراتك لتحدي الأسبوع الجاي، واختياراتك اللي خلصت في الجولة السابقة بالسهم اللي فوق':'Every player has finished his match, swapping is open — these are your picks for next week; your finished picks are under the previous-round arrow above'}</p>`:''}`)}
  <div class="chalStats">
    <div class="stat"><b>${picks.length}/${CHALLENGE_SIZE}</b><span>${ar?'اختياراتك':'Your picks'}</span>
      <span class="chalDots">${Array.from({length:CHALLENGE_SIZE},(_,i)=>`<i class="${i<picks.length?'on':''}"></i>`).join('')}</span></div>
    <div class="stat"><b>${total}</b><span>${ar?'مجموع نقط التحدي':'Challenge points'}</span></div>
    <div class="stat"><b>×${ch.mult||2}</b><span>${ar?'المضاعفة':'Multiplier'}</span></div>
  </div>
  <p class="note">${t().pick6}</p>
  ${done?`<p class="chalDone">✅ ${t().chalDone}</p>`:(picks.length?`<p class="note">${t().chalRemove}${challengeDeadlineLocked(ch)?(ar?' · الديدلاين قفل، مفيش تبديل':' · deadline passed, no swaps'):''}</p>`:'')}
  ${pitch}
  ${picks.length&&phase!=='ended'&&!challengeDeadlineLocked(ch)?`<button class="btn ghost small mt" onclick="challengeClear()">${t().reset}</button>`:''}
  </div>`;
  }
  return panel+challengeStandingsHtml(ctx)+
    `<div class="panel"><h3>🗓️ ${t().chalSchedule}</h3>${schedule}</div>`;
}
/* Transfers-style filter sheet, opened from an empty + slot on the
   challenge pitch. League filter covers every league. */
window.challengePick=function(){
  const ctx=challengeContext();
  if(ctx.phase==='ended')return;
  if(ctx.picks.length>=CHALLENGE_SIZE){toast(t().chalDone);return;}
  const ar=settings.lang==='ar';
  openSheet(`<h3>🏆 ${esc(challengeTitle(ctx.ch))} · ${ctx.picks.length}/${CHALLENGE_SIZE}</h3>
    <input id="cq" placeholder="${t().search}" oninput="filterChallenge()">
    <div class="filters">
      <select id="cleague" onchange="filterChallenge()"><option value="">🌐 ${ar?'كل الدوريات':'All leagues'}</option>
      ${DATA.competitions.map(cc=>`<option value="${cc.id}">${esc(challengeCompName(cc))}</option>`).join('')}</select>
      <select id="csort" onchange="filterChallenge()"><option value="points">${t().sortPoints}</option><option value="price">${t().sortPrice}</option></select>
    </div>
    <div id="clist"></div>`);
  filterChallenge();
};
window.filterChallenge=function(){
  const listEl=$('#clist');if(!listEl)return;
  const ctx=challengeContext();
  if(ctx.phase==='ended'){listEl.innerHTML='';return;}
  const q=($('#cq')?.value||'').toLowerCase();
  const lf=$('#cleague')?.value||'';
  const sort=$('#csort')?.value||'points';
  const picked=new Set(ctx.picks.map(e=>e.comp+':'+e.id));
  let pool=[];
  for(const cc of DATA.competitions){
    if(lf&&cc.id!==lf)continue;
    for(const p of cc.players){
      if(picked.has(cc.id+':'+p.id))continue;
      if(q&&!p.full.toLowerCase().includes(q)&&!p.name.toLowerCase().includes(q)
        &&!teamOf(cc,p.team).name.toLowerCase().includes(q)
        &&!challengeCompName(cc).toLowerCase().includes(q))continue;
      pool.push({cc,p});
    }
  }
  pool.sort((a,b)=>sort==='price'?a.p.price-b.p.price:b.p.points-a.p.points);
  const dlLocked=challengeDeadlineLocked(ctx.ch);
  listEl.innerHTML=pool.slice(0,60).map(({cc,p})=>{
    const e={comp:cc.id,id:p.id},locked=dlLocked,kick=challengeKickoffLabel(ctx.ch,e);
    const ar=settings.lang==='ar';
    const when=locked?(ar?'الديدلاين قفل':'deadline passed')
      :kick?'⏰ '+kick:(ar?'مالوش ماتش في التحدي ده':'no match this challenge');
    return `<button class="listitem" ${locked?'disabled style="opacity:.45"':''} onclick="challengeAdd('${cc.id}','${p.id}')">${photoHtml(cc,p,'list')}
    <span class="grow"><b>${esc(p.name)}</b><span>${esc(teamOf(cc,p.team).name)} · ${esc(challengeCompName(cc))} · ${t().pos[p.pos]} · ${esc(when)}</span></span><b>${ar?'المجموع':'Total'} ${p.points}</b></button>`;}).join('')
    ||'<p class="note">—</p>';
};
function saveChallenge(ctx,picks){
  ctx.store.week=ctx.ch.date;
  ctx.store.picks=picks;
  ctx.picks=picks;
  if(ctx.phase!=='upcoming')ctx.store.history[ctx.ch.date]=challengeTotal(ctx,picks);
  saveChallengeStore(ctx.store,ctx.section);
  syncChallengePoints(ctx);
  closeSheet();render();
}
function challengeCafccPrivate(ctx){
  if(ctx.section==='cafcc'&&!(currentProfile&&currentProfile.claimedParticipant)){
    toast(settings.lang==='ar'?'🔒 تحديات الكونفدرالية للمشاركين الـ18 بس':'🔒 Confederation challenges are for the 18 participants only');
    return true;
  }
  return false;
}
window.challengeAdd=function(compId,id){
  const ctx=challengeContext();
  if(ctx.phase==='ended'||challengeCafccPrivate(ctx))return;
  const entry={comp:compId,id};
  if(challengeDeadlineLocked(ctx.ch)){challengeLockToast(ctx.ch,entry);return;}
  if(ctx.picks.length>=CHALLENGE_SIZE||ctx.picks.some(e=>e.comp===compId&&e.id===id))return;
  if(!challengePickOk(ctx.ch,[...ctx.picks,entry])){toast('📌 '+challengeRuleText(ctx.ch));return;}
  saveChallenge(ctx,[...ctx.picks,entry]);
  if(ctx.picks.length+1===CHALLENGE_SIZE)toast(t().chalDone);
};
window.challengeClear=function(){
  const ctx=challengeContext();if(ctx.phase==='ended'||challengeCafccPrivate(ctx))return;
  if(challengeDeadlineLocked(ctx.ch)){challengeLockToast(ctx.ch,ctx.picks[0]);return;}
  saveChallenge(ctx,[]);
};
window.challengeTap=function(compId,id){
  const ctx=challengeContext();if(ctx.phase==='ended')return;
  const entry={comp:compId,id};
  if(challengeDeadlineLocked(ctx.ch)){challengeLockToast(ctx.ch,entry);return;}
  saveChallenge(ctx,ctx.picks.filter(e=>!(e.comp===compId&&e.id===id)));
};

/* ---------- tap any participant: his squad / picks + points ----------
   Works in every league (cafcc classic + H2H, every other section's
   server standings, local leagues when the member is a server user)
   and in the challenges standings (his 6 picks). Read-only sheet. */
function personRowHtml(cid,m,i,extraCells,badge){
  const key=m.key||('seed:'+m.name);
  const me=(currentProfile.claimedParticipant&&m.name===currentProfile.claimedParticipant)||
    (currentProfile.name&&m.name===currentProfile.name);
  return `<tr class="personRow" data-key="${esc(key)}" onclick="viewParticipant('${cid}',this.dataset.key)" title="دوس تشوف تشكيلته ونقطه">
    <td>${i+1}</td><td class="tn"><span class="personCell">${avatarHtml(renameMohamedRmName(m.name),m.avatar)}${esc(renameMohamedRmName(m.name))}${me?' ⭐':''}${badge?'<span class="mfBadge">👑 أفضل مدرب في الجولة</span>':''}<span class="viewHint">👁️</span></span></td>
    ${extraCells!=null?extraCells:`<td><b>${m.pts}</b></td>`}</tr>`;
}
window.viewParticipant=async function(cid,key,roundIdx){
  const ar=settings.lang==='ar';
  openSheet(`<h3>👕 ${ar?'جارٍ تحميل التشكيلة…':'Loading squad…'}</h3>`);
  let data;
  try{
    data=await apiFetch('/leagues/'+encodeURIComponent(cid)+'/people/'+encodeURIComponent(key)+'/squad');
  }catch(e){
    openSheet(`<h3>👕</h3><p class="note">${ar?'مش قادر أجيب التشكيلة دلوقتي، اتأكد من النت وحاول تاني.':'Could not load the squad right now.'}</p>`);
    return;
  }
  const m=data.person||{};
  /* Round selector (owner request 2026-12-22): previous round's
     frozen squad + points, current round, and the next-round team
     being prepared — each labelled, never mixed. Default is the
     latest previous/current round, not the next-round team. */
  const rounds=Array.isArray(data.rounds)?data.rounds:[];
  let rIdx=roundIdx!=null?+roundIdx:-1;
  if(rIdx<0||rIdx>=rounds.length){
    rIdx=rounds.length-1;
    while(rIdx>0&&rounds[rIdx].label==='next')rIdx--;
  }
  const selRound=rounds[rIdx]||null;
  if(selRound){
    if(selRound.squad)data.squad=selRound.squad;
    else if(roundIdx!=null)data.squad=null;
    m.gwPoints=selRound.total;
    if(cid.startsWith('challenges')&&data.squad&&selRound.total!=null){
      data.squad.history=data.squad.history||{};
      data.squad.history[selRound.round]=selRound.total;
    }
  }
  const roundLabel=r=>r.label==='previous'?(ar?'الجولة اللي فاتت':'Previous round')
    :r.label==='next'?(ar?'الجولة اللي جاية':'Next round')
    :(ar?'الجولة الحالية':'Current round');
  const selector=rounds.length>1?`<div class="flex mt" style="align-items:center;justify-content:space-between;gap:8px">
    <button class="btn ghost" ${rIdx<=0?'disabled':''} onclick="viewParticipant('${cid}',this.dataset.key,${rIdx-1})" data-key="${esc(key)}">‹</button>
    <b>${roundLabel(selRound)} · ${ar?'جولة':'Round'} ${esc(String(selRound.round))}${selRound.total!=null?' · '+selRound.total+' '+(ar?'نقطة':'pts'):''}</b>
    <button class="btn ghost" ${rIdx>=rounds.length-1?'disabled':''} onclick="viewParticipant('${cid}',this.dataset.key,${rIdx+1})" data-key="${esc(key)}">›</button>
  </div>`:(selRound?`<p class="note mt"><b>${roundLabel(selRound)} · ${ar?'جولة':'Round'} ${esc(String(selRound.round))}</b></p>`:'');
  const head=`<div class="flex" style="align-items:center;gap:10px">${avatarHtml(m.name,m.avatar,'big')}
    <div><h3 style="margin:0">${esc(m.name||'')}</h3>
    <p class="note" style="margin:2px 0">${cid.startsWith('challenges')?(ar?'اختياراته في التحديات':'His challenge picks'):(ar?'تشكيلته':'His squad')}</p></div></div>`;
  if(!data.squad){
    const why=data.reason==='unclaimed'
      ?(ar?'لسه ما استلمش صفه في الدوري، فتشكيلته مش ظاهرة لسه. نقطته المسجلة: ':'Has not claimed his league row yet. Recorded points: ')
      :(ar?'لسه ما دخلش تشكيلته في البرنامج. نقطته: ':'Has not entered a squad yet. Points: ');
    openSheet(`${head}${selector}<div class="stats mt"><div class="stat"><b>${m.pts??0}</b><span>${t().total}</span></div></div>
      <p class="note mt">${why}<b>${m.pts??0}</b></p>`);
    return;
  }
  if(cid.startsWith('challenges')){
    const ctx=currentChallenge();
    const picks=(data.squad.picks||[]).filter(challengeEntryOk);
    const isCurrent=data.squad.week===ctx.ch.date;
    if(isCurrent)await refreshChallengeStats(true,picks,ctx.ch);
    const detail=data.squad.challengeDetail;
    const detailByKey={};
    if(detail&&Array.isArray(detail.picks))
      for(const d of detail.picks)detailByKey[d.comp+':'+d.id]=d;
    const weekTotal=isCurrent?(detail&&detail.week===ctx.ch.date
        ?detail.total:picks.reduce((a,e)=>a+challengePlayerPoints(ctx.ch,e),0))
      :((data.squad.history||{})[data.squad.week]??m.gwPoints??0);
    const slot=i=>{
      const e=picks[i];
      if(!e)return `<div class="pcard empty"><span class="plus">·</span></div>`;
      const cc=challengeEntryComp(e),p=challengeEntryPlayer(e);
      const det=detailByKey[e.comp+':'+e.id];
      /* Server detail is authoritative for the badge, marks and
         points when present; local calculation is the fallback. */
      const met=isCurrent&&(det?!!det.eventMet:challengeEventMet(ctx.ch,p));
      /* Points under the player only once his match has started. */
      const started=challengeLocked(ctx.ch,e);
      return cardHtml(cc,p,{badgeText:started&&met?'×'+(ctx.ch.mult||2):'',
        marks:started,
        goalsOverride:det?det.goals||0:null,
        assistsOverride:det?det.assists||0:null,
        showPoints:started,pointsOverride:det&&det.points!=null?det.points:challengePlayerPoints(ctx.ch,e),
        pointsLabel:ar?'نقطة تحدي':'chal. pts',
        subLabel:challengeCompName(cc),onclick:`profileIn('${e.comp}','${e.id}')`});
    };
    openSheet(`${head}${selector}
      <div class="stats mt">
        <div class="stat"><b>${m.pts??0}</b><span>${ar?'مجموع نقط التحديات':'Challenge total'}</span></div>
        <div class="stat"><b>${weekTotal}</b><span>${ar?'نقط تحدي الأسبوع':'This week'}</span></div>
        <div class="stat"><b>${picks.length}/6</b><span>${ar?'اختياراته':'Picks'}</span></div>
      </div>
      ${isCurrent?'':`<p class="note mt">${ar?'دي اختيارات أسبوع':'Picks of week'} ${esc(data.squad.week||'')}</p>`}
      <div class="pitch chalPitch">${[[0,1],[2,3],[4,5]].map(row=>
        `<div class="row">${row.map(slot).join('')}</div>`).join('')}</div>`);
    return;
  }
  const c=DATA.competitions.find(x=>x.id===cid);
  if(!c){openSheet(head+'<p class="note">—</p>');return;}
  if(cid!=='cafcc')await refreshLeagueScoring(cid,true);
  const s=sanitizeState(c,data.squad);
  const playerPoints=(data.squad&&data.squad.playerPoints)||null;
  const gwPts=m.gwPoints!=null?m.gwPoints:(selRound&&selRound.label==='next'?'—':totalPoints(c,s));
  const capP=s.captain?playerOf(c,s.captain):null;
  openSheet(`${head}${selector}
    <div class="stats mt">
      <div class="stat"><b>${m.pts??0}</b><span>${t().total}</span></div>
      <div class="stat"><b>${gwPts}</b><span>${ar?'نقط الجولة':'Round points'}</span></div>
      <div class="stat"><b>${capP?esc(capP.name):'—'}</b><span>© ${t().captain}</span></div>
    </div>
    ${isComplete(c,s)?'':`<p class="note mt">${ar?'تشكيلته لسه مش كاملة':'His squad is not complete yet'} (${s.squad.length}/15)</p>`}
    ${pitchHtml(c,s,'view',playerPoints)}`);
};

/* ---------- leagues ---------- */
/* Three separate summary boxes above the standings (owner spec
   2026-12-22): each box is its title with its number underneath.
   Never rows in the people table. */
function summaryBoxesHtml(cid,hi,ov,avg,ar){
  /* Three elegant separate boxes (owner spec): average / highest
     of the round / highest overall, title above, number below.
     Highest boxes are tappable and open that participant's squad
     or challenge picks. Never rows in people[]. */
  const box=(title,person,num)=>{
    const name=person?renameMohamedRmName(person.name):null;
    const tap=person&&person.key
      ?` data-key="${esc(person.key)}" onclick="viewParticipant('${cid}',this.dataset.key)" role="button" title="${ar?'دوس تشوف تشكيلته ونقطه':'Tap to see his squad and points'}"`:'';
    return `<div class="mfBox${tap?' tap':''}"${tap}><span class="t">${title}</span>${name?`<span class="n">${esc(name)} 👁️</span>`:''}<b>${num}</b></div>`;
  };
  return `<div class="mfBoxes">
    ${box(ar?'📊 الأفريدج':'📊 Average',null,avg??0)}
    ${box(ar?'👑 أفضل مدرب في الجولة':'👑 Manager of the round',hi,hi?hi.pts:'—')}
    ${box(ar?'🏆 الأعلى عمومًا':'🏆 Highest overall',ov,ov?ov.pts:'—')}
  </div>`;
}
function leaguesHtml(c,s){
  const myPts=totalPoints(c,pointsViewState(c,s));
  const ar=settings.lang==='ar';
  if(apiBase())refreshServerLeague(false,c.id);
  const srv=serverLeagues[c.id]||(isCafcc(c)?serverLeague:null);
  const rawPeople=(srv&&srv.people)||[];
  const live=rawPeople.length;
  /* people[] holds real competitors only. Highest/average travel in
     srv.global / srv.roundHighest fields and render as a panel here;
     Android 4.0 has no non-person surface for them. */
  const people=live?rawPeople.filter(m=>!m.summary&&!(m.key||'').startsWith('summary:'))
    :(isCafcc(c)?[...(c.userData.people||[])].sort((a,b)=>b.pts-a.pts):[]);
  let classic='';
  if(c.id==='epl'){
    /* Owner 2027-01-01/02: EPL global ranking IS the official FPL
       Overall ranking for EVERYONE («مش لازم الناس تكون منزله اعرض
       كله»), plus his own official leagues with his friends in this
       same Leagues tab. No parallel our-rules ranking here. */
    const fg=srv&&srv.fplGlobal;
    classic=fplOverallHtml(fg)+fplMyLeaguesHtml();
  }else if(!isCafcc(c)&&srv&&srv.global){
    const g=srv.global;
    const hi=g.highest,ov=g.highestOverall;
    classic=`<div class="panel"><h3>🌍 ${ar?'ترتيب Mr. Fantasy بقوانينا':'Mr. Fantasy ranking (our rules)'} — ${esc(challengeCompName(c))}</h3>
      <p class="note">${g.phase!=='live'?(ar?('الأعلى في الجولة والأفريدج من الجولة اللي فاتت'+(g.summaryRound?' (جولة '+g.summaryRound+')':'')+' لوحدها، والأعلى عمومًا بالمجموع التراكمي'):('Manager of the round and average are last round only; highest overall is cumulative')):(ar?'كل اللي مثبّت البرنامج وعمل فريق في القسم ده، ونقط الجولة لوحدها غير المجموع التراكمي. ده ترتيب Mr. Fantasy بقوانين نقطنا، منفصل تمامًا عن الترتيب الرسمي FPL بنقطهم اللي في شاشة الربط':'Everyone with a team in this section; round points are separate from the cumulative total')}</p>
      ${summaryBoxesHtml(c.id,hi,ov,g.average,ar)}
      <p class="note">${ar?'ترتيبك':'Your rank'}: ${g.me?g.me.rank+' / '+g.participants:'—'}</p>
      ${people.length?`<table><tr><th>#</th><th></th><th>${ar?'الجولة':'Round'}</th><th>${ar?'العموم':'Overall'}</th></tr>
      ${people.map((m,i)=>personRowHtml(c.id,m,(m.rank||i+1)-1,
        `<td><b>${m.roundPts??'—'}</b></td><td>${m.overallPts??0}</td>`,
        !!(hi&&hi.pts>0&&((hi.key&&m.key===hi.key)||m.name===hi.name)))).join('')}</table>`
      :`<p class="note">${ar?'لسه محدش عمل فريق كامل في القسم ده. اعمل فريقك وهتظهر هنا على طول.':'No complete teams here yet.'}</p>`}
      </div>`;
  }else if(people.length){
    const title=isCafcc(c)?'🏆 دوري الكونفدرالية — الترتيب العام'
      :'🏆 '+(ar?'ترتيب الدوري':'League standings')+' — '+esc(challengeCompName(c));
    const hi=srv&&srv.roundHighest,ov=srv&&srv.highestOverall;
    const cafStats=isCafcc(c)?summaryBoxesHtml('cafcc',hi,ov,srv&&srv.average,true):'';
    classic=`<div class="panel"><h3>${title}</h3>
      <p class="note">🌐 ${srv&&srv.phase&&srv.phase!=='live'&&!isCafcc(c)?(ar?'الجولة خلصت، والنقاط هتفتح مع بداية الجولة الجاية':'Round finished — points open when the next round starts'):(ar?'النقط حية وبتتحدث على طول · دوس على أي مشارك تشوف تشكيلته ونقطه':'Live points · tap any participant to see his squad and points')}</p>
      ${cafStats}
      <table><tr><th>#</th><th></th><th>${t().pts}</th></tr>
      ${[...people].sort((a,b)=>b.pts-a.pts).map((m,i)=>personRowHtml(c.id,m,i,null,!!(hi&&hi.pts>0&&((hi.key&&m.key===hi.key)||m.name===hi.name)))).join('')}</table></div>`;
  }else if(!isCafcc(c)){
    classic=`<div class="panel"><h3>🌍 ${ar?'ترتيب Mr. Fantasy بقوانينا':'Mr. Fantasy ranking (our rules)'}</h3>
      <p class="note">${ar?'جارٍ تحميل ترتيب Mr. Fantasy بقوانينا من السيرفر…':'Loading the global ranking…'}</p></div>`;
  }
  const ins=insightsCache[c.id];
  return classic+(isCafcc(c)?cafccH2hHtml(c,s):'')
    +dreamTeamHtml(c,ins)+transfersHtml(c,ins)
    +mergedLeaguesHtml(c,s,myPts);
}
/* Head-to-head league between the 18 participants, starting next round
   (GW3): 17 rounds, everyone plays everyone once, no previous results.
   Round scores are entered manually and kept on the device. */
let h2hRound=null;
function cafccH2hHtml(c,s){
  const h=c.userData.h2h;if(!h)return '';
  /* Owner-only entry (2026-12-22): only رينهو sees inputs/save;
     everyone else sees official server results and standings. */
  const isOwner=currentProfile&&currentProfile.claimedParticipant==='رينهو';
  const srv=(serverLeague&&serverLeague.h2h)||null;
  const cf=ensureCafcc(s);cf.h2hScores=cf.h2hScores||{};
  const rounds=(srv&&srv.rounds)||h.rounds;
  if(h2hRound==null||!rounds.some(r=>r.round===h2hRound))h2hRound=rounds[0].round;
  const scoresOf=r=>{
    const base=isOwner?(cf.h2hScores[r.round]||(srv&&srv.scores&&srv.scores[r.round])||{})
      :((srv&&srv.scores&&srv.scores[r.round])||{});
    if(!isOwner)return base;
    const draft=h2hDraftFor(r.round);
    /* Unsaved draft beats server data, including cleared ('') cells. */
    return draft?{...base,...draft}:base;
  };
  const st={};h.participants.forEach(n=>st[n]={name:n,played:0,won:0,drawn:0,lost:0,ptsFor:0,h2hPts:0});
  for(const r of rounds){
    const sc=scoresOf(r);
    for(const f of r.fixtures){
      const a=sc[f.home],b=sc[f.away];
      if(a==null||b==null||a===''||b==='')continue;
      const A=st[f.home],B=st[f.away];if(!A||!B)continue;
      A.played++;B.played++;A.ptsFor+=+a;B.ptsFor+=+b;
      if(+a>+b){A.won++;B.lost++;A.h2hPts+=3;}
      else if(+a<+b){B.won++;A.lost++;B.h2hPts+=3;}
      else{A.drawn++;B.drawn++;A.h2hPts++;B.h2hPts++;}
    }
  }
  const table=Object.values(st).sort((x,y)=>y.h2hPts-x.h2hPts||y.ptsFor-x.ptsFor);
  const cur=rounds.find(r=>r.round===h2hRound);
  const sc=scoresOf(cur);
  const scoreCell=(name)=>isOwner
    ?`<input class="h2hscore" type="number" inputmode="numeric" id="h2h-${esc(name)}" data-round="${cur.round}" data-name="${esc(name)}" value="${esc(sc[name]??'')}" placeholder="—" oninput="h2hDraftInput(this)" onfocus="h2hDraftFocus()" onblur="h2hDraftBlur()">`
    :`<span class="sc">${sc[name]??'—'}</span>`;
  return `<div class="panel"><h3>⚔️ دوري واحد ضد واحد</h3>
    <p class="note">بين الـ18 مشاركًا، بيبدأ من الجولة الجاية (الجولة ${h.startRound}) من غير نتائج سابقة · كل جولة الخصم عشوائي بالقرعة · 17 جولة، كل واحد يقابل الكل مرة من غير تكرار · الفوز 3 والتعادل نقطة</p>
    <table><tr><th>#</th><th></th><th>لعب</th><th>فاز</th><th>تعادل</th><th>خسر</th><th>نقطه</th><th>النقط</th></tr>
    ${table.map((m,i)=>{const sp=serverLeague&&serverLeague.people?serverLeague.people.find(x=>x.name===m.name):null;
      return personRowHtml('cafcc',{key:'seed:'+m.name,name:m.name,avatar:sp?sp.avatar:''},i,
        `<td>${m.played}</td><td>${m.won}</td><td>${m.drawn}</td><td>${m.lost}</td><td>${m.ptsFor}</td><td><b>${m.h2hPts}</b></td>`);}).join('')}</table>
    <h3 class="mt">مواجهات الجولة ${cur.round}</h3>
    <label>اختار الجولة</label>
    <select onchange="setH2hRound(this.value)">${rounds.map(r=>`<option value="${r.round}" ${r.round===cur.round?'selected':''}>الجولة ${r.round}</option>`).join('')}</select>
    ${cur.fixtures.map(f=>`<div class="fixture h2hfx"><span class="tm">${esc(f.home)}</span>${scoreCell(f.home)}<span class="sc">ضد</span>${scoreCell(f.away)}<span class="tm away">${esc(f.away)}</span></div>`).join('')}
    ${isOwner?`<p class="note">اكتب نقط كل واحد في الجولة دي بعد ما تخلص، واضغط حفظ النتائج عشان الترتيب يتحدث عند الكل.${h2hDraftFor(cur.round)?' 📝 عندك مسودة محفوظة على الجهاز لسه ما اتحفظتش عند الكل.':''}</p>
    <button class="btn gold small" onclick="saveH2hScores(${cur.round})">حفظ نتائج الجولة ${cur.round}</button>${h2hDraftFor(cur.round)?` <button class="btn ghost small" onclick="clearH2hDraft(${cur.round})">امسح المسودة</button>`:''}`:''}</div>`;
}
window.setH2hRound=function(v){h2hRound=parseInt(v,10);render();};
window.saveH2hScores=async function(round){
  if(!(currentProfile&&currentProfile.claimedParticipant==='رينهو'))return;
  const c=comp(),s=getState(c);const cf=ensureCafcc(s);
  cf.h2hScores=cf.h2hScores||{};
  const draft=h2hDraftFor(round)||{};
  const sc={};
  c.userData.h2h.participants.forEach(n=>{
    const el=document.getElementById('h2h-'+n);
    const v=el?el.value:(draft[n]??'');
    if(v!==''&&v!=null)sc[n]=parseInt(v,10)||0;
  });
  cf.h2hScores[round]=sc;saveState(s);
  try{
    const out=await apiFetch('/leagues/cafcc/h2h/scores',{method:'POST',body:{round,scores:sc}});
    if(serverLeague&&out&&out.h2h)serverLeague.h2h=out.h2h;
    const d=loadH2hDraft();delete d[round];saveH2hDraft(d);
    h2hRenderDeferred=false;
    toast('اتحفظت نتائج الجولة '+round+' عند الكل');
  }catch(e){toast('اتحفظت عندك كمسودة، والسيرفر هيستلمها مع المزامنة');}
  render();
};
function localLeagueBlocks(c,s,myPts){
  let h='';
  for(const lg of s.leagues){
    const members=[{name:lg.you,pts:myPts,you:true},...lg.members].sort((a,b)=>b.pts-a.pts);
    const srvPeople=(serverLeagues[c.id]&&serverLeagues[c.id].people)||[];
    const matchOf=m=>{
      const hits=srvPeople.filter(x=>x.name===m.name||
        (m.you&&currentProfile.claimedParticipant&&x.name===currentProfile.claimedParticipant));
      return hits.length===1?hits[0]:null;
    };
    h+=`<div class="panel"><h3>${esc(lg.name)} <span class="note">${lg.type==='h2h'?'H2H':''} · ${t().code}: ${esc(lg.code)}</span></h3>
    <table><tr><th>#</th><th></th><th>${t().pts}</th></tr>
    ${members.map((m,i)=>{const sp=matchOf(m);
      return sp?personRowHtml(c.id,{...sp,pts:m.pts},i)
        :`<tr><td>${i+1}</td><td class="tn">${esc(m.name)}${m.you?' ⭐':''}</td><td><b>${m.pts}</b></td></tr>`;}).join('')}</table>`;
    if(lg.type==='h2h'&&members.length>=2){
      h+='<div class="mt">';
      for(let i=0;i+1<members.length;i+=2)h+=`<div class="fixture"><span class="tm">${esc(members[i].name)}</span><span class="sc">${members[i].pts} - ${members[i+1].pts}</span><span class="tm away">${esc(members[i+1].name)}</span></div>`;
      h+='</div>';
    }
    h+=`<div class="mt"><label>${t().addMember}</label>
      <input id="mn-${lg.code}" placeholder="${t().memberName}">
      <input id="mp-${lg.code}" type="number" placeholder="${t().memberPts}">
      <button class="btn small" onclick="addMember('${lg.code}')">${t().add}</button></div></div>`;
  }
  return h;
}
window.leagueForm=function(type){
  openSheet(`<h3>${type==='h2h'?t().createH2H:t().createLeague}</h3>
  <label>${t().leagueName}</label><input id="lgname">
  <label>${t().yourName}</label><input id="lgyou">
  <button class="btn gold mt" onclick="createLeague('${type}')">${t().create}</button>`);
};
window.createLeague=function(type){
  const c=comp(),s=getState(c);
  const name=$('#lgname').value.trim()||'Mr. Fantasy League';
  const you=$('#lgyou').value.trim()||'You';
  const code=Math.random().toString(36).slice(2,8).toUpperCase();
  s.leagues.push({name,you,type,code,members:[]});saveState(s);closeSheet();render();toast(code);
};
window.joinForm=function(){
  openSheet(`<h3>${t().joinLeague}</h3><label>${t().code}</label><input id="jcode">
  <label>${t().yourName}</label><input id="jyou">
  <button class="btn gold mt" onclick="joinLeague()">${t().join}</button>`);
};
window.joinLeague=function(){
  const c=comp(),s=getState(c);const code=$('#jcode').value.trim().toUpperCase();
  if(!code)return;
  if(!s.leagues.some(l=>l.code===code))
    s.leagues.push({name:'League '+code,you:$('#jyou').value.trim()||'You',type:'classic',code,members:[]});
  saveState(s);closeSheet();render();
};
window.addMember=function(code){
  const c=comp(),s=getState(c);const lg=s.leagues.find(l=>l.code===code);if(!lg)return;
  const name=document.getElementById('mn-'+code).value.trim();
  const pts=parseInt(document.getElementById('mp-'+code).value||'0',10);
  if(!name)return;
  lg.members.push({name,pts:isNaN(pts)?0:pts});saveState(s);render();
};
/* ---------- fixtures & table ---------- */
function fixturesHtml(c){
  const now=Date.now();
  const upcoming=c.fixtures.filter(f=>f.state!=='post'&&new Date(f.date).getTime()>now-3*3600e3).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,60);
  const recent=c.fixtures.filter(f=>f.state==='post').sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,20);
  const row=f=>{const live=f.state==='in'&&new Date(f.date).getTime()<=now&&now-new Date(f.date).getTime()<3*3600e3;
    const dh=difficulty(c,f.away,f),da=difficulty(c,f.home,f);
    return `<div class="fixture"><span class="tm">${esc(teamOf(c,f.home).name)}
    <span class="diffPill d${dh}">${dh}</span></span>
    <span class="sc">${live?'<span class="liveTag">'+t().live+'</span><br>':''}${f.state==='pre'?new Date(f.date).toLocaleString(settings.lang==='ar'?'ar-EG':settings.lang,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):(f.hs+' - '+f.as)}</span>
    <span class="tm away"><span class="diffPill d${da}">${da}</span>
    ${esc(teamOf(c,f.away).name)}</span></div>`;};
  return `<div class="panel"><h3>${t().fixtures}</h3>
  <p class="note">${settings.lang==='ar'
    ?'الرقم جنب كل فريق درجة صعوبة ماتشه من 1 الأسهل لـ5 الأصعب'
    :'The number is match difficulty, 1 easiest to 5 hardest'}</p>${upcoming.map(row).join('')||'<p class="note">—</p>'}
  <h3 class="mt">${t().last5}</h3>${recent.map(row).join('')}</div>`;
}
function tableHtml(c){
  return c.standings.map(g=>`<div class="panel"><h3>${esc(g.name||t().table)}</h3>
  <table><tr><th>#</th><th></th><th>${t().played}</th><th>${t().won}</th><th>${t().drawn}</th><th>${t().lost}</th><th>${t().gd}</th><th>${t().pts}</th></tr>
  ${g.entries.map(e=>`<tr><td>${e.pos}</td><td class="tn">${esc(teamOf(c,e.team).name)}</td><td>${e.played}</td><td>${e.won}</td><td>${e.drawn}</td><td>${e.lost}</td><td>${e.gd}</td><td><b>${e.pts}</b></td></tr>`).join('')}
  </table></div>`).join('');
}

/* ---------- bundled 4.1: insights / private leagues / compare ----------
   Elegant, organised surfaces (owner: «كله يكون مرتب وبشكل شيك
   فعلا»): one hero panel per feature, three clean summary boxes,
   no clutter rows. Data is server-computed from real squads. */
const insightsCache={},insightsAt={},privateLeaguesCache={};
function inject41Styles(){
  if(!document.head||document.getElementById('mf41css'))return;
  const st=document.createElement('style');st.id='mf41css';
  st.textContent=`
  .mfHero{background:linear-gradient(150deg,#0e3d22,#07240f 70%);
    border:1px solid rgba(242,201,76,.35);border-radius:20px;
    padding:16px;margin:12px 0;box-shadow:0 10px 28px rgba(0,0,0,.35)}
  .mfHero h3{margin:0 0 4px;color:var(--gold);font-size:17px}
  .mfHero .sub{color:#cdeeda;font-size:12.5px;margin:0 0 12px}
  .mfBoxes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .mfBox{background:rgba(255,255,255,.06);border:1px solid
    rgba(255,255,255,.12);border-radius:16px;padding:12px 6px;
    text-align:center;min-width:0}
  .mfBox .t{display:block;font-size:11.5px;color:#a9cbb4;
    font-weight:700;line-height:1.35}
  .mfBox .n{display:block;font-weight:800;font-size:13px;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    margin-top:3px}
  .mfBox b{display:block;font-size:21px;color:var(--gold);
    margin-top:2px}
  .mfBox.tap{cursor:pointer}
  .mfBox.tap:active{transform:scale(.98)}
  .mfList{margin-top:10px}
  .mfRow{display:flex;align-items:center;gap:10px;padding:9px 2px;
    border-bottom:1px solid rgba(255,255,255,.09)}
  .mfRow:last-child{border-bottom:0}
  .mfRow .grow{flex:1;min-width:0}
  .mfRow .grow b{display:block;white-space:nowrap;overflow:hidden;
    text-overflow:ellipsis;font-size:14px}
  .mfRow .grow span{color:#a9cbb4;font-size:12px}
  .mfRow .val{font-weight:900;color:var(--gold);font-size:15px}
  .mfCols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @media(max-width:520px){.mfCols{grid-template-columns:1fr}}
  .mfColTitle{font-weight:900;font-size:13.5px;margin:4px 0 2px}
  .diffPill{display:inline-block;min-width:22px;text-align:center;
    border-radius:8px;padding:2px 6px;font-weight:900;font-size:11px;
    color:#fff}
  .diffPill.d1{background:#16a34a}.diffPill.d2{background:#65a30d}
  .diffPill.d3{background:#ca8a04}.diffPill.d4{background:#ea580c}
  .diffPill.d5{background:#dc2626}
  .mfAlert{background:linear-gradient(150deg,#3d2a06,#241a02);
    border:1px solid rgba(242,201,76,.5);border-radius:16px;
    padding:12px 14px;margin:12px 0;font-size:13.5px}
  .mfAlert b{color:var(--gold)}
  .cmpTable{width:100%;border-collapse:collapse;font-size:13.5px}
  .cmpTable td,.cmpTable th{padding:9px 6px;
    border-bottom:1px solid rgba(255,255,255,.12);text-align:center}
  .cmpTable td:first-child{color:#c9c9c9;text-align:start;
    font-weight:700}
  .cmpTable .win{color:var(--gold);font-weight:900}
  .codeChip{display:inline-block;background:rgba(242,201,76,.14);
    border:1px dashed rgba(242,201,76,.6);color:var(--gold);
    border-radius:10px;padding:3px 10px;font-weight:900;
    letter-spacing:1px}
  .mfBadge{display:inline-block;background:linear-gradient(150deg,#f2c94c,#c9961a);
    color:#1a1200;border-radius:999px;padding:1px 8px;font-size:11px;
    font-weight:900;margin-inline-start:6px;vertical-align:middle}
  .mfOnboard{position:fixed;inset:0;background:rgba(0,0,0,.82);z-index:90;
    display:flex;align-items:center;justify-content:center;padding:18px}
  .mfOnboardCard{background:linear-gradient(160deg,#101010,#1c1c1c);
    border:1px solid rgba(242,201,76,.45);border-radius:24px;max-width:420px;
    width:100%;padding:26px 22px;text-align:center;color:#f5f5f5;
    box-shadow:0 24px 60px rgba(0,0,0,.6)}
  .mfOnboardCard .ic{font-size:52px;line-height:1}
  .mfOnboardCard h3{color:var(--gold);margin:12px 0 8px;font-size:20px}
  .mfOnboardCard p{color:#d8d8d8;font-size:15px;line-height:1.7;margin:0 0 18px}
  .mfDots{display:flex;gap:6px;justify-content:center;margin-bottom:16px}
  .mfDots span{width:8px;height:8px;border-radius:50%;background:#444}
  .mfDots span.on{background:var(--gold);width:22px;border-radius:99px}`;
  document.head.appendChild(st);
}
async function refreshInsights(force,cid){
  cid=cid||compId;if(!cid||!hasServerSession())return;
  if(!force&&Date.now()-(insightsAt[cid]||0)<30000)return;
  insightsAt[cid]=Date.now();
  try{
    const [ins,pl]=await Promise.all([
      apiFetch('/insights/'+encodeURIComponent(cid)),
      apiFetch('/private-leagues/'+encodeURIComponent(cid))
        .catch(()=>null)]);
    insightsCache[cid]=ins;
    if(pl)privateLeaguesCache[cid]=pl.leagues||[];
    scheduleDeadlineAlert(cid,ins);
    if(compId===cid&&['leagues','fixtures','team','points']
        .includes(tab))backgroundRender();
  }catch(e){}
}
const deadlineAlertTimers={};
async function showWebDeadlineAlert(title,body,tag){
  try{
    if(typeof Notification==='undefined'||Notification.permission!=='granted')return false;
    if('serviceWorker' in navigator){
      const reg=await navigator.serviceWorker.ready;
      await reg.showNotification(title,{body,icon:'/icon.jpg',tag});
      return true;
    }
    new Notification(title,{body,icon:'/icon.jpg',tag});return true;
  }catch(e){return false;}
}
function scheduleDeadlineAlert(cid,ins){
  try{
    if(!ins||!ins.deadline)return;
    const dl=+ins.deadline,at=dl-2*3600e3,now=Date.now();
    if(dl<=now)return;
    const key='mf-deadline-alert-'+cid+'-'+ins.deadline;
    if(localStorage.getItem(key))return;
    const c=DATA.competitions.find(x=>x.id===cid);
    const title='⏰ ديدلاين '+(c?challengeCompName(c):cid);
    const body='فاضل ساعتين على الديدلاين — رتّب تشكيلتك والكابتن.';
    if(window.Android&&Android.scheduleDeadlineNotification){
      if(at>now){Android.scheduleDeadlineNotification(at,title,body);
        localStorage.setItem(key,'1');}
      return;
    }
    /* Web/PWA has no free server push: fire from the open/installed
       app. Inside the 2h window notify now; before it, arm a timer
       for this session. Honest limit, never claimed as push. */
    if(at<=now){
      showWebDeadlineAlert(title,body,'deadline-'+cid)
        .then(ok=>{if(ok)localStorage.setItem(key,'1');});
    }else if(!deadlineAlertTimers[key]&&at-now<12*3600e3){
      deadlineAlertTimers[key]=setTimeout(()=>{
        showWebDeadlineAlert(title,body,'deadline-'+cid)
          .then(ok=>{if(ok)localStorage.setItem(key,'1');});
      },at-now);
    }
  }catch(e){}
}
window.enableAlerts=async function(){
  const ar=settings.lang==='ar';
  if(window.Android&&Android.scheduleDeadlineNotification){
    toast(ar?'🔔 التنبيهات شغالة، هنبهك قبل الديدلاين بساعتين'
      :'🔔 Alerts on — we will warn you 2h before the deadline');
    refreshInsights(true);return;
  }
  if(typeof Notification==='undefined'){
    toast(ar?'الإشعارات مش مدعومة هنا':'Notifications unsupported');
    return;
  }
  const perm=await Notification.requestPermission();
  if(perm==='granted'){refreshInsights(true);}
  toast(perm==='granted'
    ?(ar?'🔔 التنبيهات شغالة — هنبهك قبل الديدلاين بساعتين طول ما التطبيق مفتوح أو مثبّت على شاشتك':'🔔 Alerts on — 2h before the deadline while the app is open/installed')
    :(ar?'لازم تسمح بالإشعارات من المتصفح':'Allow notifications'));
};
function alertsBannerHtml(c){
  const ins=insightsCache[c.id];
  if(!ins)return'';
  const ar=settings.lang==='ar';let h='';
  if(ins.deadline&&+ins.deadline>Date.now()
      &&+ins.deadline-Date.now()<48*3600e3){
    const when=new Date(+ins.deadline).toLocaleString(
      ar?'ar-EG':settings.lang,
      {weekday:'long',day:'numeric',month:'long',
       hour:'2-digit',minute:'2-digit'});
    h+=`<div class="mfAlert">⏰ <b>${ar?'الديدلاين':'Deadline'}:</b>
      ${esc(when)} — ${ar?'رتّب تشكيلتك والكابتن قبل ما يقفل'
      :'set your lineup and captain before it locks'}
      <div class="mt"><button class="btn gold small" onclick="enableAlerts()">🔔 ${ar?'فعّل تنبيه قبل الديدلاين بساعتين':'Enable 2h deadline alert'}</button></div></div>`;
  }
  if(ins.alerts&&ins.alerts.length){
    h+=`<div class="mfAlert">🚑 <b>${ar?'تنبيه لاعبين في فريقك'
      :'Squad availability alert'}:</b><br>`+
      ins.alerts.map(a=>esc(a.name)+
        (a.news?' — '+esc(a.news):'')).join('<br>')+'</div>';
  }
  return h;
}
function dreamTeamHtml(c,ins){
  const ar=settings.lang==='ar';
  const dt=ins&&ins.dreamTeam;
  if(!dt||!dt.players||!dt.players.length)
    return `<div class="mfHero"><h3>🌟 ${ar?'فريق الأحلام':'Dream Team'}</h3>
      <p class="sub">${ar?'هيظهر أول ما الجولة تبدأ وتتحسب النقط'
      :'Appears once the round starts and points count'}</p></div>`;
  const rows=[1,2,3,4].map(pos=>{
    const ps=dt.players.filter(x=>x.pos===pos);
    if(!ps.length)return'';
    return `<div class="mfRow"><span class="grow"><b>${
      ps.map(x=>{const p=playerOf(c,x.id);
        return esc(p?p.name:x.id)+' ('+x.pts+')';}).join(' · ')
      }</b><span>${t().pos[pos]}</span></span></div>`;
  }).join('');
  return `<div class="mfHero"><h3>🌟 ${ar?'فريق الأحلام':'Dream Team'}
    <span class="note">${esc(dt.formation||'')}</span></h3>
    <p class="sub">${ar?'أعلى 11 لاعب جابوا نقاط في الجولة'
    :'The highest-scoring XI of the round'}</p>
    <div class="mfBoxes" style="grid-template-columns:1fr">
      <div class="mfBox"><span class="t">${ar?'مجموع فريق الأحلام'
      :'Dream Team total'}</span><b>${dt.total}</b></div></div>
    <div class="mfList">${rows}</div></div>`;
}
function transfersHtml(c,ins){
  const ar=settings.lang==='ar';
  const list=(arr,icon)=>arr&&arr.length?arr.map(x=>{
    const p=playerOf(c,x.id);
    return `<div class="mfRow"><span class="grow"><b>${icon} ${
      esc(p?p.name:x.id)}</b><span>${p?esc(teamOf(c,p.team).name):''}
      </span></span><span class="val">${x.count}</span></div>`;
  }).join(''):`<p class="note">${ar?'لسه مفيش انتقالات متسجلة في الجولة دي'
    :'No transfers recorded this round yet'}</p>`;
  return `<div class="mfHero"><h3>🔁 ${ar?'حركة الانتقالات':'Transfer activity'}</h3>
    <p class="sub">${ar?'من تشكيلات المشتركين الحقيقية في القسم ده'
    :'From real squads in this section'} · ${ins?ins.teams:0} ${
    ar?'فريق':'teams'}</p>
    <div class="mfCols">
      <div><div class="mfColTitle">📈 ${ar?'الأكتر شراءً':'Most bought'}</div>
        ${list(ins&&ins.mostIn,'⬆️')}</div>
      <div><div class="mfColTitle">📉 ${ar?'الأكتر بيعًا':'Most sold'}</div>
        ${list(ins&&ins.mostOut,'⬇️')}</div>
    </div></div>`;
}
function mergedLeaguesHtml(c,s,myPts){
  const ar=settings.lang==='ar';
  const leagues=privateLeaguesCache[c.id]||[];
  const blocks=leagues.map(lg=>`<div class="mfHero">
    <h3>👑 ${esc(lg.name)}</h3>
    <p class="sub">${ar?'كود الدعوة':'Invite code'}
      <span class="codeChip">${esc(lg.code)}</span>
      ${lg.owner?(ar?' · انت صاحب الدوري':' · you own it'):''}</p>
    <table><tr><th>#</th><th></th><th>${ar?'الجولة':'Round'}</th></tr>
    ${lg.standings.map((m,i)=>personRowHtml(c.id,m,i,null,m.pts>0&&m.pts===Math.max(...lg.standings.map(x=>x.pts||0)))).join('')}
    </table>
    <div class="flex mt"><button class="btn gold small"
      onclick="shareInvite('${esc(lg.code)}','${esc(lg.name)}')">📩 ${ar?'ادعي صحابك':'Invite friends'}</button>
      <button class="btn ghost small"
      onclick="leavePrivateLeague(${lg.id})">${ar?'اخرج من الدوري'
      :'Leave league'}</button></div></div>`).join('');
  return `<div class="mfHero"><h3>🏆 ${ar?'الدوريات مع صحابك':'Leagues with your friends'}</h3>
    <p class="sub">${ar?'كل دورياتك في مكان واحد: اعمل دوري خاص بكود دعوة واتنافس مع صحابك، غير الترتيب العالمي. حسابك وتشكيلتك ونقطك بتتزامن مع كل اللي في الدوري على طول.'
    :'All your leagues in one place: create an invite-code league and compete with your friends, separate from the global ranking.'}</p>
    <div class="mfColTitle">🔐 ${ar?'دوري خاص بكود دعوة':'Private invite-code league'}</div>
    <div class="flex">
      <button class="btn gold" onclick="privateLeagueForm()">${ar
        ?'➕ اعمل دوري خاص':'➕ Create private league'}</button>
      <button class="btn ghost" onclick="joinPrivateForm()">${ar
        ?'🔑 ادخل بكود':'🔑 Join with code'}</button>
    </div>
    <div class="mfColTitle mt">⚔️ ${ar?'دوري يدوي بينك وبين صحابك':'Manual league with friends'}</div>
    <div class="flex">
      <button class="btn ghost" onclick="leagueForm('classic')">${t().createLeague}</button>
      <button class="btn ghost" onclick="leagueForm('h2h')">${t().createH2H}</button>
      <button class="btn ghost" onclick="joinForm()">${t().joinLeague}</button>
    </div>
    <div class="flex mt">
      <button class="btn ghost" onclick="shareInvite('','')">📩 ${
        ar?'ادعي صحابك للتطبيق':'Invite friends to the app'}</button>
      <button class="btn ghost" onclick="enableAlerts()">🔔 ${
        ar?'فعّل التنبيهات':'Enable alerts'}</button>
    </div></div>${blocks}${localLeagueBlocks(c,s,myPts)}`;
}
window.privateLeagueForm=function(){
  const ar=settings.lang==='ar';
  openSheet(`<h3>🔐 ${ar?'دوري خاص جديد':'New private league'}</h3>
    <label>${ar?'اسم الدوري':'League name'}</label>
    <input id="plname" maxlength="60">
    <button class="btn gold mt" onclick="createPrivateLeague()">${
      ar?'اعمل الدوري':'Create'}</button>`);
};
window.createPrivateLeague=async function(){
  const name=$('#plname').value.trim();
  if(!name){toast(settings.lang==='ar'?'اكتب اسم الدوري':'Name it');return;}
  try{
    const out=await apiFetch('/private-leagues',{method:'POST',
      body:JSON.stringify({compId:compId,name})});
    closeSheet();await refreshInsights(true);
    toast('👑 '+out.league.name+' · '+out.league.code);
    render();
  }catch(e){toast(e.message||'error');}
};
window.joinPrivateForm=function(){
  const ar=settings.lang==='ar';
  openSheet(`<h3>🔑 ${ar?'ادخل دوري خاص':'Join private league'}</h3>
    <label>${ar?'كود الدعوة':'Invite code'}</label>
    <input id="plcode" placeholder="MF-XXXXXX"
      style="text-transform:uppercase">
    <button class="btn gold mt" onclick="joinPrivateLeague()">${
      ar?'ادخل':'Join'}</button>`);
};
window.joinPrivateLeague=async function(){
  const code=$('#plcode').value.trim().toUpperCase();
  if(!code)return;
  try{
    const out=await apiFetch('/private-leagues/join',{method:'POST',
      body:JSON.stringify({code})});
    closeSheet();
    if(out.league.comp&&out.league.comp!==compId){
      compId=out.league.comp;
      localStorage.setItem(userPrefix()+'mf-comp',compId);
    }
    await refreshInsights(true);
    toast('👑 '+out.league.name);render();
  }catch(e){toast(e.message||'error');}
};
window.leavePrivateLeague=async function(id){
  try{
    await apiFetch('/private-leagues/leave',{method:'POST',
      body:JSON.stringify({id})});
    await refreshInsights(true);render();
  }catch(e){toast(e.message||'error');}
};
function ownershipLine(c,p){
  const ins=insightsCache[c.id];
  const row=ins&&ins.players?ins.players[p.id]:null;
  const ar=settings.lang==='ar';
  if(!row)return'';
  return `<p class="note">👥 ${ar?'الملكية':'Owned'} <b>${
    row.ownedPct}%</b> · © ${ar?'الكابتن':'Captain'} <b>${
    row.captainPct}%</b> · 🔁 ${ar?'شراء':'In'} ${row.transfersIn}
    / ${ar?'بيع':'Out'} ${row.transfersOut}</p>`;
}
window.comparePlayer=function(id){
  const c=comp(),p=playerOf(c,id),ar=settings.lang==='ar';
  const others=c.players.filter(x=>x.pos===p.pos&&x.id!==id)
    .sort((a,b)=>b.points-a.points).slice(0,120);
  openSheet(`<h3>⚖️ ${ar?'قارن':'Compare'} ${esc(p.name)}</h3>
    <label>${ar?'قارنه مع':'Compare with'}</label>
    <select id="cmpSel" onchange="renderCompare('${id}',this.value)">
      ${others.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}
        · ${esc(teamOf(c,x.team).short)} · ${fmt(x.price)}</option>`)
        .join('')}</select>
    <div id="cmpBody"></div>`);
  if(others.length)renderCompare(id,others[0].id);
};
window.renderCompare=function(idA,idB){
  const c=comp(),a=playerOf(c,idA),b=playerOf(c,idB);
  const ar=settings.lang==='ar';
  const ins=insightsCache[c.id];
  const own=x=>ins&&ins.players&&ins.players[x.id]
    ?ins.players[x.id].ownedPct:null;
  const nextDiff=x=>{
    const f=nextFixture(c,x.team);if(!f)return null;
    const opp=f.home===x.team?f.away:f.home;
    return difficulty(c,opp,f);
  };
  const rows=[
    [ar?'السعر':'Price',fmt(a.price),fmt(b.price),null],
    [ar?'النقاط':'Points',a.points,b.points,1],
    [ar?'أهداف':'Goals',a.goals,b.goals,1],
    [ar?'أسيست':'Assists',a.assists,b.assists,1],
    [ar?'مشاركات':'Apps',a.apps,b.apps,1],
    [ar?'الملكية %':'Owned %',own(a),own(b),1],
    [ar?'صعوبة الماتش الجاي':'Next difficulty',
      nextDiff(a),nextDiff(b),-1],
  ];
  const cell=(v,other,dir)=>{
    if(v==null)return'<td>—</td>';
    const win=dir&&other!=null&&((dir>0&&v>other)||(dir<0&&v<other));
    return `<td class="${win?'win':''}">${esc(String(v))}</td>`;
  };
  $('#cmpBody').innerHTML=`<table class="cmpTable">
    <tr><th></th><th>${esc(a.name)}<br><span class="note">${
      esc(teamOf(c,a.team).name)}</span></th>
      <th>${esc(b.name)}<br><span class="note">${
      esc(teamOf(c,b.team).name)}</span></th></tr>
    ${rows.map(([label,va,vb,dir])=>`<tr><td>${label}</td>${
      cell(va,vb,dir)}${cell(vb,va,dir)}</tr>`).join('')}
    </table>
    <p class="note">${ar?'الأرقام من بيانات القسم والملكية من تشكيلات المشتركين الحقيقية'
    :'Stats from section data; ownership from real squads'}</p>`;
};


/* ---------- pre-launch features (owner 2027-01-01) ---------- */
const MF_DOWNLOAD_URL='https://mr-fantasy-server.vercel.app/download.html';
let onboardStep=0;
function onboardKey(){return userPrefix()+'mf-onboarded-v1';}
function isVeteranUser(){
  try{
    if(currentProfile&&currentProfile.claimedParticipant)return true;
    return DATA.competitions.some(c=>{const s=loadState(c.id);
      return s&&isComplete(c,s);});
  }catch(e){return false;}
}
function maybeShowOnboarding(){
  try{
    if(!currentUser||localStorage.getItem(onboardKey()))return;
    if(isVeteranUser()){localStorage.setItem(onboardKey(),'1');return;}
    showOnboarding(false);
  }catch(e){}
}
window.showOnboarding=function(replay){
  onboardStep=0;renderOnboardStep(replay);
};
function renderOnboardStep(replay){
  const ar=settings.lang==='ar';
  const steps=ar?[
    ['👑','أهلًا بيك في Mr. Fantasy','فانتازي كرة قدم بسبع بطولات: الإنجليزي والإسباني والإيطالي والألماني والفرنسي ودوري أبطال أفريقيا والكونفدرالية. كل قسم بفريقه ونقطه لوحده.'],
    ['👕','اعمل فريقك','اختار القسم اللي تحبه وحط 15 لاعب بنفسك في حدود 100 مليون: 11 أساسي و4 دكة. مفيش ملء تلقائي، الفريق فريقك.'],
    ['©','الكابتن بيفرق','اختار كابتن ونائب كابتن من الأساسيين، نقط الكابتن بتتضرب في اتنين. ورتّب تشكيلتك قبل الديدلاين، وبعده أي تعديل بيبقى للجولة الجاية.'],
    ['🏆','تحديات ودوريات مع صحابك','في قسم الإنجليزي فيه تحدي جديد كل جولة من 6 لاعبين، اللي يعمله صح نقط لاعبه بتتضرب في اتنين. واعمل دوري خاص بكود دعوة واتنافس مع صحابك على النقط.'],
  ]:[
    ['👑','Welcome to Mr. Fantasy','Fantasy football across seven competitions. Each section has its own squad and points.'],
    ['👕','Build your squad','Pick a section and choose 15 players yourself within 100M: 11 starters, 4 bench.'],
    ['©','The captain matters','Your captain scores double. Set your lineup before the deadline; later edits count for the next round.'],
    ['🏆','Challenges & friend leagues','A new 6-player challenge every round in the Premier League section, plus private invite-code leagues with your friends.'],
  ];
  const [ic,title,body]=steps[onboardStep];
  const last=onboardStep===steps.length-1;
  let host=document.getElementById('mfOnboard');
  if(!host){host=document.createElement('div');host.id='mfOnboard';document.body.appendChild(host);}
  host.innerHTML=`<div class="mfOnboard"><div class="mfOnboardCard">
    <div class="ic">${ic}</div><h3>${title}</h3><p>${body}</p>
    <div class="mfDots">${steps.map((_,i)=>`<span class="${i===onboardStep?'on':''}"></span>`).join('')}</div>
    <div class="flex" style="justify-content:center">
      <button class="btn gold" onclick="onboardNext(${last?'true':'false'},${replay?'true':'false'})">${last?(ar?'يلا نبدأ 🚀':'Let’s go 🚀'):(ar?'التالي':'Next')}</button>
      ${last?'':`<button class="btn ghost" onclick="onboardDone()">${ar?'تخطي':'Skip'}</button>`}
    </div></div></div>`;
}
window.onboardNext=function(last,replay){
  if(last){onboardDone();return;}
  onboardStep++;renderOnboardStep(replay);
};
window.onboardDone=function(){
  try{localStorage.setItem(onboardKey(),'1');}catch(e){}
  const host=document.getElementById('mfOnboard');
  if(host)host.remove();
};
window.shareInvite=async function(code,name){
  const ar=settings.lang==='ar';
  const msg=ar
    ?`تعالى العب معايا Mr. Fantasy 🔥 فانتازي كرة قدم فيه الإنجليزي والإسباني والإيطالي والألماني والفرنسي ودوري أبطال أفريقيا والكونفدرالية، وتحدي جديد كل جولة. نزّل التطبيق آيفون أو أندرويد من هنا: ${MF_DOWNLOAD_URL} واعمل فريقك وورينا مين ملك الفانتازي 👑${code?`\nوادخل دوري «${name}» الخاص بينا بكود الدعوة: ${code}`:''}`
    :`Come play Mr. Fantasy with me 🔥 Download it for iPhone or Android here: ${MF_DOWNLOAD_URL} and build your squad 👑${code?`\nJoin our private league "${name}" with invite code: ${code}`:''}`;
  try{
    if(navigator.share){await navigator.share({text:msg});return;}
    throw new Error('no-share');
  }catch(e){
    try{await navigator.clipboard.writeText(msg);
      toast(ar?'📋 الرسالة اتنسخت، الصقها وابعتها لصحابك':'📋 Copied — paste and send it');
    }catch(e2){openSheet(`<h3>📩 ${ar?'ادعي صحابك':'Invite friends'}</h3><p class="note" style="white-space:pre-wrap">${esc(msg)}</p>`);}
  }
};
window.shareSquadImage=async function(){
  const c=comp();if(!c)return;
  const s=pointsViewState(c,getState(c));
  const ar=settings.lang==='ar';
  if(!isComplete(c,s)){toast(ar?'كمّل فريقك الأول وبعدين شاركه':'Finish your squad first');return;}
  const total=totalPoints(c,s);
  const W=1080,H=1350,cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  const x=cv.getContext('2d');
  const grad=x.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#0a0a0a');grad.addColorStop(1,'#1e1e1e');
  x.fillStyle=grad;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(242,201,76,.65)';x.lineWidth=6;
  x.strokeRect(28,28,W-56,H-56);
  x.textAlign='center';
  x.fillStyle='#f2c94c';x.font='900 64px system-ui,sans-serif';
  x.fillText('👑 Mr. Fantasy',W/2,130);
  x.fillStyle='#f5f5f5';x.font='800 40px system-ui,sans-serif';
  x.fillText((currentProfile.name||'')+' · '+challengeCompName(c),W/2,195);
  x.fillStyle='#f2c94c';x.font='900 92px system-ui,sans-serif';
  x.fillText(String(total),W/2,310);
  x.fillStyle='#bbbbbb';x.font='700 34px system-ui,sans-serif';
  x.fillText(ar?'نقط الجولة':'Round points',W/2,360);
  const line=(ids,y,label)=>{
    x.fillStyle='#f2c94c';x.font='800 30px system-ui,sans-serif';
    x.fillText(label,W/2,y);
    const names=ids.map(id=>{const p=playerOf(c,id);
      const cap=id===s.captain?' ©':(id===s.vice?' Ⓥ':'');
      return (p?p.name:id)+cap+' ('+gwPoints(c,p)+')';});
    x.fillStyle='#f5f5f5';x.font='700 33px system-ui,sans-serif';
    /* wrap names two per row to stay readable */
    let yy=y+48;
    for(let i=0;i<names.length;i+=2){
      x.fillText(names.slice(i,i+2).join('   ·   '),W/2,yy);yy+=46;
    }
    return yy+16;
  };
  let y=440;
  y=line(s.xi.filter(id=>playerOf(c,id).pos===1),y,ar?'🧤 حراسة':'🧤 GK');
  y=line(s.xi.filter(id=>playerOf(c,id).pos===2),y,ar?'🛡️ دفاع':'🛡️ DEF');
  y=line(s.xi.filter(id=>playerOf(c,id).pos===3),y,ar?'🎯 وسط':'🎯 MID');
  y=line(s.xi.filter(id=>playerOf(c,id).pos===4),y,ar?'⚽ هجوم':'⚽ FWD');
  x.fillStyle='#999999';x.font='600 27px system-ui,sans-serif';
  const bench=s.bench.map(id=>{const p=playerOf(c,id);return p?p.name:id;}).join(' · ');
  x.fillText((ar?'الدكة: ':'Bench: ')+bench,W/2,Math.min(y+10,H-150));
  x.fillStyle='#f2c94c';x.font='800 30px system-ui,sans-serif';
  x.fillText('mr-fantasy-server.vercel.app/download.html',W/2,H-72);
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  if(!blob){toast(ar?'مش قادر أعمل الصورة دلوقتي':'Could not create the image');return;}
  const file=new File([blob],'mr-fantasy-squad.png',{type:'image/png'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],
        text:ar?'تشكيلتي ونقطي في Mr. Fantasy 👑':'My Mr. Fantasy squad & points 👑'});
      return;
    }
    throw new Error('no-file-share');
  }catch(e){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='mr-fantasy-squad.png';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    toast(ar?'📸 الصورة نزلت، ابعتها لصحابك':'📸 Image downloaded — send it to your friends');
  }
};

/* ---------- modal ---------- */
function openSheet(html){
  $('#modal').innerHTML=`<div class="modal" onclick="if(event.target===this)closeSheet()"><div class="sheet">${html}
  <div class="mt"><button class="btn ghost" onclick="closeSheet()">${t().close}</button></div></div></div>`;
}
window.closeSheet=function(){$('#modal').innerHTML='';};
/* ---------- network bridge & refresh ---------- */
let cbSeq=0;const cbs={};
window.__mfCb=function(id,ok,text){const cb=cbs[id];delete cbs[id];if(!cb)return;if(ok){try{cb.resolve(JSON.parse(text));}catch(e){cb.reject(e);}}else cb.reject(new Error(text));};
function fetchJson(url){
  if(window.Android&&Android.fetchJson){
    return new Promise((resolve,reject)=>{
      const id='cb'+(++cbSeq);cbs[id]={resolve,reject};
      setTimeout(()=>{if(cbs[id]){delete cbs[id];reject(new Error('timeout'));}},25000);
      Android.fetchJson(url,id);
    });
  }
  return fetch(url).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});
}
async function refreshData(manual){
  const c=comp();if(!c)return;
  if(manual)toast(t().refreshing);
  try{
    if(c.id==='epl'){
      const d=await fetchJson('https://fantasy.premierleague.com/api/bootstrap-static/');
      const fx=await fetchJson('https://fantasy.premierleague.com/api/fixtures/');
      const byId={};d.elements.forEach(e=>byId['epl-'+e.id]=e);
      c.players.forEach(p=>{const e=byId[p.id];if(e){p.price=e.now_cost/10;p.points=e.total_points;p.gwPoints=e.event_points;p.goals=e.goals_scored;p.assists=e.assists;p.news=e.news||'';p.status=e.status;
        /* EPL positions always match official FPL element_type
           (Lewis-Potter = midfielder, owner correction 2027-01-02) */
        if(e.element_type)p.pos=e.element_type;if(e.team)p.team=String(e.team);
        /* keep 2026/2027-confirmed snapshot photo; never overwrite with an unverified-season PL photo */}});
      c.fixtures=fx.map(f=>({id:String(f.id),date:f.kickoff_time||'',round:f.event,home:String(f.team_h),away:String(f.team_a),
        hs:f.team_h_score,as:f.team_a_score,state:f.finished?'post':(f.started?'in':'pre'),hdiff:f.team_h_difficulty,adiff:f.team_a_difficulty}));
      /* current-round goals/assists -> ⚽/🅰️ marks + card effect in «نقاطي» */
      const curEv=(d.events||[]).find(e=>e.is_current)||(d.events||[]).find(e=>e.is_next);
      c.players.forEach(p=>{p.gwGoals=0;p.gwAssists=0;});
      if(curEv)fx.filter(f=>f.event===curEv.id).forEach(f=>{
        (f.stats||[]).forEach(st=>{
          const key=st.identifier==='goals_scored'?'gwGoals':(st.identifier==='assists'?'gwAssists':null);
          if(!key)return;
          [...(st.h||[]),...(st.a||[])].forEach(x=>{const p=playerOf(c,'epl-'+x.element);if(p)p[key]+=(x.value||0);});
        });
      });
    }else{
      const lg=c.espn;
      const months=[];const now=new Date();
      for(let i=0;i<3;i++){const d=new Date(now.getFullYear(),now.getMonth()+i,1);months.push(d.getFullYear()+String(d.getMonth()+1).padStart(2,'0'));}
      const boards=await Promise.all(months.map(m=>fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/scoreboard?dates=${m}`).catch(()=>null)));
      const tids=new Set(c.teams.map(x=>x.id));const seen=new Map(c.fixtures.map(f=>[f.id,f]));
      boards.forEach(b=>{(b?.events||[]).forEach(e=>{
        try{const cs=e.competitions[0].competitors;const home=cs.find(x=>x.homeAway==='home'),away=cs.find(x=>x.homeAway==='away');
        if(!tids.has(String(home.team.id))||!tids.has(String(away.team.id)))return;
        const st=e.status?.type||{};
        seen.set(String(e.id),{id:String(e.id),date:e.date,home:String(home.team.id),away:String(away.team.id),
          hs:st.state==='pre'?null:parseInt(home.score||'0',10),as:st.state==='pre'?null:parseInt(away.score||'0',10),state:st.state||'pre'});
        }catch(err){}
      });});
      c.fixtures=[...seen.values()].sort((a,b)=>new Date(a.date)-new Date(b.date));
      /* current-round goals/assists from ESPN scoring plays -> ⚽/🅰️ marks.
         Round = fixtures within 4 days of the latest started fixture. */
      if(c.id!=='cafcc'){
        c.players.forEach(p=>{p.gwGoals=0;p.gwAssists=0;});
        const started=[...seen.values()].filter(f=>f.state!=='pre').sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
        if(started){
          const roundStart=new Date(started.date).getTime()-4*86400e3;
          boards.forEach(b=>{(b?.events||[]).forEach(e=>{
            if(new Date(e.date).getTime()<roundStart)return;
            try{(e.competitions[0].details||[]).forEach(det=>{
              const txt=((det.type&&det.type.text)||'').toLowerCase();
              const key=txt.includes('goal')&&!txt.includes('own')?'gwGoals':(txt.includes('assist')?'gwAssists':null);
              if(!key)return;
              (det.athletesInvolved||[]).forEach(a=>{const p=c.players.find(x=>x.id===lg+'-'+a.id);if(p)p[key]++;});
            });}catch(err){}
          });});
        }
      }
      // rosters: update stats/prices, keep enriched photos
      // Confederation Cup prices/points come from the user's own league data, never ESPN estimates.
      const posmap={G:1,D:2,M:3,F:4};
      if(c.id!=='cafcc')await Promise.all(c.teams.map(async tm=>{
        try{
          const d=await fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/teams/${tm.id}/roster`);
          (d.athletes||[]).forEach(a=>{
            const p=c.players.find(x=>x.id===lg+'-'+a.id);if(!p)return;
            const sm={};try{a.statistics.splits.categories.forEach(cat=>cat.stats.forEach(s=>sm[s.name]=s.value));}catch(e){}
            const apps=sm.appearances||0,goals=sm.totalGoals||0,assists=sm.goalAssists||0,saves=sm.saves||0;
            const gw={1:6,2:6,3:5,4:4}[p.pos];
            p.apps=apps;p.goals=goals;p.assists=assists;
            p.points=Math.max(0,Math.round(apps*2+goals*gw+assists*3+saves/3-(sm.yellowCards||0)-(sm.redCards||0)*3));
            const base={1:4.5,2:4.5,3:5.0,4:5.5}[p.pos];
            const rankbonus=Math.max(0,(c.teams.length-tm.rank)/Math.max(1,c.teams.length))*0.6;
            p.price=round1(Math.min(13,Math.max(4,base+p.points/48+rankbonus)));
            /* keep 2026/2027-confirmed photo / shirt fallback; ESPN headshots are old-season, never use them */
          });
        }catch(e){}
      }));
    }
    DATA.generatedAt=new Date().toISOString();
    if(c.id==='cafcc')refreshCafccLive(true);else refreshLeagueScoring(c.id,true);
    queuePointsSync();flushSync();
    if(manual)toast(t().refreshOk);
    render();
  }catch(e){
    if(manual)toast(t().refreshFail);
    if(c.id==='cafcc')refreshCafccLive(true);else refreshLeagueScoring(c.id,true);
  }
}
window.refreshData=refreshData;
document.addEventListener('DOMContentLoaded',()=>{initAuth();saveSettings();render();
  if(currentUser){pullSync().then(()=>{fetchFpl(true);render();});fetchFpl(true);
    if(compId){refreshData(false);
      if(compId==='cafcc')refreshCafccLive(false);
      else refreshLeagueScoring(compId,true);}}});

/* Stale live-UI cache self-heal: if the server has a newer UI than
   the copy this launch loaded (Android fallback cache), reload once
   so the intercept fetches the live files. */
(function(){
  try{
    const check=()=>{
      fetch('https://mr-fantasy-server.vercel.app/app.js?t='+Date.now(),
        {cache:'no-store'}).then(r=>r.text()).then(txt=>{
          const m=txt.match(/MF_UI_VERSION=(\d+)/);
          if(m&&+m[1]>MF_UI_VERSION&&
             sessionStorage.getItem('mf-ui-reload')!==m[1]){
            sessionStorage.setItem('mf-ui-reload',m[1]);
            location.reload();
          }}).catch(()=>{});
    };
    setTimeout(check,8000);setInterval(check,120000);
  }catch(e){}
})();
