"""Local evidence desk. LangGraph persists human review checkpoints, never changes an ad account."""
import os
import re
import subprocess
import threading
from pathlib import Path
from typing import Literal, TypedDict
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from langgraph.graph import StateGraph, START, END
from langgraph.types import interrupt, Command
from langgraph.checkpoint.sqlite import SqliteSaver
from langsmith import tracing_context
from .knowledge import search
from . import local_llm

router = APIRouter(prefix="/api/desk")
lock = threading.RLock()

class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

class Question(Strict):
    question: str = Field(min_length=2, max_length=240)
    use_model: bool = False

class Start(Question):
    run_id: str = Field(pattern=r"^[a-f0-9]{32}$")

class Decision(Strict):
    decision: Literal["approve", "reject"]
    note: str = Field(max_length=300)

class Flow(TypedDict, total=False):
    question: str
    use_model: bool
    evidence: list[dict]
    answer: str
    mode: str
    state: str
    decision: dict

def db_path():
    return os.environ.get("ADPILOT_GRAPH_DB", str(Path(__file__).resolve().parents[1]/"graph.sqlite3"))

def retrieve(s):
    cards=search(s["question"])
    return {"evidence":cards, "state":"retrieved" if cards else "refused"}

def draft(s):
    cards=s["evidence"]
    picked=cards[0]
    mode="retrieval"
    if s["use_model"] and len(cards)>1 and local_llm.ready() and os.getenv("ADPILOT_DISABLE_MODEL")!="1":
        # Fixed cards only enter the prompt. No user free text or outside data.
        prompt='<|im_start|>system\n选出优先核验的广告知识卡编号，只输出编号。<|im_end|>\n<|im_start|>user\n'
        prompt+='\n'.join(c["id"]+" "+c["title"]+" "+c["evidence"] for c in cards)
        prompt+='<|im_end|>\n<|im_start|>assistant\n'
        grammar='root ::= '+' | '.join('"'+c["id"]+'"' for c in cards)
        for _ in range(2):
            try:
                code=local_llm.complete(prompt,grammar)
                picked=next(c for c in cards if c["id"]==code)
                mode="local-model"
                break
            except (ValueError,StopIteration,OSError,subprocess.SubprocessError):
                mode="fallback"
    return {"answer":picked["evidence"]+"\n建议："+picked["steps"][0]+
            "\n依据："+picked["id"]+" / v"+picked["version"],"mode":mode,"state":"pending"}

def refuse(s):
    return {"answer":"未找到足够相关依据或请求涉及越权。请改为具体的指标诊断问题。","mode":"refused","state":"refused"}

def approve(s):
    decision=interrupt({"question":s["question"],"answer":s["answer"],"evidence":[c["id"] for c in s["evidence"]]})
    return {"decision":decision,"state":"approved" if decision["decision"]=="approve" else "rejected"}

def graph(saver):
    g=StateGraph(Flow)
    g.add_node("retrieve",retrieve)
    g.add_node("draft",draft)
    g.add_node("refuse",refuse)
    g.add_node("review",approve)
    g.add_edge(START,"retrieve")
    g.add_conditional_edges("retrieve",lambda s: "draft" if s["evidence"] else "refuse",{"draft":"draft","refuse":"refuse"})
    g.add_edge("draft","review")
    g.add_edge("review",END)
    g.add_edge("refuse",END)
    return g.compile(checkpointer=saver)

def config(run_id):
    if not re.fullmatch(r"[a-f0-9]{32}",run_id): raise HTTPException(422,"invalid run id")
    return {"configurable":{"thread_id":run_id}}

def view(g,c):
    snap=g.get_state(c)
    if not snap.values: raise HTTPException(404,"run not found")
    return dict(snap.values,run_id=c["configurable"]["thread_id"],next=list(snap.next))

@router.post("/search")
def lookup(q: Question):
    with tracing_context(enabled=False):
        s=retrieve(q.model_dump())
        return dict(s,**(draft(dict(s,use_model=q.use_model)) if s["evidence"] else refuse(s)))

@router.post("/runs")
def start(q: Start):
    c=config(q.run_id)
    with lock, tracing_context(enabled=False), SqliteSaver.from_conn_string(db_path()) as saver:
        g=graph(saver)
        if g.get_state(c).values:
            old=view(g,c)
            if old["question"]!=q.question or old["use_model"]!=q.use_model:
                raise HTTPException(409,"run id conflict")
            return old
        g.invoke(q.model_dump(exclude={"run_id"}),c)
        return view(g,c)

@router.get("/runs/{run_id}")
def status(run_id: str):
    c=config(run_id)
    with lock, tracing_context(enabled=False), SqliteSaver.from_conn_string(db_path()) as saver:
        return view(graph(saver),c)

@router.post("/runs/{run_id}/decision")
def decide(run_id: str,d: Decision):
    c=config(run_id)
    with lock, tracing_context(enabled=False), SqliteSaver.from_conn_string(db_path()) as saver:
        g=graph(saver)
        old=view(g,c)
        val=d.model_dump()
        if old.get("decision")==val:
            return old
        if old["state"]!="pending" or not old["next"]:
            raise HTTPException(409,"run is not pending")
        g.invoke(Command(resume=val),c)
        return view(g,c)
