(() => {
  'use strict';
  const C=window.StationCore,S=window.ScoreStore,$=s=>document.querySelector(s),app=$('#app'),Campus=window.Campus;
  const SESSION='orbit08-campus-session-v3',LAST='orbit08-campus-report-v3';
  let state=null,selectedTile=null,selectedCargo='R',soundOn=false,audio=null,toastTimeout,dialogOpen=false;
  const cargoSolution=C.solveCargo(C.initialCargo),cargoOptimal=cargoSolution.length;
  const initialTileProgress=C.tileProgress(C.initialTiles);
  const screenTop=()=>window.scrollTo({top:0,behavior:'instant'});
  const fmt=sec=>`${Math.floor(Math.max(0,sec)/60).toString().padStart(2,'0')}:${Math.floor(Math.max(0,sec)%60).toString().padStart(2,'0')}`;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function save(){try{localStorage.setItem(SESSION,JSON.stringify(state));}catch{/* Play remains available without storage. */}}
  function notify(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
  function beep(ok=true){if(!soundOn)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=ok?620:210;g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.18);}catch{}}
  $('#sound').onclick=()=>{soundOn=!soundOn;$('#sound').textContent=`音效 ${soundOn?'开':'关'}`;$('#sound').setAttribute('aria-label',`${soundOn?'关闭':'开启'}音效`);beep();};
  function bind(selector,fn){const el=$(selector);if(el)el.onclick=fn;}
  function clickAll(selector,fn){document.querySelectorAll(selector).forEach(el=>el.onclick=()=>fn(el));}
  const mapArt=Campus.mapArt;
  function home(){
    screenTop();
    state=null;$('#header-state').innerHTML='<span class="live-dot"></span>校园任务 · 等待开始';
    const prior=read(SESSION),last=read(LAST);
    app.innerHTML=Campus.home(!!(prior&&prior.mode!=='result'),!!last);
    bind('#start',briefing);bind('#resume',()=>{state=prior;selectedTile=null;selectedCargo='R';if(!state.participant?.name){briefing();notify('请先填写姓名或昵称，再开始本次测试。');return;}render();tick();});
    bind('#show-rules',()=>$('#rules').classList.toggle('hidden'));
    bind('#last-report',()=>{state=last;renderReport();});
  }
  function briefing(){
    screenTop();
    const profile=S.profile();
    app.innerHTML=`<section class="debrief"><div class="eyebrow">MISSION BRIEF / 任务简报</div><h2>同学，欢迎来到南科大。</h2><p>你将担任校园开放日的学生志愿者。<br>拼好校园照片、清出书展通道，再破解影像规律、完成校园推理。</p><div class="identity-panel"><div class="identity-fields"><div><label for="student-name">学生姓名或昵称 <span class="orange">必填</span></label><input id="student-name" autocomplete="nickname" maxlength="24" placeholder="请输入姓名或昵称" value="${esc(profile.name||'')}" aria-describedby="identity-note"></div><div><label for="student-class">班级或组别 <span class="muted">选填</span></label><input id="student-class" autocomplete="off" maxlength="32" placeholder="例如：高一（2）班" value="${esc(profile.className||'')}"></div></div><p id="identity-note">完成后自动在本机保存姓名或昵称、总分和四项能力评分。使用自己的设备时，请下载成绩文件交给教师。</p><p id="identity-error" class="warning" role="alert"></p></div><div class="instructions" style="text-align:left"><h3>操作不复杂，关键在于先想一步。</h3><p>照片拼图：点选两块交换；选中后可旋转180°。<br>书展通道：选择展柜，用屏幕方向键或键盘方向键移动。<br>影像规律：观察照片和编码示例，选择输出；每组可免费补充一个测试示例。<br>校园推理：先按条件筛选海报照片，再点选照片组成参观顺序。</p><p>四关各25分。每关有独立时限，最多9分钟后生成报告；提示和提前结束始终可用。尽量独立完成，别担心偶尔试错。</p></div><div class="button-row" style="justify-content:center;margin-top:22px"><button class="button" id="begin">开始任务并计时</button><button class="button secondary" id="back-home">返回</button></div></section>`;
    bind('#back-home',home);bind('#begin',start);
  }
  function start(){
    const participant={name:S.normalize($('#student-name')?.value,24),className:S.normalize($('#student-class')?.value,32)};
    if(!S.validName(participant.name)||/[<>\p{C}]/u.test(participant.className)){ $('#identity-error').textContent='请填写1—24个字符的姓名或昵称，不能包含尖括号或控制字符。';$('#student-name').focus();return; }
    S.setProfile(participant);
    screenTop();
    const now=Date.now();state={version:3,testVersion:'3.0.0',participant,testId:crypto.randomUUID(),mode:'game',stage:0,startedAt:now,deadline:now+540000,stageStarted:now,stageEnd:now+C.stages[0].seconds*1000,results:[],stats:C.stages.map(()=>({actions:0,hints:0,engaged:false,attempts:0,best:0})),tiles:C.clone(C.initialTiles),cargo:C.clone(C.initialCargo),signal:{index:0,answers:[],selected:null,tests:[],selections:0},logic:{phase:0,switches:[null,null,null],order:[],switchGrade:0,orderGrade:0,switchSolved:false},hintText:'',signalMessage:'',logicMessage:''};
    selectedTile=null;selectedCargo='R';save();renderGame();
  }
  function current(){return state.stats[state.stage];}
  function progress(){
    if(state.stage===0)return Math.max(0,(C.tileProgress(state.tiles)-initialTileProgress)/(1-initialTileProgress));
    if(state.stage===1)return current().best;
    if(state.stage===2)return state.signal.answers.filter(Boolean).length/3;
    return (state.logic.switchGrade+state.logic.orderGrade)/7;
  }
  function optimal(){return [C.tileOptimal(C.initialTiles),cargoOptimal,3,7][state.stage];}
  function action(){current().actions++;current().engaged=true;}
  function render(){if(!state)return home();if(state.mode==='game')renderGame();else if(state.mode==='debrief')renderDebrief();else renderReport();}
  function missionHeader(){return `<div class="mission-top"><nav class="mission-path" aria-label="任务进度">${C.stages.map((s,i)=>`<div class="path-step ${i===state.stage?'active':i<state.stage?'done':''}" ${i===state.stage?'aria-current="step"':''}><span>${i<state.stage?'✓':i+1}</span>${s.name}</div>`).join('')}</nav><div class="mission-clock" id="mission-clock"><label>挑战剩余时间</label><strong id="global-time">${fmt((state.deadline-Date.now())/1000)}</strong></div></div>`;}
  function renderGame(){
    const s=C.stages[state.stage],stats=current();$('#header-state').innerHTML=`<span class="live-dot"></span>校园任务进行中 · 关卡 ${state.stage+1} / 4`;
    app.innerHTML=`${missionHeader()}<div class="game-heading"><div><span class="eyebrow">${s.code} / 关卡 ${state.stage+1}</span><h2>${s.name}</h2><p>${s.story}</p></div><div class="stage-time">本关 <span id="stage-time">${fmt((state.stageEnd-Date.now())/1000)}</span></div></div><div class="game-layout"><section class="game-surface" aria-label="${s.name}游戏区域" id="game-surface"></section><aside class="side-panel"><div class="callsign"><span class="portrait">⌁</span> 校园向导 · 阿零</div><h3>任务指引</h3><p class="mission-story">${['对照参考照片，交换碎片并调整方向。字雕、花坛、楼体与树木边缘都是线索。','展柜只能沿自身长边移动，每按一次移动一格。橙色图书箱到达最右侧即完成。先观察哪些展柜挡住了它。','三组影像与编码题各有自己的规则。先观察，再选择输出；可免费补充测试示例检验猜想。','两步完成校园推理：先从三张海报照片中选两张，再安排四处取景点的参观顺序。'][state.stage]}</p><div class="side-divider"></div><div class="side-stats"><div class="metric"><span>${state.stage===2?'已确认':'操作次数'}</span><b>${state.stage===2?state.signal.answers.length+' / 3':stats.actions}</b></div><div class="metric"><span>提示剩余</span><b>${Math.max(0,2-stats.hints)} / 2</b></div></div><div class="stage-progress"><span style="width:${Math.round(progress()*100)}%"></span></div>${state.hintText?`<div class="hint-box" role="status">${esc(state.hintText)}</div>`:''}<div class="side-actions" style="margin-top:18px"><button class="button secondary small" id="hint" ${stats.hints>=2?'disabled':''}>请求提示</button><button class="text-button" id="skip">提前结束本关</button></div><p class="side-score-note" style="font-size:.75rem;margin-top:18px">每关25分 · 完成与进展20分<br>效率3分 · 独立完成2分<br>用时不直接加减分</p></aside></div>`;
    [renderTiles,renderCargo,renderSignal,renderLogic][state.stage]();
    bind('#hint',hint);bind('#skip',openSkip);updateClock();
  }
  function openSkip(){if(state.mode!=='game')return;dialogOpen=true;$('#confirm-dialog').showModal();}
  function closeDialog(){if($('#confirm-dialog').open)$('#confirm-dialog').close();dialogOpen=false;}
  bind('#cancel-skip',closeDialog);bind('#confirm-skip',()=>{closeDialog();if(state?.mode==='game')endStage('skipped');});
  $('#confirm-dialog').addEventListener('cancel',()=>{dialogOpen=false;});
  function renderTiles(){
    $('#game-surface').innerHTML=Campus.tiles(state.tiles,selectedTile);
    clickAll('[data-tile]',el=>{if(!live())return;const i=Number(el.dataset.tile);if(selectedTile===null){selectedTile=i;renderTiles();}else if(selectedTile===i){selectedTile=null;renderTiles();}else{[state.tiles[i],state.tiles[selectedTile]]=[state.tiles[selectedTile],state.tiles[i]];selectedTile=null;action();save();checkTiles();}});
    bind('#rotate-right',()=>rotate(2));
  }
  function rotate(dir){if(!live()||selectedTile===null)return;state.tiles[selectedTile].rot=(state.tiles[selectedTile].rot+dir+4)%4;action();save();checkTiles();}
  function checkTiles(){if(state.tiles.every((t,i)=>t.id===i&&t.rot===0)){beep();endStage('completed');}else renderGame();}
  function renderCargo(){
    $('#game-surface').innerHTML=`<div class="cargo-wrap"><div class="cargo-board" aria-label="五乘五货舱网格">${state.cargo.map(p=>`<button data-cargo="${p.id}" class="cargo-piece ${p.id==='R'?'target':''} ${selectedCargo===p.id?'selected':''}" style="left:calc(${p.x*20}% + 4px);top:calc(${p.y*20}% + 4px);width:calc(${p.w*20}% - 8px);height:calc(${p.h*20}% - 8px);background:${p.color}" aria-label="${p.label}，第${p.y+1}行第${p.x+1}列起，${p.w>1?'水平':'竖直'}移动" aria-pressed="${selectedCargo===p.id}">${p.id==='R'?'图书箱':p.id}<span>${p.id==='R'?'BOOK BOX':p.w>1?'━':'┃'}</span></button>`).join('')}</div><div class="cargo-exit">出口</div></div><div class="cargo-instruction" role="status">已选择${state.cargo.find(p=>p.id===selectedCargo)?.label||'展柜'} · 沿长边移动</div><div class="direction-pad" aria-label="移动选中的展柜">${[['←',-1,0,'左'],['↑',0,-1,'上'],['↓',0,1,'下'],['→',1,0,'右']].map(([icon,dx,dy,label])=>`<button data-dx="${dx}" data-dy="${dy}" aria-label="向${label}移动一格" ${C.moveCargo(state.cargo,selectedCargo,dx,dy)?'':'disabled'}>${icon}</button>`).join('')}</div><p class="status-line" style="text-align:center">点选展柜，再按方向键。图书箱到达右侧出口即可。</p>`;
    clickAll('[data-cargo]',el=>{if(!live())return;selectedCargo=el.dataset.cargo;renderCargo();});
    clickAll('[data-dx]',el=>cargoMove(Number(el.dataset.dx),Number(el.dataset.dy)));
  }
  function cargoMove(dx,dy){
    if(!live()||state.stage!==1)return;const moved=C.moveCargo(state.cargo,selectedCargo,dx,dy);if(!moved)return;
    state.cargo=moved;action();const path=C.solveCargo(moved);current().best=Math.max(current().best,Math.max(0,1-path.length/cargoOptimal));save();
    if(moved[0].x===3){beep();endStage('completed');}else renderGame();
  }
  document.addEventListener('keydown',e=>{if(state?.mode!=='game'||dialogOpen)return;if(state.stage===1){const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();cargoMove(...d);}}});
  const testPairs=[['标识 橙楼 校训','橙楼 校训 标识'],['○ ● ○  +  ○ ○ ●','○ ● ●'],['↑  1','→  3']];
  function renderSignal(){
    const r=state.signal.index,q=C.signals[r],chosen=state.signal.selected;
    $('#game-surface').innerHTML=Campus.signal(r,q,state.signal,state.signalMessage,testPairs[r]);
    clickAll('[data-option]',el=>{if(!live())return;const i=Number(el.dataset.option);if(state.signal.selected!==i){state.signal.selected=i;action();save();renderGame();}});
    bind('#test-signal',()=>{if(!live())return;state.signal.tests.push(r);save();renderGame();});
    bind('#submit-signal',()=>{if(!live()||chosen===null)return;current().engaged=true;state.signal.answers.push(chosen===q.answer);state.signalMessage=`第${r+1}组已记录。请独立判断下一组规则。`;state.signal.selected=null;state.signal.index++;state.hintText='';save();if(state.signal.index===3)endStage('submitted');else renderGame();});
  }
  function renderLogic(){
    const l=state.logic;
    $('#game-surface').innerHTML=Campus.logic(l,state.logicMessage);
    bind('#logic-tab-0',()=>{if(!live())return;l.phase=0;renderLogic();});bind('#logic-tab-1',()=>{if(!live())return;l.phase=1;renderLogic();});
    clickAll('[data-switch]',el=>{if(!live())return;l.switches[Number(el.dataset.switch)]=el.dataset.val==='true';action();state.logicMessage='';save();renderGame();});
    bind('#check-switches',()=>{if(!live())return;current().attempts++;const checks=C.logicChecks(l.switches);l.switchGrade=l.switches.reduce((n,x,i)=>n+(x===[true,false,true][i]?1:0),0);if(checks.every(Boolean)){l.switchSolved=true;l.phase=1;state.logicMessage='海报选图通过。现在安排参观顺序。';beep();}else{state.logicMessage=`${checks.filter(Boolean).length} / 4 条条件满足。请重新核对全部条件。`;beep(false);}save();renderGame();});
    clickAll('[data-order]',el=>{if(!live())return;l.order.push(el.dataset.order);action();save();renderGame();});
    clickAll('[data-remove]',el=>{if(!live())return;l.order=l.order.slice(0,Number(el.dataset.remove));action();save();renderGame();});
    bind('#clear-order',()=>{if(!live())return;l.order=[];action();save();renderGame();});
    bind('#launch',()=>{if(!live())return;current().attempts++;l.orderGrade=l.order.reduce((n,x,i)=>n+(x===['榕树广场','SUSTech标识','橙色楼宇','校训石'][i]?1:0),0);if(C.orderChecks(l.order).every(Boolean)){beep();endStage('completed');}else{state.logicMessage='参观顺序仍有冲突。检查“之前”和“紧接之后”的区别。';beep(false);save();renderGame();}});
  }
  function hint(){
    if(!live()||current().hints>=2)return;
    const i=current().hints;current().hints++;
    if(state.stage===0){const wrong=state.tiles.findIndex((t,j)=>t.id!==j);state.hintText=wrong>=0?`先修复第${wrong+1}格：它应该放参考图${['左上','上中','右上','左中','正中','右中','左下','下中','右下'][wrong]}的那一块。注意字雕、花坛与建筑边缘的位置。`:'所有碎片都已在正确位置。继续将字雕与建筑方向转正，让照片边缘连续。';}
    if(state.stage===1){const path=C.solveCargo(state.cargo),next=path[0];state.hintText=next?`一种最短路线的下一步：选择${state.cargo.find(p=>p.id===next.id).label}，向${next.dx===1?'右':next.dx===-1?'左':next.dy===1?'下':'上'}移动一格。先为竖直展柜留出空间。`:'图书箱已经到达出口。';}
    if(state.stage===2)state.hintText=C.signals[state.signal.index].hint;
    if(state.stage===3)state.hintText=state.logic.phase===0?C.logicHints[i]:(i===0?'把“SUSTech标识、橙色楼宇”看成不可拆开的连续两站，再放置榕树广场和校训石。':'榕树广场必须先于橙色楼宇，应放在“SUSTech标识、橙色楼宇”之前；校训石放在它们之后。');
    save();renderGame();
  }
  function live(){if(!state||state.mode!=='game'||dialogOpen)return false;if(Date.now()>=state.deadline||Date.now()>=state.stageEnd){tick();return false;}return true;}
  function endStage(reason){
    if(state.mode!=='game')return;closeDialog();
    const st=current(),p=progress();const attempts=state.stage===3?Math.max(0,st.attempts-1):0;
    const score=C.scoreStage({...st,progress:p,optimal:optimal(),attempts});
    const detail={...score,stage:state.stage,reason,progress:p,actions:st.actions,hints:st.hints,attempts:st.attempts,elapsed:Math.min(C.stages[state.stage].seconds,Math.max(0,Math.floor((Date.now()-state.stageStarted)/1000)))};
    state.results.push(detail);state.mode='debrief';state.debriefUntil=Date.now()+8000;state.hintText='';save();
    if(state.stage===3||Date.now()>=state.deadline)finish();else renderDebrief();
  }
  function renderDebrief(){
    screenTop();
    const r=state.results.at(-1),s=C.stages[r.stage],success=r.progress>=1;
    app.innerHTML=`${missionHeader()}<section class="debrief"><div class="debrief-icon">${success?'✓':'◇'}</div><span class="eyebrow">${s.code} / 记录完成</span><h2>${success?['校园照片已复原。','图书箱已送达。','影像规律已提交。','校园路线已安排。'][r.stage]:'本关卡任务已记录。'}</h2><p>${r.reason==='timeout'?'本关时间已到，系统已保留有效进展。':r.reason==='skipped'?'已按当前进展计分。其他关卡仍需要你的帮助。':'判断已提交。继续前往下一关卡。'}</p><div class="mini-score">${r.total}<small> / 25</small></div><p>完成与进展 ${r.base} · 效率 ${r.process} · 独立完成 ${r.independence}${r.penalty?` · 重复验证扣分 ${r.penalty}`:''}</p><button class="button" id="next-stage">前往${C.stages[Math.min(3,r.stage+1)].name}</button><p style="font-size:.8rem"><span id="transition-time">8</span> 秒后自动继续 · 总任务计时仍在进行</p></section>`;
    bind('#next-stage',nextStage);updateClock();
  }
  function nextStage(){
    if(!state||state.mode!=='debrief')return;
    if(Date.now()>=state.deadline)return finish();
    screenTop();
    state.stage++;state.stageStarted=Date.now();state.stageEnd=Math.min(state.deadline,Date.now()+C.stages[state.stage].seconds*1000);state.mode='game';selectedTile=null;selectedCargo='R';state.hintText='';save();renderGame();
  }
  function finish(){
    closeDialog();
    for(let i=state.results.length;i<4;i++)state.results.push({...C.scoreStage({progress:0,engaged:false}),stage:i,reason:'unplayed',progress:0,actions:0,hints:0,attempts:0,elapsed:0});
    state.mode='result';state.endedAt=Math.min(Date.now(),state.deadline);state.elapsed=Math.max(0,Math.floor((state.endedAt-state.startedAt)/1000));state.finishedOn=new Date().toLocaleString('zh-CN',{hour12:false});save();try{localStorage.setItem(LAST,JSON.stringify(state));}catch{}S.queue(state);renderReport();
  }
  const feedbacks=[
    ['能较好地结合局部特征与整体结构定位碎片。','先找字雕、花坛和建筑边缘，再处理位置相似的碎片；旋转前确认位置。'],
    ['能够预判阻挡关系，并规划多步操作。','先从出口倒推：核心需要哪些格子，挡路展柜又需要哪些空间？'],
    ['能从示例中发现变换规则，并迁移到新信号。','先提出规则，再用所有示例和测试信号验证；不要只匹配一个例子。'],
    ['能够整合多个条件，区分必要条件与顺序约束。','把条件逐条列出；将必须连续的操作当作一个整体，避免只满足部分条件。']
  ];
  function renderReport(){
    screenTop();
    const rs=state.results,total=rs.reduce((n,r)=>n+r.total,0),rank=[...rs].sort((a,b)=>b.total-a.total),solved=rs.filter(r=>r.progress>=1).length,hints=rs.reduce((n,r)=>n+r.hints,0);
    $('#header-state').innerHTML='<span class="live-dot"></span>任务结束 · 推理报告已生成';
    const title=solved===4?'校园档案复原，挑战完成。':solved>=2?'校园探索完成，任务已记录。':'任务窗口结束，等待下一次出发。';
    app.innerHTML=`<section class="result-header"><div><span class="eyebrow">MISSION REPORT / 任务报告</span><h1>${title}</h1><p class="muted">${esc(state.participant?.name||'历史匿名记录')}${state.participant?.className?' · '+esc(state.participant.className):''}<br>${state.finishedOn||''} · 四个关卡，一次推理探索。</p></div><div class="score-orbit" aria-label="总分${total}分，满分100分"><strong>${total}</strong><span>任务总分 / 100</span></div></section><div id="save-status" class="save-status" role="status" aria-live="polite"></div><div class="result-grid"><section class="result-panel"><h3>你的四项能力表现</h3>${rs.map((r,i)=>`<div class="ability-row"><div class="ability-label"><span>${C.stages[i].ability}</span><strong>${r.total}<small> / 25</small></strong></div><div class="stage-progress"><span style="width:${r.total*4}%"></span></div><p>${r.reason==='unplayed'?'未进入此关，暂无表现记录':r.reason==='timeout'?'本关超时，按进展计分':r.reason==='skipped'?'提前结束，按进展计分':r.progress>=1?'任务完整完成':'已提交，部分判断正确'} · ${fmt(r.elapsed)} · 提示 ${r.hints} 次</p></div>`).join('')}<div class="report-meta"><div><strong>${fmt(state.elapsed||0)}</strong>任务用时</div><div><strong>${solved} / 4</strong>完整完成</div><div><strong>${hints}</strong>提示次数</div></div></section><section class="result-panel"><h3>给下一次出发的建议</h3>${total===0?'<div class="feedback"><h3>先熟悉操作，再尝试挑战</h3><p>本次没有获得足够的有效操作记录。阅读操作说明后，可以重新开始。</p></div>':`<div class="feedback"><h3>${rank[0].total===rank.at(-1).total?'整体表现':'本次相对优势'} · ${C.stages[rank[0].stage].ability}</h3><p>${rank[0].total>=18?feedbacks[rank[0].stage][0]:'这项任务得分相对较高。继续练习时，试着说明每一步选择的依据。'}</p></div><div class="feedback"><h3>练习方向 · ${C.stages[rank.at(-1).stage].ability}</h3><p>${feedbacks[rank.at(-1).stage][1]}</p></div>`}<p class="muted" style="font-size:.85rem;margin-top:20px">一次表现会受到题目熟悉度、操作和当时状态的影响。再玩相同题目属于练习，分数不宜直接比较。</p></section></div><div class="button-row result-actions"><button class="button" id="replay">再出发一次</button><button class="button secondary" id="download-record">下载成绩文件（交给教师）</button><button class="button secondary" id="download">下载文字报告</button><button class="button secondary" id="report-home">返回任务首页</button></div><p class="report-note">评分：每关完成与进展20分、完整完成后的操作效率3分、独立完成2分；条件推理超出首次验证的错误提交最多扣3分。四项合计100分，用时不直接加减分。此报告仅描述本次小游戏中的表现，不代表标准化能力等级或智商。成绩仅保存在当前浏览器。教师可导入学生的 JSON 成绩文件统一汇总；不同设备不会自动同步。</p><details class="review-details"><summary>查看任务复盘与评分明细</summary>${rs.map((r,i)=>`<div class="review-item"><h3>${i+1}. ${C.stages[i].name}</h3><div class="breakdown">进展 ${r.base}/20 · 效率 ${r.process}/3 · 独立 ${r.independence}/2${r.penalty?` · 重复验证 −${r.penalty}`:''} · 合计 ${r.total}/25</div>${reviewContent(i)}</div>`).join('')}</details>`;
    bind('#replay',briefing);bind('#report-home',home);bind('#download',download);bind('#download-record',downloadRecord);updateSaveStatus();
  }
  function reviewContent(i){
    if(i===0)return `<div style="max-width:220px;margin-top:16px"><svg viewBox="0 0 300 150" aria-label="正确校园照片">${mapArt}</svg></div><p>先根据字雕、建筑与花坛判断照片方向，再检查相邻格的画面边缘。位置与方向全部正确即完成。</p>`;
    if(i===1)return `<p>初始局面最少需要 ${cargoOptimal} 次单格移动。一条最短路线：${cargoSolution.map(s=>`${s.id==='R'?'图书箱':s.id} ${s.dx===1?'右':s.dx===-1?'左':s.dy===1?'下':'上'}`).join('；')}。</p><p>每次只移动一格。路径效率按实际操作数与最短步数比较。</p>`;
    if(i===2)return `<ol>${C.signals.map((q,j)=>`<li>${q.title}：${q.reason} 正确输出：${q.options[q.answer]}。${state.signal?.answers?.[j]===undefined?'未确认':state.signal.answers[j]?'本次正确':'本次有误'}。</li>`).join('')}</ol>`;
    return '<p>海报选图：SUSTech标识与校训石入选，橙色楼宇不选。若橙楼入选，就必须同时选标识，与两者不能同时入选冲突，因此橙楼不选；再结合恰好两张，确定其余两张。</p><p>唯一参观顺序：榕树广场、SUSTech标识、橙色楼宇、校训石。“SUSTech标识、橙色楼宇”必须连续，榕树广场在它们之前，校训石在它们之后。</p>';
  }
  function download(){
    const total=state.results.reduce((n,r)=>n+r.total,0),lines=['南科大校园推理挑战 · 任务报告',`姓名或昵称：${state.participant?.name||'未填写'}`,`班级或组别：${state.participant?.className||'未填写'}`,`测试编号：${state.testId||'历史记录'}`,`时间：${state.finishedOn}`,`总分：${total}/100；用时：${fmt(state.elapsed)}`,'',...state.results.map(r=>`${C.stages[r.stage].ability}：${r.total}/25（进展${r.base}，效率${r.process}，独立${r.independence}，重复验证扣${r.penalty}）；用时${fmt(r.elapsed)}；提示${r.hints}次`),'','本报告仅描述本次游戏表现，不是标准化智力测验。重复相同题目属于练习。'];
    const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='南科大校园推理挑战_成绩报告.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('成绩报告已下载。');
  }
  function downloadRecord(){
    if(!state.participant?.name||!state.testId){notify('历史匿名记录不能导出为学生成绩文件，请重新完成测试。');return;}
    try{const record=S.validate(S.payload(state)),name=state.participant.name.replace(/[\\/:*?"<>|]/g,'_');S.downloadFile(S.jsonFile([record]),'推理挑战_'+name+'_'+state.testId.slice(0,8)+'.json');notify('成绩文件已下载，请交给教师导入汇总。');}catch(error){notify(error.message);}
  }
  function updateSaveStatus(update){
    if(!state||state.mode!=='result'||!$('#save-status'))return;
    const el=$('#save-status'),status=update?.status||S.status(state.testId);
    if(!state.participant?.name){el.textContent='历史匿名报告，仅保存在本机。新测试填写姓名后可进入成绩汇总。';return;}
    el.className='save-status '+(status==='saved'?'saved':'pending');
    el.textContent=status==='saved'?'✓ 成绩已自动保存在当前浏览器。请下载成绩文件交给教师，以便合并其他设备的结果。':'本机成绩未能持久保存，请立即下载成绩文件交给教师。';
    const link=document.createElement('a');link.className='text-button';link.href='teacher.html';link.textContent='查看本机成绩汇总';el.append(' ',link);
  }
  S.subscribe(update=>{if(update.id===state?.testId)updateSaveStatus(update);});
  function updateClock(){
    if(!state||state.mode==='result')return;
    const globalRemaining=Math.ceil((state.deadline-Date.now())/1000),g=$('#global-time');if(g)g.textContent=fmt(globalRemaining);
    $('#mission-clock')?.classList.toggle('urgent',globalRemaining<=60);
    const st=$('#stage-time');if(st)st.textContent=fmt(Math.ceil((state.stageEnd-Date.now())/1000));
    const tr=$('#transition-time');if(tr)tr.textContent=Math.max(0,Math.ceil((state.debriefUntil-Date.now())/1000));
  }
  function tick(){
    if(!state||state.mode==='result')return;
    if(Date.now()>=state.deadline){if(state.mode==='game')endStage('timeout');else finish();return;}
    if(state.mode==='game'&&Date.now()>=state.stageEnd){endStage('timeout');return;}
    if(state.mode==='debrief'&&Date.now()>=state.debriefUntil){nextStage();return;}
    updateClock();
  }
  setInterval(tick,250);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});window.addEventListener('pagehide',()=>{if(state)save();});
  home();
})();
