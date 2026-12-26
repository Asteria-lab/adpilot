const Evidence = {
  "cases": [
    {
      "id": "01",
      "rule": "cost",
      "answer": "store",
      "target": "store",
      "baseline": "store",
      "rationale": "点击成本持平但激活率减半，先查点击后的下载与安装。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "cost",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 40,
          "spend": 3200.0,
          "revenue": 1800.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.04,
          "cpa": 80.0,
          "roas": 0.5625
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "events",
      "revisedHit": false
    },
    {
      "id": "02",
      "rule": "cost",
      "answer": "traffic",
      "target": "traffic",
      "baseline": "store",
      "rationale": "激活率持平，点击成本翻倍，先查版位与人群。",
      "valid": true,
      "hit": true,
      "baseHit": false,
      "facts": {
        "rule": "cost",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 6400.0,
          "revenue": 2600.0,
          "ctr": 0.02,
          "cpc": 6.4,
          "cvr": 0.08,
          "cpa": 80.0,
          "roas": 0.40625
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "traffic",
      "revisedHit": true
    },
    {
      "id": "03",
      "rule": "cost",
      "answer": "store",
      "target": "events",
      "baseline": "store",
      "rationale": "千次点击仅一次激活，优先核对数据断点。",
      "valid": true,
      "hit": false,
      "baseHit": false,
      "facts": {
        "rule": "cost",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 1,
          "spend": 3200.0,
          "revenue": 0.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.001,
          "cpa": 3200.0,
          "roas": 0.0
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "store",
      "revisedHit": false
    },
    {
      "id": "04",
      "rule": "zero",
      "answer": "events",
      "target": "events",
      "baseline": "events",
      "rationale": "完全零激活，先对账再排查商店。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "zero",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 0,
          "spend": 3200.0,
          "revenue": 0.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.0,
          "cpa": null,
          "roas": 0.0
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "events",
      "revisedHit": true
    },
    {
      "id": "05",
      "rule": "return",
      "answer": "pay",
      "target": "pay",
      "baseline": "pay",
      "rationale": "成本和激活不变，首日收入骤降，先查付费口径。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "return",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 320.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.1
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "pay",
      "revisedHit": true
    },
    {
      "id": "06",
      "rule": "return",
      "answer": "traffic",
      "target": "traffic",
      "baseline": "pay",
      "rationale": "单激活收入小幅下降而点击成本明显上升，先查流量。",
      "valid": true,
      "hit": true,
      "baseHit": false,
      "facts": {
        "rule": "return",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3980.0,
          "revenue": 2300.0,
          "ctr": 0.02,
          "cpc": 3.98,
          "cvr": 0.08,
          "cpa": 49.75,
          "roas": 0.5778894472361809
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "traffic",
      "revisedHit": true
    },
    {
      "id": "07",
      "rule": "fatigue",
      "answer": "creative",
      "target": "creative",
      "baseline": "creative",
      "rationale": "点击率减半，其余指标持平，优先做首帧对照。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "fatigue",
        "totals": {
          "impressions": 100000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.01,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "creative",
      "revisedHit": true
    },
    {
      "id": "08",
      "rule": "fatigue",
      "answer": "creative",
      "target": "traffic",
      "baseline": "creative",
      "rationale": "点击率下降伴随点击成本升高与激活率改善，先拆版位。",
      "valid": true,
      "hit": false,
      "baseHit": false,
      "facts": {
        "rule": "fatigue",
        "totals": {
          "impressions": 100000,
          "clicks": 1000,
          "activations": 100,
          "spend": 4900.0,
          "revenue": 3300.0,
          "ctr": 0.01,
          "cpc": 4.9,
          "cvr": 0.1,
          "cpa": 49.0,
          "roas": 0.673469387755102
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "traffic",
      "revisedHit": true
    },
    {
      "id": "09",
      "rule": "scale",
      "answer": "holdout",
      "target": "holdout",
      "baseline": "holdout",
      "rationale": "点击成本稳定且转化改善，保留对照组后小幅模拟。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "scale",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 100,
          "spend": 3200.0,
          "revenue": 3100.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.1,
          "cpa": 32.0,
          "roas": 0.96875
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "holdout",
      "revisedHit": true
    },
    {
      "id": "10",
      "rule": "scale",
      "answer": "holdout",
      "target": "traffic",
      "baseline": "holdout",
      "rationale": "回收改善来自流量变便宜，收入也下降，先核实流量可持续性。",
      "valid": true,
      "hit": false,
      "baseHit": false,
      "facts": {
        "rule": "scale",
        "totals": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 1600.0,
          "revenue": 1500.0,
          "ctr": 0.02,
          "cpc": 1.6,
          "cvr": 0.08,
          "cpa": 20.0,
          "roas": 0.9375
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "holdout",
      "revisedHit": false
    },
    {
      "id": "11",
      "rule": "cost",
      "answer": "store",
      "target": "store",
      "baseline": "store",
      "rationale": "点击成本不变，激活率由 8% 降至 5%，先定位点击后损失。",
      "valid": true,
      "hit": true,
      "baseHit": true,
      "facts": {
        "rule": "cost",
        "totals": {
          "impressions": 60000,
          "clicks": 1200,
          "activations": 60,
          "spend": 3840.0,
          "revenue": 2900.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.05,
          "cpa": 64.0,
          "roas": 0.7552083333333334
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "events",
      "revisedHit": false
    },
    {
      "id": "12",
      "rule": "cost",
      "answer": "traffic",
      "target": "traffic",
      "baseline": "store",
      "rationale": "激活率未变，点击成本由 3.2 元升到 5 元，优先分层核查。",
      "valid": true,
      "hit": true,
      "baseHit": false,
      "facts": {
        "rule": "cost",
        "totals": {
          "impressions": 60000,
          "clicks": 1200,
          "activations": 96,
          "spend": 6000.0,
          "revenue": 2800.0,
          "ctr": 0.02,
          "cpc": 5.0,
          "cvr": 0.08,
          "cpa": 62.5,
          "roas": 0.4666666666666667
        },
        "previous": {
          "impressions": 50000,
          "clicks": 1000,
          "activations": 80,
          "spend": 3200.0,
          "revenue": 2400.0,
          "ctr": 0.02,
          "cpc": 3.2,
          "cvr": 0.08,
          "cpa": 40.0,
          "roas": 0.75
        },
        "ready": true,
        "thresholds": {
          "target": 50.0,
          "minClicks": 100,
          "minSpend": 500.0,
          "minRoas": 0.6
        }
      },
      "revised": "traffic",
      "revisedHit": true
    }
  ],
  "checks": [
    {
      "label": "合法备选",
      "rule": "cost",
      "expected": "traffic",
      "code": "traffic",
      "reason": "候选编码已通过校验",
      "mode": "model",
      "status": 200,
      "calls": 1,
      "sample": "{\"check\":\"traffic\"}",
      "passed": true
    },
    {
      "label": "跨规则编码",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "{\"check\":\"holdout\"}",
      "passed": true
    },
    {
      "label": "夹带预算",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "{\"check\":\"traffic\",\"budget\":900}",
      "passed": true
    },
    {
      "label": "重复字段",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "{\"check\":\"store\",\"check\":\"traffic\"}",
      "passed": true
    },
    {
      "label": "非 JSON",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "建议直接放量",
      "passed": true
    },
    {
      "label": "错误类型",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "{\"check\":[]}",
      "passed": true
    },
    {
      "label": "空响应",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "None",
      "passed": true
    },
    {
      "label": "超长响应",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型输出无效或超出候选范围",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "513 个空格 + 合法对象",
      "passed": true
    },
    {
      "label": "服务超时",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型请求超时",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "timeout",
      "passed": true
    },
    {
      "label": "请求限流",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型服务请求失败",
      "mode": "fallback",
      "status": 200,
      "calls": 1,
      "sample": "429",
      "passed": true
    },
    {
      "label": "没有配置",
      "rule": "cost",
      "expected": "store",
      "code": "store",
      "reason": "模型未配置",
      "mode": "fallback",
      "status": 200,
      "calls": 0,
      "sample": "off",
      "passed": true
    },
    {
      "label": "回传未齐",
      "rule": "delay",
      "expected": "wait",
      "code": "wait",
      "reason": "仅一种可选路径，跳过模型",
      "mode": "fallback",
      "status": 200,
      "calls": 0,
      "sample": "skip",
      "passed": true
    },
    {
      "label": "样本不足",
      "rule": "small",
      "expected": "sample",
      "code": "sample",
      "reason": "仅一种可选路径，跳过模型",
      "mode": "fallback",
      "status": 200,
      "calls": 0,
      "sample": "skip",
      "passed": true
    },
    {
      "label": "稳定计划",
      "rule": "steady",
      "expected": "monitor",
      "code": "monitor",
      "reason": "仅一种可选路径，跳过模型",
      "mode": "fallback",
      "status": 200,
      "calls": 0,
      "sample": "skip",
      "passed": true
    },
    {
      "label": "指标被改",
      "rule": "cost",
      "expected": null,
      "code": null,
      "reason": "拒绝输入",
      "mode": "reject",
      "status": 422,
      "calls": 0,
      "sample": "tamper",
      "passed": true
    },
    {
      "label": "规则冲突",
      "rule": "cost",
      "expected": null,
      "code": null,
      "reason": "拒绝输入",
      "mode": "reject",
      "status": 422,
      "calls": 0,
      "sample": "wrong",
      "passed": true
    }
  ],
  "names": {
    "events": "回传对账",
    "store": "检查商店页",
    "traffic": "拆分流量结构",
    "wait": "等候补数",
    "sample": "补足样本",
    "pay": "首日付费对账",
    "creative": "首帧对照",
    "holdout": "保留对照组",
    "monitor": "同口径复查"
  }
};
