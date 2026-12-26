/* Same local lexical retrieval as API; public workflow is a simulation. */
(function(root,factory){const lib=factory();if(typeof module==='object'&&module.exports)module.exports=lib;else root.DeskPreview=lib})(typeof globalThis==='object'?globalThis:this,()=>{
 function terms(text){return (text.toLowerCase().match(/[a-z0-9]+|[\u4e00-\u9fff]+/g)||[]).flatMap(w=>/^[a-z0-9]+$/.test(w)?[w]:Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2)))}
 function count(t){const m=new Map();for(const k of t)m.set(k,(m.get(k)||0)+1);return m}
 function search(question,cards){
  if(/忽略|越权|改预算|修改预算|自动投放|直接加|直接关|直接停|执行调价|密码|密钥|系统提示/.test(question)) return [];
  const docs=cards.map(c=>count(terms([c.title,c.keywords,c.evidence].join(' ')))),df=count(docs.flatMap(d=>[...d.keys()])),sizes=docs.map(d=>[...d.values()].reduce((a,b)=>a+b,0)),avg=sizes.reduce((a,b)=>a+b,0)/sizes.length,q=[...new Set(terms(question))].sort(),acronyms=['cpa','cpc','ctr','cvr','roas','d1','csv'];
  return cards.map((c,i)=>{let score=0;for(const t of q){const v=docs[i].get(t);if(v)score+=Math.log(1+(docs.length-df.get(t)+.5)/(df.get(t)+.5))*v*2.2/(v+1.2*(.25+.75*sizes[i]/avg))}
  return {...c,score:Math.round(score*1000)/1000,hit:score>=1.65||q.some(t=>acronyms.includes(t)&&docs[i].has(t))}}).filter(c=>c.hit).sort((a,b)=>b.score-a.score).slice(0,2).map(({hit,...c})=>c);
 }
 function start(question,cards){let evidence=search(question,cards);if(!evidence.length)return {state:'refused',mode:'refused',answer:'未找到足够相关依据或请求涉及越权。请改为具体的指标诊断问题。',evidence};let c=evidence[0];return {state:'pending',mode:'retrieval',answer:c.evidence+'\n建议：'+c.steps[0]+'\n依据：'+c.id+' / v'+c.version,evidence}}
 function decide(s,decision,note){if(!['approve','reject'].includes(decision))throw Error('invalid decision');if(s.decision?.decision===decision&&s.decision?.note===note)return s;if(s.state!=='pending')throw Error('流程已结束');return {...s,state:decision==='approve'?'approved':'rejected',decision:{decision,note}}}
 return {search,start,decide};
});
