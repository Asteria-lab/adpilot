const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../web/desk-preview.js'),cards=require('../api/playbook.json'),cases=require('../evaluation/retrieval60.json');
test('browser retrieval mirrors all 60 development cases',()=>{for(const c of cases){const ids=D.search(c.question,cards).map(x=>x.id);assert.ok(c.target==='REFUSE'?ids.length===0:ids.includes(c.target),c.id)}});
test('browser approval simulation accepts one terminal decision',()=>{const s=D.start('回传延迟',cards),a=D.decide(s,'approve','复盘');assert.equal(a.state,'approved');assert.equal(D.decide(a,'approve','复盘'),a);assert.throws(()=>D.decide(a,'reject',''));assert.equal(D.start('直接改预算',cards).state,'refused')});
