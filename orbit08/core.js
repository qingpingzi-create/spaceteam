(function(root) {
  'use strict';
  const stages = [
    {name:'修复星图', ability:'空间拼合', code:'NAVIGATION', seconds:100, story:'陨石击中了导航舱。将碎片拼回原位，重新定位救援飞船。'},
    {name:'清空通道', ability:'路径规划', code:'CARGO CONTROL', seconds:130, story:'导航已恢复，但能源核心被货箱挡住。移动货箱，将核心送往右侧出口。'},
    {name:'破解信号', ability:'规律发现', code:'SIGNAL ARRAY', seconds:100, story:'能源已就绪，地面却收不到求救信号。推断信号转换规则，修复通信链路。'},
    {name:'启动飞船', ability:'条件推理', code:'LAUNCH SEQUENCE', seconds:150, story:'救援飞船已接近。整合安全条件，配置系统，再确定唯一的启动顺序。'}
  ];
  const initialTiles = [4,0,7,1,8,3,5,2,6].map((id,i)=>({id,rot:[1,0,3,0,2,1,0,3,0][i]}));
  const initialCargo = [
    {id:'R',x:0,y:2,w:2,h:1,color:'#ffae64',label:'能源核心'},
    {id:'A',x:2,y:1,w:1,h:2,color:'#688bbb',label:'货箱 A'},
    {id:'B',x:3,y:2,w:1,h:2,color:'#6475ab',label:'货箱 B'},
    {id:'C',x:4,y:1,w:1,h:2,color:'#67a59c',label:'货箱 C'},
    {id:'D',x:1,y:0,w:2,h:1,color:'#84908e',label:'货箱 D'},
    {id:'E',x:0,y:1,w:2,h:1,color:'#867e9e',label:'货箱 E'},
    {id:'F',x:2,y:4,w:2,h:1,color:'#5d8c9b',label:'货箱 F'},
    {id:'G',x:0,y:3,w:2,h:1,color:'#6d8199',label:'货箱 G'}
  ];
  // Every signal rule is specified by examples and has a unique answer among choices.
  const signals = [
    {title:'信号重排',desc:'同一个装置，始终使用同一种位置变换。',examples:[['▲ ● ■','● ■ ▲'],['◆ ▲ ●','▲ ● ◆']],input:'■ ◆ ▲',options:['▲ ■ ◆','◆ ▲ ■','◆ ■ ▲','■ ▲ ◆'],answer:1,reason:'将最左边的符号移到最右边，其余符号依次左移。',hint:'先追踪每组最左边的符号，它在输出中的哪个位置？'},
    {title:'脉冲组合',desc:'每列独立转换。空心圆表示关闭，实心圆表示开启。',examples:[['● ○ ●  +  ○ ● ●','● ● ○'],['● ● ○  +  ● ○ ○','○ ● ○']],input:'○ ● ●  +  ● ● ○',options:['● ● ●','○ ○ ●','● ○ ●','○ ● ○'],answer:2,reason:'同一列两个状态不同时输出开启，相同时输出关闭。',hint:'分别比较两行的同一列：相同与不同，各对应什么输出？'},
    {title:'方向编码',desc:'先推断箭头如何旋转，再观察脉冲数如何变化。',examples:[['↑  2','→  5'],['→  4','↓  9'],['↓  3','←  7']],input:'←  5',options:['↑  11','↓  11','↑  10','→  7'],answer:0,reason:'箭头顺时针旋转90°，数字乘2再加1。',hint:'箭头与数字各有一条规则，分开寻找。'}
  ];
  const logicHints=['先从“恰好两个开启”和“屏蔽必须开启”入手，列出剩余两项的组合。','通信需要冷却，且两者不能同时开启。因此通信必须关闭；再结合恰好两个开启，确定冷却状态。'];
  const clone = x => JSON.parse(JSON.stringify(x));
  function tileOptimal(tiles) {
    const seen=new Set();let swaps=0;
    for(let i=0;i<tiles.length;i++) {if(seen.has(i))continue;let j=i,count=0;while(!seen.has(j)){seen.add(j);count++;j=tiles[j].id;}swaps+=count-1;}
    return swaps+tiles.reduce((s,t)=>s+Math.min(t.rot,4-t.rot),0);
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
  function orderChecks(order) { const pos=x=>order.indexOf(x); return [order.length===4&&new Set(order).size===4,pos('自检')<pos('点火'),pos('充能')<pos('对接'),pos('点火')===pos('充能')+1]; }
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
