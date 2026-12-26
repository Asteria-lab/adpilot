const {test}=require('node:test')
const a=require('node:assert/strict'),c=require('../web/core'),fs=require('node:fs'),path=require('node:path')
for(const id of ['demo','scenario-A','scenario-B']){
 test('逐行比对独立样例 '+id,()=>{
  const f=path.join(__dirname,'../sample',(id==='demo'?'adpilot':id)+'.csv')
  const actual=c.scenario(id)
  a.equal(actual.length,224)
  a.deepEqual(actual,c.parse(fs.readFileSync(f,'utf8')))
 })
}
test('返回独立副本',()=>{
 const original=c.sample()
 c.scenario('scenario-B')[0].spend=0
 a.deepEqual(c.scenario('demo'),original)
 a.deepEqual(c.scenario('scenario-B')[0],original[0])
})
test('回传优先于成本和回收',()=>{
 const plans=c.compare().map(x=>x.plan)
 a.deepEqual(plans.map(x=>x.rule),['delay','cost','steady'])
 a.deepEqual(plans.map(x=>x.ready),[false,true,true])
 a.deepEqual(plans.map(x=>x.a.cpa.toFixed(2)),['78.00','78.00','47.73'])
 a.deepEqual(plans.map(x=>(100*x.a.roas).toFixed(2)),['24.14','24.14','64.80'])
})
test('只改最后一天一条记录',()=>{
 const original=c.sample()
 for(const id of ['scenario-A','scenario-B']){
  const changed=c.scenario(id).filter((r,i)=>r.mature!==original[i].mature)
  a.equal(changed.length,1)
  const r=changed[0]
  a.deepEqual([r.channel,r.date,r.campaign],['腾讯广告','2026-12-24','星海远征 · iOS 拉新'])
  a.ok(r.activations<=r.clicks)
 }
})
test('未知情景拒绝处理',()=>{for(const id of ['csv','toString','__proto__'])a.throws(()=>c.scenario(id))})
test('假设标识与原始样例隔离',()=>a.deepEqual(['demo','scenario-A','scenario-B','csv'].map(c.hypothetical),[false,true,true,false]))
