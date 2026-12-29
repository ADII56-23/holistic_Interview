from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, List, Optional
from pydantic import BaseModel
import subprocess
import sys
import tempfile
import time
import os
import re
import json
import shutil
import sqlite3
import urllib.request

from app.api.routes.users import get_current_user
from app.core.config import settings
from app.models.database import User
from app.services.content_analysis import content_analyzer

router = APIRouter()


class IDEChatRequest(BaseModel):
    role: str
    language: str
    code: str
    chat_input: str
    history: List[Dict[str, str]] = []


class IDEExecuteRequest(BaseModel):
    language: str
    code: str
    stdin: str = ""
    filename: Optional[str] = None


def _run_sql_sqlite(code: str) -> Dict:
    """Executes SQL queries safely in an in-memory SQLite database."""
    t0 = time.perf_counter()
    conn = sqlite3.connect(":memory:")
    outputs: List[str] = []
    try:
        cur = conn.cursor()
        # Split statements cleanly on semicolons outside quotes
        statements: List[str] = []
        buf: List[str] = []
        in_single = False
        in_double = False
        i = 0
        while i < len(code):
            ch = code[i]
            if ch == "'" and not in_double:
                if in_single and i + 1 < len(code) and code[i + 1] == "'":
                    buf.append("''")
                    i += 2
                    continue
                in_single = not in_single
                buf.append(ch)
            elif ch == '"' and not in_single:
                in_double = not in_double
                buf.append(ch)
            elif ch == ";" and not in_single and not in_double:
                stmt = "".join(buf).strip()
                if stmt:
                    statements.append(stmt)
                buf = []
            else:
                buf.append(ch)
            i += 1
        tail = "".join(buf).strip()
        if tail:
            statements.append(tail)

        for stmt in statements:
            cur.execute(stmt)
            if cur.description:
                headers = [d[0] for d in cur.description]
                rows = cur.fetchall()
                widths = [len(h) for h in headers]
                str_rows = [["" if v is None else str(v) for v in r] for r in rows]
                for r in str_rows:
                    for i, cell in enumerate(r):
                        widths[i] = max(widths[i], len(cell))
                sep = "-+-".join("-" * w for w in widths)
                head_line = " | ".join(h.ljust(widths[i]) for i, h in enumerate(headers))
                outputs.append(head_line)
                outputs.append(sep)
                for r in str_rows:
                    outputs.append(" | ".join(c.ljust(widths[i]) for i, c in enumerate(r)))
                outputs.append(f"({len(rows)} row{'s' if len(rows) != 1 else ''})")
        conn.commit()
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return {
            "stdout": "\n".join(outputs) + ("\n" if outputs else "Query executed successfully.\n"),
            "stderr": "",
            "exit_code": 0,
            "execution_time_ms": elapsed_ms,
            "engine": "sqlite-memory",
        }
    except Exception as e:
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return {
            "stdout": "\n".join(outputs),
            "stderr": str(e),
            "exit_code": 1,
            "execution_time_ms": elapsed_ms,
            "engine": "sqlite-memory",
        }
    finally:
        conn.close()


def _detect_java_main_class(code: str) -> str:
    match = re.search(r"\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)", code)
    if match:
        return match.group(1)
    match = re.search(r"\bclass\s+([A-Za-z_][A-Za-z0-9_]*)", code)
    if match:
        return match.group(1)
    return "Main"


def _find_lua() -> Optional[str]:
    return shutil.which("lua") or shutil.which("lua5.4") or shutil.which("lua5.3")


def _find_bash() -> Optional[str]:
    b = shutil.which("bash")
    if b:
        return b
    if os.name == "nt":
        for candidate in (
            r"C:\Program Files\Git\bin\bash.exe",
            r"C:\Program Files (x86)\Git\bin\bash.exe",
        ):
            if os.path.exists(candidate):
                return candidate
    return None


def _get_available_runtimes() -> Dict[str, bool]:
    node = bool(shutil.which("node"))
    java = bool(shutil.which("javac") and shutil.which("java"))
    return {
        "python": True,
        "javascript": node,
        "typescript": node,
        "java": java,
        "c": bool(shutil.which("gcc")),
        "cpp": bool(shutil.which("g++")),
        "csharp": bool(shutil.which("mcs") and shutil.which("mono")),
        "go": bool(shutil.which("go")),
        "rust": bool(shutil.which("rustc")),
        "php": bool(shutil.which("php")),
        "ruby": bool(shutil.which("ruby")),
        "lua": bool(_find_lua()),
        "bash": bool(_find_bash()),
        "perl": bool(shutil.which("perl")),
        "scala": bool(shutil.which("scala")),
        "swift": bool(shutil.which("swift")),
        "r": bool(shutil.which("Rscript")),
        "kotlin": bool(shutil.which("kotlinc") and shutil.which("java")),
        "sql": True,
        "html": True,
        "css": True,
    }


def _run_via_configured_remote(language: str, code: str, stdin: str, filename: Optional[str]) -> Optional[Dict]:
    """Optional self-hosted Piston (PISTON_URL) or custom Judge0 (JUDGE0_URL) configured via env."""
    piston_url = os.getenv("PISTON_URL", "").strip()
    if piston_url:
        try:
            piston_lang = "c++" if language == "cpp" else ("sqlite3" if language == "sql" else language)
            payload = {
                "language": piston_lang,
                "version": "*",
                "files": [{"name": filename, "content": code}] if filename else [{"content": code}],
                "stdin": stdin or "",
            }
            req = urllib.request.Request(
                piston_url.rstrip("/") + "/execute",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            t0 = time.perf_counter()
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            elapsed_ms = int((time.perf_counter() - t0) * 1000)
            run = data.get("run") or {}
            comp = data.get("compile") or {}
            return {
                "stdout": run.get("stdout") or "",
                "stderr": (comp.get("stderr") or "") + (run.get("stderr") or ""),
                "exit_code": run.get("code", 0),
                "execution_time_ms": elapsed_ms,
                "engine": "piston-remote",
            }
        except Exception as e:
            print(f"Configured PISTON_URL error: {e}")
    return None


def _run_with_installed_runtime(language: str, code: str, stdin: str) -> Dict:
    """Executes code using the installed compiler/interpreter in an isolated temp folder."""
    if language == "sql":
        return _run_sql_sqlite(code)

    exe_ext = ".exe" if os.name == "nt" else ""
    temp_dir = tempfile.mkdtemp(prefix="ide_run_")
    try:
        compile_cmd: Optional[List[str]] = None
        run_cmd: Optional[List[str]] = None
        src_path = ""

        if language == "python":
            src_path = os.path.join(temp_dir, "main.py")
            run_cmd = [sys.executable, "-u", src_path]
        elif language == "javascript":
            node = shutil.which("node")
            if not node:
                raise RuntimeError("Node.js is not installed on this server.")
            src_path = os.path.join(temp_dir, "index.js")
            run_cmd = [node, src_path]
        elif language == "typescript":
            node = shutil.which("node")
            tsc = shutil.which("tsc")
            if tsc and node:
                src_path = os.path.join(temp_dir, "index.ts")
                js_path = os.path.join(temp_dir, "index.js")
                compile_cmd = [tsc, src_path, "--outDir", temp_dir, "--target", "ES2020", "--module", "CommonJS"]
                run_cmd = [node, js_path]
            elif node:
                src_path = os.path.join(temp_dir, "index.ts")
                run_cmd = [node, "--experimental-strip-types", "--no-warnings", src_path]
            else:
                raise RuntimeError("Node.js / TypeScript is not installed on this server.")
        elif language == "java":
            javac = shutil.which("javac")
            java = shutil.which("java")
            if not javac or not java:
                raise RuntimeError("Java JDK (javac/java) is not installed on this server.")
            cls = _detect_java_main_class(code)
            src_path = os.path.join(temp_dir, f"{cls}.java")
            compile_cmd = [javac, src_path]
            run_cmd = [java, "-cp", temp_dir, cls]
        elif language == "c":
            gcc = shutil.which("gcc")
            if not gcc:
                raise RuntimeError("GCC compiler is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.c")
            bin_path = os.path.join(temp_dir, f"main{exe_ext}")
            compile_cmd = [gcc, src_path, "-o", bin_path, "-lm"]
            run_cmd = [bin_path]
        elif language == "cpp":
            gpp = shutil.which("g++")
            if not gpp:
                raise RuntimeError("G++ compiler is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.cpp")
            bin_path = os.path.join(temp_dir, f"main{exe_ext}")
            compile_cmd = [gpp, src_path, "-std=c++17", "-o", bin_path]
            run_cmd = [bin_path]
        elif language == "csharp":
            mcs = shutil.which("mcs")
            mono = shutil.which("mono")
            if not mcs or not mono:
                raise RuntimeError("Mono (mcs/mono) for C# is not installed on this server.")
            src_path = os.path.join(temp_dir, "Program.cs")
            exe_path = os.path.join(temp_dir, "Program.exe")
            compile_cmd = [mcs, src_path, f"-out:{exe_path}"]
            run_cmd = [mono, exe_path]
        elif language == "go":
            go_bin = shutil.which("go")
            if not go_bin:
                raise RuntimeError("Go is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.go")
            run_cmd = [go_bin, "run", src_path]
        elif language == "rust":
            rustc = shutil.which("rustc")
            if not rustc:
                raise RuntimeError("Rust (rustc) is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.rs")
            bin_path = os.path.join(temp_dir, f"main{exe_ext}")
            compile_cmd = [rustc, src_path, "-o", bin_path]
            run_cmd = [bin_path]
        elif language == "php":
            php = shutil.which("php")
            if not php:
                raise RuntimeError("PHP is not installed on this server.")
            src_path = os.path.join(temp_dir, "index.php")
            run_cmd = [php, src_path]
        elif language == "ruby":
            ruby = shutil.which("ruby")
            if not ruby:
                raise RuntimeError("Ruby is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.rb")
            run_cmd = [ruby, src_path]
        elif language == "lua":
            lua = _find_lua()
            if not lua:
                raise RuntimeError("Lua is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.lua")
            run_cmd = [lua, src_path]
        elif language == "bash":
            bash = _find_bash()
            if not bash:
                raise RuntimeError("Bash is not installed on this server.")
            src_path = os.path.join(temp_dir, "script.sh")
            run_cmd = [bash, src_path]
        elif language == "perl":
            perl = shutil.which("perl")
            if not perl:
                raise RuntimeError("Perl is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.pl")
            run_cmd = [perl, src_path]
        elif language == "scala":
            scala = shutil.which("scala")
            if not scala:
                raise RuntimeError("Scala is not installed on this server.")
            src_path = os.path.join(temp_dir, "Main.scala")
            run_cmd = [scala, src_path]
        elif language == "swift":
            swift = shutil.which("swift")
            if not swift:
                raise RuntimeError("Swift is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.swift")
            run_cmd = [swift, src_path]
        elif language == "r":
            rscript = shutil.which("Rscript")
            if not rscript:
                raise RuntimeError("R (Rscript) is not installed on this server.")
            src_path = os.path.join(temp_dir, "main.r")
            run_cmd = [rscript, src_path]
        elif language == "kotlin":
            kotlinc = shutil.which("kotlinc")
            java = shutil.which("java")
            if not kotlinc or not java:
                raise RuntimeError("Kotlin (kotlinc) is not installed on this server.")
            src_path = os.path.join(temp_dir, "Main.kt")
            jar_path = os.path.join(temp_dir, "main.jar")
            compile_cmd = [kotlinc, src_path, "-include-runtime", "-d", jar_path]
            run_cmd = [java, "-jar", jar_path]
        else:
            raise RuntimeError(f"Unsupported language: {language}")

        with open(src_path, "w", encoding="utf-8") as f:
            f.write(code)

        t0 = time.perf_counter()

        if compile_cmd:
            comp = subprocess.run(
                compile_cmd,
                cwd=temp_dir,
                text=True,
                capture_output=True,
                timeout=15,
            )
            if comp.returncode != 0:
                elapsed_ms = int((time.perf_counter() - t0) * 1000)
                return {
                    "stdout": comp.stdout or "",
                    "stderr": comp.stderr or "Compilation failed.",
                    "exit_code": comp.returncode,
                    "execution_time_ms": elapsed_ms,
                    "engine": "local",
                }

        proc = subprocess.run(
            run_cmd,
            cwd=temp_dir,
            input=stdin or "",
            text=True,
            capture_output=True,
            timeout=10,
        )
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return {
            "stdout": proc.stdout or "",
            "stderr": proc.stderr or "",
            "exit_code": proc.returncode,
            "execution_time_ms": elapsed_ms,
            "engine": "local" if settings.ENVIRONMENT.lower() != "production" else "server",
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "Execution timed out (limit: 10 seconds).",
            "exit_code": 124,
            "execution_time_ms": 10000,
            "engine": "timeout",
        }
    except OSError as e:
        return {
            "stdout": "",
            "stderr": f"Runtime error while starting {language}: {e}",
            "exit_code": 1,
            "execution_time_ms": 0,
            "engine": "runtime-error",
        }
    except RuntimeError as e:
        return {
            "stdout": "",
            "stderr": (
                f"{e}\n\n"
                "Ready right now without extra setup: Python, Java, C, C++, JavaScript, TypeScript, SQL, HTML, CSS. "
                "For full 18+ language support on deployment, build with the included backend Dockerfile or set PISTON_URL."
            ),
            "exit_code": 1,
            "execution_time_ms": 0,
            "engine": "missing-runtime",
        }
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


@router.get("/runtimes")
async def get_runtimes(current_user: User = Depends(get_current_user)):
    runtimes = _get_available_runtimes()
    return {
        "available": [k for k, v in runtimes.items() if v],
        "missing": [k for k, v in runtimes.items() if not v],
        "runtimes": runtimes,
        "remote_configured": bool(os.getenv("PISTON_URL", "").strip()),
    }


@router.post("/execute")
async def ide_execute(
    request: IDEExecuteRequest,
    current_user: User = Depends(get_current_user),
):
    lang = (request.language or "python").strip().lower()
    if lang == "c++":
        lang = "cpp"
    if lang == "c#":
        lang = "csharp"

    remote = _run_via_configured_remote(lang, request.code, request.stdin, request.filename)
    if remote is not None:
        return remote

    return _run_with_installed_runtime(lang, request.code, request.stdin)


@router.post("/chat")
async def ide_chat(
    request: IDEChatRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        response = await content_analyzer.generate_ide_chat(
            role=request.role,
            language=request.language,
            code=request.code,
            chat_input=request.chat_input,
            history=request.history,
        )
        return {"response": response}
    except Exception as e:
        print(f"IDE Chat Route Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
