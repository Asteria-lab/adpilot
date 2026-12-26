import json,sys
from pathlib import Path
print(json.dumps({"mcpServers":{"AdPilot":{"command":sys.executable,
    "args":[str(Path(__file__).resolve().with_name("adpilot_mcp.py"))]}}},indent=2))
