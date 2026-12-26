const suggestions=['生成投放日报','近7天各渠道消耗排名','近14天哪些计划成本超标','腾讯广告近7天CPA是多少','近14天安卓拓量CPA为什么上涨？']
let toolModel=false
let askText=suggestions[0],lastRun=null,askError='',origin='本地规则',runToken=0
function startPilot(q,external){
 askText=q.trim();lastRun=null;askError='';origin='本地规则';runToken++
 try{
  const p=Pilot.plan(askText,rows)
  const requests=Pilot.calls(p)
  if(external){
    if(external.kind!==p.kind||!Array.isArray(external.tools)||external.tools.length!==requests.length)throw Error('任务和工具计划不匹配。')
    requests.forEach((r,i)=>r.function.name=external.tools[i])
    origin='TRAE 工具选择回放'
  }
  lastRun=Pilot.execute(rows,requests,t,source)
 }catch(err){askError=external?'已拦截工具计划。'+err.message+' 请从工具规划中选择修正后的路径。':err.message}
}
function pilotPage(){
 if(!lastRun&&!askError)startPilot(askText)
 const r=lastRun
 const intro=`<section class="card pad askbox stack">
 <div class="spread wrap"><div><h2>今天先看什么？</h2><p class="sub">数据截至 ${data.end} · 默认近 14 天、全部渠道 · 只读分析</p></div><span class="badge demo">${esc(origin)}</span></div>
 <form id="pilotForm"><input id="pilotQuery" aria-label="投放问题" maxlength="160" autocomplete="off" value="${esc(askText)}" placeholder="例如，近7天巨量引擎的激活成本是多少？"><button class="btn primary" type="submit">${icon('star',17)}分析</button></form>
 <div class="group">${suggestions.map((q,i)=>`<button class="btn mini" data-question="${i}">${q}</button>`).join('')}</div>
 <details><summary>支持的问法与工具规划</summary><p class="sub">从报表最后一天向前取 1、7、14 天。可指定渠道或计划，查消耗、激活、收入、CPA、ROAS、CTR、CVR、CPC，按渠道或计划排名。日报只分析最后一天。工具仅在当前浏览器处理报表，默认不调用外部模型。</p>
 <div class="group space"><button class="btn mini" data-act="replay13">回放 TRAE 工具选择</button>${api&&batch==='demo'?'<button class="btn mini" data-act="plan13">验证本机工具协议</button>':''}${toolModel&&batch==='demo'?'<button class="btn mini" data-act="live13">请求模型规划（可能计费）</button>':''}</div></details></section>`
 if(!r)return intro+`<section class="card pad stack" role="status"><h2>需要确认分析范围</h2><p>${esc(askError)}</p><p class="sub">已停止，未生成报告或修改任何计划。</p></section>`
 const steps=r.trace.map(({step,call,output},i)=>`<details class="toolstep"><summary><b>${i+1}</b>${step} <small>${call.function.name}</small></summary><pre>${esc(JSON.stringify({id:call.id,name:call.function.name,arguments:JSON.parse(call.function.arguments),result:output},null,2))}</pre></details>`).join('')
 const cards=r.stats.slice(0,4).map(x=>`<section class="kpi card"><span class="muted">${x.label}</span><div class="metric">${x.value}</div><div class="sub">${r.prior?'上期 '+x.old+' · '+x.change:'环比 —'}</div></section>`).join('')
 const details=r.evidence.map((x,i)=>`<div class="line txt"><div class="spread wrap"><b>${esc([x.channel,x.name].filter(Boolean).join(' / '))}</b><div class="group"><span>${Pilot.labels[r.plan.metric]} ${x.value}</span><span class="badge">${esc(x.status)}</span>${x.channel&&!inScenario()&&x.status!=='缺少日期'?`<button class="link" data-investigate="${i}">查看计划</button>`:''}</div></div>${x.action?`<p class="sub">${esc(x.action)}</p>`:''}</div>`).join('')
 return intro+`<div class="spread wrap"><div><h2>${r.title}</h2><p class="sub txt">${esc(r.range)}${r.prior?'　对比 '+r.prior:''}</p></div><div class="group"><button data-act="copyPilot" class="btn mini">复制结论</button><button data-act="dlPilot" class="btn mini">下载文本</button><button data-act="tracePilot" class="btn mini">导出轨迹</button></div></div>
 ${r.note?`<div class="note notice" role="status">${esc(r.note)}</div>`:''}
 <div class="kpis">${cards}</div>
 <div class="askgrid"><section class="card pad"><h2>${r.plan.kind==='rank'?'排名明细':['summary','explain'].includes(r.plan.kind)?'指标明细':'核查清单'}</h2>
 ${r.body?`<p class="askbody txt">${esc(r.body)}</p>`:''}${details}
 <details class="space" ${['summary','explain'].includes(r.plan.kind)?'open':''}><summary>全部指标 · 汇总后计算</summary><div class="tablebox"><table><thead><tr><th>指标</th><th>本期</th><th>上期</th><th>相对变化</th></tr></thead><tbody>${r.stats.map(x=>`<tr><td>${x.label}</td><td>${x.value}</td><td>${x.old}</td><td>${x.change}</td></tr>`).join('')}</tbody></table></div></details></section>
 <section class="card pad"><div class="spread wrap"><h2>执行轨迹</h2><span class="badge steady">${r.trace.length} 步完成</span></div><p class="sub">展开查看工具参数和结果</p>${steps}<p class="sub space">${esc(origin)} · 无媒体写入权限</p></section></div>`
}
function replayPilot(){
 const tab=Recorded.map((x,i)=>`<div class="line"><div>${esc(x.q)}</div><p class="sub txt">${esc(x.tools.join(' → '))}</p><button class="link" data-replay="${i}">${i?'按此顺序运行':'验证首轮错误顺序'}</button></div>`).join('')
 show('TRAE 工具规划实验',`<p>来自团队助理的对话记录，使用当前数据本地执行。首轮先调用质量检查，缺少汇总结果，执行器将拒绝。补充依赖后再次选择。</p><div>${tab}</div>`)
}
function pilotClick(d){
 if(d.question!=null){startPilot(suggestions[Number(d.question)]);render();return true}
 if(d.replay!=null){const pick=Recorded[Number(d.replay)];modal.close();startPilot(pick.q,pick);render();return true}
 if(d.investigate!=null&&lastRun&&!inScenario()){
   const e=lastRun.evidence[Number(d.investigate)]
   days=lastRun.plan.days;channel=e.channel;page='list';query=filter='';render()
   const target=data.plans.find(x=>x.channel===e.channel&&x.campaign===e.name)
   if(target)detail(target)
   return true
 }
 if(d.act==='replay13'){replayPilot();return true}
 if(d.act==='plan13'){void verifyPlanner(false);return true}
 if(d.act==='live13'&&toolModel&&batch==='demo'){
   if(confirm('将向已配置模型发送任务类型、时间跨度和指标名，可能计费。是否仅请求一次？'))void verifyPlanner(true)
   return true
 }
 if(!lastRun)return false
 if(d.act==='dlPilot'){download('AdPilot-'+lastRun.title+'-'+data.end+'.txt',lastRun.text);return true}
 if(d.act==='tracePilot'){download('AdPilot-trace.json',JSON.stringify({source,origin,question:askText,thresholds:t,...lastRun},null,2),'application/json');return true}
 if(d.act==='copyPilot'){
   const s=lastRun.text
   Promise.resolve().then(()=>navigator.clipboard.writeText(s)).then(()=>toast('已复制分析结果')).catch(()=>show('手动复制','<textarea readonly rows="14">'+esc(s)+'</textarea>'))
   return true
 }
 return false
}
async function verifyPlanner(use_model){
 if(!api||batch!=='demo'||(use_model&&!toolModel))return
 const question=$('#pilotQuery').value.trim(),token=++runToken
 let p
 try{p=Pilot.plan(question,rows)}catch{startPilot(question);render();return}
 const {kind,metric,days}=p
 const fresh=()=>token===runToken&&page==='pilot'&&batch==='demo'&&$('#pilotQuery')?.value.trim()===question
 try{
   const res=await fetch('/api/tool-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,metric,days,use_model}),signal:AbortSignal.timeout(10000)})
   if(!res.ok)throw Error('plan')
   const result=await res.json()
   if(!fresh())return
   startPilot(question,result)
   origin=({local:'本机 API · 本地规划',fallback:'规则回退',model:'模型工具规划'})[result.mode]||'未知来源'
   if(result.mode==='fallback')toast(result.reason)
 }catch{
   if(!fresh())return
   startPilot(question);origin='本机连接异常 · 本地回退'
 }
 render()
}
