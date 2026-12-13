(function(root) {
  'use strict';
  const stages = [
  {
    "name": "校园拼图",
    "ability": "空间拼合",
    "code": "CAMPUS PUZZLE",
    "seconds": 100,
    "story": "开放日的校园照片被打乱了。对照参考图，将SUSTech标识照片拼回原样。"
  },
  {
    "name": "书展通道",
    "ability": "路径规划",
    "code": "BOOK FAIR",
    "seconds": 130,
    "story": "照片已恢复。移动书展展柜，把橙色图书箱送到右侧出口。"
  },
  {
    "name": "影像规律",
    "ability": "规律发现",
    "code": "PHOTO PATTERNS",
    "seconds": 100,
    "story": "影像档案里藏着三种转换规则。观察照片、灯光与导览编码，推断正确输出。"
  },
  {
    "name": "校园推理",
    "ability": "条件推理",
    "code": "CAMPUS CLUES",
    "seconds": 150,
    "story": "最后为开放日筛选海报照片，并按线索安排校园参观顺序。所有条件均写在题面中。"
  }
];
  const initialTiles = [4,0,7,1,8,3,5,2,6].map((id,i)=>({id,rot:[2,0,2,0,2,2,0,2,0][i]}));
  const initialCargo = [
    {id:'R',x:0,y:2,w:2,h:1,color:'#ffae64',label:'图书箱'},
    {id:'A',x:2,y:1,w:1,h:2,color:'#688bbb',label:'展柜 A'},
    {id:'B',x:3,y:2,w:1,h:2,color:'#6475ab',label:'展柜 B'},
    {id:'C',x:4,y:1,w:1,h:2,color:'#67a59c',label:'展柜 C'},
    {id:'D',x:1,y:0,w:2,h:1,color:'#84908e',label:'展柜 D'},
    {id:'E',x:0,y:1,w:2,h:1,color:'#867e9e',label:'展柜 E'},
    {id:'F',x:2,y:4,w:2,h:1,color:'#5d8c9b',label:'展柜 F'},
    {id:'G',x:0,y:3,w:2,h:1,color:'#6d8199',label:'展柜 G'}
  ];
  // Every signal rule is specified by examples and has a unique answer among choices.
  const signals = [
    {"title":"照片轮转","desc":"这四张照片用作符号。每一组都遵循相同的位置变换，不需要校园地理知识。","examples":[["标识 榕树 橙楼","榕树 橙楼 标识"],["校训 标识 榕树","标识 榕树 校训"]],"input":"橙楼 校训 标识","options":["标识 橙楼 校训","校训 标识 橙楼","校训 橙楼 标识","橙楼 标识 校训"],"answer":1,"reason":"将最左边的照片移到最右边，其余两张依次左移。正确顺序为校训石、SUSTech标识、橙色楼宇。","hint":"追踪每组最左边的照片，看看它在输出中的位置。"},
    {title:'路灯编码',desc:'每列独立转换。空心圆表示关闭，实心圆表示开启。',examples:[['● ○ ●  +  ○ ● ●','● ● ○'],['● ● ○  +  ● ○ ○','○ ● ○']],input:'○ ● ●  +  ● ● ○',options:['● ● ●','○ ○ ●','● ○ ●','○ ● ○'],answer:2,reason:'同一列两个状态不同时输出开启，相同时输出关闭。',hint:'分别比较两行的同一列：相同与不同，各对应什么输出？'},
    {title:'导览编码',desc:'先推断箭头如何旋转，再观察脉冲数如何变化。',examples:[['↑  2','→  5'],['→  4','↓  9'],['↓  3','←  7']],input:'←  5',options:['↑  11','↓  11','↑  10','→  7'],answer:0,reason:'箭头顺时针旋转90°，数字乘2再加1。',hint:'箭头与数字各有一条规则，分开寻找。'}
  ];
  const logicHints=['先从“恰好两张”和“校训石必须入选”入手，列出另两张的可能组合。','橙色楼宇若入选就要求同时选择SUSTech标识，这与两者不能同时入选冲突。因此橙楼不选，再结合恰好两张可得其余两张入选。'];
  const clone = x => JSON.parse(JSON.stringify(x));
  function tileOptimal(tiles,rotationStep=2) {
    const seen=new Set();let swaps=0;
    for(let i=0;i<tiles.length;i++) {if(seen.has(i))continue;let j=i,count=0;while(!seen.has(j)){seen.add(j);count++;j=tiles[j].id;}swaps+=count-1;}
    return swaps+tiles.reduce((s,t)=>s+Math.min(t.rot,4-t.rot)/rotationStep,0);
  }
  function moveCargo(pieces,id,dx,dy) {
    const p=pieces.find(p=>p.id===id);
    if(!p || Math.abs(dx)+Math.abs(dy)!==1 || (p.w>1 ? dy!==0 : dx!==0)) return null;
    const n={...p,x:p.x+dx,y:p.y+dy};
    if(n.x<0||n.y<0||n.x+n.w>5||n.y+n.h>5) return null;
    if(pieces.some(q=>q.id!==id && n.x<q.x+q.w && n.x+n.w>q.x && n.y<q.y+q.h && n.y+n.h>q.y)) return null;
    return pieces.map(q=>q.id===id?n:{...q});
  }
  function solveCargo(start) {
    const key=ps=>ps.map(p=>p.w>1?p.x:p.y).join('');
    const queue=[{ps:clone(start),path:[]}],seen=new Set([key(start)]);
    for(let i=0;i<queue.length;i++) {
      const {ps,path}=queue[i]; if(ps[0].x===3) return path;
      for(const p of ps) for(const dir of (p.w>1?[[1,0],[-1,0]]:[[0,1],[0,-1]])) {
        const next=moveCargo(ps,p.id,...dir); if(!next)continue;
        const k=key(next); if(seen.has(k))continue; seen.add(k);
        queue.push({ps:next,path:[...path,{id:p.id,dx:dir[0],dy:dir[1]}]});
      }
    }
    return null;
  }
  function tileProgress(tiles) {return tiles.reduce((s,t,i)=>s+(t.id===i?1:0)+(t.rot===0?0.5:0),0)/13.5;}
  function logicChecks(v) { return [v.filter(Boolean).length===2,v[2]===true,!v[1]||v[0],!(v[0]&&v[1])]; }
  function orderChecks(order) { const pos=x=>order.indexOf(x); return [order.length===4&&new Set(order).size===4,pos('榕树广场')<pos('橙色楼宇'),pos('SUSTech标识')<pos('校训石'),pos('橙色楼宇')===pos('SUSTech标识')+1]; }
  function efficiency(actions,optimal) {return actions<=optimal?3:actions<=optimal*1.6?2:actions<=optimal*2.5?1:0;}
  function scoreStage({progress,actions=0,optimal=1,hints=0,engaged=false,attempts=0}) {
    if(!engaged) return {base:0,process:0,independence:0,penalty:0,total:0};
    const base=Math.round(20*Math.max(0,Math.min(1,progress)));
    const process=progress>=1?efficiency(actions,optimal):0;
    const independence=engaged&&progress>0?Math.max(0,2-hints):0;
    const retryPenalty=Math.min(3,Math.max(0,attempts-1));
    return {base,process,independence,penalty:retryPenalty,total:Math.max(0,base+process+independence-retryPenalty)};
  }
  const api={stages,initialTiles,initialCargo,signals,logicHints,clone,tileOptimal,moveCargo,solveCargo,tileProgress,logicChecks,orderChecks,scoreStage};
  if(typeof module!=='undefined')module.exports=api;else root.StationCore=api;
})(typeof window!=='undefined'?window:globalThis);
