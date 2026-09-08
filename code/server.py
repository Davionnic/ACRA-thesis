"""
server.py — Simple local test runner for ACRA backend.

Runs FastAPI with Uvicorn in a single process (no multiprocessing reload bugs).
Automatically frees port 8000 before starting so there are never port conflicts.
"""

import subprocess
import sys
import time
import uvicorn


def free_port(port: int = 8000):
    """Free port before starting to avoid conflicts."""
    if sys.platform != "win32":
        return
    try:
        out = subprocess.check_output(["netstat", "-ano"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            if f":{port}" in line and "LISTENING" in line:
                pid = line.strip().split()[-1]
                subprocess.run(["taskkill", "/PID", pid, "/F", "/T"], capture_output=True)
        time.sleep(0.5)
    except Exception:
        pass


if __name__ == "__main__":
    free_port(8000)

    print("\n[ACRA] Backend starting on http://127.0.0.1:8000")
    print("[ACRA] Health check: http://127.0.0.1:8000/health")
    print("[ACRA] API Docs:     http://127.0.0.1:8000/docs")
    print("[ACRA] Press Ctrl+C to stop.\n")

    try:
        uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
    except KeyboardInterrupt:
        print("\n[ACRA] Backend stopped cleanly.")
