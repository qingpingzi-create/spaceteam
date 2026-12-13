(function(root){
  'use strict';
  const DATA='orbit08-records-v2',PROFILE='orbit08-profile-v2',listeners=new Set();
  const C=typeof module!=='undefined'?require('./core.js'):root.StationCore;
  const optimal=[C.tileOptimal(C.initialTiles),C.solveCargo(C.initialCargo).length,3,7];
  const reasons=new Set(['completed','submitted','timeout','skipped','unplayed']);
  let memory=[],failed=false;
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
  function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
  function normalize(value,max=24){return [...String(value||'').normalize('NFKC').trim().replace(/\s+/gu,' ')].slice(0,max).join('');}
  function validName(value){return typeof value==='string'&&[...value].length>=1&&[...value].length<=24&&!/[<>\p{C}]/u.test(value);}
  function integer(value,min,max,label){if(!Number.isInteger(value)||value<min||value>max)throw Error(label+'无效');return value;}
  function validate(r){
    if(!r||typeof r!=='object'||!/^[-a-zA-Z0-9_]{16,80}$/.test(r.id||''))throw Error('测试编号无效');
    if(typeof r.studentName!=='string'||!validName(r.studentName))throw Error('姓名或昵称无效');
    const studentName=normalize(r.studentName),className=normalize(r.className||'',32);
    if(!studentName||typeof r.className!=='string'||[...r.className].length>32||/[<>\p{C}]/u.test(className))throw Error('班级或组别无效');
    if(!['2.0.0','2.1.0','3.0.0'].includes(r.version))throw Error('成绩文件版本不受支持');
    const startedAt=integer(r.startedAt,1,8640000000000000,'开始时间'),finishedAt=integer(r.finishedAt,startedAt,8640000000000000,'完成时间'),duration=integer(r.duration,0,540,'用时');
    if(Math.abs((finishedAt-startedAt)/1000-duration)>2)throw Error('用时与时间记录不一致');
    if(!Array.isArray(r.stages)||r.stages.length!==4)throw Error('需要四项能力记录');
    const stages=r.stages.map((s,i)=>{
      if(!s||s.index!==i||!Number.isFinite(s.progress)||s.progress<0||s.progress>1||!reasons.has(s.reason))throw Error('关卡记录无效');
      const actions=integer(s.actions,0,10000,'操作次数'),hints=integer(s.hints,0,2,'提示次数'),attempts=integer(s.attempts,0,100,'验证次数'),elapsed=integer(s.elapsed,0,C.stages[i].seconds,'关卡用时');
      if(s.reason==='unplayed'&&(actions||hints||attempts||s.progress||elapsed))throw Error('未作答关卡记录无效');
      return {index:i,progress:s.progress,actions,hints,attempts,elapsed,reason:s.reason,...C.scoreStage({progress:s.progress,actions,hints,attempts:i===3?Math.max(0,attempts-1):0,engaged:actions>0||attempts>0,optimal:i===0&&r.version!=='3.0.0'?13:optimal[i]})};
    });
    const scores=stages.map(s=>s.total);
    return {id:r.id,studentName,className,version:r.version,startedAt,finishedAt,duration,stages,total:scores.reduce((n,s)=>n+s,0),spatial:scores[0],planning:scores[1],pattern:scores[2],logic:scores[3],hints:stages.reduce((n,s)=>n+s.hints,0),completed:stages.filter(s=>s.progress>=1).length};
  }
  function records(){const stored=read(DATA,[]);return [...new Map([...stored,...memory].map(r=>[r.id,r])).values()];}
  function merge(input){
    if(!Array.isArray(input)||input.length>10000)throw Error('成绩记录数量无效');
    const incoming=input.map(validate),all=records(),map=new Map(all.map(r=>[r.id,r]));let added=0,duplicates=0;
    for(const r of incoming){const old=map.get(r.id);if(old){if(JSON.stringify(validate(old))!==JSON.stringify(r))throw Error('同一测试编号出现不同内容：'+r.studentName);duplicates++;}else{map.set(r.id,r);added++;}}
    memory=[...map.values()];failed=!write(DATA,memory);
    listeners.forEach(fn=>fn({status:failed?'storage-error':'saved'}));
    return {added,duplicates,count:memory.length,durable:!failed};
  }
  function payload(s){return {id:s.testId,studentName:s.participant.name,className:s.participant.className||'',version:s.testVersion||'3.0.0',startedAt:s.startedAt,finishedAt:s.endedAt,duration:s.elapsed,stages:s.results.map((r,i)=>({index:i,progress:r.progress,actions:r.actions,hints:r.hints,attempts:r.attempts,elapsed:r.elapsed,reason:r.reason}))};}
  function saveResult(s){try{const result=merge([payload(s)]);listeners.forEach(fn=>fn({id:s.testId,status:result.durable?'saved':'storage-error'}));return result.durable;}catch(error){listeners.forEach(fn=>fn({id:s.testId,status:'error',error:error.message}));return false;}}
  function status(id){return records().some(r=>r.id===id)?(failed?'storage-error':'saved'):'local';}
  function parseFile(text){if(typeof text!=='string'||text.length>2000000)throw Error('单个文件不能超过2MB');let file;try{file=JSON.parse(text);}catch{throw Error('文件不是有效的 JSON 成绩文件');}if(file?.format!=='orbit08-results'||file.version!==1||!Array.isArray(file.records))throw Error('请选择由本游戏导出的 JSON 成绩文件');return file.records.map(validate);}
  function jsonFile(items){return JSON.stringify({format:'orbit08-results',version:1,exportedAt:new Date().toISOString(),records:items.map(validate)},null,2);}
  function csvCell(value){let s=String(value??'');if(/^[\s]*[=+@\-\t\r]/u.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
  function csv(items){const header=['姓名或昵称','班级或组别','完成时间（北京时间）','总分（100）','空间拼合（25）','路径规划（25）','规律发现（25）','条件推理（25）','用时（秒）','提示次数','完整完成关卡数','测试编号','版本'];return '\uFEFF'+[header,...items.map(r=>[r.studentName,r.className,new Date(r.finishedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}),r.total,r.spatial,r.planning,r.pattern,r.logic,r.duration,r.hints,r.completed,r.id,r.version])].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';}
  function downloadFile(text,filename,type='application/json;charset=utf-8'){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  const api={normalize,validName,validate,records,merge,payload,queue:saveResult,saveResult,status,parseFile,jsonFile,csv,csvCell,downloadFile,profile:()=>read(PROFILE,{}),setProfile:p=>write(PROFILE,p),subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);}};
  if(typeof module!=='undefined')module.exports=api;else{root.ScoreStore=api;root.addEventListener('storage',e=>{if(e.key===DATA){memory=[];listeners.forEach(fn=>fn({status:'changed'}));}});}
})(typeof window!=='undefined'?window:globalThis);
