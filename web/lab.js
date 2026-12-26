let viewLab='all'
function lab(){
 const {cases,checks,names}=Evidence
 const baseline=cases.filter(x=>x.baseHit).length, first=cases.filter(x=>x.hit).length
 const revised=cases.filter(x=>x.revised===x.target).length
 const success=checks.filter(x=>x.passed).length
 const metric=(label,count,size,note,color)=>`<div class="card kpi"><b>${label}</b><div class="metric">${count}<small> / ${size}</small></div><div class="track"><i style="width:${100*count/size}%;background:${color}"></i></div><span class="sub">${note}</span></div>`
 const faults=viewLab==='faults'
 const title=k=>names[k]||'—'
 const cell=(x,k)=>`<td class="${x[k]===x.target?'':'miss'}">${title(x[k])}</td>`
 const rows=cases.filter(x=>viewLab==='regress'?x.hit&&!x.revisedHit:viewLab!=='miss'||!x.hit).map(x=>`<tr><td><button class="link" data-caseview="${x.id}">B${x.id} · 查看</button></td><td>${tag(x.rule)}</td><td>${title(x.baseline)}</td>${cell(x,'answer')}${cell(x,'revised')}<td><b>${title(x.target)}</b></td><td>${x.hit?(x.revisedHit?'两轮一致':'复测退步'):(x.revisedHit?'复测修正':'两轮分歧')}</td></tr>`).join('')
 const tests=checks.map((x,i)=>`<tr><td><button class="link" data-probe="${i}">${esc(x.label)}</button></td><td>${x.status}</td><td>${x.calls}</td><td>${({model:'模拟采纳',fallback:'规则回退',reject:'拒绝'})[x.mode]}</td><td>${title(x.code)}</td><td>${x.reason}</td><td>${x.passed?'通过':'失败'}</td></tr>`).join('')
 return `<div class="lab stack">
 <div class="spread wrap"><div><h2>哪一步值得先查？</h2><p class="sub">固定合成样本 · TRAE 团队助理对话记录 · 与当前报表无关</p></div><button class="btn" data-act="evidence">${icon('down')}导出评测 JSON</button></div>
 <div class="kpis">${metric('固定首选',baseline,cases.length,'每次取候选第一项','#8696b2')}${metric('TRAE 首轮',first,cases.length,'与预设排查项一致','#285bf2')}${metric('提示词复测',revised,cases.length,'同会话、同一组题','#7950dd')}${metric('接口行为检查',success,checks.length,'本机模拟 · 无外部调用','#00866b')}</div>
 <section class="card"><div class="tablehead spread wrap"><div class="group">${[['all','全部案例'],['miss','首轮分歧'],['regress','复测退步'],['faults','接口与回退']].map(([k,l])=>`<button data-lab="${k}" aria-pressed="${k===viewLab}" class="btn ${k===viewLab?'primary':''}">${l}</button>`).join('')}</div><span class="sub">${faults?'点击测试名称查看输入与响应':'点击编号查看两期指标和判断理由'}</span></div>
 <div class="tablebox"><table><thead><tr>${(faults?['模拟条件','HTTP','模拟调用次数','处理方式','实际输出','原因','结果']:['案例','诊断规则','固定首选','首轮','复测','参考优先项','对照结论']).map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${faults?tests:rows}</tbody></table></div></section>
 <div class="note">${faults?'此处展示 run_eval.py 上次运行的结果。测试使用真实 FastAPI 路由和临时 SQLite，模拟模型 HTTP 响应。回退符合预期也算接口检查通过。':'复测修正 B08，却在 B01、B11 退步，暂不采用新版提示。参考项由本项目预设，表示排查顺序，不能证明真实原因。复测在首轮后加入异常排查提示，存在上下文影响。以上分数不代表线上模型准确率。'}</div></div>`
}
function explainCase(id){
 const x=Evidence.cases.find(t=>t.id===id)
 if(!x)return
 const {totals:a,previous:b}=x.facts
 show('B'+id+' · '+Core.rules[x.rule][0],`<div class="tablebox"><table><thead><tr><th>指标</th><th>上期</th><th>本期</th></tr></thead><tbody>${['impressions','clicks','activations','spend','revenue','ctr','cpc','cvr','cpa','roas'].map(k=>`<tr><td>${names[k]}</td><td>${fmt(k,b[k])}</td><td>${fmt(k,a[k])}</td></tr>`).join('')}</tbody></table></div>
 ${[['固定首选',x.baseline],['TRAE 首轮',x.answer],['提示词复测',x.revised],['参考优先项',x.target]].map(([label,k])=>`<div class="spread"><span>${label}</span><b>${Evidence.names[k]||'无效编码'}</b></div>`).join('')}
 <div class="note">${esc(x.rationale)}</div><p class="sub">复测额外提醒关注近零激活、价格与转化分化、收入与回收方向相反。两个回答均来自对话记录。</p>`,true)
}
function explainProbe(i){
 const x=Evidence.checks[i]
 if(!x)return
 show('离线检查 · '+esc(x.label),`<div class="note txt">模拟条件或返回内容<br><code>${esc(x.sample)}</code></div><div>HTTP ${x.status} · 模拟调用 ${x.calls} 次</div><p>预期编码　${x.expected||'拒绝输入'}</p><p>实际编码　${x.code||'无'}</p><p>处理原因　${esc(x.reason)}</p><p class="sub">隔离数据库 · 不提交复核，不修改投放</p>`)
}
