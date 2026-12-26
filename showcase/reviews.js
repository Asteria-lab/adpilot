// 用本机 FastAPI 保存复核。静态入口仅写浏览器，不主动上传原始 CSV。
const ReviewStore = (() => {
  const storageKey='adpilot-v1-log'
  const onDevice=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)
  const uid=()=>globalThis.crypto?.randomUUID?.()||'review_'+Date.now()+'_'+Math.random().toString(36).slice(2)
  const read=()=>{
    try{
      const arr=JSON.parse(localStorage.getItem(storageKey)||'[]')
      return Array.isArray(arr)?arr.filter(x=>x&&Object.hasOwn(Core.rules,x.rule)).slice(0,200):[]
    }catch{return []}
  }
  const store=items=>{
    try{localStorage.setItem(storageKey,JSON.stringify(items.slice(0,200)));return true}
    catch{return false}
  }
  // 数据行和字段顺序不影响身份，阈值及周期另行比较。
  async function batchFor(rows){
    if(!globalThis.crypto?.subtle)return 'csv-'+uid()
    const normalized=rows.map(row=>JSON.stringify(Core.fields.map(f=>row[f]))).sort().join('\n')
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized))
    return 'csv-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
  }
  const stamp=(batch_id,period,t,version='v1')=>JSON.stringify([batch_id,...period,t.target,t.minSpend,t.minClicks,t.minRoas,version])
  const display=r=>({...r,k:JSON.stringify([r.channel,r.campaign]),target:r.thresholds.target,
    stamp:stamp(r.batch_id,r.period,r.thresholds,r.rule_version)})
  const make=(data,server)=>display({...data,rule_version:'v1',request_id:uid(),sync:server?'pending':'local'})
  const payload=({stamp,k,target,sync,id,created_utc,...body})=>body
  async function transfer(item){
    if(!onDevice()||item.sync!=='pending')return false
    try{
      const res=await fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload(item)),signal:AbortSignal.timeout(5000)})
      if(!res.ok)return false
      const receipt=await res.json()
      if(receipt.request_id!==item.request_id||!Number.isInteger(receipt.id))return false
      Object.assign(item,receipt,{sync:'saved'})
      return true
    }catch{return false}
  }
  async function loadRemote(){
    if(!onDevice())return []
    const res=await fetch('/api/reviews?limit=200',{cache:'no-store',signal:AbortSignal.timeout(5000)})
    if(!res.ok)throw Error('复核服务暂时不可用')
    return (await res.json()).items.map(r=>display({...r,sync:'saved'}))
  }
  function merge(local,remote){
    const ids=new Set(remote.map(r=>r.request_id))
    const left=local.filter(r=>!ids.has(r.request_id))
    return [...left.filter(r=>r.sync==='pending'),...remote,...left.filter(r=>r.sync!=='pending')].slice(0,200)
  }
  return {read,store,stamp,make,transfer,loadRemote,merge,batchFor,payload}
})()
if(typeof module!=='undefined')module.exports=ReviewStore

