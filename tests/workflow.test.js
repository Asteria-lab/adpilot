const test=require('node:test'),a=require('node:assert/strict')
const c=require('../web/core'), w=require('../web/workflow'),records=require('../web/recorded')
const rows=c.sample(),run=(q,r=rows)=>w.run(q,r)
for(const [i,rec] of records.entries())test('TRAE 记录 '+i+' '+rec.q,()=>{
 const p=w.plan(rec.q,rows), calls=w.calls(p)
 a.equal(p.kind,rec.kind)
 calls.forEach((r,i)=>r.function.name=rec.tools[i])
 if(i===0)a.throws(()=>w.execute(rows,calls),/顺序/)
 else a.deepEqual(w.execute(rows,calls).trace.map(x=>x.call.function.name),rec.tools)
})
for(const [q,days,channel,key] of [
 ['今天花了多少钱',1,'','spend'],['近七天抖音的激活成本',7,'巨量引擎','cpa'],
 ['近14天腾讯广告ROAS',14,'腾讯广告','roas'],['快手近一周激活数',7,'快手磁力','activations'],
 ['近两周点击率',14,'','ctr'],['近7天点击成本',7,'','cpc'],['今天曝光多少',1,'','impressions'],
 ['近14天的收入',14,'','revenue'],['快手转化率',14,'快手磁力','cvr'],['最新一天点击量',1,'','clicks']
])test(q,()=>{
 const r=run(q)
 a.equal(r.plan.days,days);a.equal(r.plan.channel,channel);a.equal(r.plan.metric,key)
 a.deepEqual(r.trace[0].output.totals,c.analyze(rows,days,channel).a)
})
for(const q of ['近30天消耗','近7天和14天的收入','把预算调到100元','执行SQL查询','昨天的消耗','哪个渠道最好','近7天百度消耗','腾讯和巨量的花费','前0条消耗排名','生成近7天日报','「不存在」的消耗'])test('澄清或拒绝 '+q,()=>a.throws(()=>run(q)))
test('日报按最后一个自然日，未齐时禁止比较',()=>{
 const r=run('日报')
 a.equal(r.trace.length,4);a.equal(r.trace[0].output.totals.spend,19496)
 a.equal(r.trace[0].output.totals.activations,409);a.match(r.text,/暂估/)
 a.equal(r.prior,'');a.ok(r.stats.every(x=>x.old==='—'))
 a.equal(r.evidence[0].status,'回传未齐');a.equal(r.trace[3].output.channels,3)
})
test('补齐后对照前日',()=>{
 const r=run('生成日报',c.scenario('scenario-A'))
 a.equal(r.prior,'2026-12-23 至 2026-12-23')
 a.equal(r.stats[0].old,'¥'+c.sum(rows.filter(x=>x.date==='2026-12-23')).spend.toFixed(2))
})
test('渠道消耗最高',()=>a.match(run('近7天哪个渠道花钱最多').body,/巨量引擎，¥64424/))
test('按游戏过滤，不改变全表截止日',()=>{
 const r=run('星海远征近7天的消耗')
 a.equal(r.trace[0].output.rows,21)
 a.throws(()=>run('今天腾讯的消耗',rows.filter(x=>x.date!=='2026-12-24'||x.channel!=='腾讯广告')))
})
test('不将回传未齐列为成本超标',()=>a.deepEqual(run('近14天哪些计划成本超标').evidence.map(x=>x.name),['星海远征 · 安卓拓量']))
test('排名忽略零分母',()=>{const r=run('今日CPA最低的计划',rows.map(x=>({...x,activations:0})));a.equal(r.evidence.length,0);a.doesNotMatch(r.text,/NaN|Infinity/)})
test('缺日数据不推断成本',()=>{
 const r=run('近7天巨量引擎有哪些异常',rows.filter(x=>x.date!=='2026-12-22'||!x.campaign.includes('安卓拓量')))
 a.equal(r.prior,'');a.ok(r.evidence.some(x=>x.status==='缺少日期'))
})
test('上一周期渠道计划集合不同则暂停环比',()=>{
 a.equal(run('近7天快手消耗',rows.filter(x=>x.date!=='2026-12-15'||!x.campaign.includes('安卓常规'))).prior,'')
})
test('未知工具、重复字段、错序、伪造引用、额外键与超限均拒绝',()=>{
 for(const mutate of [l=>l[0].function.name='toString',l=>l[2].function.name='write_budget',l=>l.reverse(),l=>l.pop(),l=>l.push(l[0]),l=>l[1].function.arguments='{"ref":"c2"}',l=>l[1].function.arguments='{"ref":"c2","ref":"c1"}',l=>l[0].function.arguments=l[0].function.arguments.replace('{','{"sql":"x",'),l=>l[1].id='c1']){
  const calls=w.calls(w.plan('生成日报',rows));mutate(calls);a.throws(()=>w.execute(rows,calls))
 }
})
test('执行不改变原数据和阈值',()=>{run('生成投放日报');a.deepEqual(rows,c.sample());a.equal(c.limits.target,50)})
test('CPA 有序替换贡献之和等于总差额',()=>{
 const r=run('近14天安卓拓量CPA为什么上涨？')
 const {change,price,conversion}=r.trace.at(-1).output
 a.equal(change,24);a.ok(price<0&&conversion>24)
 a.ok(Math.abs(price+conversion-change)<1e-9)
})
test('延迟时不推断成本原因',()=>{
 const x=run('腾讯广告近14天CPA为什么上涨')
 a.equal(x.trace.at(-1).output.state,'insufficient')
 a.match(x.body,/暂不拆解/)
})
test('不把其他指标错误拆成CPA',()=>a.throws(()=>run('为什么收入下降了')))
