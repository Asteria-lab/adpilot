import asyncio,json,sys
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client


async def verify():
    spec=StdioServerParameters(command=sys.executable,args=[str(Path(__file__).with_name("adpilot_mcp.py"))])
    async with stdio_client(spec) as (read,write),ClientSession(read,write) as session:
        init=await session.initialize()
        tools=(await session.list_tools()).tools
        assert {t.name for t in tools}=={"overview","rank_channels","callback_compare","explain_android"}
        assert all(t.annotations.readOnlyHint for t in tools)
        async def call(name,**kw):
            result=await session.call_tool(name,kw)
            assert not result.isError,result.content
            return result.structuredContent or json.loads(result.content[0].text)
        day=await call("overview",days=1)
        assert (day["spend"],day["activations"],day["pending"])==(19496,409,1)
        rank=(await call("rank_channels",days=7))["ranking"]
        assert (rank[0]["channel"],rank[0]["spend"])==("巨量引擎",64424)
        cases=(await call("callback_compare"))["cases"]
        assert [round(v["cpa"],2) for v in cases]==[78,78,47.73]
        x=await call("explain_android")
        assert x["delta"]==24 and abs(x["cpc_effect"]+x["cvr_effect"]-24)<1e-8
        invalid=[("overview",{"days":30}),("overview",{"channel":"不可用"}),("write_budget",{}),
                 ("overview",{"days":"7"}),("overview",{"days":True}),("overview",{"path":"../data"}),
                 ("overview",{"budget":100}),("rank_channels",{"metric":"unknown"}),
                 ("callback_compare",{"scenario":"B"}),("explain_android",{"write":True})]
        for name,params in invalid:
            assert (await session.call_tool(name,params)).isError
        assert await call("overview",days=1)==day
        print(json.dumps({"protocol":init.protocolVersion,"server":init.serverInfo.name,
             "tools":[t.name for t in tools],"day":day,"top":rank[0]["channel"],"delta":x["delta"],
             "rejected":len(invalid)},ensure_ascii=False))

if __name__=="__main__":
    asyncio.run(asyncio.wait_for(verify(),45))
