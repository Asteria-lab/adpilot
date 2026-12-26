const C=require('../web/core'),fs=require('node:fs'),path=require('node:path')
const plans=C.analyze(C.sample()).plans
const samples=plans.map(p=>({rule:p.rule,totals:p.a,previous:p.b,ready:p.ready,thresholds:C.limits}))
for(const [rule,activations] of [['zero',0],['return',20]]){
 const totals=C.sum([{impressions:30000,clicks:600,activations,spend:800,revenue:290}])
 samples.push({rule,totals,previous:null,ready:true,thresholds:C.limits})
}
fs.writeFileSync(path.join(__dirname,'fixtures.json'),JSON.stringify(samples,null,2))

