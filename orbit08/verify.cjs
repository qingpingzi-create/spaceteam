const assert=require('node:assert/strict');
const C=require('./core.js');
const path=C.solveCargo(C.initialCargo);
assert(path&&path.length>=8&&path.length<=12,'Cargo needs a short, non-trivial solution');
let pieces=C.clone(C.initialCargo);
for(const s of path){pieces=C.moveCargo(pieces,s.id,s.dx,s.dy);assert(pieces);}
assert.equal(pieces[0].x,3);
assert.equal(C.moveCargo(C.initialCargo,'R',1,0),null,'Collision cannot move the target');
assert.equal(C.moveCargo(C.initialCargo,'R',0,1),null,'Horizontal boxes cannot move vertically');
assert.equal(C.moveCargo(C.initialCargo,'E',-1,0),null,'Cannot leave grid');
assert.equal(C.moveCargo(C.initialCargo,'R',0,0),null);
const config=[];
for(let mask=0;mask<8;mask++){const v=[0,1,2].map(i=>!!(mask&(1<<i)));if(C.logicChecks(v).every(Boolean))config.push(v);}
assert.deepEqual(config,[[true,false,true]],'System configuration must be unique');
const perms=a=>a.length?a.flatMap((x,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[x,...p])):[[]];
const orderSolutions=perms(['榕树广场','SUSTech标识','橙色楼宇','校训石']).filter(p=>C.orderChecks(p).every(Boolean));
assert.deepEqual(orderSolutions,[['榕树广场','SUSTech标识','橙色楼宇','校训石']],'Campus itinerary must have one solution');
const correct=['校训 标识 橙楼','● ○ ●','↑  11'];
C.signals.forEach((q,i)=>{assert.equal(q.options[q.answer],correct[i]);assert.equal(new Set(q.options).size,4);});
assert.equal(C.tileProgress(Array.from({length:9},(_,id)=>({id,rot:0}))),1);
assert.equal(C.tileOptimal(C.initialTiles),12);
assert(C.initialTiles.every(t=>t.rot===0||t.rot===2),'Rectangular photo pieces use only 180-degree rotation');
assert(C.tileProgress(C.initialTiles)<.25);
assert.equal(C.scoreStage({progress:1,engaged:true,actions:8,optimal:8}).total,25);
assert.equal(C.scoreStage({progress:1,engaged:true,actions:8,optimal:8,hints:2}).total,23);
assert.equal(C.scoreStage({progress:0,engaged:false}).total,0);
assert.equal(C.scoreStage({progress:.5,engaged:false}).total,0,'Unplayed stages must not receive partial credit');
assert.equal(C.scoreStage({progress:1,engaged:true,actions:7,optimal:7,attempts:1}).penalty,0);
assert.equal(C.scoreStage({progress:1,engaged:true,actions:7,optimal:7,attempts:4}).penalty,3);
for(let p=0;p<=1;p+=.1)for(let hints=0;hints<=2;hints++)for(let acts=0;acts<=50;acts++){
 const r=C.scoreStage({progress:p,engaged:true,hints,actions:acts,optimal:8,attempts:20});assert(r.total>=0&&r.total<=25);
}
assert.equal(C.stages.reduce((s,x)=>s+x.seconds,0)+3*8,504,'Maximum full flow is 8m24s plus immediate transitions');
console.log(JSON.stringify({passed:true,cargoShortestSteps:path.length,configurationSolutions:config.length,launchOrderSolutions:orderSolutions.length,scoreBounds:'0–25 per stage',timedFlowMaximumSeconds:504},null,2));
