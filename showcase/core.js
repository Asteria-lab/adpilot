/* One row per channel, campaign and calendar day. Currency is summed in cents. */
const Core = (() => {
  const fields = 'date,channel,campaign,creative,impressions,clicks,activations,spend,revenue,budget,mature'.split(',')
  const limits = {target:50,minClicks:100,minSpend:500,minRoas:0.6}
  const ratio = (n,d) => d ? n/d : null
  const shift = (date,days) => new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10)
  const sum = rows => {
    const total = k => rows.reduce((s,r)=>s+Math.round(100*r[k]),0)/100
    const [impressions,clicks,activations,spend,revenue]=fields.slice(4,9).map(total)
    return {impressions,clicks,activations,spend,revenue,ctr:ratio(clicks,impressions),cvr:ratio(activations,clicks),
      cpc:ratio(spend,clicks),cpa:ratio(spend,activations),roas:ratio(revenue,spend)}
  }
  const key = r=>JSON.stringify([r.channel,r.campaign])
  function sample(){
    // Channel, title, one representative creative, daily budget, base volume, previous/current CPA, D1 ROAS
    const plans=[
      ['巨量引擎','星海远征 · 安卓拓量','舰队集结 15s',5800,70,40,64,.38],
      ['腾讯广告','星海远征 · iOS 拉新','星际跃迁 30s',3600,34,46,78,.24],
      ['快手磁力','萌宠小镇 · 新素材测试','猫咪厨房 12s',400,0,35,39,.52],
      ['巨量引擎','萌宠小镇 · 核心人群','小院改造 20s',4000,98,35,31,.94],
      ['腾讯广告','秘境旅人 · 兴趣定向','双人探险 15s',3000,43,44,47,.66],
      ['快手磁力','秘境旅人 · 安卓常规','雪原寻宝 18s',2500,37,41,43,.72],
      ['巨量引擎','星海远征 · 预约回流','星球重建 25s',1800,30,45,42,.69],
      ['腾讯广告','萌宠小镇 · 泛人群','花园日记 10s',2200,38,39,41,.74]
    ]
    const wave=[.74,.92,.85,1.01,.97,.8,.87,.99,.89,.94,.83,1,.9,.88,
                 .79,.94,.89,1.06,.88,.93,1.01,.94,1.13,1.02,.98,1.09,1.04,1.17]
    let rows=[]
    for(let d=0;d<28;d++) plans.forEach(([channel,campaign,creative,budget,volume,old,now,ret],i)=>{
      const recent=d>=14
      const activations=i===2 ? (d%5===0?1:0) : Math.round(volume*(wave[d]+.07*Math.sin(1.4*d+i)))
      const spend=i===2 ? 26+d%7 : activations*(recent?now:old)
      const clicks=i===2 ? (3+d%3) : Math.round(spend/(3.2+.3*Math.cos(d+i)+.08*i))
      const impressions=Math.round(clicks/((i===4&&recent?.011:.023+i*.00075)*(1+.09*Math.sin(i+d))))
      const revenue=Math.round(spend*(ret+(recent?0:(i===0||i===1?.38:-.04))+.035*Math.sin(d+i))*100)/100
      rows.push({date:shift('2026-12-24',d-27),channel,campaign,creative,impressions,clicks,activations,spend,revenue,budget,mature:i===1&&d===27?0:1})
    })
    return rows
  }
  const rules={
    delay:['回传未齐','暂缓判断','等待归因窗口结束，核对渠道与归因平台的激活数。补齐数据后重跑。','补齐回传'],
    small:['样本不足','继续观察','保持小流量观察，达到最低点击与消耗门槛后再做判断。','补足样本'],
    zero:['零激活','优先排查','先用测试设备核对下载、激活事件和回传链路，确认数据完整后再评估止损。','核验事件'],
    cost:['成本超标','优先排查','先核对激活回传和商店转化，再用同人群对照素材验证。若连续超标，可模拟下调日预算 10%。','复核成本'],
    return:['回收偏低','排查付费','分渠道核对首日付费人数与客单价，检查付费事件去重。','排查回收'],
    fatigue:['点击率下滑','对照测试','在相同人群与版位下替换首帧，观察 CTR 与激活成本是否一起改善。','测试素材'],
    scale:['可测试放量','小步验证','保留对照组，模拟提高日预算 10%。次日检查新增量成本与 D1 回收。','验证放量'],
    steady:['表现平稳','保持观察','维持当前策略，次日复核成本与回收。','例行观察']
  }
  function decide(a,b,ready,t) {
    if(!ready) return 'delay'
    if(a.clicks<t.minClicks||a.spend<t.minSpend) return 'small'
    if(a.activations===0) return 'zero'
    if(a.cpa>t.target) return 'cost'
    if(a.roas<t.minRoas) return 'return'
    if(b&&b.clicks>=t.minClicks&&b.spend>=t.minSpend&&b.ctr>0&&a.ctr<b.ctr*.75) return 'fatigue'
    if(a.cpa<=t.target*.8&&a.roas>=t.minRoas*1.25&&a.activations>=30) return 'scale'
    return 'steady'
  }
  function analyze(rows,days=14,channel='',t=limits){
    const end=rows.reduce((d,r)=>r.date>d?r.date:d,''), start=shift(end,1-days), prior=shift(start,-days)
    const subset=rows.filter(r=>(!channel||r.channel===channel)&&r.date>=prior)
    const current=subset.filter(r=>r.date>=start), before=subset.filter(r=>r.date<start)
    const groups=new Map()
    for(const r of current){const k=key(r); if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
    const plans=[...groups].map(([k,g])=>{
      const prev=before.filter(r=>key(r)===k)
      const ready=g.every(r=>r.mature===1)
      const b=prev.length===days&&prev.every(r=>r.mature===1)&&g.length===days?sum(prev):null
      const a=sum(g),rule=decide(a,b,ready,t)
      const last=g.reduce((p,q)=>p.date>q.date?p:q)
      return {...last,k,a,b,rule,ready,count:g.length,proposed:Math.round(last.budget*(rule==='cost'?.9:rule==='scale'?1.1:1)*100)/100}
    }).sort((p,q)=>q.a.spend-p.a.spend)
    const series=Array.from({length:days},(_,i)=>{
      const date=shift(start,i),pdate=shift(prior,i)
      const arr=current.filter(r=>r.date===date),old=before.filter(r=>r.date===pdate)
      return {date,pdate,a:arr.length?sum(arr):null,b:old.length?sum(old):null}
    })
    const complete=series.every(x=>x.a&&x.b)
    return {end,start,prior,days,current,plans,series,a:sum(current),b:complete?sum(before):null,
      delayed:plans.filter(p=>!p.ready).length,incomplete:plans.filter(p=>p.count!==days).length}
  }
  function csv(rows){
    const escape=x=>'"'+String(x).replaceAll('"','""')+'"'
    return [fields.join(','),...rows.map(r=>fields.map(f=>escape(r[f])).join(','))].join('\r\n')
  }
  function splitLine(s,n){
    let items=[],v='',quoted=false,closed=false
    for(let i=0;i<s.length;i++){
      const ch=s[i]
      if(quoted){
        if(ch==='"'){if(s[i+1]==='"'){v+='"';i++}else{quoted=false;closed=true}}else v+=ch
      }else if(ch===','){items.push(v.trim());v='';closed=false}
      else if(ch==='"'&&!v&&!closed)quoted=true
      else if(closed||ch==='"')throw Error('第 '+n+' 行引号位置有误')
      else v+=ch
    }
    if(quoted)throw Error('第 '+n+' 行引号未闭合，不支持单元格内换行')
    return [...items,v.trim()]
  }
  function parse(text){
    const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
    const head=splitLine(lines.shift(),1)
    if(head.length!==fields.length||fields.some(f=>!head.includes(f)))throw Error('表头需包含模板中的全部 11 列，不能重复或增列')
    if(!lines.length||lines.length>10000)throw Error('请导入 1 至 10,000 行明细')
    const seen=new Set(),creatives=new Map()
    return lines.map((line,i)=>{
      const fail=m=>{throw Error('第 '+(i+2)+' 行 · '+m)}
      const values=splitLine(line,i+2)
      if(values.length!==head.length)fail('列数与表头不一致')
      const r=Object.fromEntries(head.map((k,j)=>[k,values[j]]))
      if(!/^20\d\d-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||shift(r.date,0)!==r.date)fail('日期无效，请用 YYYY-MM-DD')
      for(const f of fields.slice(1,4))if(!r[f]||r[f].length>60||/^[=+\-@]|[\x00-\x1f\ufffd]/.test(r[f]))fail(f+' 需为 1–60 字的有效名称')
      for(const f of fields.slice(4)){
        const re=['spend','revenue','budget'].includes(f)?/^\d+(\.\d{1,2})?$/:/^\d+$/
        if(!re.test(r[f])||Number(r[f])>1e9)fail(f+' 需为非负数，次数为整数，金额最多两位小数，上限 10 亿')
        r[f]=Number(r[f])
      }
      if(r.mature>1||r.budget===0)fail('mature 取 0 或 1，日预算必须大于 0')
      if(r.clicks>r.impressions||r.activations>r.clicks)fail('须满足 展示 ≥ 点击 ≥ 激活')
      const k=key(r)
      if(seen.has(r.date+k))fail('同日、同渠道、同计划重复')
      if(creatives.has(k)&&creatives.get(k)!==r.creative)fail('本版每条计划仅支持一个素材，请按素材拆分计划名')
      creatives.set(k,r.creative);seen.add(r.date+k)
      if(creatives.size>100)fail('单批最多支持 100 条计划')
      return r
    })
  }
  const scenarios=Object.freeze({
    demo:'原始样例', 'scenario-A':'情景 A · 确认回传', 'scenario-B':'情景 B · 补齐数据'
  })
  // 每次从独立的内置副本开始，不接受导入行。只有一个日期、渠道、计划允许变更。
  function scenario(id){
    if(!Object.hasOwn(scenarios,id))throw Error('未知情景')
    const copy=sample()
    const changed=copy.filter(r=>r.channel==='腾讯广告'&&r.campaign==='星海远征 · iOS 拉新'&&r.date==='2026-12-24')
    if(changed.length!==1)throw Error('无法唯一确定回传行')
    const r=changed[0]
    if(id!=='demo')r.mature=1
    if(id==='scenario-B'){
      r.activations+=300
      r.revenue=Math.round(r.revenue*100+1500000)/100
    }
    if(r.activations>r.clicks)throw Error('补齐激活不能超过点击')
    return copy
  }
  function compare(){
    return Object.entries(scenarios).map(([id,label])=>{
      const summary=analyze(scenario(id),14,'',limits)
      const plan=summary.plans.find(p=>p.channel==='腾讯广告'&&p.campaign==='星海远征 · iOS 拉新')
      return {id,label,plan}
    })
  }
  const hypothetical=id=>id==='scenario-A'||id==='scenario-B'
  return {fields,limits,shift,sum,ratio,sample,rules,decide,analyze,csv,parse,scenarios,scenario,compare,hypothetical}
})()
if(typeof module!=='undefined') module.exports=Core

