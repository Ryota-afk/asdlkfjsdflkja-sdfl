// 段階2：メガ1つと味方の単位2つの組を打つ行を作る
// 使い方: node gen_pairs.js <型の通し番号> <組の範囲の番号k> <範囲の数K> <1組あたりの試合数> <種>
// 出力: 1行目にJSON（各試合の情報）、2行目以降に pegame の入力行
const S=require('../sim'); const {newBattle}=S; const {stateOf,U}=require('../pe_conv'); const fs=require('fs');
const PS=require(S.PSROOT); const Dex=PS.Dex.mod('champions');
const M=JSON.parse(fs.readFileSync(__dirname+'/megasets.json')); const UN=JSON.parse(fs.readFileSync(__dirname+'/units.json'));
const T=JSON.parse(fs.readFileSync(__dirname+'/../data/teams_m7.json'));
const SEL=Object.fromEntries(JSON.parse(fs.readFileSync(__dirname+'/../data/selections_m7.json')).map(s=>[s.rank,s]));
const [setNo,kStr,KStr,nStr,seedStr]=process.argv.slice(2); const N=+nStr; let seed=+seedStr;
// 乱数（種から決まる）
function rng(){ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; }
const pickOne=a=>a[Math.floor(rng()*a.length)];
const shuffle=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const jpOf={}; for(const t of T) for(const m of t.mons) jpOf[Dex.species.get(m.species).id]=m.jp;
const isMega=s=>!!Dex.items.get(s.item).megaStone;
const spid=s=>U(Dex.species.get(s.species).id);
const toSet=m=>({species:m.species,item:m.item,ability:m.ability||Dex.species.get(m.species).abilities[0],nature:m.nature,evs:m.evs,moves:m.moves,level:50});

// こちら：メガ＋単位2つ（同じポケモン・同じ持ち物は組まない）
let flat=[]; for(const m of M) for(const s of m.sets) flat.push({mega:m.mega,base:m.base,...s});
const me=flat[+setNo]; const mega=toSet(me.set); const megaBase=Dex.species.get(me.base).baseSpecies;
const ok=UN.map((u,i)=>i).filter(i=>Dex.species.get(UN[i].set.species).baseSpecies!==megaBase);
const pairs=[]; for(let a=0;a<ok.length;a++) for(let b=a+1;b<ok.length;b++){ const A=UN[ok[a]],B=UN[ok[b]];
  if(A.jp===B.jp||A.item===B.item) continue; pairs.push([ok[a],ok[b]]); }
const K=+KStr, k=+kStr; const mine=pairs.filter((p,i)=>i%K===k);
// 相手の選出：記事の条件に当てはまれば その選出70%・基本選出20%・その他10%、当てはまらなければ 基本選出80%・その他20%
function oppSelect(t,ourJp){
  const mons=t.mons; const n=mons.length; const megaIdx=mons.map((m,i)=>isMega(m)?i:-1).filter(i=>i>=0);
  const info=SEL[t.rank];
  const other=()=>{ for(let k=0;k<200;k++){ const tr=shuffle([...Array(n).keys()]).slice(0,3); if(!megaIdx.length||tr.some(i=>megaIdx.includes(i))) return {tr,lead:null}; } return {tr:[0,1,2],lead:null}; };
  const build=e=>{ const ch=[];
    for(const slot of e.slots){ const av=slot.filter(i=>i<n&&!ch.includes(i)); if(av.length) ch.push(pickOne(av)); }
    while(ch.length<3){ const rest=[...Array(n).keys()].filter(i=>!ch.includes(i));
      const needMega=megaIdx.length&&!ch.some(i=>megaIdx.includes(i))&&ch.length===2;
      const pool=needMega?rest.filter(i=>megaIdx.includes(i)):rest; ch.push(pickOne(pool.length?pool:rest)); }
    return {tr:ch.slice(0,3),lead:(e.lead!=null&&ch.slice(0,3).includes(e.lead))?e.lead:null}; };
  let kind,sel;
  if(!info||!info.has_info||(!(info.base||[]).length&&!(info.conditional||[]).length)){ kind='情報なし'; sel=other(); }
  else {
    const matched=(info.conditional||[]).filter(c=>(c.opp_species||[]).some(s=>ourJp.includes(s)));
    const r=rng(); const hasBase=(info.base||[]).length>0;
    if(matched.length&&r<0.7){ kind='条件'; sel=build(pickOne(matched)); }
    else if(hasBase&&((matched.length&&r<0.9)||(!matched.length&&r<0.8))){ kind='基本'; sel=build(pickOne(info.base)); }
    else { kind='その他'; sel=other(); }
    if(kind!=='条件') for(const pm of info.per_mon||[]){ const i=pm.mon; if(i==null||i>=n) continue;
      if((pm.bring_when_opp_has||[]).some(s=>ourJp.includes(s))&&!sel.tr.includes(i)){ const k=sel.tr.findIndex(x=>x!==sel.lead&&!megaIdx.includes(x)); if(k>=0) sel.tr[k]=i; }
      if((pm.avoid_when_opp_has||[]).some(s=>ourJp.includes(s))&&sel.tr.includes(i)){ const rest=[...Array(n).keys()].filter(x=>!sel.tr.includes(x)); if(rest.length){ sel.tr[sel.tr.indexOf(i)]=pickOne(rest); if(sel.lead===i) sel.lead=null; } } }
  }
  const lead=sel.lead!=null?sel.lead:pickOne(sel.tr);
  return {order:[lead,...sel.tr.filter(i=>i!==lead)],kind};
}

const meta=[]; const lines=[];
for(const [a,b] of mine){ const ours=[mega,toSet(UN[a].set),toSet(UN[b].set)]; const s6o=ours.map(spid).join(',');
  const ourJp=[jpOf[Dex.species.get(me.base).id],UN[a].jp,UN[b].jp].filter(Boolean);
  for(let g=0;g<N;g++){
    const t=pickOne(T); const lead=Math.floor(rng()*3); const ourOrder=[lead,...[0,1,2].filter(i=>i!==lead)];
    const os=oppSelect(t,ourJp); const A=ourOrder.map(i=>ours[i]), B=os.order.map(i=>toSet(t.mons[i]));
    const swap=g%2===1; const s6t=t.mons.map(spid).join(',');
    const bt=swap?newBattle(B,A,[g,seed%9973,1,1]):newBattle(A,B,[g,seed%9973,1,1]);
    lines.push(`${stateOf(bt)}\t${swap?s6t:s6o}\t${swap?s6o:s6t}\t1\t2000\t8\t${Math.floor(rng()*1e9)}`);
    meta.push({a,b,rank:t.rank,kind:os.kind,swap});
  } }
console.log(JSON.stringify({npairs:pairs.length,mine:mine.length,meta})); console.log(lines.join('\n'));
