"""CPU inference. Only canonical numeric summaries and fixed labels reach the process."""
import os
import subprocess
from pathlib import Path
from threading import BoundedSemaphore

DIR = Path(__file__).resolve().parents[1] / 'local-data'
CLI = DIR / 'llama/llama-completion.exe'
MODEL = DIR / 'qwen2.5-0.5b-instruct-q4_k_m.gguf'
slot = BoundedSemaphore(1)

def selected():
    return os.getenv('ADPILOT_LOCAL_MODEL') == '1'

def ready():
    return selected() and CLI.is_file() and MODEL.is_file()

def choose(data, options, labels):
    def stats(x):
        if not x:
            return "无"
        return str({k:round(v,4) if v is not None else None for k,v in x.model_dump().items()})
    menu = '\n'.join(k+' = '+labels[k][0] for k in options)
    prompt = ('<|im_start|>system\n你是广告分析员。选择一项优先排查内容，只返回英文代号。'
              '零激活优先回传对账，点击成本稳定但激活率下降优先检查商店页。<|im_end|>\n'
              '<|im_start|>user\n上期 '+stats(data.previous)+'\n本期 '+stats(data.totals)
              +'\n问题 '+data.rule+'\n'+menu+'<|im_end|>\n<|im_start|>assistant\n')
    grammar = 'root ::= ' + ' | '.join('"'+k+'"' for k in options)
    choice = complete(prompt, grammar)
    if choice not in options:
        raise ValueError("invalid code")
    return choice

def complete(prompt, grammar=None):
    if not slot.acquire(blocking=False):
        raise ValueError('busy')
    try:
        result = subprocess.run([str(CLI), '-m', str(MODEL), '-c','1024','-t','4','-ngl','0',
            '--temp','0','-n','10' if grammar else '100','--no-display-prompt','--simple-io','--no-conversation',
            '--no-warmup',*(['--grammar',grammar] if grammar else []),'-p',prompt], check=True, timeout=40,
            env={k:v for k,v in os.environ.items() if k.upper() in ('SYSTEMROOT','TEMP','TMP','WINDIR')},
            cwd=CLI.parent, creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0),
            stdin=subprocess.DEVNULL, capture_output=True)
        choice = result.stdout.decode().strip().removesuffix('[end of text]').strip()
        return choice
    finally:
        slot.release()
