@echo off
REM scripts/opencli/api.cmd — Windows wrapper around `opencli nizigen <command>`
REM Sets sensible defaults for the local dev stack.
REM
REM Usage:
REM   scripts\opencli\api.cmd health
REM   scripts\opencli\api.cmd circle-list -f json
REM   set NIZIGEN_USER_ID=test_user_b && scripts\opencli\api.cmd dashboard

if not defined NIZIGEN_BACKEND  set "NIZIGEN_BACKEND=http://127.0.0.1:4000"
if not defined NIZIGEN_FRONTEND set "NIZIGEN_FRONTEND=http://127.0.0.1:3000"
if not defined NIZIGEN_USER_ID  set "NIZIGEN_USER_ID=test_user_a"

if "%~1"=="" (
  echo usage: api.cmd ^<command^> [args...]
  echo        api.cmd list                 ^# list all nizigen commands
  exit /b 2
)

if /I "%~1"=="list" (
  opencli list -f json
  exit /b %ERRORLEVEL%
)

opencli nizigen %*
exit /b %ERRORLEVEL%
