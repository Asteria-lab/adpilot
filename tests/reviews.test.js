const test=require('node:test')
const assert=require('node:assert/strict')
global.Core=require('../web/core.js')
const R=require('../web/reviews.js')
const fixture={batch_id:'demo',channel:'腾讯广告',campaign:'计划',
    period:['2026-12-11','2026-12-24'],thresholds:Core.limits,decision:'watch',rule:'delay'}
test('复核标识隔离情景、周期、阈值、规则版本',()=>{
  const before=R.make(fixture,false)
  for(const changes of [{batch_id:'scenario-A'},{period:['2026-12-24','2026-12-24']},
    {thresholds:{...Core.limits,target:70}}])assert.notEqual(before.stamp,R.make({...fixture,...changes},false).stamp)
  assert.notEqual(before.stamp,R.stamp('demo',fixture.period,Core.limits,'v2'))
})
test('同一份 CSV 重新排序仍可匹配，改变收入则建立新批次',async()=>{
 const rows=Core.sample(),id=await R.batchFor(rows)
 assert.equal(await R.batchFor(rows.reverse()),id)
 rows[0].revenue+=.01
 assert.notEqual(await R.batchFor(rows),id)
})
test('断线保留待发送状态，重试保持原请求编号',async()=>{
 global.location={protocol:'http:',hostname:'127.0.0.1'}
 const item=R.make(fixture,true),id=item.request_id,old=global.fetch
 try{
  global.fetch=async()=>{throw Error('offline')}
  assert.equal(await R.transfer(item),false)
  assert.equal(item.sync,'pending')
  global.fetch=async(url,opts)=>({ok:true,json:async()=>({request_id:JSON.parse(opts.body).request_id,id:23})})
  assert.equal(await R.transfer(item),true)
  assert.equal(item.sync,'saved')
  assert.equal(item.request_id,id)
  assert.equal(item.id,23)
  assert.equal('sync' in R.payload(item),false)
 }finally{global.fetch=old}
})
test('历史合并去重且保留本地未同步复核',()=>{
 const sent=R.make(fixture,true),pending=R.make(fixture,true)
 const server={...sent,id:1,sync:'saved'}
 assert.deepEqual(R.merge([pending,sent],[server]),[pending,server])
})
test('离线模式禁止请求后端',async()=>{
 global.location={protocol:'file:',hostname:''}
 const item=R.make(fixture,false)
 assert.equal(item.sync,'local')
 assert.equal(await R.transfer(item),false)
 assert.deepEqual(await R.loadRemote(),[])
})

