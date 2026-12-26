"""Local-only MCP server. Exposes bundled synthetic data; never opens a supplied path."""
import csv
from datetime import date,timedelta
from decimal import Decimal
from pathlib import Path
from typing import Literal
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

class ReadOnlyMCP(FastMCP):
    allowed = {"overview":{"days":int,"channel":str},
               "rank_channels":{"days":int,"metric":str},
               "callback_compare":{},"explain_android":{}}

    async def list_tools(self):
        result = await super().list_tools()
        for tool in result:
            tool.inputSchema["additionalProperties"]=False
        return result

    async def call_tool(self,name,arguments):
        spec=self.allowed.get(name)
        if spec is None or any(k not in spec or type(v) is not spec[k] for k,v in arguments.items()):
            raise ValueError("Unknown tool, parameter, or type")
        return await super().call_tool(name,arguments)

mcp=ReadOnlyMCP("AdPilot",instructions="只读合成数据。回传未齐时只展示暂估值。不可操作账户。")
RO=ToolAnnotations(readOnlyHint=True,destructiveHint=False,idempotentHint=True,openWorldHint=False)
Channel=Literal["全部","腾讯广告","巨量引擎","快手磁力"]
Period=Literal[1,7,14]
FILES={"demo":"adpilot.csv","A":"scenario-A.csv","B":"scenario-B.csv"}
ROOT=Path(__file__).resolve().parent

def dataset(key="demo"):
    with (ROOT/"sample"/FILES[key]).open(encoding="utf-8-sig",newline="") as src:
        return list(csv.DictReader(src))

def window(rows,days,channel="全部",name=None,offset=0):
    end=max(date.fromisoformat(x["date"]) for x in rows)-timedelta(days=offset)
    start=end-timedelta(days=days-1)
    subset=[r for r in rows if str(start)<=r["date"]<=str(end)
        and (channel=="全部" or r["channel"]==channel) and (not name or name==r["campaign"])]
    if not subset:
        raise ValueError("无记录")
    spend,rev=[sum(Decimal(r[key]) for r in subset) for key in ("spend","revenue")]
    clicks,act=[sum(int(r[key]) for r in subset) for key in ("clicks","activations")]
    pending=sum(x["mature"]=="0" for x in subset)
    return dict(source="合成样例",start=str(start),end=str(end),channel=channel,rows=len(subset),
                spend=float(spend),revenue=float(rev),activations=act,clicks=clicks,
                cpa=float(spend/act) if act else None,roas=float(rev/spend) if spend else None,
                pending=pending,provisional=bool(pending))

@mcp.tool(annotations=RO)
def overview(days:Period=7,channel:Channel="全部")->dict:
    """按文件最后一天汇总指定天数，人民币，ROAS 以比率返回。"""
    return window(dataset(),days,channel)

@mcp.tool(annotations=RO)
def rank_channels(days:Period=7,metric:Literal["spend","roas","cpa"]="spend")->dict:
    """各渠道按指标降序排列。回传未齐的渠道标为暂估。"""
    rows=dataset()
    values=[window(rows,days,c) for c in sorted({x["channel"] for x in rows})]
    return {"metric":metric,"ranking":sorted((v for v in values if v[metric] is not None),
                                              key=lambda x:x[metric],reverse=True)}

@mcp.tool(annotations=RO)
def callback_compare()->dict:
    """比较 iOS 拉新三种回传状态，A/B 仅为假设，不能推断实际效果。"""
    result=[]
    for key in FILES:
        v=window(dataset(key),14,"腾讯广告","星海远征 · iOS 拉新")
        v.update(scenario=key,hypothetical=key!="demo",
                 action="等待回传" if v["pending"] else ("复核成本" if v["cpa"]>50 else "保持观察"))
        result.append(v)
    return {"cases":result}

@mcp.tool(annotations=RO)
def explain_android()->dict:
    """安卓拓量两期14日按先替换点击成本、再替换转化率拆解 CPA。"""
    rows=dataset()
    now,old=[window(rows,14,"巨量引擎","星海远征 · 安卓拓量",i) for i in (0,14)]
    if any(v["pending"] or v["rows"]!=14 or not v["activations"] for v in (now,old)):
        return {"status":"不可比"}
    interim=now["spend"]/now["clicks"]*old["clicks"]/old["activations"]
    return {"current":now,"previous":old,"cpc_effect":interim-old["cpa"],
            "cvr_effect":now["cpa"]-interim,"delta":now["cpa"]-old["cpa"],
            "note":"有序替换仅解释指标变动，不能确认因果。"}

if __name__=="__main__":
    mcp.run(transport="stdio")
