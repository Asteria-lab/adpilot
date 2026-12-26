'use strict';
const $=id=>document.getElementById(id);
let active=null,busy=false;
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
const labels={pending:'等待人工复核',approved:'已采纳（模拟）',rejected:'已驳回（模拟）',refused:'已拒答'};
async function req(path,data){
 const key='adpilot-v15-preview:';
 if(path==='runs'){let s=DeskPreview.start(data.question,DESK_CARDS);s.run_id=data.run_id;sessionStorage.setItem(key+s.run_id,JSON.stringify(s));return s}
 const id=path.split('/')[1],raw=sessionStorage.getItem(key+id);if(!raw)throw Error('当前浏览器中找不到此模拟流程');
 let s=JSON.parse(raw);if(data){s=DeskPreview.decide(s,data.decision,data.note);sessionStorage.setItem(key+id,JSON.stringify(s))}return s
}
function render(s){active=s;$('resumeId').value=s.run_id||'';const dst=$('result');dst.replaceChildren(el('h3',labels[s.state]||s.state),el('small',s.mode==='local-model'?'本机模型选卡':s.mode==='fallback'?'模型回退至检索':'依据检索 / 确定性回答'),el('p',s.answer));if(s.run_id)dst.append(el('code','流程 ID '+s.run_id));for(const c of s.evidence){const card=el('article','','evidence');card.append(el('strong',c.id+' · '+c.title),el('p',c.evidence),el('small','知识卡 v'+c.version+' · 检索分 '+c.score));dst.append(card)}if(s.decision)dst.append(el('p','复核备注：'+(s.decision.note||'无')));$('review').hidden=s.state!=='pending';[...$('stages').children].forEach((x,i)=>x.dataset.active=i<(s.state==='refused'?1:s.state==='pending'?3:4));}
async function task(fn){if(busy)return;busy=true;$('message').textContent='处理中…';for(const id of ['run','resume','approve','reject'])$(id).disabled=true;try{render(await fn());$('message').textContent=''}catch(e){$('message').textContent='操作失败：'+e.message}finally{busy=false;for(const id of ['run','resume','approve','reject'])$(id).disabled=false}}
document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{$('question').value=b.dataset.q});
$('run').onclick=()=>task(()=>req('runs',{run_id:crypto.randomUUID().replaceAll('-',''),question:$('question').value.trim(),use_model:false}));
$('resume').onclick=()=>task(()=>req('runs/'+encodeURIComponent($('resumeId').value.trim())));
for(const decision of ['approve','reject'])$(decision).onclick=()=>task(()=>req('runs/'+active.run_id+'/decision',{decision,note:$('note').value.trim()}));
