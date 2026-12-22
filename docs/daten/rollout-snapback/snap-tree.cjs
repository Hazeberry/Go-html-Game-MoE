// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
let src=['shared-go-logic','worker-ai'].map(id=>html.split('<script id="'+id+'">')[1].split('</script>')[0]).join('\n');
function hook(a,b){
 if(src.split(a).length!==2) throw Error(a);
 src=src.replace(a,b);
}
hook('v = Math.tanh(rollout(_mctsScratch','taken=geschlagen; point=best.idx; v = Math.tanh(rollout(_mctsScratch');
hook('    root.N++;','    snapshot=root.kids; root.N++;');
hook('const ch = top[Math.floor(Math.random() * top.length)];',`
 let ch = top[Math.floor(Math.random() * top.length)];
 if(mode && taken && countLiberties(_rolloutScratch,point,2)===1){
   const f=floodFill(_rolloutScratch,point);
   const p=f.liberties[0];
   if(p!==currentKo && f.group.length>taken){
     triggers++;
     ch={m:{idx:p}};
   }
 }
 if(!d) first=ch.m.idx;`);
hook('simCap[color] += cap;', 'point=ch.m.idx; taken=cap; simCap[color] += cap;');
hook('if (++passes >= 2) break; color = opp; currentKo = null;', 'taken=0; if (++passes >= 2) break; color = opp; currentKo = null;');
function experiment(){
 const cases=[
 ['corner',[0,1,4,22],[3,19,20,21],3],
 ['edge',[0,19,20,21],[1,38,39,40,22,3],1],
 ['ko',[4,22],[1,3,21],3],
 ['safe',[0,1,4,22],[3,19,20],3],
 ['choice',[0,1,4,22,279,297,317],[3,19,20,21,298],3]
 ];
 PARAMS.mctsFixedSims=120;
 PARAMS.mctsTreeReuse=0;
 function seed(n){
   Math.random=()=>{
     let t=n+=0x6D2B79F5;
     t=Math.imul(t^t>>>15,t|1);
     t^=t+Math.imul(t^t>>>7,t|61);
     return ((t^t>>>14)>>>0)/4294967296;
   };
 }
 for(const [name,black,white,reply] of cases){
   const b=new Uint8Array(361);
   for(const i of black)b[i]=1;
   for(const i of white)b[i]=2;
   const h=new Stellungsgeschichte();
   h.add(computeZobrist(b),b);
   if(!getLegalMoves(b,1,h,null).some(m=>m.idx===2))throw Error(name);
   const after=b.slice();
   after[2]=1;
   const cap=removeDeadGroups(after,2,2);
   const ko=koNachZug(after,2,cap);
   const legal=getLegalMoves(after,2,h,ko);
   const tmp=after.slice();
   tmp[reply]=2;
   const recapture=legal.some(m=>m.idx===reply)?removeDeadGroups(tmp,1,reply):null;
   console.log(name,cap,recapture,legal.length);
   for(mode=0;mode<2;mode++){
     triggers=0;
     let hits=0;
     for(let i=1;i<=5000;i++){
       seed(i);point=2;taken=cap;first=-1;
       rollout(after,2,null,{1:cap,2:0},1,1,ko);
       hits+=first===reply;
     }
     console.log('one',mode,hits,triggers);
   }
   for(let i=1;i<=8;i++){
     for(const arm of [i%2,1-i%2]){
       seed(i);mode=arm;triggers=0;snapshot=null;
       const start=performance.now();
       const r=getAIMove(b.slice(),1,h,{1:0,2:0},2*white.length,'hard',i,null,reply,{zugKontext:{gegnerzug:reply,eigenerVorzug:-1}});
       const k=snapshot?.find(x=>x.idx===2);
       console.log('run',name,i,arm,r.type==='stone'?r.x+19*r.y:r.type,k?.N??-1,k?.N?k.W/k.N:0,triggers,performance.now()-start,k?.kids?.find(x=>x.idx===reply)?.N??0,k?.P??0,snapshot.reduce((s,x)=>s+x.N,0));
     }
   }
 }
}
eval(src+'\nlet mode,point,taken,first,snapshot,triggers; ('+experiment.toString()+')()');
