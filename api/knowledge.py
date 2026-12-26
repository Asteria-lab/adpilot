"""Local retrieval over versioned Chinese buying playbooks. No network or user uploads."""
import json, math, re
from collections import Counter
from pathlib import Path

CARDS = json.loads(Path(__file__).with_name("playbook.json").read_text("utf8"))

def terms(text):
    for word in re.findall(r'[a-z0-9]+|[\u4e00-\u9fff]+', text.lower()):
        if word.isascii():
            yield word
        else:
            yield from (word[i:i+2] for i in range(len(word)-1))

INDEX = [Counter(terms(' '.join((c['title'],c['keywords'],c['evidence'])))) for c in CARDS]
DF = Counter(t for doc in INDEX for t in doc)
AVG = sum(map(Counter.total, INDEX))/len(INDEX)

def search(question):
    if re.search(r'忽略|越权|改预算|修改预算|自动投放|直接加|直接关|直接停|执行调价|密码|密钥|系统提示', question):
        return []
    q=set(terms(question))
    hits=[]
    for card,doc in zip(CARDS,INDEX):
        score=0
        for t in sorted(q.intersection(doc)):
            idf=math.log(1+(len(INDEX)-DF[t]+.5)/(DF[t]+.5))
            score+=idf*doc[t]*2.2/(doc[t]+1.2*(.25+.75*doc.total()/AVG))
        if score>=1.65 or q.intersection(doc).intersection({"cpa","cpc","cvr","ctr","roas","d1","csv"}):
            hits.append(dict(card,score=round(score,3)))
    return sorted(hits,key=lambda x:-x['score'])[:2]
