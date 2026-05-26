@echo off
cd /d C:\GitHub\nizigen-web
if not exist .codex-runtime mkdir .codex-runtime
"C:\Coding\Nodejs\npm.cmd" run dev -- --port 3000 > .codex-runtime\frontend.log 2>&1
pause
