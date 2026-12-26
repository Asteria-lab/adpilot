const test=require('node:test'), assert=require('node:assert/strict'), C=require('../web/core')
const rows=C.sample(), d=C.analyze(rows)
const load=r=>C.parse(C.csv(r)),base=rows[0]
test('CSV roundtrip including commas and quotes',()=>assert.deepEqual(load([{...base,creative:'试验, "素材"'}]),[{...base,creative:'试验, "素材"'}]))
test('224 rows, eight plans',()=>{assert.equal(load(rows).length,224);assert.equal(d.plans.length,8)})
test('CPA is ratio of totals',()=>{assert.equal(d.a.spend,230602);assert.equal(d.a.activations,4855);assert.equal(d.a.cpa,230602/4855)})
test('undefined denominators stay null',()=>assert.equal(C.sum([]).cpa,null))
test('sample diagnostic priority',()=>assert.deepEqual(d.plans.map(p=>p.rule),['cost','scale','delay','fatigue','steady','steady','steady','small']))
test('cost case evidence',()=>{const p=d.plans[0];assert.equal(p.a.cpa,64);assert.equal(p.b.cpa,40);assert.equal(p.proposed,5220)})
test('channel scopes keep same as-of date',()=>{const a=C.analyze(rows,7,'腾讯广告');assert.equal(a.end,d.end);assert.equal(a.current.length,21)})
test('missing dates do not become zero',()=>{const a=C.analyze([base]);assert.equal(a.b,null);assert.equal(a.series[0].a,null)})
test('unknown headers rejected',()=>assert.throws(()=>C.parse('date\n2026-12-01'),/表头/))
test('repeated date-channel-plan rejected',()=>assert.throws(()=>load([...rows,base]),/226/))
for(const [field,value] of Object.entries({date:'2026-02-29',clicks:1e9,budget:0,activations:0.7,spend:-1,mature:3,campaign:'=1+2',revenue:1.001})){
 test('invalid '+field,()=>assert.throws(()=>load([{...base,[field]:value}]),/第 2 行/))
}
const a={spend:500,clicks:100,activations:10,cpa:50,roas:.6,ctr:.015}
for(const [name,change,ready,rule] of [
 ['threshold equality',{},true,'steady'],['delay first',{clicks:1},false,'delay'],
 ['low sample before zero',{clicks:99,activations:0,cpa:null},true,'small'],
 ['high spend no conversion',{activations:0,cpa:null},true,'zero'],['cost before return',{cpa:50.1,roas:.5},true,'cost'],
 ['return threshold',{roas:.59},true,'return'],['relative ctr drop',{ctr:.014},true,'fatigue'],
 ['scale inclusive',{activations:30,roas:.75,cpa:40},true,'scale']
])test(name,()=>assert.equal(C.decide({...a,...change},{...a,ctr:.02},ready,C.limits),rule))

