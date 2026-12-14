// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const fs=require('fs');
const load=file=>require(process.cwd()+'/auswertung/'+file);
const L=load('endspiel/passregel-lib.js'), A=load('endspiel-nachbewertung/lauf.js');
let html=fs.readFileSync('index.html','utf8');
html=html.replaceAll(/Math.random\(\)(?= \* [\d.]+ \* PARAMS.evalStreuung)/g,'noiseRoot(Math.random())')
.replace('Math.random()*5;', 'noiseInner(Math.random())*5;')
.replace('const list = legal.map(m => ({m, score: quickEval(_mctsScratch','innerActive=true; const list = legal.map(m => ({m, score: quickEval(_mctsScratch')
.replace('node.kids = _mctsKids(list, PARAMS.mctsChildren);',`
innerActive=false;
if(arm===2){
 for(const x of list)x.score=Math.floor(x.score/5)*5;
}
node.kids = _mctsKids(list, PARAMS.mctsChildren);
if(false){
 const alt=list.map(x=>({m:x.m, score:Math.floor(x.score/5)*5+5*shadow()})).sort((a,b)=>b.score-a.score);
 const flat=list.length>=8 && Math.floor(list[0].score/5)===Math.floor(list[7].score/5);
 stats.push([flat,...compare(node.kids,_mctsKids(alt,PARAMS.mctsChildren))]);
}`)
.replace('    root.N++;','    root.N++; globalThis.tree=root;');
html=html.replace("r = _getAIMoveKern(board, aiColor, histHashes, captures, mc, diff, reqId, koPoint, lastMove);", "$& globalThis.chosen=r.type==='stone'?r.x+19*r.y:r.type;");
html=html.replace('      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);','globalThis.pre=scored.slice(0,16).map(x=>x.m.idx); $&');
fs.writeFileSync('/tmp/noise-second.html',html);
const E=A.ladeEngine('/tmp/noise-second.html');
global.innerActive=false;
global.noiseInner=x=>x;
global.noiseRoot=x=>arm===1?alternate():x;
global.compare=(a,b)=>{
 const common=a.filter(k=>b.some(t=>t.idx===k.idx));
 const delta=common.map(k=>Math.abs(k.P-b.find(t=>t.idx===k.idx).P));
 const top=l=>l.reduce((best,k)=>k.P>best.P?k:best).idx;
 return [common.length!==a.length,top(a)!==top(b),Math.max(0,...delta),a.length-common.length];
};
let id=0;
for(const archive of Object.keys(A.ARCHIVE)){
 for(const game of A.ladeArchiv(archive).slice(0,4)){
 const moves=[10,50,90,130,170].map(x=>x+2*(id%4)*3);
 game.stellungen=moves.map(mc=>({mc,g:-1,gespielt:L.vonGtp(game.zuege[mc])}));
 for(const st of A.rekonstruiere(E,game,new Set(moves)).values()){
 for(const seed of [123,456]){
 const results=[];
 global.stats=[];
 for(global.arm=0;arm<3;arm++){
 global.tree=null;
 global.alternate=L.mulberry32(seed+100000);
 global.shadow=L.mulberry32(seed+200000);
 const r=A.aufruf(E,st,String(seed),{voll:true});
 if(!tree||tree.N!==120)throw Error(JSON.stringify(r));
 results.push({pre,kids:tree.kids,move:global.chosen});
 }
 const [base,root,inner]=results;
 if(compare(base.kids,inner.kids).some(Boolean))throw Error('root differs');
 console.log(JSON.stringify({archive,nr:game.nr,mc:st.mc,seed,pre:base.pre.some(x=>!root.pre.includes(x)),root:compare(base.kids,root.kids),moves:results.map(r=>r.move),stats}));
 }
 }
 id++;
 }
}
