const get=id=>document.getElementById(id)
const buttons=document.querySelectorAll('.switch button')
function select(i){
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 const {id,plan}=Core.compare()[i],a=plan.a
 get('cpa').textContent='¥'+a.cpa.toFixed(2)
 get('act').textContent=a.activations
 get('roas').textContent=(100*a.roas).toFixed(2)+'%'
 get('decision').textContent=['先等回传，再判断成本','成本确实超标，先查转化','模拟补齐后达标，继续观察'][i]
 get('why').textContent=['最后一天的数据还没齐。此时按 78 元直接降预算，可能误判。','只更改回传标记，激活数不变。核对点击后的下载、安装和首次启动。','假设补回 300 次激活和 15,000 元收入。消耗不变，这个结果只用于情景对照。'][i]
 const rows=Core.scenario(id).filter(r=>r.channel===plan.channel&&r.campaign===plan.campaign).slice(-14)
 const points=rows.map((_,i)=>[8+i*32,116-Core.sum(rows.slice(0,i+1)).cpa*1.18])
 const path=points.map(x=>x.join(',')).join(' L')
 const [x,y]=points.at(-1)
 get('plot').innerHTML=`<defs><linearGradient x2="0" y2="1" id="fill"><stop stop-color="#285bf2" stop-opacity=".18"/><stop offset="1" stop-color="#285bf2" stop-opacity="0"/></linearGradient></defs>
 <path d="M${path} L424,116 L8,116 Z" fill="url(#fill)"/><path d="M8,57H430" stroke="#8193ab" stroke-dasharray="5 5"/>
 <path d="M${path}" fill="none" stroke="#285bf2" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="#285bf2"/>
 <g fill="#596c85" font-size="14"><text x="436" y="61">¥50</text><text x="8" y="134">12/11</text><text x="180" y="134">累计激活成本</text><text x="390" y="134">12/24</text></g>`
}
buttons.forEach((b,i)=>b.onclick=()=>select(i))
select(0)
get('scores').innerHTML=['baseHit','hit','revisedHit'].map((k,i)=>{
 const n=Evidence.cases.filter(x=>x[k]).length
 return `<div class="bar"><label>${['固定首选','首轮回答','修改提示后'][i]}</label><i style="width:${n/12*100}%"></i><b>${n}</b></div>`
}).join('')
