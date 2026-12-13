@echo off
setlocal
set "LOCAL_MVN=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.16\0daed3be3ebd1c706f0e69e8b07c6b73f5cc4ea3dfce72a8d0ec2e849ca2ddb0\bin\mvn.cmd"
where mvn >nul 2>nul
if %ERRORLEVEL% EQU 0 goto use_path
if exist "%LOCAL_MVN%" goto use_local
echo Maven not found on PATH or in local wrapper cache. 1>&2
exit /b 1

:use_path
call mvn %*
exit /b %ERRORLEVEL%

:use_local
call "%LOCAL_MVN%" %*
exit /b %ERRORLEVEL%
