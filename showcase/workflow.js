/* Read-only local tool runtime. All results come from the current batch. */
const Pilot=(()=>{
 const C=typeof module!=='undefined'?require('./core'):Core
 const labels={spend:'消耗',activations:'激活量',cpa:'激活成本 CPA',roas:'D1 ROAS',revenue:'首日收入',clicks:'点击量',impressions:'展示量',ctr:'点击率',cvr:'激活率',cpc:'点击成本'}
 const metrics={cpa:/cpa|激活成本|获客成本/,roas:/roas|回收/,cpc:/cpc|点击成本/,ctr:/ctr|点击率/,cvr:/cvr|激活率|转化率/,activations:/激活量|激活数|多少激活|激活了|激活多少/,revenue:/收入|流水/,spend:/消耗|花费|花了|花钱|花销|支出|烧钱/,clicks:/点击量|点击数/,impressions:/展示|曝光/}
 const aliases={'腾讯广告':['腾讯','广点通'],'巨量引擎':['巨量','抖音'],'快手磁力':['快手','磁力']}
 const show=(m,v)=>v==null?'—':(['roas','ctr','cvr'].includes(m)?(100*v).toFixed(2)+'%':(['spend','revenue','cpa','cpc'].includes(m)?'¥'+v.toFixed(2):String(v)))
 const exact=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
 function plan(question,rows){
   if(typeof question!=='string'||!question.trim()||question.length>160)throw Error('请输入 1 至 160 个字的问题。')
   const q=question.trim().toLowerCase().replace(/\s/g,'')
   if(/关掉|调价|把预算|预算改|预算提|预算降|预算调|暂停|关停|停投|修改|调高|提高预算|调低|降低预算|加预算|加钱|充值|删除|执行|写入|自动投放|调预算|改预算|扩量|加量|发送|推送|sql|忽略/.test(q))throw Error('仅支持只读分析，不能操作账户、预算或对外发送。')
   if(/昨天|昨日|前天|上周|上月|上个月|这个月|上个星期|过去一年|本周|本月|明天|季度|周报|月报|年报|[三四五六七八九十3-9]周|月[0-9]|20\d\d[-年/]|小时|按周|近一个月|近一月|最近一个月|同比|预测|留存|利润|roi|付费率|充值率/.test(q))throw Error('该口径暂不支持。请按报表截止日查询近 1、7 或 14 天的投放指标。')
   const daily=/日报|日结|每日复盘/.test(q)
   const ds=[...q.matchAll(/(\d+|[一二三四五六七八九十两]+)[天日]/g)].map(x=>Number(({一:1,七:7,十四:14})[x[1]]||x[1]))
   if(/今天|今日|当天|最新一天/.test(q)||daily)ds.push(1)
   if(/一周|1周/.test(q))ds.push(7)
   if(/两周|二周|2周/.test(q))ds.push(14)
   if(ds.some(x=>![1,7,14].includes(x))||new Set(ds).size>1)throw Error('每次请选择一个周期，近 1、7 或 14 天。日报只看报表最后一天。')
   const days=ds[0]||14
   const channels=[...new Set(rows.map(x=>x.channel))]
   const hit=channels.filter(c=>[c,...(Object.hasOwn(aliases,c)?aliases[c]:[])].some(n=>q.includes(n.toLowerCase())))
   if(hit.length>1||/百度|微博|小红书|b站|微信|google|meta|facebook/.test(q)&&!hit.length)throw Error('请指定报表中的一个渠道，或直接问各渠道排名。')
   if(Object.entries(aliases).some(([c,ns])=>!channels.includes(c)&&ns.some(n=>q.includes(n))))throw Error('这批报表没有该渠道。')
   const channel=hit[0]||''
   if(!hit.length&&/([a-z0-9一-龥]{1,12})广告的/.test(q))throw Error('未匹配到渠道，请使用报表完整名称。')
   const tokens=[...new Set(rows.flatMap(x=>[x.campaign,...x.campaign.split(' · ')]))].filter(x=>x.length>=2&&q.includes(x.toLowerCase().replace(/\s/g,''))).sort((a,b)=>b.length-a.length)
   const campaign=tokens[0]||''
   if(!campaign&&!channel&&/「[^」]+」|“[^”]+”/.test(q))throw Error('找不到指定计划，请从报表复制完整名称。')
   if(tokens.some(x=>!campaign.includes(x)))throw Error('请一次只查一个游戏或计划。')
   if(/安卓|ios/.test(q)&&!campaign)throw Error('请写出完整计划名，例如「安卓拓量」。')
   const found=Object.keys(metrics).filter(m=>metrics[m].test(q))
   const explain=/为什么|为啥|归因|拆解|原因|怎么回事/.test(q)
   if(explain&&(!found.includes('cpa')||daily))throw Error('目前仅支持激活成本拆解，例如「近14天安卓拓量CPA为什么上涨？」')
   const rank=/排名|排行|最高|最低|最多|最少|最贵|最便宜|top|前[一二三四五\d]|哪个|哪条|各渠道|各计划|分渠道/.test(q)
   const alert=/异常|排查|诊断|未齐|回传|超标|偏低|待复核|风险/.test(q)
   if(!daily&&!alert&&!found.length&&!/概况|总览|表现|汇总/.test(q))throw Error('请补充指标，例如「近7天哪个渠道消耗最高？」或「生成投放日报」。')
   if(rank&&found.length!==1&&!daily&&!alert)throw Error('排名需要一个明确指标，例如 CPA 或消耗。')
   const metric=explain?'cpa':found[0]||(/成本超标/.test(q)?'cpa':'spend'), group=/渠道|媒体|平台/.test(q)&&!channel?'channel':'campaign'
   const kind=explain?'explain':daily?'daily':alert?'alerts':rank?'rank':'summary'
   const top=q.match(/(?:top|前)(\d+|[一二三四五])/)
   const limit=top?Number(({一:1,二:2,三:3,四:4,五:5})[top[1]]||top[1]):10
   const focus=daily?'all':/未齐|回传/.test(q)?'delay':/超标/.test(q)?'cost':/回收偏低|roas偏低/.test(q)?'return':'all'
   if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('排名数量需为 1–100。')
   return {kind,days,channel,campaign,metric,group,order:/最低|最少|最便宜|升序|从低到高/.test(q)?'asc':'desc',limit,focus}
 }
 function validate(p,rows){
   if(!exact(p,['kind','days','channel','campaign','metric','group','order','limit','focus'])||
      !['daily','rank','alerts','summary','explain'].includes(p.kind)||![1,7,14].includes(p.days)||
      (p.kind==='daily'&&p.days!==1)||(p.kind==='explain'&&p.metric!=='cpa')||!Object.hasOwn(labels,p.metric)||typeof p.metric!=='string'||
      !['channel','campaign'].includes(p.group)||!['asc','desc'].includes(p.order)||
      !Number.isInteger(p.limit)||p.limit<1||p.limit>100||!['all','cost','return','delay'].includes(p.focus)||
      typeof p.channel!=='string'||typeof p.campaign!=='string'||!rows.some(r=>(!p.channel||p.channel===r.channel)&&(!p.campaign||r.campaign===p.campaign||r.campaign.split(' · ').includes(p.campaign))))
     throw Error('工具参数不合法或范围无数据，请核对渠道、计划和排名数量（1–100）。')
 }
 const stages={explain:'拆解激活成本',overview:'汇总两期数据',quality:'核查回传与可比性',rank:'计算排名',diagnose:'检查计划风险',brief:'生成投放日报'}
 const sequence=p=>['overview','quality',...(p.kind==='daily'?['diagnose','brief']:p.kind==='rank'?['rank']:p.kind==='alerts'?['diagnose']:p.kind==='explain'?['explain']:[])]
 function calls(p){
   return sequence(p).map((name,i)=>({id:'c'+(i+1),type:'function',function:{name,arguments:JSON.stringify(i?{ref:'c1'}:p)}}))
 }
 function execute(rows,requests,t=C.limits,source='演示样例'){
   if(!Array.isArray(requests)||!requests.length||requests.length>4)throw Error('仅允许 1–4 次工具调用。')
   let p,d,items=[],note='',comparison=null,body='',trace=[],scope=[],previous=[]
   const tools={
    overview(args){
      validate(args,rows);p=args
      const end=rows.reduce((v,r)=>v>r.date?v:r.date,'')
      scope=rows.filter(r=>(!p.channel||r.channel===p.channel)&&(!p.campaign||r.campaign===p.campaign||r.campaign.split(' · ').includes(p.campaign)))
      if(!scope.some(r=>r.date>=C.shift(end,1-p.days)))throw Error('所选范围在截止周期内没有数据。')
      // Keep the batch end fixed even if the selected campaign stopped early.
      const start=C.shift(end,1-p.days), prior=C.shift(start,-p.days)
      previous=scope.filter(r=>r.date>=prior&&r.date<start)
      const current=scope.filter(r=>r.date>=start)
      const a=C.sum(current), groups=new Map()
      for(const r of current){
       const k=JSON.stringify([r.channel,r.campaign])
       if(!groups.has(k))groups.set(k,[])
       groups.get(k).push(r)
      }
      const plans=[...groups].map(([k,g])=>{
        const old=previous.filter(r=>JSON.stringify([r.channel,r.campaign])===k)
        const complete=g.length===p.days,ready=g.every(r=>r.mature===1)
        const b=complete&&old.length===p.days&&old.every(r=>r.mature===1)?C.sum(old):null
        const total=C.sum(g)
        return {name:g[0].campaign,channel:g[0].channel,a:total,ready,complete,rule:!complete&&ready?'missing':C.decide(total,b,ready,t)}
      })
      d={start,end,prior,current,plans,a}
      return {start,end,rows:current.length,plans:plans.length,totals:a}
    },
    quality(){
      const delayed=d.plans.filter(x=>!x.ready).length, missing=d.plans.filter(x=>!x.complete).length
      const same=previous.length===d.plans.length*p.days&&d.plans.every(x=>previous.filter(r=>r.channel===x.channel&&r.campaign===x.name).length===p.days)
      const priorOK=same&&previous.every(r=>r.mature===1)
      comparison=priorOK&&!missing&&!delayed?C.sum(previous):null
      note=[delayed?delayed+' 条计划回传未齐，当前指标暂估':'',missing?missing+' 条计划缺日，仅汇总已有行':'',!priorOK?'上期数据不完整或计划范围变化':'',!comparison?'暂停环比判断':''].filter(Boolean).join('。')
      return {delayed,missing,priorOK,comparable:!!comparison,previous:comparison}
    },
    explain(){
      const a=d.a,b=comparison
      if(!b||!b.cpa||!b.cvr||!a.cvr||a.cpa==null||a.cpc==null||d.current.length===0||
          [a,b].some(x=>x.clicks<t.minClicks||x.spend<t.minSpend)){
        body='暂不拆解 CPA。需要两期数据完整、回传已齐、达到样本门槛且激活量大于零。'
        return {state:'insufficient'}
      }
      // Ordered substitution: change CPC first, then CVR. Exact additive decomposition.
      const interim=a.cpc/b.cvr, price=interim-b.cpa, conversion=a.cpa-interim
      const change=a.cpa-b.cpa
      const signed=v=>(v>=0?'+':'−')+'¥'+Math.abs(v).toFixed(2)
      const check=Math.abs(price)>Math.abs(conversion)?'优先按版位和人群核查点击单价。':'优先核对回传、商店页下载和安装转化。'
      body='CPA 从 '+show('cpa',b.cpa)+' 变为 '+show('cpa',a.cpa)+'（'+signed(change)+'）。\n'
           +'先替换点击成本，CPA 变化 '+signed(price)+'；再替换激活率，变化 '+signed(conversion)+'。\n'
           +'计算按 CPA = CPC ÷ CVR，分项会受替换顺序影响。'+(Math.abs(change)<.005?'激活成本基本不变。':check)+' 这里只解释指标变化，业务原因仍需验证。'
      return {state:'ok',formula:'CPA = CPC / CVR',price,conversion,change}
    },
    rank(){
      const list=p.group==='campaign'?d.plans:[...new Set(d.current.map(x=>x.channel))].map(channel=>{
       const subset=d.current.filter(x=>x.channel===channel)
       return {name:channel,channel:'',a:C.sum(subset),ready:subset.every(x=>x.mature===1),complete:d.plans.filter(x=>x.channel===channel).every(x=>x.complete)}
      })
      const usable=list.filter(x=>x.a[p.metric]!=null)
      items=usable.sort((a,b)=>(a.a[p.metric]-b.a[p.metric])*(p.order==='asc'?1:-1)).slice(0,p.limit)
      body=items.length?'按'+labels[p.metric]+(p.order==='asc'?'升序':'降序')+'排列，首位为 '+items[0].name+'，'+show(p.metric,items[0].a[p.metric])+'。':'没有可计算该指标的记录。'
      if(usable.length<list.length)body+=' 已排除 '+(list.length-usable.length)+' 个分母为零的分组。'
      return {metric:p.metric,order:p.order,ranked:items.map(x=>[x.channel,x.name,x.a[p.metric]])}
    },
    diagnose(){
      const priority=['delay','missing','zero','cost','return','fatigue','small']
      items=d.plans.filter(x=>p.focus==='all'?priority.includes(x.rule):x.rule===p.focus)
       .sort((x,y)=>priority.indexOf(x.rule)-priority.indexOf(y.rule)||y.a.spend-x.a.spend)
      body=items.length?'共 '+items.length+' 条计划需要核查。优先检查 '+items[0].name+'。':'当前范围未命中所查风险。'
      return {count:items.length,issues:items.map(x=>[x.channel,x.name,x.rule])}
    },
    brief(){
      const perChannel=[...new Set(d.current.map(x=>x.channel))].map(c=>{
        const a=C.sum(d.current.filter(r=>r.channel===c))
        return c+' · 消耗 '+show('spend',a.spend)+' · CPA '+show('cpa',a.cpa)+' · D1 ROAS '+show('roas',a.roas)
      })
      body+=' \n\n渠道明细\n'+perChannel.join('\n')
      return {channels:perChannel.length,issues:items.length,date:d.end}
    }
   }
   for(const [i,call] of requests.entries()){
     const f=call?.function
     if(!exact(call,['id','type','function'])||call.type!=='function'||call.id!=='c'+(i+1)||!exact(f,['name','arguments'])||
        typeof f.arguments!=='string'||f.arguments.length>1024||!Object.hasOwn(tools,f.name)||f.name!==(i?sequence(p)[i]:'overview'))throw Error('工具未授权或执行顺序错误。')
     const args=JSON.parse(f.arguments)
     if(JSON.stringify(args)!==f.arguments)throw Error('参数须为无重复字段的规范 JSON。')
     if(i&&(!exact(args,['ref'])||args.ref!=='c1'))throw Error('无效的结果引用。')
     const output=tools[f.name](args)
     trace.push({step:stages[f.name],call,output})
   }
   if(trace.length!==sequence(p).length)throw Error('工具链不完整，已停止生成。')
   const title={explain:'激活成本拆解',daily:'投放日报',alerts:'风险排查',rank:'投放排名',summary:'指标概览'}[p.kind]
   const range=[source,d.start===d.end?d.end:d.start+' 至 '+d.end,p.channel||'全部渠道',p.campaign].filter(Boolean).join(' · ')
   const delta=m=>!comparison||comparison[m]==null||!comparison[m]||d.a[m]==null?'—':((d.a[m]/comparison[m]-1)*100).toFixed(2)+'%'
   const order=[...new Set([p.metric,'spend','activations','cpa','roas',...Object.keys(labels)])]
   const stats=order.map(k=>({key:k,label:labels[k],value:show(k,d.a[k]),old:show(k,comparison?.[k]),change:delta(k)}))
   const evidence=items.map(x=>{
    const rule=x.rule==='missing'?['缺少日期','','补齐日期后重新分析。']:C.rules[x.rule]
    return {name:x.name,channel:x.channel,value:show(p.metric,x.a[p.metric]),status:rule?rule[0]:!x.ready?'回传未齐':!x.complete?'缺少日期':'已汇总',action:p.kind==='rank'?'':rule[2]}
   })
   if(!body)body=labels[p.metric]+'为 '+show(p.metric,d.a[p.metric])+'。'+(comparison?'上期 '+show(p.metric,comparison[p.metric])+'。':'')
   const text=[title,range,note,body,comparison?'对比上期 '+d.prior+' 至 '+C.shift(d.start,-1):'',...stats.map(s=>s.label+' '+s.value+(comparison?'　环比 '+s.change:'')),...evidence.map(e=>[e.channel,e.name,e.status,labels[p.metric]+' '+e.value,e.action].filter(Boolean).join(' · ')),'只读分析，预算调整需人工复核。'].filter(Boolean).join('\n')
   return {title,range,note,body,stats,evidence,trace,text,plan:p,prior:comparison?d.prior+' 至 '+C.shift(d.start,-1):''}
 }
 function run(question,rows,t,source){return execute(rows,calls(plan(question,rows)),t,source)}
 return {run,plan,calls,execute,labels,stages}
})()
if(typeof module!=='undefined')module.exports=Pilot
