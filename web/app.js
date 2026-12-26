const $=s=>document.querySelector(s),modal=$('#modal')
const paths={
 pilot:'M3 4h18v13H9l-6 4zM8 9h8m-8 4h4',
 lab:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 compare:'M3 3h7v18H3zM14 3h7v18h-7zM6 8h1m10 8h1',
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 list:'M4 4h16v16H4zM4 9h16M4 14h16M10 9v11',
 scan:'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3M2 12h5l3-5 4 10 3-5h5',
 done:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6',
 report:'M5 2h10l5 5v15H5zM14 2v6h6M9 17v-3M13 17V9M17 17v-5',
 rules:'M4 7h5m4 0h7M4 17h9m4 0h3M9 5h4v4H9zM13 15h4v4h-4z',
 upload:'M4 15v5h16v-5M12 15V3M7 8l5-5 5 5',down:'M4 15v5h16v-5M12 3v12M7 10l5 5 5-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12 12 14M12 17v.1',
 close:'M6 6l12 12M18 6 6 18',menu:'M4 5h16M4 12h16M4 19h16',
 spend:'M3 6h16v14H3zm0 0 13-3v3m4 5h-6v5h6z',activations:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20c0-8 16-8 16 0M20 7v6M17 10h6',
 cpa:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 8l3 4 3-4M9 12h6M9 15h6M12 12v5',
 roas:'M4 20v-5m5 5V9m5 11v-8m5 8V4',star:'M10 2c.8 6.7 2.4 8.2 9 9-6.6.8-8.2 2.3-9 9-.8-6.7-2.3-8.2-9-9 6.7-.8 8.2-2.3 9-9zM19 2v5M16.5 4.5h5M19 16v6M16 19h6',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
 refresh:'M20 8a9 9 0 1 0 .5 7M20 3v6h-6'
}
const icon=(type,size=18)=>`<svg width="${size}" height="${size}" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[type]}"/></svg>`
const logo=`<svg width="34" height="34" viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#295BF5"/><path fill="#fff" d="M6 26 16.4 7h4.1L12 26zm10.7 0 5.8-11 7 11h-6l-1-2h-4.7z"/><circle cx="26.5" cy="9" r="2.5" fill="#8fffe4"/></svg>`
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const num=(x,d=0)=>Number(x).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})
const fmt=(k,x)=>x==null?'—':['roas','ctr','cvr'].includes(k)?num(x*100,2)+'%':['spend','revenue','budget','cpa','cpc'].includes(k)?'¥'+num(x,['cpa','cpc'].includes(k)||x%1?2:0):num(x)
const nav={pilot:'智能问数',lab:'诊断评测',home:'投放总览',list:'投放计划',scan:'诊断中心',compare:'回传对照',done:'复核记录',report:'投放报告',rules:'诊断规则'}
const names={spend:'广告消耗',activations:'激活量',cpa:'激活成本',roas:'D1 ROAS',impressions:'展示量',clicks:'点击量',ctr:'点击率',cvr:'激活转化率',cpc:'点击成本',revenue:'D1 收入'}
const colors={spend:'#295bf5',activations:'#009f86',cpa:'#8556ec',roas:'#eb872c'}
const opts=(list,val)=>list.map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(val)?'selected':''}>${esc(v)}</option>`).join('')
const tag=r=>`<span class="badge ${r}">${Core.rules[r][0]}</span>`
const periods=[[14,'近 14 天'],[7,'近 7 天'],[1,'最近 1 天']]
let page='home',rows=Core.sample(),source='内置样例',batch='demo',days=14,channel='',metric='spend',t={...Core.limits},data,order='spend',desc=true,query='',filter='',pending=null,active=null,toastTimer
let audit=ReviewStore.read(),api=false,localModel=false,online=false,reviewsAPI=false,syncing=false
const stamp=()=>ReviewStore.stamp(batch,[data.start,data.end],t)
const logged=p=>audit.find(x=>x.k===p.k&&x.stamp===stamp())
const issue=p=>p.rule!=='steady'
const ranked=()=>data.plans.filter(issue).sort((a,b)=>['zero','cost','delay','scale','return','fatigue','small'].indexOf(a.rule)-['zero','cost','delay','scale','return','fatigue','small'].indexOf(b.rule))
const todo=()=>ranked().filter(p=>!logged(p))
const id=p=>data.plans.indexOf(p)
const media=p=>`<span class="media t${['巨量引擎','腾讯广告','快手磁力'].indexOf(p.channel)}">${esc([...p.channel][0])}</span>`
const range=()=>data.start+' 至 '+data.end+' · '+(channel||'全部渠道')
const warn=()=>[data.delayed?'含 '+data.delayed+' 条回传未齐计划，汇总指标为暂估':'',data.incomplete?data.incomplete+' 条计划未覆盖全期，仅汇总已有行':''].filter(Boolean).join('。')
function toast(s){$('#toast').textContent=s;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3000)}
function show(title,body,drawer=false){
  modal.className=drawer?'drawer':''
  modal.innerHTML=`<div class="dhead spread"><h2>${title}</h2><button class="icon" data-act="close" aria-label="关闭">${icon('close',21)}</button></div><div class="dbody stack">${body}</div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function evidence(p){
  const a=p.a,b=p.b
  return {cost:`CPA ${fmt('cpa',a.cpa)}，高于目标 ${num((a.cpa/t.target-1)*100,1)}%`,
    zero:`消耗 ${fmt('spend',a.spend)}，激活 0 次`,delay:'归因窗口未结束，暂不调整预算',
    small:`点击 ${num(a.clicks)} 次，消耗 ${fmt('spend',a.spend)}，未达门槛`,
    fatigue:`CTR 从 ${fmt('ctr',b?.ctr)} 降至 ${fmt('ctr',a.ctr)}`,
    scale:`CPA ${fmt('cpa',a.cpa)}，回收 ${fmt('roas',a.roas)}`,
    return:`回收 ${fmt('roas',a.roas)}，低于 ${fmt('roas',t.minRoas)}`,
    steady:'未命中当前规则，建议持续观察'}[p.rule]
}
function explanation(p){
  const {a,b,rule}=p
  if(rule==='delay')return '至少一天的 mature 为 0。激活数和收入可能继续增长，当前 CPA 和回收仅供参考。'
  if(rule==='small')return '需同时达到 '+num(t.minClicks)+' 次点击和 ¥'+num(t.minSpend)+' 消耗。少量转化会放大成本波动。'
  if(rule==='cost'&&b&&b.cvr&&b.cpc&&a.cvr){
    const text='CPC 从 '+fmt('cpc',b.cpc)+' 变为 '+fmt('cpc',a.cpc)+'，CVR 从 '+fmt('cvr',b.cvr)+' 变为 '+fmt('cvr',a.cvr)+'。'
    return text+(a.cvr<b.cvr&&Math.abs(a.cpc/b.cpc-1)<.1?'点击成本变化不足 10%，优先排查点击后的转化环节。还需核对人群、商店页及回传，不能仅凭报表确定原因。':'按 CPA = CPC ÷ CVR 拆分变化，再核对流量结构和归因窗口。')
  }
  if(rule==='zero')return '激活数为零，无法计算 CPA。先确认是否漏报，避免把埋点故障当作投放表现。'
  if(rule==='scale')return '成本不超过目标的 80%，回收至少为底线的 1.25 倍，激活不少于 30 次。增加流量后，边际成本可能上升。'
  if(rule==='fatigue')return '点击率较前一等长周期相对下降超过 25%。素材疲劳、人群变化或版位迁移都有可能，需要对照测试。'
  if(rule==='return')return '激活成本达标，但首日收入占广告消耗的比例仍低于要求。先核对付费事件，再看新增用户质量。'
  return '按规则优先级仅展示首个命中项。'+(b?'请结合对比数据检查其他信号。':'缺少可比的完整前期，未做趋势判断。')
}

function coords(arr,W,H,x0,y0,max,min=0){
  return arr.map((v,i)=>v==null?null:[x0+(arr.length===1?W/2:i*W/(arr.length-1)),y0+H-H*(v-min)/(max-min||1)])
}
function line(points){
  let d=''
  points.forEach((p,i)=>{
    if(!p)return
    if(!points[i-1])d+='M'+p.join(' ')
    else{
      const [x,y]=points[i-1],dx=(p[0]-x)*.34
      d+=` C${x+dx} ${y},${p[0]-dx} ${p[1]},${p.join(' ')}`
    }
  })
  return d
}
function kpis(){
 return `<div class="kpis">${Object.entries(colors).map(([k,c])=>{
  const a=data.a[k],b=data.b?.[k],dif=b&&a!=null?(a/b-1)*100:null
  const arr=data.series.map(r=>r.a?.[k]),vals=arr.filter(x=>x!=null)
  const pts=coords(arr,96,32,2,4,Math.max(...vals),Math.min(...vals))
  const color=dif==null||k==='spend'||Math.abs(dif)<.05?'muted':(dif>0)!==(k==='cpa')?'green':'red'
  return `<button data-metric="${k}" class="card kpi ${metric===k?'selected':''}">
   <span class="row muted"><span class="kicon" style="color:${c}">${icon(k)}</span>${names[k]}${k==='cpa'?' CPA':''}</span>
   <div class="metric">${fmt(k,a)}</div><div class="sub">较上期 <b class="${color}">${dif==null?'—':(dif>0?'+':'')+num(dif,1)+'%'}</b></div>
   ${vals.length>1?`<svg class="spark" viewBox="0 0 100 42" preserveAspectRatio="none"><defs><linearGradient id="g${k}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>${vals.length===arr.length?`<path d="${line(pts)} L98 42H2Z" fill="url(#g${k})"/>`:''}<path d="${line(pts)}" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`:''}</button>`
 }).join('')}</div>`
}
function chart(){
  const el=$('.plot')
  if(!el)return
  const W=el.clientWidth,H=el.clientHeight,L=W>400?61:49,T=14,w=W-L-17,h=H-T-29,seq=data.series
  const a=seq.map(x=>x.a?.[metric]),b=seq.map(x=>x.b?.[metric]),c=colors[metric]
  const peak=Math.max(.01,...a.concat(b).filter(v=>v!=null)),scale=10**Math.floor(Math.log10(peak/4)),step=Math.ceil(peak/4/scale)*scale
  const points=coords(a,w,h,L,T,4*step),prior=coords(b,w,h,L,T,4*step)
  const axis=v=>metric==='roas'?num(v*100,v<.1&&v>0?1:0)+'%':v>=1000?num(v/1000,v%1000?1:0)+'k':num(v,v%1?2:0)
  const labels=seq.map((r,i)=>[seq.length===1?w/2+L:L+w*i/(seq.length-1),r.date.slice(5).replace('-','/')])
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${names[metric]}对比趋势"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity=".01"/></linearGradient></defs>
  ${Array.from({length:5},(_,i)=>`<path d="M${L} ${T+i*h/4}h${w}" stroke="#dfe5f0" stroke-dasharray="4 4"/><text x="${L-11}" y="${T+i*h/4+4}" font-size="12" text-anchor="end" fill="#76859c">${axis(step*(4-i))}</text>`).join('')}
  ${labels.map(([x,s],i)=>i===seq.length-1||i%Math.max(1,Math.ceil(50*(seq.length-1)/w))===0&&x<L+w-47?`<text x="${x}" y="${H-4}" font-size="12" fill="#76859c" text-anchor="middle">${s}</text>`:'').join('')}
  ${points.every(Boolean)&&seq.length>1?`<path d="${line(points)} L${w+L} ${T+h}H${L}Z" fill="url(#fill)"/>`:''}
  <path d="${line(prior)}" stroke="#9aaccf" stroke-width="2.2" stroke-dasharray="6 5" fill="none"/>
  <path d="${line(points)}" stroke="${c}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
  ${[prior,points].map((ps,j)=>ps.map(p=>p?`<circle cx="${p[0]}" cy="${p[1]}" r="${j?3:2}" stroke="${j?c:'#98aaca'}" stroke-width="1.9" fill="white"/>`:'').join('')).join('')}
  <path id="cross" stroke="#8193b6" stroke-dasharray="4 4"/></svg><div class="hint"></div>`
  el.onpointermove=ev=>{
    const i=Math.max(0,Math.min(seq.length-1,Math.round((ev.clientX-el.getBoundingClientRect().left-L)/w*(seq.length-1))))
    const box=$('.hint'),x=labels[i][0]
    $('#cross').setAttribute('d',`M${x} ${T}v${h}`)
    box.innerHTML=`${seq[i].date}　${fmt(metric,a[i])}<br>${seq[i].pdate}　${fmt(metric,b[i])}`
    Object.assign(box.style,{display:'block',top:'8px',left:Math.max(0,Math.min(W-box.offsetWidth,x+box.offsetWidth+18>W?x-box.offsetWidth-8:x+10))+'px'})
  }
  el.onpointerleave=()=>{$('.hint').style.display='none';$('#cross').removeAttribute('d')}
}
function overview(){
  const list=todo()
  return '<div class="askhome spread wrap"><b>投放助手</b><div class="group"><button class="link" data-go="pilot">智能问数</button><button class="btn mini primary" data-act="dailyOpen">生成投放日报</button></div></div>'+kpis()+`<div class="trend"><section class="card pad chart"><div class="spread wrap"><h2>投放趋势</h2><div class="pills">${Object.keys(colors).map((m,i)=>`<button data-metric="${m}" class="${metric===m?'on':''}">${['消耗','激活','CPA','ROAS'][i]}</button>`).join('')}</div></div>
    <div class="row legend"><span><i style="border-color:${colors[metric]}"></i>本期${names[metric]}${metric==='spend'||metric==='cpa'?'（元）':''}</span><span><i class="dash"></i>前一周期</span></div><div class="plot"></div></section>
    <section class="card pad insights"><div class="spread"><h2 class="row">${icon('star',21)}智能诊断</h2><button class="link" data-go="scan">查看全部</button></div>
    <div class="sub">规则分析 · ${data.plans.length} 条计划中有 ${list.length} 条待复核</div><div class="stack">
    ${list.slice(0,3).map(p=>`<button class="insight" data-id="${id(p)}">${tag(p.rule)}<span class="grow"><b>${esc(p.campaign)}</b><span class="sub">${evidence(p)}</span></span></button>`).join('')||'<div class="empty">当前范围内没有待复核项</div>'}</div></section></div>`+tableCard(false)
}
function tableCard(full){
 return `<section class="card"><div class="tablehead spread wrap"><h2>${full?'计划明细':'计划表现'} <small>　${data.plans.length} 条</small></h2>
 ${full?`<div class="group"><input type="search" placeholder="搜索计划或素材" id="query" aria-label="搜索计划或素材" value="${esc(query)}">
 <select id="filter" aria-label="按诊断结果筛选">${opts([['','全部状态'],...Object.keys(Core.rules).map(k=>[k,Core.rules[k][0]])],filter)}</select><button data-act="export" class="btn">${icon('down')}导出明细</button></div>`:'<button class="link" data-go="list">全部计划</button>'}</div>
 <div class="tablebox" id="table">${table(full)}</div></section>`
}
function selected(full){
 return data.plans.filter(p=>!full||((!filter||p.rule===filter)&&(p.campaign+p.creative).toLowerCase().includes(query.trim().toLowerCase()))).sort((a,b)=>a.a[order]==null?1:b.a[order]==null?-1:(a.a[order]-b.a[order])*(desc?-1:1))
}
function table(full){
 const keys=full?['spend','activations','cpa','roas','ctr','cpc','cvr','revenue']:['spend','activations','cpa','roas']
 const items=selected(full).slice(0,full?100:5)
 if(!items.length)return '<div class="empty">没有符合条件的计划</div>'
 return `<table><thead><tr><th>投放计划 / 渠道</th>${keys.map(k=>`<th><button data-sort="${k}">${({spend:'消耗',activations:'激活量',revenue:'D1 收入',roas:'D1 ROAS'})[k]||k.toUpperCase()} ${order===k?(desc?'▾':'▴'):''}</button></th>`).join('')}<th>诊断结果</th><th>操作</th></tr></thead>
 <tbody>${items.map(p=>`<tr data-id="${id(p)}"><td><div class="row">${media(p)}<div><b class="cellname">${esc(p.campaign)}</b><div class="sub cellname">${esc(p.channel)}${full?' · '+esc(p.creative):''}</div></div></div></td>${keys.map(k=>`<td class="${k==='cpa'&&p.rule==='cost'?'red bold':''}">${fmt(k,p.a[k])}</td>`).join('')}<td>${tag(p.rule)}</td><td><button class="link" data-id="${id(p)}">${logged(p)?'已复核':'查看诊断'}</button></td></tr>`).join('')}</tbody></table>`
}

function reviewCard(p){
  return `<article class="card pad stack"><div class="spread">${tag(p.rule)}<small>${logged(p)?'已复核':'待复核'}</small></div><div class="txt"><h2>${esc(p.campaign)}</h2><small>${esc(p.channel)} · ${esc(p.creative)}</small></div><p>${evidence(p)}</p><button data-id="${id(p)}" class="btn">查看证据与建议</button></article>`
}
async function syncReviews(){
 if(syncing||!reviewsAPI)return
 syncing=true
 const tasks=audit.filter(r=>r.sync==='pending').reverse()
 try{
  for(const r of tasks){
   if(!await ReviewStore.transfer(r))break
   ReviewStore.store(audit)
  }
  if(page==='done'&&!modal.open)render()
  toast(audit.some(r=>r.sync==='pending')?'本机服务未确认保存，请到复核记录重试':'已保存到本机 SQLite，未修改媒体预算')
 }finally{syncing=false}
}
function records(){
 const outstanding=audit.filter(r=>r.sync==='pending').length
 return `<section class="card pad"><div class="spread"><h2>本机复核历史</h2><button class="btn" data-act="audit" ${audit.length?'':'disabled'}>${icon('down')}导出记录</button></div><p class="sub">显示最近 200 条。${reviewsAPI?'已连接本机 SQLite。':'浏览器本地模式。'}不对接媒体账户。</p>
 ${outstanding?`<div class="note notice spread wrap space"><span>${outstanding} 条复核待同步</span><button class="btn" data-act="sync">重试同步</button></div>`:''}
 ${audit.map(r=>`<div class="line txt"><div class="group">${tag(r.rule)}<b>${esc(r.campaign)}</b><span class="badge ok">${esc(r.status)}</span><small>${r.sync==='saved'?'SQLite #'+esc(r.id):r.sync==='pending'?'待同步':'仅浏览器'}</small></div><p>${esc(r.action)} · ${esc(r.note||'未填写备注')}</p><small>${esc(r.channel)} · ${esc(r.range)} · ${esc(r.source)} · ${esc(r.time)}</small><p class="sub">${esc(r.evidence)} · 目标 CPA ¥${esc(r.target)} · ${esc(r.mode)}</p></div>`).join('')||'<div class="empty">在诊断详情里记录你的复核决定，结果会出现在这里。<br><button class="btn space" data-go="scan">进入诊断中心</button></div>'}</section>`
}
function report(){
 return `<section class="card report"><div class="spread wrap"><div class="row">${logo}<b>AdPilot　/　投放复盘</b></div><div class="group"><button class="btn" data-act="copy">复制文本</button><button class="btn" data-act="md">${icon('down')}下载报告</button><button class="btn primary" data-act="print">打印 / PDF</button></div></div>
 <div id="doc"><div class="line"><h2>${esc(range())}</h2><p>${esc(source)} · 人民币 · 点击归因激活 · D1 收入按激活日归组 · 规则版 v1</p><p>目标 CPA ¥${t.target}，回收底线 ${fmt('roas',t.minRoas)}，最低点击 ${t.minClicks}，最低消耗 ¥${t.minSpend}。</p></div>
 <div class="line"><h2>整体表现</h2><p>${Object.keys(names).map(k=>names[k]+' '+fmt(k,data.a[k])).join('　')}</p>${warn()?`<div class="note notice space">${warn()}</div>`:''}</div>
 <div class="line"><h2>计划复盘</h2><p>共 ${data.plans.length} 条计划，${todo().length} 条待复核。以下按诊断优先级列出，所有预算变化均为模拟。</p></div>
 ${[...ranked(),...data.plans.filter(p=>!issue(p))].map(p=>{
 const log=logged(p)
 return `<div class="line txt"><h3>${esc(p.campaign)}　/　${esc(p.channel)}　·　${Core.rules[p.rule][0]}</h3><p>${evidence(p)}。${explanation(p)}</p><p>建议　${Core.rules[p.rule][2]}</p><p>复核　${log?esc([log.status,log.action,log.note,log.mode].filter(Boolean).join(' · ')):issue(p)?'待复核':'无强制复核项'}</p></div>`}).join('')}
 <p class="sub space">仅用于分析与人工复核。未创建、暂停或更改任何真实广告。</p></div></section>`
}
function settings(){
 return `<div class="grid2"><form id="rules" class="card pad stack"><h2>规则阈值</h2><p class="sub">适用于本次会话的所有计划。保存后立即重算，原复核记录保留在历史中。</p>
 ${[['target','目标激活成本（元）'],['minRoas','D1 ROAS 底线（%）'],['minSpend','最低消耗（元）'],['minClicks','最低点击量（次）']].map(([key,l])=>`<label>${l}<input required type="number" name="${key}" min="${key==='minClicks'?1:.01}" step="${key==='minClicks'?1:.01}" max="10000000" value="${key==='minRoas'?+(t[key]*100).toFixed(2):t[key]}"></label>`).join('')}
 <div class="group"><button class="btn primary" type="submit">保存并重算</button><button type="button" class="btn" data-act="defaults">恢复默认</button></div></form>
 <section class="card pad"><h2>判定顺序</h2><p class="sub">每个计划只展示第一个命中的结果。阈值为演示假设。</p>
 ${['任一日回传未齐，等待补数','点击或消耗未达门槛，继续观察','激活数为零，核对回传链路','CPA 超过目标，排查成本','D1 ROAS 低于底线，排查回收','CTR 较可比上期相对下降超过 25%，测试素材','CPA ≤ 目标的 80%，ROAS ≥ 底线的 125%，激活 ≥ 30，测试放量','其余计划保持观察'].map((v,i)=>`<div class="line row"><span class="badge">${i+1}</span>${v}</div>`).join('')}</section></div>`
}
const inScenario=()=>Core.hypothetical(batch)
const isSample=()=>Object.hasOwn(Core.scenarios,batch)
function switchCase(id,stay){
 if(!isSample()||!Object.hasOwn(Core.scenarios,id))return
 t={...Core.limits}
 const title=id==='demo'?'内置样例':'假设情景 · 合成数据 / '+Core.scenarios[id]
 reset(Core.scenario(id),title,id)
 if(stay||id!=='demo'){page='compare';render()}
 toast(id==='demo'?'已恢复原始样例和默认阈值':'已切换为假设数据，模型调用关闭')
}
function comparison(){
 if(!isSample())return `<section class="card pad stack"><h2>仅支持内置演示数据</h2>
 <p>当前为导入数据，为防止混用，已停用对照。恢复样例将退出本次导入，保留复核历史。</p>
 <div><button data-act="resetcase" class="btn">恢复样例并查看对照</button></div></section>`
 const variants=Core.compare()
 const keys=['spend','clicks','activations','revenue','cpa','cvr','roas']
 const metricLabel={cpa:'激活成本 CPA',roas:'D1 ROAS',cvr:'转化率 CVR'}
 const tabs=variants.map(({id,label})=>`<button data-case="${id}" aria-pressed="${batch===id}" class="btn ${batch===id?'primary':''}">${label}</button>`).join('')
 const selectedPlan=data.plans.find(p=>p.channel==='腾讯广告'&&p.campaign==='星海远征 · iOS 拉新')
 const selectedVariant=variants.find(v=>v.id===batch).plan
 const onDefault=days===14&&!channel&&Object.keys(Core.limits).every(k=>t[k]===Core.limits[k])
 return `<section class="card pad stack">
 <div class="spread wrap"><div><h2>星海远征 · iOS 拉新</h2><p class="sub">腾讯广告　/　12 月 11 日至 24 日　/　默认阈值　/　合成数据</p></div>
 <div class="group caseTabs">${tabs}</div></div>
 <div class="caseNumbers">${variants.map(({id,label,plan:p},i)=>`<article class="caseBlock ${id===batch?'chosen':''}"><div class="spread wrap"><b>${label}</b>${tag(p.rule)}</div><div class="metric">${fmt('cpa',p.a.cpa)}</div><small>${['CPA 暂估，等待回传','CPA 高于目标，排查转化','CPA 达标，首日回收也达标'][i]}</small></article>`).join('')}</div>
 <div class="tablebox"><table class="compareTable"><thead><tr><th>观察指标</th>${variants.map(({id,label})=>`<th class="${id===batch?'current':''}">${label.split(' · ')[0]}</th>`).join('')}</tr></thead><tbody>
 <tr><td>回传状态</td>${variants.map(({id,plan:p})=>`<td class="${id===batch?'current':''}">${p.ready?'完成':'未齐'}</td>`).join('')}</tr>
 ${keys.map(k=>`<tr><td>${metricLabel[k]||names[k]}</td>${variants.map(({id,plan:p})=>`<td class="${id===batch?'current':''}">${fmt(k,p.a[k])}</td>`).join('')}</tr>`).join('')}
 </tbody></table></div>
 <div class="note">${{demo:'最近一天回传未齐，激活与收入仍有变化的可能。先等完整数据，再判断是否调量。','scenario-A':'仅将 12 月 24 日回传标志改为已完成。CPA 仍为 78 元，成本规则开始生效。','scenario-B':'假设补回 300 次激活和 15,000 元收入，点击与消耗保持不变。相对原始样例，CPA 降低 '+fmt('cpa',variants[0].plan.a.cpa-selectedVariant.a.cpa)+'，D1 ROAS 提高 '+num(100*(selectedVariant.a.roas-variants[0].plan.a.roas),2)+' 个百分点。'}[batch]}</div>
 <div class="spread wrap"><p class="sub">仅演示假设，不能用于预测回补量。切换时恢复默认阈值、全部渠道和 14 天周期。</p>
 ${onDefault&&selectedPlan?`<button class="btn" data-id="${id(selectedPlan)}">复核当前计划</button>`:`<button class="btn" data-case="demo">重置到默认口径</button>`}</div></section>`
}
function render(){
 data=Core.analyze(rows,days,channel,t)
 const btn=k=>`<button data-go="${k}" class="nav ${page===k?'active':''}">${icon(k,19)}${nav[k]}${k==='scan'&&todo().length?`<span class="count">${todo().length}</span>`:''}</button>`
 const pages={pilot:pilotPage,lab,home:overview,list:()=>tableCard(true),scan:()=>`<div class="grid3">${ranked().map(reviewCard).join('')||'<div class="card empty">当前范围暂无诊断任务</div>'}</div>`,report,done:records,rules:settings}
 pages.compare=comparison
 const filters=!['pilot','lab','rules','done','compare'].includes(page)
 $('#app').innerHTML=`<aside><div class="brand row">${logo}<span>Ad<b>Pilot</b></span></div>
 <div class="navlabel">投放工作台</div>${['home','pilot','list','scan','compare'].map(btn).join('')}
 <div class="navlabel">管理与复盘</div>${['done','report','lab','rules'].map(btn).join('')}
 ${api?`<a href="desk.html" class="nav" style="text-decoration:none">${icon('star')}知识库与审批</a>`:''}
 <div class="foot"><div class="sidebox"><div class="row bold">${icon('list',16)}数据源</div><p class="sub">${esc(source)} · ${rows.length} 行</p><button class="link" data-act="import">管理数据</button></div>
 <button class="nav" data-act="help">${icon('help')}使用指南</button></div></aside>
 <main><header><div class="row"><button class="menu icon" aria-label="打开导航" data-act="menu">${icon('menu')}</button><b>手游买量工作区</b><span class="badge ${inScenario()?'delay':'demo'}">${inScenario()?'假设情景 '+batch.slice(-1):batch==='demo'?'模拟数据':'本地导入'}</span></div>
 <div class="row"><span class="sub hide-sm">${inScenario()?'假设情景 · 模型已关闭':api?(localModel?'本机 Qwen · 按需调用':online?'模型已配置 · 按需调用':'本地 API · 规则模式'):'离线规则模式'}</span><button aria-label="使用指南" class="icon" data-act="help">${icon('help',20)}</button><span class="split hide-sm"></span><div class="avatar">AP</div><b class="hide-sm">投放优化师</b></div></header>
 ${inScenario()?`<div class="caseFlag spread wrap"><b>假设情景 ${batch.slice(-1)} · 合成数据</b><span class="hide-sm">当前结果仅用于演示，已停用模型请求</span><button class="btn mini no-print" data-case="demo">恢复原始样例</button></div>`:''}
 <div class="content"><div class="spread wrap"><div><h1>${nav[page]}</h1>${filters?`<div class="sub">${data.start} 至 ${data.end}${warn()?'　·　'+warn():''}</div>`:''}</div>
 ${filters?`<div class="group">${page==='home'&&isSample()?'<button class="btn" data-go="compare">回传对照实验</button>':''}<select id="channel" aria-label="渠道">${opts([['','全部渠道'],...[...new Set(rows.map(r=>r.channel))].map(c=>[c,c])],channel)}</select><select id="days" aria-label="日期范围">${opts(periods,days)}</select><button data-act="import" class="btn primary">${icon('upload',17)}导入数据</button></div>`:''}</div>
 ${filters&&!data.plans.length?'<div class="card empty">所选渠道在数据截止日附近没有记录，请调整周期或渠道。</div>':pages[page]()}
 </div></main>`
 chart()
 if(inScenario()){
   document.querySelectorAll('#channel,#days,#rules input,#rules button,[data-act="import"]').forEach(x=>{x.disabled=true;x.title='请先恢复原始样例'})
 }

}
function detail(p){
 active=p
 const rule=Core.rules[p.rule],log=logged(p),change=p.proposed!==p.budget
 show(inScenario()?'计划诊断 · 假设情景 '+batch.slice(-1)+' · 合成数据':'计划诊断',`<div class="txt"><div class="group"><h2>${esc(p.campaign)}</h2>${tag(p.rule)}</div>
 <p class="sub">${esc(p.channel)} · ${esc(p.creative)} · 本期覆盖 ${p.count}/${days} 天</p></div>
 <div class="note"><b>${evidence(p)}</b><br>${explanation(p)}</div>
 <div><h3>指标证据</h3><p class="sub">本期 ${data.start} 至 ${data.end}，对比前 ${days} 天。缺失或分母为零显示 —。</p></div>
 <div class="tablebox"><table><thead><tr><th>指标</th><th>本期</th><th>上期</th><th>相对变化</th></tr></thead><tbody>${['spend','impressions','clicks','activations','ctr','cpc','cvr','cpa','revenue','roas'].map(k=>{
 const cur=p.a[k],old=p.b?.[k],delta=old&&cur!=null?(cur/old-1)*100:null
 return `<tr><td>${names[k]} ${['ctr','cvr','cpc','cpa'].includes(k)?k.toUpperCase():''}</td><td><b>${fmt(k,cur)}</b></td><td>${fmt(k,old)}</td><td>${delta==null?'—':(delta>0?'+':'')+num(delta,1)+'%'}</td></tr>`}).join('')}</tbody></table></div>
 <div><h3>${rule[1]}　<span class="badge demo">规则建议</span></h3><p class="space">${rule[2]}</p>
 <p class="sub">${p.date} 日预算 ${fmt('budget',p.budget)}${change?'，模拟调整为 '+fmt('budget',p.proposed):'，保持不变'}。不会修改真实广告。</p></div>
 <div id="assist" class="note">${inScenario()||page==='compare'?'仅作回传对照，已停用模型请求。':api?`<button class="link" data-act="assist">${icon('star')}${localModel&&batch==='demo'?'请求本机 Qwen 排查':online?'请求 AI 排查建议':'运行本地分析接口'}</button><p class="sub">${localModel?(batch==='demo'?'仅在本机处理汇总指标，首次加载可能需数秒。':'导入批次使用规则回退。'):online?'点击后仅向已配置模型发送规则编码与汇总数值。':'模型未配置，将使用规则回退并写入本地 SQLite。'}</p>`:'本次为离线规则分析。启动工程中的 FastAPI 服务可验证模型接口与回退日志。'}</div>
 ${log?`<div class="note">上次复核　${esc(log.status)} · ${esc(log.note||log.action)}</div>`:''}
 <form id="review" class="stack"><label>复核决定<select id="decision">${opts([['accept',change?'采纳模拟方案':'采纳排查建议'],['watch','持续观察'],['reject','驳回建议']],change?'watch':'accept')}</select></label>
 <label>复核备注<textarea id="memo" rows="2" maxlength="200" placeholder="记录判断依据和下次检查时间，驳回时必填"></textarea></label><button class="btn primary">保存复核记录</button></form>`,true)
 modal.dataset.mode='规则'
}
async function assist(){
 if(inScenario()||page==='compare')return
 const box=$('#assist'),p=active
 box.textContent='正在校验规则和指标…'
 try{
  const res=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scenario:batch==='demo'?'demo':inScenario()?batch:'import',rule:p.rule,totals:p.a,previous:p.b,ready:p.ready,thresholds:t})})
  if(!res.ok)throw Error()
  const r=await res.json()
  box.innerHTML=`<b>${r.mode==='model'?'模型选择的核验路径':'规则回退'} · ${esc(r.check)}</b><p>${esc(r.detail)}</p><small>${esc(r.reason)} · 记录 ${esc(r.id)}</small>`
  if(box.isConnected)modal.dataset.mode=(r.mode==='model'?'模型辅助':'规则回退')+' #'+r.id+' '+r.check
 }catch{box.textContent='接口不可用或校验未通过，保留原规则建议。'}
}

function download(name,text,type='text/plain'){
 const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:type+';charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function importer(){
 pending=null
 show('导入投放数据',`<p>选择 UTF-8 编码的 CSV 文件。每行代表一个渠道下一条计划的一天，字段请参考样例。文件仅在浏览器中解析。</p>
 <div class="group"><button class="link" data-act="sample">${icon('down')}下载 CSV 样例</button><button class="link" data-act="reset">${icon('refresh')}恢复内置样例</button></div>
 <label>选择文件（≤ 3 MB，最多 10,000 行）<input id="file" type="file" accept=".csv,text/csv"></label><div id="preview" class="note">mature 为 0 时暂缓诊断，为 1 表示回传已齐。只使用脱敏或模拟数据。</div>
 <div class="sub">确认后替换当前会话的数据，刷新页面将恢复内置样例。复核历史保存在浏览器，使用本机服务时也写入本机数据库。</div>
 <button id="confirm" class="btn primary" disabled data-act="apply">确认导入并诊断</button>`)
}
function reset(dataRows,name,key){
 lastRun=null;askText=suggestions[0];askError='';runToken++
 rows=dataRows;source=name;batch=key;channel=query=filter='';days=14;page='home';modal.close();render();window.scrollTo(0,0)
}
function help(){
 show('使用指南',`<h3>用三分钟复盘一批广告</h3><p>1. 在总览切换指标。所有周期从文件最后一个自然日向前计算，比较相邻等长周期，聚合后再计算比率。</p>
 <p>2. 点开「星海远征 · 安卓拓量」，对比 CPC 和 CVR。再查看 iOS 计划，解释为什么回传未齐时需要等待。</p>
 <p>3. 保存复核决定，前往投放报告复制结论或打印为 PDF。模拟预算不会影响媒体账户。</p>
 <div class="note">CPA = 消耗 ÷ 激活，CTR = 点击 ÷ 展示，CPC = 消耗 ÷ 点击，CVR = 激活 ÷ 点击，D1 ROAS = 激活后 24 小时归因收入 ÷ 消耗。分母为 0 时显示 —。</div>
 <p class="sub">复核记录在本机最多保留 200 条。刷新恢复默认阈值及样例。在支持内容摘要的浏览器中，重新导入完全相同的数据可匹配历史。</p><button data-go="rules" class="btn">查看诊断规则</button>`)
}
document.addEventListener('change',async e=>{
 const el=e.target
 if(el.id==='file'){
  const f=el.files[0],box=$('#preview'),btn=$('#confirm')
  pending=null;btn.disabled=true
  if(!f)return
  try{
    if(f.size>3*1024*1024||!f.name.toLowerCase().endsWith('.csv'))throw Error('只支持 3 MB 以内的 CSV 文件')
    const items=Core.parse(await f.text())
    if(el.files[0]!==f||!el.isConnected)return
    const key=await ReviewStore.batchFor(items)
    if(el.files[0]!==f||!el.isConnected)return
    pending={items,name:f.name,key}
    const a=Core.analyze(items,14,'',t)
    box.className='note';box.textContent=items.length+' 行通过校验。截止 '+a.end+' 的近 14 天包含 '+a.plans.length+' 条计划，消耗 '+fmt('spend',a.a.spend)+'。'
    btn.disabled=false
  }catch(err){if(el.files[0]===f){box.className='note notice';box.textContent=err.message+'。原数据未变。'}}
  return
 }
 if(el.id==='channel')channel=el.value
 else if(el.id==='days')days=Number(el.value)
 else if(el.id==='filter'){filter=el.value;$('#table').innerHTML=table(true);return}
 else return
 render()
})
document.addEventListener('input',e=>{if(e.target.id==='query'){query=e.target.value;$('#table').innerHTML=table(true)}})
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id==='pilotForm'){startPilot($('#pilotQuery').value);render();return}
 if(e.target.id==='rules'){
  t=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)/(k==='minRoas'?100:1)]))
  page='home';render();toast('阈值已更新，本期数据已重算');return
 }
 if(e.target.id!=='review')return
 const p=active,select=$('#decision'),note=$('#memo').value.trim()
 if(select.value==='reject'&&!note){$('#memo').setCustomValidity('请填写驳回原因');$('#memo').reportValidity();$('#memo').oninput=()=>$('#memo').setCustomValidity('');return}
 const change=p.proposed!==p.budget&&select.value==='accept'
 const log=ReviewStore.make({batch_id:batch,period:[data.start,data.end],thresholds:{...t},campaign:p.campaign,
    channel:p.channel,source,range:range(),rule:p.rule,decision:select.value,status:select.selectedOptions[0].text,
    action:change?'模拟日预算 '+fmt('budget',p.budget)+' 调至 '+fmt('budget',p.proposed):'预算不变',
    note,evidence:evidence(p),mode:modal.dataset.mode,time:new Date().toLocaleString('zh-CN',{hour12:false})},reviewsAPI)
 audit=[log,...audit].slice(0,200)
 let msg=ReviewStore.store(audit)?'复核已保存到浏览器，未修改媒体预算':'浏览器限制存储，本次记录仅会话有效'
 if(reviewsAPI)void syncReviews()
 modal.close();render();toast(msg)
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act],[data-go],[data-metric],[data-id],[data-sort],[data-case],[data-lab],[data-caseview],[data-probe],[data-question],[data-investigate],[data-replay]')
 if($('aside.open')&&!e.target.closest('aside')&&!e.target.closest('[data-act="menu"]')){$('aside').classList.remove('open');return}
 if(!el)return
 const d=el.dataset
 if(d.act==='dailyOpen'){page='pilot';startPilot(suggestions[0]);render();return}
 if(pilotClick(d))return
 if(d.lab){viewLab=d.lab;render();return}
 if(d.caseview)return explainCase(d.caseview)
 if(d.probe!=null)return explainProbe(d.probe)
 if(d.act==='evidence')return download('adpilot-eval.json',JSON.stringify(Evidence,null,2),'application/json')
 if(d.case){switchCase(d.case,!!el.closest('.caseTabs'));return}
 if(d.act==='resetcase'){reset(Core.sample(),'内置样例','demo');t={...Core.limits};page='compare';render();return}
 if(d.go){if(d.go==='pilot'){lastRun=null;askError=''}modal.close();page=d.go;query=filter='';render();window.scrollTo(0,0);return}
 if(d.metric){metric=d.metric;render();return}
 if(d.sort){desc=order===d.sort?!desc:true;order=d.sort;$('#table').innerHTML=table(page==='list');return}
 if(d.id!=null){detail(data.plans[Number(d.id)]);return}
 if(d.act!=='menu')$('aside').classList.remove('open')
 switch(d.act){
  case 'menu':$('aside').classList.toggle('open');break
  case 'close':modal.close();break
  case 'help':help();break
  case 'assist':await assist();break
  case 'import':if(inScenario())toast('请先恢复原始样例再导入文件');else importer();break
  case 'sample':download('adpilot.csv',Core.csv(Core.sample()),'text/csv');break
  case 'reset':reset(Core.sample(),'内置样例','demo');break
  case 'apply':if(pending)reset(pending.items,pending.name,pending.key);break
  case 'export':{
   const list=selected(true)
   if(!list.length){toast('当前没有可导出的计划');return}
   const keys=new Set(list.map(p=>p.k))
   download('adpilot-'+(inScenario()?batch+'-':'')+data.end+'.csv',Core.csv(data.current.filter(r=>keys.has(JSON.stringify([r.channel,r.campaign])))),'text/csv');break
  }
  case 'sync':
   if(!reviewsAPI)toast('服务未连接，请恢复本机服务后刷新')
   else void syncReviews()
   break
  case 'audit':download('adpilot-review.json',JSON.stringify(audit,null,2),'application/json');break
  case 'defaults':t={...Core.limits};render();toast('已恢复默认阈值');break
  case 'md':download('adpilot-report-'+data.end+'.txt',$('#doc').innerText);break
  case 'print':window.print();break
  case 'copy':try{await navigator.clipboard.writeText($('#doc').innerText);toast('已复制投放报告')}catch{show('手动复制','<textarea readonly rows="12">'+esc($('#doc').innerText)+'</textarea>');$('dialog textarea').select()}break
 }
})
window.addEventListener('resize',chart)
render()
if(['localhost','127.0.0.1'].includes(location.hostname)&&location.protocol==='http:'){
 fetch('/api/health').then(r=>r.json()).then(async r=>{
   if(r.service!=='adpilot')return
   api=true;toolModel=!!r.tools;localModel=!!r.local_model;online=r.model;reviewsAPI=!!r.reviews
   if(reviewsAPI){
     try{const remote=await ReviewStore.loadRemote();audit=ReviewStore.merge(audit,remote);ReviewStore.store(audit)}
     catch{toast('无法读取本机数据库，已保留浏览器记录')}
   }
   if(!modal.open&&['home','done','scan','report'].includes(page))render()
 }).catch(()=>{})
}

