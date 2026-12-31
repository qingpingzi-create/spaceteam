const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const root=$('main'),dialog=$('dialog'),modal=$('#modal'),memory={}
function get(k){try{return JSON.parse(localStorage.getItem('chips1.'+k))}catch{return memory[k]}}
function put(k,v){memory[k]=v;try{localStorage.setItem('chips1.'+k,JSON.stringify(v))}catch{}}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const meta=[
 [1833,'法拉第','硫化银','灯火靠近，检流计的指针猛地一跳。固体还没熔化，电流为什么变大了？'],
 [1874,'布劳恩','晶体整流','同一套装置，换个方向通电。两个相同的读数，竟然慢慢分开了。'],
 [1922,'美国标准局','矿石收音机','一只燕麦盒、一根细丝和一块矿石，怎样让你听见远方的广播？'],
 [1907,'朗德与洛谢夫','电致发光','一封只有两段的来信，记录了碳化硅晶体上一个不肯挪动的光点。'],
 [1883,'爱迪生与弗莱明','真空电子管','一盏灯泡多出了一根引线。隔着真空，为什么还能测到电流？'],
 [1925,'利林费尔德','场效应','拿掉灯丝，电子不必再飞过真空。一份专利提出了控制电流的新思路。'],
 [1943,'凯泽','微波混频','一根细钨丝遇上硅晶体。凯泽提交的专利，记录了为雷达挑选接触点的办法。'],
 [1940,'奥尔','光伏效应','手电筒照向一根硅棒。没有外接电池，电压表却指向了半伏。']]
stories.forEach((s,i)=>{[s.year,s.who,s.topic,s.blurb]=meta[i];s.i=i;s.minutes=Math.ceil(s.blocks.filter(b=>b[0]=='p').map(b=>b[1]).join('').length/400)})
Object.assign(intro,{i:8,minutes:Math.ceil(intro.blocks.filter(b=>b[0]=='p').map(b=>b[1]).join('').length/400)})
const titles=['','神秘的石头','晶体管的诞生','集成电路的诞生','一块硅上的计算机','记忆的去处']
const volume=v=>'第'+' 一二三四五'[v]+'篇'
parts.forEach(s=>{
 s.i=Number(s.k)
 s.v=Number(s.k[0])
 s.label=s.k.endsWith('00')?'引子':s.k.endsWith('09')?'附录':s.k.slice(1)
 s.minutes=Math.max(1,Math.ceil(s.blocks.filter(b=>b[0]=='p'||b[0]=='event').map(b=>b.slice(1).join('')).join('').length/400))
})
const chapter=i=>i===8?intro:i<8?stories[i]:parts.find(s=>s.i===i)
const order=[intro,...stories,...parts]
const path=s=>s===intro?'#prologue':'#read/'+s.i
const listLink=s=>'#library/'+(s.v||1)
function shelves(v=0){
 return '<div class="shelves">'+[1,2,3,4,5].map(j=>`<a class="${j===v?'chosen':''}" href="#library/${j}"><small>${volume(j)}　/　${j===1?'序章':'引子'} + 8 章${j>=3?' + 附录':''}</small><strong>${titles[j]} ↗</strong></a>`).join('')+'</div>'
}
function library(v){
 const body=v===1?opening()+cards():parts.filter(s=>s.v===v).map(s=>`<a class="opening entry" href="${path(s)}"><small>${s.label}</small><strong>${s.title}</strong><span>${progress(s)?'已读 '+progress(s)+'%':'约 '+s.minutes+' 分钟'} →</span></a>`).join('')
 return `<div class="wrap block">${heading('科学故事','芯片的故事')}${shelves(v)}<h2>${volume(v)} · ${titles[v]}</h2>${body}</div>`
}
function imagePath(s,f){return s.v?plates[s.k]?.[f]:s.k+'/'+f+'?preface1'}
function loadImages(s,el){
 if(!s.v||!s.blocks.some(b=>b[0]==='img'))return Promise.resolve()
 return new Promise(resolve=>{
  function fill(){
   if(el.isConnected)el.querySelectorAll('[data-plate]').forEach(img=>img.src=imagePath(s,+img.dataset.plate))
   resolve()
  }
  if(plates[s.k])return fill()
  const script=document.createElement('script')
  script.src=s.k+'.js?v=vol1'
  script.onload=fill
  script.onerror=()=>{
   if(el.isConnected)el.querySelector('.tools').insertAdjacentHTML('afterend','<button class="jump" onclick="route()">插图加载失败，点击重试</button>')
   resolve()
  }
  document.head.append(script)
 })
}
function pageTurn(s){
 const j=order.indexOf(s),prev=order[j-1],next=order[j+1]
 return `<div class="between turn"><a href="${prev?path(prev):'#library'}">← ${prev?(s.i===0?'序章':s.label==='引子'?'上一篇':'上一章'):'书架'}</a><button onclick="scrollTo(0,0)">回到顶部</button><a href="${next?path(next):'#library/5'}">${next?(next.label==='引子'?volume(next.v):next.label==='附录'?'附录':'下一章'):'目录'} →</a></div>`
}
function sideLinks(s){
 const next=order[order.indexOf(s)+1]
 return `<a class="jump" href="${next?path(next):'#library/5'}">${next?'接着读 · '+next.title:'返回第五篇目录'} →</a>`
}

const opening=()=>`<a class="opening" href="#prologue"><small>序章</small><strong>在芯片出现以前</strong><span>开始阅读 →</span></a>`
const labs=['温度怎样影响导电？','换个方向，电流会怎样？']
const nav=[['home','首页'],['library','科学故事'],['video','视频剧场'],['time','历史时间轴'],['lab','互动实验室']]
function theme(dark){document.body.classList.toggle('dark',dark);$('#theme').textContent=dark?'☀':'☾';put('dark',dark)}
theme(!!get('dark'));$('#theme').onclick=()=>theme(!document.body.classList.contains('dark'))
$('#menu').onclick=()=>$('nav').classList.toggle('open')
$('nav').onclick=()=>$('nav').classList.remove('open')
const mediaKey=m=>'play'+m.dataset.key
function remember(m){if(m.dataset.key&&m.currentTime>0)put(mediaKey(m),m.ended?0:m.currentTime)}
document.addEventListener('play',e=>all('video').forEach(m=>{if(m!=e.target)m.pause()}),true)
for(const event of ['pause','ended','timeupdate'])document.addEventListener(event,e=>{if(e.target.dataset?.key)remember(e.target)},true)
document.addEventListener('loadedmetadata',e=>{let m=e.target;if(!m.dataset.key)return;let t=get(mediaKey(m));if(t>2&&t<m.duration-3)m.currentTime=t},true)
function close(){all('dialog video').forEach(m=>m.pause());dialog.close();modal.innerHTML=''}
$('#close').onclick=close;dialog.oncancel=close;dialog.onclick=e=>{if(e.target===dialog)close()}
function popup(html){all('dialog video').forEach(m=>{remember(m);m.pause()});modal.innerHTML=html;if(!dialog.open)dialog.showModal()}
function player(s,mode,auto=false){

 return `<video data-key="${s.k}video" controls playsinline ${auto?"autoplay":""} preload="${auto?"metadata":"none"}" poster="${s.k}/cover.jpg" src="${s.k}/film.mp4"></video>`
}
function play(i,mode){
 const s=stories[i]
 popup(`<div class="popup video"><small>第 ${s.k} 集　·　动画视频</small><h3>${s.title}</h3>${player(s,mode,true)}<div class="actions"><a href="#read/${i}" onclick="close()">阅读原文</a>${i<7?`<button onclick="play(${i+1},'video')">下一集 →</button>`: ""}</div></div>`)
}
function illustration(s){return `<div class="plate p${s.i}"><b>${s.k}</b>${art(s.i)}<span>${s.year}</span></div>`}
const progress=s=>Math.round(100*(get('read'+s.k)||0))


function cards(mode='read'){
 return `<div class="grid">${stories.map(s=>{
 let i=s.i,tag=mode=='read'?'a':'button',attr=mode=='read'?'href="#read/'+i+'"':`onclick="play(${i},'${mode}')"`
 return `<section class="card"><${tag} ${attr}>${illustration(s)}<div class="inside"><small>${s.topic}　/　${s.who}</small><h3>${s.title}</h3></div></${tag}><div class="actions"><a href="#read/${i}">${progress(s)?'已读 '+progress(s)+'%':'阅读'}</a><button onclick="play(${i},'video')">▷ 02:30</button></div></section>`
 }).join('')}</div>`
}
function heading(s,en,desc=''){return `<div class="heading"><small>${en}</small><h1>${s}</h1>${desc?'<p>'+desc+'</p>':''}</div>`}
function home(){
 let i=get('last')??8,s=chapter(i),p=progress(s)
 return `<div class="hero"><div class="wrap heroIn"><div class="intro"><small>五篇　 /　 四十章</small><h1>从一块神秘的石头，<br>到改变世界的<span>芯片。</span></h1><p>跟着科学家走进实验室，从法拉第的一盏灯火出发，<br class="wide">看一块硅怎样学会计算，又怎样记住一张照片。</p><div class="buttons"><a class="cta" href="${p?path(s):'#prologue'}">${p?'继续阅读 · '+(s.v?volume(s.v)+' '+s.label:i===8?'序章':s.k):'从序章读起'}　→</a><button class="outline" onclick="play(${p&&i<8?i:0},'video')">▷　观看${p&&i<8?'本':'首'}集</button></div></div><div class="die">${chip()}</div></div></div>
 <div class="wrap block">${shelves()}<div class="between"><div><small>01 — 08　 /　 第一篇</small><h2>神秘的石头</h2></div><a href="#time">按历史年份探索 ↗</a></div>${opening()}${cards()}<div class="between"><h2>互动实验室</h2><a href="#lab">进入实验室 ↗</a></div>${labLinks()}</div>`
}
function timeline(){return `<div class="wrap block">${heading('历史时间轴','1833 — 1943','按每篇选取的历史事件排序，点击节点进入相关故事。')}<div class="timeline">${[...stories].sort((a,b)=>a.year-b.year).map(s=>`<a href="#read/${s.i}"><b>${s.year}</b><div><small>第 ${s.k} 集　 /　 ${s.who}</small><h3>${s.title}</h3><p>${s.blurb}</p></div>${illustration(s)}</a>`).join('')}</div></div>`}
function content(s){
 let refs=false
 return s.blocks.map(([type,x,f],n)=>{
 if(type=="note")return `<p class="note"><strong>${esc(x)}</strong><br>${esc(f)}</p>`
 if(Array.isArray(f))return `<figure><div class="triptych">${f.map((file,j)=>`<button onclick="zoom(8,${n},${j})"><img src="00/${file}" alt="${['天然石英','硅晶圆','芯片显微照片'][j]}"></button>`).join('')}</div><figcaption>${esc(x)}</figcaption></figure>`
 if(type=='event')return `<div class="event"><strong>${esc(x)}</strong><div>${esc(f)}<br><small>${volume(s.v)} · ${esc(s.blocks[n][3])}</small></div></div>`
 if(type=='img')return `<figure><button aria-label="放大图片" onclick="zoom(${s.i},${n})"><img ${s.v?'data-plate="'+f+'"':'src="'+imagePath(s,f)+'"'} alt="${esc(x)}"></button><figcaption>${esc(x)}</figcaption></figure>`
 if(type=='table')return '<table><caption>检流计偏转读数</caption><tr><th>组别</th><th>方向</th><th>初摆</th><th>随后偏转</th></tr>'+[['一','甲',61,'45 → 39'],['一','乙',63,'45 → 49'],['二','甲',89,59],['二','乙',105,85]].map(a=>'<tr><td>'+a.join('</td><td>')+'</td></tr>').join('')+'</table>'
 if(type=='h'){refs=x.includes('出处');return `<h2 id="sec${n}">${esc(x)}</h2>`}
 return '<p class="'+(refs?'refs':'')+'">'+esc(x).replace(/https?:[^\s，。；）]+/g,url=>'<a target="_blank" rel="noopener" href="'+url+'">查看来源 ↗</a>')+'</p>'
 }).join('')
}
function zoom(i,n,j){let [,alt,f]=chapter(i).blocks[n];if(Array.isArray(f))f=f[j];if(!imagePath(chapter(i),f))return;popup(`<div class="zoom"><img src="${imagePath(chapter(i),f)}" alt="${esc(alt)}"><p>${esc(alt)}</p></div>`)}
function read(i){
 const s=chapter(i),links=s.v?parts.filter(x=>x.v===s.v).map(x=>`<a class="${s===x?'here':''}" href="${path(x)}">${x.label}　${x.title}</a>`).join(''):`<a href="#prologue" class="${i==8?'here':''}">序章　开篇</a>`+stories.map(x=>`<a class="${i==x.i?'here':''}" href="#read/${x.i}">${x.k}　${x.topic}</a>`).join('')
 return `<div id="meter"></div><div class="wrap reader"><aside><a href="${listLink(s)}">← 本篇目录</a>${links}</aside><article>
 <small>${s.v?volume(s.v)+' · '+titles[s.v]+'　 /　 '+s.label:i===8?'序章':'第 '+s.k+' 集　 /　 '+s.year}　·　约 ${s.minutes} 分钟</small><h1>${s.title}</h1>
 <div class="tools">${i>=8?'':`<button onclick="play(${i},'video')">▷ 视频</button>`}<button onclick="font(-1)">A−</button><button onclick="font(1)">A＋</button></div>
 <details><summary>本章目录</summary>${s.blocks.map(([k,h],j)=>k=='h'?`<button onclick="document.querySelector('details').open=false;$('#sec${j}').scrollIntoView()">${h}</button>`:'').join('')}<a href="${listLink(s)}">全部章节 →</a></details>
 ${i<2?`<a class="jump" href="#lab/${i}">互动实验　/　${labs[i]} ↗</a>`:''}
 <div id="bodyText">${content(s)}</div>
 ${pageTurn(s)}</article>
 <aside class="side">${i>=8?sideLinks(s):`<small>本集动画　 /　 02:30</small>${player(s,'video')}<p>${s.blurb}</p>`}</aside></div>`
}
function font(d){let v=Math.max(16,Math.min(25,(get('font')||19)+d));put('font',v);document.documentElement.style.setProperty('--size',v+'px')}
function labLinks(){return '<div class="labs">'+labs.map((l,i)=>`<a href="#lab/${i}">${art(i)}<div><small>实验 0${i+1}</small><h3>${l}</h3>动手试试 →</div></a>`).join('')+'</div>'}
function lab(i){
 let b=i==1
 return `<div class="wrap block">${heading(labs[i],'互动实验室　 /　 0'+(i+1),b?'先把电压调到 0.8 V，再调换电源正负极。观察电流表的方向和读数。':'把温度从 20 ℃ 调到 60 ℃。两块材料中，哪一块的电阻变小了？')}
 <div class="buttons tabs">${labs.map((l,j)=>`<a class="${i==j?'here':''}" href="#lab/${j}">${j?'02　晶体整流':'01　温度与电阻'}</a>`).join('')}</div>
 <div class="bench"><div><div id="plot"></div><div id="live" aria-live="polite"></div></div>
 <section><label for="range">${b?'电源电压大小':'样品温度'}</label><output for="range" id="val"></output>
 <input id="range" type="range" min="${b?0:20}" max="${b?1:100}" step="${b?0.01:1}" value="${b?.8:20}">
 <div class="ends"><span>${b?'0 V':'20 ℃'}</span><span>${b?'1 V':'100 ℃'}</span></div>
 ${b?'<button class="cta" id="swap">调换正负极 ⇄</button>':''}<button id="reset">恢复初始状态</button><p id="why"></p></section></div>
 <p class="model">${b?'教学模型采用分段近似。正向超过 0.60 V 后按 100 Ω 等效电阻计算，低于阈值的微小正向电流忽略不计。反向漏电流按每伏 1 μA 示意，不含击穿。图中箭头表示常规电流方向。':'纵轴为对数刻度。两种材料分别以自身 20 ℃ 电阻为 1，不比较绝对电阻。铜采用温度系数 0.0039/℃，本征硅以 1.12 eV 固定带隙近似，忽略迁移率和态密度前因子的温度变化。'} 这是教学模拟，不是历史实验实测值。</p><a class="jump" href="#read/${i}">阅读相关故事　/　${stories[i].title} →</a></div>`
}
function setupLab(i){
 let reverse=false,r=$('#range'),b=i==1
 function update(){
 let x=+r.value,v=reverse?-x:x,amp=a=>a<0?a*.001:Math.max(0,a-.6)*10,cu=a=>1+.0039*(a-20),si=a=>Math.exp(6500*(1/(a+273.15)-1/293.15))
 let X=a=>b?260+205*a:66+5*a-100,Y=a=>b?212-39*a:58-105*Math.log10(a)
 const path=(fn,c)=>'<polyline stroke="'+c+'" stroke-width="3.4" fill="none" points="'+Array.from({length:201},(_,j)=>{let a=b?j/100-1:20+j*.4;return X(a)+','+Y(fn(a))}).join(' ')+'"/>'
 const words=(x,y,s,c='#bdd4dc')=>`<text x="${x}" y="${y}" fill="${c}" font-size="15" text-anchor="middle">${s}</text>`
 const a=b?v:x,point=(f,c)=>`<circle cx="${X(a)}" cy="${Y(f(a))}" r="6" fill="${c}" stroke="white" stroke-width="1.6"/>`
 const g='#ffbf63',c='#60e6e1',I=amp(v)
 $('#plot').innerHTML=`<svg viewBox="0 0 520 310" role="img" aria-label="${b?'电流与电压关系':'铜和本征硅的相对电阻'}">
 ${(b?[0,2,4]:[1,.1,.01]).map(h=>`<path d="M55 ${Y(h)}H472" stroke="#355265"/>${words(27,Y(h)+5,h)}`).join('')}
 <path d="M${b?260:60} 32V275M${X(a)} 33V275" stroke="#96aab2" stroke-dasharray="5 4"/>
 ${(b?[-1,-.5,0,.5,1]:[20,40,60,80,100]).map(h=>words(X(h),298,h+(b?' V':'°'))).join('')}
 ${b?words(109,23,'电流（mA）')+path(amp,c)+point(amp,g)+words(160,103,v<0?'反向偏置':v>0?'正向偏置':'零偏置',g)+words(260,257,I<0?'← 微小反向电流':I>0?'正向电流 →':'模型电流为零',c):words(100,21,'相对电阻')+path(cu,g)+path(si,c)+point(cu,g)+point(si,c)+words(426,27,'铜',g)+words(356,247,'本征硅',c)}</svg>`
 $('#val').textContent=b?x.toFixed(2)+' V':x+' ℃'
 $('#live').innerHTML=b?`<span>端电压　${v.toFixed(2)} V</span><span>电流　${I<0?(I*1000).toFixed(2)+' μA':I.toFixed(2)+' mA'}</span>`:`<span>铜　${cu(x).toFixed(3)} 倍</span><span>本征硅　${si(x).toFixed(4)} 倍</span>`
 $('#why').textContent=b?(v<0?'反接后仍有微弱的漏电流。注意读数的单位已经切换为微安。':I>0?'正向导通。试着调换正负极，比较同样电压大小下的电流。':'试着把电压调到 0.60 V 以上，观察曲线转折。'):x==20?'先记住两条曲线的起点。向右拖动滑块，看看它们怎样分开。':'铜中晶格振动增强，电子更易被散射。本征硅中热激发产生了更多电子和空穴，电阻下降。'
 }
 r.oninput=update;if(b)$('#swap').onclick=()=>{reverse=!reverse;update()}
 $('#reset').onclick=()=>{r.value=b?.8:20;reverse=false;update()};update()
}
history.scrollRestoration='manual'
let active=null,ready=false
function track(){
 if(!ready||!active)return
 const v=Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))
 $('#meter').style.width=v*100+'%';put('read'+active.k,v)
}
addEventListener('scroll',track,{passive:true})
addEventListener('pagehide',()=>{track();all('video').forEach(remember)})
function route(){
 ready=false;active=null;close();all('video').forEach(m=>m.pause())
 let [p,n]=location.hash.slice(1).split('/'),i=Number(n)||0
 if(!chapter(i))i=0
 if(p=='prologue'){p='read';i=8}
 if(!['read',...nav.map(x=>x[0])].includes(p))p='home'
 document.title=(p=='read'?chapter(i).title:nav.find(x=>x[0]==p)[1])+' · 芯片的故事'
 $('nav').classList.remove('open');$('nav').innerHTML=nav.map(([id,s])=>`<a href="#${id}" class="${id==(p=='read'?'library':p)?'here':''}">${s}</a>`).join('')
 scrollTo(0,0)
 if(p=='home')root.innerHTML=home()
 else if(p=='library')root.innerHTML=library([1,2,3,4,5].includes(i)?i:1)
 else if(p=='read'){
 let s=chapter(i);put('last',i);font(0);root.innerHTML=read(i)
 const pos=get('read'+s.k)||0,el=$('article')
 loadImages(s,el).then(()=>Promise.all([...el.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})))).then(()=>{
 if(!el.isConnected)return
 if(scrollY<2&&pos>0)scrollTo(0,pos*(document.documentElement.scrollHeight-innerHeight))
 active=s;ready=true;track()})
 }else if(p=='time')root.innerHTML=timeline()
 else if(p=='lab'){if(n==null)root.innerHTML='<div class="wrap block">'+heading('互动实验室','动手探索','先做个猜测，再改变条件，看看结果。')+labLinks()+'</div>';else{root.innerHTML=lab(i%2);setupLab(i%2)}}
 else root.innerHTML='<div class="wrap block">'+heading('视频剧场','第一篇 · 神秘的石头','8 集竖屏动画，每集 2 分 30 秒。点击封面播放。')+cards('video')+'</div>'
}
addEventListener('hashchange',route);route()