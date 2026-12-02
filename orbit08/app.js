(() => {
  'use strict';
  const C=window.StationCore,S=window.ScoreStore,$=s=>document.querySelector(s),app=$('#app');
  const SESSION='orbit08-session-v1',LAST='orbit08-last-report-v1';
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
  const stationArt=`<svg viewBox="0 0 500 440" role="img" aria-label="环绕地球运行的空间站"><defs><radialGradient id="earth"><stop stop-color="#276957"/><stop offset=".7" stop-color="#153b3b"/><stop offset="1" stop-color="#0a242b"/></radialGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#b9d8d9"/><stop offset="1" stop-color="#4e7e8d"/></linearGradient><linearGradient id="solar"><stop stop-color="#1f4a64"/><stop offset="1" stop-color="#112e46"/></linearGradient></defs><circle cx="250" cy="220" r="165" stroke="#254443" fill="none" stroke-dasharray="3 9"/><circle cx="250" cy="220" r="142" stroke="#1e5148" fill="none"/><circle cx="250" cy="220" r="112" fill="url(#earth)"/><path d="M157 186 Q204 158 230 192 T320 186 M149 239 Q215 218 245 255 T346 246 M180 302 Q230 278 295 305" fill="none" stroke="#4eaa8b" stroke-width="12" opacity=".2"/><ellipse cx="250" cy="220" rx="200" ry="67" transform="rotate(-30 250 220)" stroke="#589b87" fill="none" opacity=".7"/><g class="orbit-ring"><circle cx="250" cy="55" r="5" fill="#81e8cf"/><circle cx="250" cy="385" r="3" fill="#ffae64"/></g><g transform="translate(260 194) rotate(-28)"><rect x="-152" y="-53" width="91" height="92" rx="3" fill="url(#solar)" stroke="#5d94ad"/><rect x="61" y="-53" width="91" height="92" rx="3" fill="url(#solar)" stroke="#5d94ad"/><path d="M-130 -53V39 M-107 -53V39 M-84 -53V39 M84 -53V39 M107 -53V39 M130 -53V39 M-152 -30H-61 M-152 -7H-61 M-152 16H-61 M61 -30H152 M61 -7H152 M61 16H152" stroke="#4f7895" opacity=".7"/><rect x="-70" y="-10" width="140" height="14" rx="4" fill="#749aab"/><rect x="-20" y="-57" width="40" height="112" rx="12" fill="url(#metal)" stroke="#c3e5e0"/><rect x="-40" y="-24" width="80" height="34" rx="10" fill="url(#metal)" stroke="#c3e5e0"/><circle r="12" cy="-6" fill="#133b43" stroke="#b7dcd6"/><circle r="5" cy="-6" fill="#81e8cf"/><path d="M-12 -65H12 M0 -65V-86" stroke="#98c2c3" stroke-width="3"/><path d="M-14 58L0 75 14 58" fill="#ffae64"/><circle cx="0" cy="-87" r="4" fill="#ffae64"/></g><path d="M55 365H130L155 342 M364 91L394 63H465" stroke="#46736b" fill="none"/><text x="24" y="388" font-size="11" font-family="monospace" fill="#88a5ae">ALT 408 KM / SECTOR 07</text><text x="397" y="54" font-size="11" font-family="monospace" fill="#ffae64">ORBIT 08</text><circle cx="70" cy="92" r="2" fill="#b7dcd6"/><circle cx="430" cy="321" r="2" fill="#b7dcd6"/><path d="M89 140h12m-6-6v12 M413 168h12m-6-6v12" stroke="#5a7a85"/></svg>`;
  const mapArt=`<rect width="300" height="300" fill="#142b3b"/><path d="M0 0H300V300H0Z" fill="none" stroke="#213d50"/><path d="M38 31L127 39 245 27 266 142 247 251 145 267 46 249 39 147 38 31M39 147L150 153 127 39M150 153L266 142M150 153L145 267M46 249L150 153 245 27" fill="none" stroke="#73d9c3" stroke-width="2.7"/><path d="M73 0L84 86 0 94M211 0L208 88 300 82M0 205L83 209 94 300M300 211L217 210 211 300" fill="none" stroke="#52748a" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="38" cy="31" r="9" fill="#ffae64"/><circle cx="127" cy="39" r="6" fill="#81e8cf"/><path d="M245 17L255 27 245 37 235 27Z" fill="#a3bfff"/><path d="M30 141L48 147 30 153Z" fill="#a3bfff"/><circle cx="150" cy="153" r="14" fill="#142b3b" stroke="#ffae64" stroke-width="3"/><circle cx="150" cy="153" r="4" fill="#ffae64"/><rect x="259" y="135" width="14" height="14" rx="2" fill="#81e8cf"/><path d="M46 239L53 256H39Z" fill="#ffae64"/><path d="M145 255L156 267 145 279 134 267Z" fill="#81e8cf"/><circle cx="247" cy="251" r="7" fill="#a3bfff"/><g fill="#d0e8ed" font-size="10" font-family="monospace"><text x="17" y="59">SOL</text><text x="137" y="26">VEGA</text><text x="213" y="54">LYRA</text><text x="14" y="173">NOVA</text><text x="121" y="185">ORBIT</text><text x="241" y="168">LUNA</text><text x="21" y="280">MIRA</text><text x="157" y="285">ARES</text><text x="248" y="279">IO</text></g><g fill="#7e9caa"><circle cx="67" cy="72" r="2"/><circle cx="179" cy="62" r="2"/><circle cx="279" cy="68" r="2"/><circle cx="68" cy="123" r="2"/><circle cx="183" cy="122" r="2"/><circle cx="232" cy="112" r="2"/><circle cx="68" cy="224" r="2"/><circle cx="184" cy="229" r="2"/><circle cx="275" cy="222" r="2"/></g>`;
  function home(){
    screenTop();
    state=null;$('#header-state').innerHTML='<span class="live-dot"></span>模拟任务 · 等待接入';
    const prior=read(SESSION),last=read(LAST);
    app.innerHTML=`<section class="hero"><div class="hero-copy"><span class="badge"><span class="live-dot"></span>推理挑战 · 试玩版</span><h1>空间站：<span>最后八分钟</span></h1><p class="hero-description">导航失灵，能源受阻，通信中断。<br>你是此刻唯一在线的指挥员。用推理，让所有人平安返航。</p><div class="hero-meta"><span><strong>4</strong> 个舱室任务</span><span><strong>5—10</strong> 分钟</span><span><strong>100</strong> 分能力报告</span></div><div class="button-row hero-actions"><button class="button" id="start">接入空间站</button>${prior&&prior.mode!=='result'?'<button class="button secondary" id="resume">继续上次任务</button>':''}</div><p class="muted" style="font-size:.8rem;margin-top:16px">鼠标 / 触屏均可 · 无需注册 · 不需要航天知识</p></div><div class="hero-art">${stationArt}<div class="art-label"><strong>曙光号空间站</strong>紧急模式已启动 / 等待人工接管</div></div></section><section class="modules" aria-label="四个任务"><article class="module-card"><span class="module-symbol">⌘</span><small>NAVIGATION</small><h3>修复星图</h3><p>拼合碎片，找回航向。<br>空间拼合 · 约1分钟</p></article><article class="module-card"><span class="module-symbol">▥</span><small>CARGO CONTROL</small><h3>清空通道</h3><p>移动货箱，释放能源。<br>路径规划 · 约2分钟</p></article><article class="module-card"><span class="module-symbol">⌁</span><small>SIGNAL ARRAY</small><h3>破解信号</h3><p>寻找规则，恢复通信。<br>规律发现 · 约1.5分钟</p></article><article class="module-card"><span class="module-symbol">⏣</span><small>LAUNCH SEQUENCE</small><h3>启动飞船</h3><p>整合条件，启动救援。<br>条件推理 · 约2分钟</p></article></section><div class="brief-foot"><span>先读操作说明，再开始计时。每关可使用两次提示。</span><span><a class="text-button" href="teacher.html">教师成绩汇总</a> · <button class="text-button" id="show-rules">了解评分方式</button>${last?' · <button class="text-button" id="last-report">上次报告</button>':''}</span></div><div id="rules" class="instructions hidden"><h3>这场任务怎样评分？</h3><p>四关各25分：任务完成与有效进展20分，完成后的操作效率3分，独立完成2分。每次提示减少1分独立分，最多减2分；条件推理重复提交错误答案会减少过程分，最多3分。未操作的关卡记0分。用时不直接加减分。</p><p>每关最多100—150秒，总任务最长9分钟，包含过场。可以提前结束一关，按已有进展计分。任务中刷新可以继续，计时不会暂停。填写的姓名或昵称、班级和测试成绩仅保存在当前浏览器。不同设备的学生需下载成绩文件交给教师，才能合并汇总。试玩分数反映本次游戏表现，不是标准化智力测验。</p></div>`;
    bind('#start',briefing);bind('#resume',()=>{state=prior;selectedTile=null;selectedCargo='R';if(!state.participant?.name){briefing();notify('请先填写姓名或昵称，再开始本次测试。');return;}render();tick();});
    bind('#show-rules',()=>$('#rules').classList.toggle('hidden'));
    bind('#last-report',()=>{state=last;renderReport();});
  }
  function briefing(){
    screenTop();
    const profile=S.profile();
    app.innerHTML=`<section class="debrief"><div class="eyebrow">MISSION BRIEF / 任务简报</div><h2>指挥员，欢迎接入。</h2><p>曙光号遭遇微陨石撞击。救援飞船即将抵达，<br>你需要依次恢复导航、能源、通信与启动系统。</p><div class="identity-panel"><div class="identity-fields"><div><label for="student-name">学生姓名或昵称 <span class="orange">必填</span></label><input id="student-name" autocomplete="nickname" maxlength="24" placeholder="请输入姓名或昵称" value="${esc(profile.name||'')}" aria-describedby="identity-note"></div><div><label for="student-class">班级或组别 <span class="muted">选填</span></label><input id="student-class" autocomplete="off" maxlength="32" placeholder="例如：高一（2）班" value="${esc(profile.className||'')}"></div></div><p id="identity-note">完成后自动在本机保存姓名或昵称、总分和四项能力评分。使用自己的设备时，请下载成绩文件交给教师。</p><p id="identity-error" class="warning" role="alert"></p></div><div class="instructions" style="text-align:left"><h3>操作不复杂，关键在于先想一步。</h3><p>星图：点选两块交换；选中一块后可旋转。<br>货舱：选择货箱，用屏幕方向键或键盘方向键移动。<br>信号：观察示例，选择输出；每组可免费发送一次测试信号。<br>启动：选择开关状态，再点选操作组成启动顺序。</p><p>四关各25分。每关有独立时限，最多9分钟后生成报告；提示和提前结束始终可用。尽量独立完成，别担心偶尔试错。</p></div><div class="button-row" style="justify-content:center;margin-top:22px"><button class="button" id="begin">开始任务并计时</button><button class="button secondary" id="back-home">返回</button></div></section>`;
    bind('#back-home',home);bind('#begin',start);
  }
  function start(){
    const participant={name:S.normalize($('#student-name')?.value,24),className:S.normalize($('#student-class')?.value,32)};
    if(!S.validName(participant.name)||/[<>\p{C}]/u.test(participant.className)){ $('#identity-error').textContent='请填写1—24个字符的姓名或昵称，不能包含尖括号或控制字符。';$('#student-name').focus();return; }
    S.setProfile(participant);
    screenTop();
    const now=Date.now();state={version:2,participant,testId:crypto.randomUUID(),mode:'game',stage:0,startedAt:now,deadline:now+540000,stageStarted:now,stageEnd:now+C.stages[0].seconds*1000,results:[],stats:C.stages.map(()=>({actions:0,hints:0,engaged:false,attempts:0,best:0})),tiles:C.clone(C.initialTiles),cargo:C.clone(C.initialCargo),signal:{index:0,answers:[],selected:null,tests:[],selections:0},logic:{phase:0,switches:[null,null,null],order:[],switchGrade:0,orderGrade:0,switchSolved:false},hintText:'',signalMessage:'',logicMessage:''};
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
  function missionHeader(){return `<div class="mission-top"><nav class="mission-path" aria-label="任务进度">${C.stages.map((s,i)=>`<div class="path-step ${i===state.stage?'active':i<state.stage?'done':''}" ${i===state.stage?'aria-current="step"':''}><span>${i<state.stage?'✓':i+1}</span>${s.name}</div>`).join('')}</nav><div class="mission-clock" id="mission-clock"><label>救援窗口剩余</label><strong id="global-time">${fmt((state.deadline-Date.now())/1000)}</strong></div></div>`;}
  function renderGame(){
    const s=C.stages[state.stage],stats=current();$('#header-state').innerHTML=`<span class="live-dot"></span>紧急任务进行中 · 舱室 ${state.stage+1} / 4`;
    app.innerHTML=`${missionHeader()}<div class="game-heading"><div><span class="eyebrow">${s.code} / 舱室 ${state.stage+1}</span><h2>${s.name}</h2><p>${s.story}</p></div><div class="stage-time">本关 <span id="stage-time">${fmt((state.stageEnd-Date.now())/1000)}</span></div></div><div class="game-layout"><section class="game-surface" aria-label="${s.name}游戏区域" id="game-surface"></section><aside class="side-panel"><div class="callsign"><span class="portrait">⌁</span> A.I. 领航员 · 阿零</div><h3>任务指引</h3><p class="mission-story">${['对照右侧参考星图，交换碎片位置并调整方向。线条连接、星体形状和文字都是线索。','货箱只能沿自身长边移动，每按一次移动一格。橙色能源核心到达最右侧即完成。先观察哪些货箱挡住了它。','三个独立的信号装置，各有自己的规则。先观察，再选择输出。免费测试信号可帮助你检验猜想。','两步完成启动：先配置三个系统，再排列四个操作。每条条件都必须满足。'][state.stage]}</p><div class="side-divider"></div><div class="side-stats"><div class="metric"><span>${state.stage===2?'已确认':'操作次数'}</span><b>${state.stage===2?state.signal.answers.length+' / 3':stats.actions}</b></div><div class="metric"><span>提示剩余</span><b>${Math.max(0,2-stats.hints)} / 2</b></div></div><div class="stage-progress"><span style="width:${Math.round(progress()*100)}%"></span></div>${state.hintText?`<div class="hint-box" role="status">${esc(state.hintText)}</div>`:''}<div class="side-actions" style="margin-top:18px"><button class="button secondary small" id="hint" ${stats.hints>=2?'disabled':''}>请求提示</button><button class="text-button" id="skip">提前结束本关</button></div><p class="side-score-note" style="font-size:.75rem;margin-top:18px">每关25分 · 完成与进展20分<br>效率3分 · 独立完成2分<br>用时不直接加减分</p></aside></div>`;
    [renderTiles,renderCargo,renderSignal,renderLogic][state.stage]();
    bind('#hint',hint);bind('#skip',openSkip);updateClock();
  }
  function openSkip(){if(state.mode!=='game')return;dialogOpen=true;$('#confirm-dialog').showModal();}
  function closeDialog(){if($('#confirm-dialog').open)$('#confirm-dialog').close();dialogOpen=false;}
  bind('#cancel-skip',closeDialog);bind('#confirm-skip',()=>{closeDialog();if(state?.mode==='game')endStage('skipped');});
  $('#confirm-dialog').addEventListener('cancel',()=>{dialogOpen=false;});
  function renderTiles(){
    $('#game-surface').innerHTML=`<div class="puzzle-layout"><div class="tile-board" aria-label="九块星图碎片">${state.tiles.map((t,i)=>`<button class="tile ${selectedTile===i?'selected':''}" data-tile="${i}" aria-label="第${i+1}格星图片，${selectedTile===i?'已选中，':''}点击选择或交换" aria-pressed="${selectedTile===i}"><svg viewBox="${t.id%3*100} ${Math.floor(t.id/3)*100} 100 100" style="transform:rotate(${t.rot*90}deg)" aria-hidden="true">${mapArt}</svg></button>`).join('')}</div><div class="reference"><span class="ref-title">目标星图</span><svg viewBox="0 0 300 300" aria-label="完整参考星图">${mapArt}<path d="M100 0V300M200 0V300M0 100H300M0 200H300" stroke="#b8d3de" opacity=".3" fill="none"/></svg><small>点两块：交换位置<br>先选一块：再旋转</small><div class="rotate-controls"><button id="rotate-left" aria-label="选中碎片逆时针旋转90度" ${selectedTile===null?'disabled':''}>↶</button><button id="rotate-right" aria-label="选中碎片顺时针旋转90度" ${selectedTile===null?'disabled':''}>↷</button></div></div></div><p class="status-line" role="status">${selectedTile===null?'先点选一块碎片。拼合正确后系统会自动确认。':`已选第${selectedTile+1}格。点击另一块交换，或使用旋转按钮。`}</p>`;
    clickAll('[data-tile]',el=>{if(!live())return;const i=Number(el.dataset.tile);if(selectedTile===null){selectedTile=i;renderTiles();}else if(selectedTile===i){selectedTile=null;renderTiles();}else{[state.tiles[i],state.tiles[selectedTile]]=[state.tiles[selectedTile],state.tiles[i]];selectedTile=null;action();save();checkTiles();}});
    bind('#rotate-left',()=>rotate(-1));bind('#rotate-right',()=>rotate(1));
  }
  function rotate(dir){if(!live()||selectedTile===null)return;state.tiles[selectedTile].rot=(state.tiles[selectedTile].rot+dir+4)%4;action();save();checkTiles();}
  function checkTiles(){if(state.tiles.every((t,i)=>t.id===i&&t.rot===0)){beep();endStage('completed');}else renderGame();}
  function renderCargo(){
    $('#game-surface').innerHTML=`<div class="cargo-wrap"><div class="cargo-board" aria-label="五乘五货舱网格">${state.cargo.map(p=>`<button data-cargo="${p.id}" class="cargo-piece ${p.id==='R'?'target':''} ${selectedCargo===p.id?'selected':''}" style="left:calc(${p.x*20}% + 4px);top:calc(${p.y*20}% + 4px);width:calc(${p.w*20}% - 8px);height:calc(${p.h*20}% - 8px);background:${p.color}" aria-label="${p.label}，第${p.y+1}行第${p.x+1}列起，${p.w>1?'水平':'竖直'}移动" aria-pressed="${selectedCargo===p.id}">${p.id==='R'?'能源核心':p.id}<span>${p.id==='R'?'POWER CELL':p.w>1?'━':'┃'}</span></button>`).join('')}</div><div class="cargo-exit">出口</div></div><div class="cargo-instruction" role="status">已选择${state.cargo.find(p=>p.id===selectedCargo)?.label||'货箱'} · 沿长边移动</div><div class="direction-pad" aria-label="移动选中的货箱">${[['←',-1,0,'左'],['↑',0,-1,'上'],['↓',0,1,'下'],['→',1,0,'右']].map(([icon,dx,dy,label])=>`<button data-dx="${dx}" data-dy="${dy}" aria-label="向${label}移动一格" ${C.moveCargo(state.cargo,selectedCargo,dx,dy)?'':'disabled'}>${icon}</button>`).join('')}</div><p class="status-line" style="text-align:center">点选货箱，再按方向键。能源核心到达右侧出口即可。</p>`;
    clickAll('[data-cargo]',el=>{if(!live())return;selectedCargo=el.dataset.cargo;renderCargo();});
    clickAll('[data-dx]',el=>cargoMove(Number(el.dataset.dx),Number(el.dataset.dy)));
  }
  function cargoMove(dx,dy){
    if(!live()||state.stage!==1)return;const moved=C.moveCargo(state.cargo,selectedCargo,dx,dy);if(!moved)return;
    state.cargo=moved;action();const path=C.solveCargo(moved);current().best=Math.max(current().best,Math.max(0,1-path.length/cargoOptimal));save();
    if(moved[0].x===3){beep();endStage('completed');}else renderGame();
  }
  document.addEventListener('keydown',e=>{if(state?.mode!=='game'||dialogOpen)return;if(state.stage===1){const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();cargoMove(...d);}}});
  const testPairs=[['▲ ■ ◆','■ ◆ ▲'],['○ ● ○  +  ○ ○ ●','○ ● ●'],['↑  1','→  3']];
  function renderSignal(){
    const r=state.signal.index,q=C.signals[r],chosen=state.signal.selected;
    $('#game-surface').innerHTML=`<div class="signal-top"><div><h3>${q.title}</h3><p class="muted" style="font-size:.8rem;margin-bottom:0">${q.desc}</p></div><div class="round-dots" aria-label="第${r+1}组，共3组">${[0,1,2].map(i=>`<span class="round-dot ${i<r?'done':i===r?'current':''}"></span>`).join('')}</div></div><div class="signal-examples">${q.examples.map(([a,b],i)=>`<div class="example"><label>已知信号 ${i+1}</label><div class="signal-symbols">${a}</div><div class="signal-symbols example-output">${b}</div></div>`).join('')}</div><div class="signal-question"><span class="muted" style="font-size:.8rem">待转换</span><span class="signal-symbols">${q.input}</span><span class="unknown">?</span></div><div class="options" role="group" aria-label="选择转换结果">${q.options.map((o,i)=>`<button class="option ${chosen===i?'selected':''}" data-option="${i}" aria-pressed="${chosen===i}"><span class="letter">${'ABCD'[i]}</span><span class="signal-symbols">${o}</span></button>`).join('')}</div>${state.signal.tests.includes(r)?`<div class="test-output">测试信号：${testPairs[r][0]}<br>装置输出：${testPairs[r][1]}<br><small>用这组新证据，检验你刚才的猜想。</small></div>`:''}<div class="game-controls"><button class="button secondary small" id="test-signal" ${state.signal.tests.includes(r)?'disabled':''}>${state.signal.tests.includes(r)?'测试信号已发送':'发送测试信号（免费）'}</button><button class="button small" id="submit-signal" ${chosen===null?'disabled':''}>${r===2?'确认并完成':'确认本组'}</button></div><p class="status-line" role="status">${state.signalMessage||'每组只能确认一次；所有答案在任务报告中揭晓。'}</p>`;
    clickAll('[data-option]',el=>{if(!live())return;const i=Number(el.dataset.option);if(state.signal.selected!==i){state.signal.selected=i;action();save();renderGame();}});
    bind('#test-signal',()=>{if(!live())return;state.signal.tests.push(r);save();renderGame();});
    bind('#submit-signal',()=>{if(!live()||chosen===null)return;current().engaged=true;state.signal.answers.push(chosen===q.answer);state.signalMessage=`第${r+1}组已记录。请独立判断下一组规则。`;state.signal.selected=null;state.signal.index++;state.hintText='';save();if(state.signal.index===3)endStage('submitted');else renderGame();});
  }
  function renderLogic(){
    const l=state.logic;
    $('#game-surface').innerHTML=`<div class="logic-tabs"><button class="${l.phase===0?'active':''}" id="logic-tab-0">系统配置 ${l.switchSolved?'✓':''}</button><button class="${l.phase===1?'active':''}" id="logic-tab-1" ${l.switchSolved?'':'disabled'}>启动顺序</button></div>${l.phase===0?`<div class="clues"><p>• 冷却、通信、屏蔽三个系统中，<b>恰好两个开启</b>。</p><p>• <b>屏蔽必须开启</b>。</p><p>• 如果通信开启，冷却也必须开启。</p><p>• 冷却与通信<b>不能同时开启</b>。</p></div><div>${['冷却系统','通信系统','屏蔽系统'].map((name,i)=>`<div class="switch-row"><div>${name}<small>${['COOLING','COMMUNICATION','SHIELD'][i]}</small></div><div class="switch-options" role="group" aria-label="${name}状态"><button data-switch="${i}" data-val="true" class="${l.switches[i]===true?'selected':''}" aria-pressed="${l.switches[i]===true}">开启</button><button data-switch="${i}" data-val="false" class="${l.switches[i]===false?'selected':''}" aria-pressed="${l.switches[i]===false}">关闭</button></div></div>`).join('')}</div><div class="game-controls"><span class="muted" style="font-size:.8rem">为每个系统明确选择状态。</span><button class="button small" id="check-switches" ${l.switches.some(x=>x===null)?'disabled':''}>验证配置</button></div>`:`<div class="clues"><p>• 自检必须在点火之前完成。</p><p>• 充能必须在对接之前完成。</p><p>• 点火必须<b>紧接在充能之后</b>。</p><p>• 四项操作各执行一次。</p></div><p class="muted" style="font-size:.85rem">依次点击下方操作排列。点已填的步骤可撤回该步及后续步骤。</p><div class="order-slots" aria-label="启动顺序">${[0,1,2,3].map(i=>l.order[i]?`<button class="order-slot filled" data-remove="${i}" aria-label="撤回第${i+1}步及后续步骤"><small>步骤 ${i+1}</small>${l.order[i]}</button>`:`<div class="order-slot"><small>步骤 ${i+1}</small>待安排</div>`).join('')}</div><div class="order-choices">${['点火','对接','自检','充能'].map(x=>`<button data-order="${x}" ${l.order.includes(x)?'disabled':''}>${x}</button>`).join('')}</div><div class="game-controls"><button class="button secondary small" id="clear-order">清空顺序</button><button class="button small" id="launch" ${l.order.length<4?'disabled':''}>执行启动</button></div>`}<p class="status-line" role="status">${state.logicMessage||'先整合全部条件，再提交判断。'}</p>`;
    bind('#logic-tab-0',()=>{if(!live())return;l.phase=0;renderLogic();});bind('#logic-tab-1',()=>{if(!live())return;l.phase=1;renderLogic();});
    clickAll('[data-switch]',el=>{if(!live())return;l.switches[Number(el.dataset.switch)]=el.dataset.val==='true';action();state.logicMessage='';save();renderGame();});
    bind('#check-switches',()=>{if(!live())return;current().attempts++;const checks=C.logicChecks(l.switches);l.switchGrade=l.switches.reduce((n,x,i)=>n+(x===[true,false,true][i]?1:0),0);if(checks.every(Boolean)){l.switchSolved=true;l.phase=1;state.logicMessage='系统配置通过。现在安排启动顺序。';beep();}else{state.logicMessage=`${checks.filter(Boolean).length} / 4 条条件满足。请重新核对全部条件。`;beep(false);}save();renderGame();});
    clickAll('[data-order]',el=>{if(!live())return;l.order.push(el.dataset.order);action();save();renderGame();});
    clickAll('[data-remove]',el=>{if(!live())return;l.order=l.order.slice(0,Number(el.dataset.remove));action();save();renderGame();});
    bind('#clear-order',()=>{if(!live())return;l.order=[];action();save();renderGame();});
    bind('#launch',()=>{if(!live())return;current().attempts++;l.orderGrade=l.order.reduce((n,x,i)=>n+(x===['自检','充能','点火','对接'][i]?1:0),0);if(C.orderChecks(l.order).every(Boolean)){beep();endStage('completed');}else{state.logicMessage='启动顺序仍有冲突。检查“之前”和“紧接之后”的区别。';beep(false);save();renderGame();}});
  }
  function hint(){
    if(!live()||current().hints>=2)return;
    const i=current().hints;current().hints++;
    if(state.stage===0){const wrong=state.tiles.findIndex((t,j)=>t.id!==j);state.hintText=wrong>=0?`先修复第${wrong+1}格：它应该放参考图${['左上','上中','右上','左中','正中','右中','左下','下中','右下'][wrong]}的那一块。注意图中星体与文字的位置。`:'所有碎片都已在正确位置。继续将文字转正，让跨格的线条连续。';}
    if(state.stage===1){const path=C.solveCargo(state.cargo),next=path[0];state.hintText=next?`一种最短路线的下一步：选择${state.cargo.find(p=>p.id===next.id).label}，向${next.dx===1?'右':next.dx===-1?'左':next.dy===1?'下':'上'}移动一格。先为竖直货箱留出空间。`:'能源核心已经到达出口。';}
    if(state.stage===2)state.hintText=C.signals[state.signal.index].hint;
    if(state.stage===3)state.hintText=state.logic.phase===0?C.logicHints[i]:(i===0?'把“充能、点火”看成不可拆开的连续两步，再放置自检和对接。':'自检必须先于点火，所以应放在“充能、点火”之前；对接放在它们之后。');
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
    app.innerHTML=`${missionHeader()}<section class="debrief"><div class="debrief-icon">${success?'✓':'◇'}</div><span class="eyebrow">${s.code} / 记录完成</span><h2>${success?['导航已恢复。','能源核心已送达。','通信链路已修复。','救援飞船已启动。'][r.stage]:'本舱室任务已记录。'}</h2><p>${r.reason==='timeout'?'本关时间已到，系统已保留有效进展。':r.reason==='skipped'?'已按当前进展计分。其他舱室仍需要你的帮助。':'判断已提交。继续前往下一舱室。'}</p><div class="mini-score">${r.total}<small> / 25</small></div><p>完成与进展 ${r.base} · 效率 ${r.process} · 独立完成 ${r.independence}${r.penalty?` · 重复验证扣分 ${r.penalty}`:''}</p><button class="button" id="next-stage">前往${C.stages[Math.min(3,r.stage+1)].name}</button><p style="font-size:.8rem"><span id="transition-time">8</span> 秒后自动继续 · 总任务计时仍在进行</p></section>`;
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
    ['能较好地结合局部特征与整体结构定位碎片。','先找边缘与独特星体，再处理位置相似的碎片；旋转前确认位置。'],
    ['能够预判阻挡关系，并规划多步操作。','先从出口倒推：核心需要哪些格子，挡路货箱又需要哪些空间？'],
    ['能从示例中发现变换规则，并迁移到新信号。','先提出规则，再用所有示例和测试信号验证；不要只匹配一个例子。'],
    ['能够整合多个条件，区分必要条件与顺序约束。','把条件逐条列出；将必须连续的操作当作一个整体，避免只满足部分条件。']
  ];
  function renderReport(){
    screenTop();
    const rs=state.results,total=rs.reduce((n,r)=>n+r.total,0),rank=[...rs].sort((a,b)=>b.total-a.total),solved=rs.filter(r=>r.progress>=1).length,hints=rs.reduce((n,r)=>n+r.hints,0);
    $('#header-state').innerHTML='<span class="live-dot"></span>任务结束 · 推理报告已生成';
    const title=solved===4?'全系统恢复，平安返航。':solved>=2?'救援已接应，任务已记录。':'任务窗口结束，等待下一次出发。';
    app.innerHTML=`<section class="result-header"><div><span class="eyebrow">MISSION REPORT / 任务报告</span><h1>${title}</h1><p class="muted">${esc(state.participant?.name||'历史匿名记录')}${state.participant?.className?' · '+esc(state.participant.className):''}<br>${state.finishedOn||''} · 四个舱室，一次推理探索。</p></div><div class="score-orbit" aria-label="总分${total}分，满分100分"><strong>${total}</strong><span>任务总分 / 100</span></div></section><div id="save-status" class="save-status" role="status" aria-live="polite"></div><div class="result-grid"><section class="result-panel"><h3>你的四项能力表现</h3>${rs.map((r,i)=>`<div class="ability-row"><div class="ability-label"><span>${C.stages[i].ability}</span><strong>${r.total}<small> / 25</small></strong></div><div class="stage-progress"><span style="width:${r.total*4}%"></span></div><p>${r.reason==='unplayed'?'未进入此关，暂无表现记录':r.reason==='timeout'?'本关超时，按进展计分':r.reason==='skipped'?'提前结束，按进展计分':r.progress>=1?'任务完整完成':'已提交，部分判断正确'} · ${fmt(r.elapsed)} · 提示 ${r.hints} 次</p></div>`).join('')}<div class="report-meta"><div><strong>${fmt(state.elapsed||0)}</strong>任务用时</div><div><strong>${solved} / 4</strong>完整完成</div><div><strong>${hints}</strong>提示次数</div></div></section><section class="result-panel"><h3>给下一次出发的建议</h3>${total===0?'<div class="feedback"><h3>先熟悉操作，再尝试挑战</h3><p>本次没有获得足够的有效操作记录。阅读操作说明后，可以重新开始。</p></div>':`<div class="feedback"><h3>${rank[0].total===rank.at(-1).total?'整体表现':'本次相对优势'} · ${C.stages[rank[0].stage].ability}</h3><p>${rank[0].total>=18?feedbacks[rank[0].stage][0]:'这项任务得分相对较高。继续练习时，试着说明每一步选择的依据。'}</p></div><div class="feedback"><h3>练习方向 · ${C.stages[rank.at(-1).stage].ability}</h3><p>${feedbacks[rank.at(-1).stage][1]}</p></div>`}<p class="muted" style="font-size:.85rem;margin-top:20px">一次表现会受到题目熟悉度、操作和当时状态的影响。再玩相同题目属于练习，分数不宜直接比较。</p></section></div><div class="button-row result-actions"><button class="button" id="replay">再出发一次</button><button class="button secondary" id="download-record">下载成绩文件（交给教师）</button><button class="button secondary" id="download">下载文字报告</button><button class="button secondary" id="report-home">返回任务首页</button></div><p class="report-note">评分：每关完成与进展20分、完整完成后的操作效率3分、独立完成2分；条件推理超出首次验证的错误提交最多扣3分。四项合计100分，用时不直接加减分。此报告仅描述本次小游戏中的表现，不代表标准化能力等级或智商。成绩仅保存在当前浏览器。教师可导入学生的 JSON 成绩文件统一汇总；不同设备不会自动同步。</p><details class="review-details"><summary>查看任务复盘与评分明细</summary>${rs.map((r,i)=>`<div class="review-item"><h3>${i+1}. ${C.stages[i].name}</h3><div class="breakdown">进展 ${r.base}/20 · 效率 ${r.process}/3 · 独立 ${r.independence}/2${r.penalty?` · 重复验证 −${r.penalty}`:''} · 合计 ${r.total}/25</div>${reviewContent(i)}</div>`).join('')}</details>`;
    bind('#replay',briefing);bind('#report-home',home);bind('#download',download);bind('#download-record',downloadRecord);updateSaveStatus();
  }
  function reviewContent(i){
    if(i===0)return `<div style="max-width:220px;margin-top:16px"><svg viewBox="0 0 300 300" aria-label="正确星图">${mapArt}</svg></div><p>先用文字方向和独特星体确定方向，再用跨格连线检查相邻关系。位置与方向全部正确即完成。</p>`;
    if(i===1)return `<p>初始局面最少需要 ${cargoOptimal} 次单格移动。一条最短路线：${cargoSolution.map(s=>`${s.id==='R'?'能源核心':s.id} ${s.dx===1?'右':s.dx===-1?'左':s.dy===1?'下':'上'}`).join('；')}。</p><p>每次只移动一格。路径效率按实际操作数与最短步数比较。</p>`;
    if(i===2)return `<ol>${C.signals.map((q,j)=>`<li>${q.title}：${q.reason} 正确输出：${q.options[q.answer]}。${state.signal?.answers?.[j]===undefined?'未确认':state.signal.answers[j]?'本次正确':'本次有误'}。</li>`).join('')}</ol>`;
    return '<p>系统配置：冷却开启，通信关闭，屏蔽开启。通信若开启便要求冷却开启，与“两者不能同时开启”冲突，因此通信关闭；结合“恰好两个开启”可得其余两项开启。</p><p>唯一启动顺序：自检、充能、点火、对接。“充能、点火”必须连续，自检在它们之前，对接在它们之后。</p>';
  }
  function download(){
    const total=state.results.reduce((n,r)=>n+r.total,0),lines=['空间站：最后八分钟 · 任务报告',`姓名或昵称：${state.participant?.name||'未填写'}`,`班级或组别：${state.participant?.className||'未填写'}`,`测试编号：${state.testId||'历史记录'}`,`时间：${state.finishedOn}`,`总分：${total}/100；用时：${fmt(state.elapsed)}`,'',...state.results.map(r=>`${C.stages[r.stage].ability}：${r.total}/25（进展${r.base}，效率${r.process}，独立${r.independence}，重复验证扣${r.penalty}）；用时${fmt(r.elapsed)}；提示${r.hints}次`),'','本报告仅描述本次游戏表现，不是标准化智力测验。重复相同题目属于练习。'];
    const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='空间站推理任务_成绩报告.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('成绩报告已下载。');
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
