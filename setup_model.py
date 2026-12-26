"""Install pinned Windows CPU runtime and model into this project's local-data only."""
from pathlib import Path
import hashlib, shutil, urllib.request, zipfile

DATA = Path(__file__).resolve().parent / "local-data"
MODEL = "qwen2.5-0.5b-instruct-q4_k_m.gguf"
RUNTIME = "llama-b13710-bin-win-cpu-x64.zip"
WEIGHTS = "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"
BIN = "bcb60afc6f5d6ef4bb534fc150429d91862a2d1596aa6a7994a03464664593b8"

def fetch(base, name, digest):
    dest = DATA/name
    tmp = dest.with_suffix(".part")
    if not dest.exists():
        with urllib.request.urlopen(base+name,timeout=150) as src, tmp.open("wb") as out:
            shutil.copyfileobj(src,out,1024*1024)
    check = dest if dest.exists() else tmp
    with check.open("rb") as f:
        if hashlib.file_digest(f,"sha256").hexdigest()!=digest:
            raise RuntimeError("Download verification failed for "+name)
    if check == tmp:
        tmp.rename(dest)
    print(name,"verified")
    return dest

if __name__=="__main__":
    DATA.mkdir(exist_ok=True)
    fetch("https://modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/",MODEL,WEIGHTS)
    archive = fetch("https://github.com/ggml-org/llama.cpp/releases/download/b13710/",RUNTIME,BIN)
    with zipfile.ZipFile(archive) as z:
        z.extractall(DATA/"llama")
    print([x.name for x in (DATA/"llama").rglob("*.exe")])
