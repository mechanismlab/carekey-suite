@echo off
setlocal
call "%~dp0android-build-env.cmd" >nul
cd /d "%~dp0..\android"
if "%~1"=="" (
  call gradlew.bat assembleDebug --no-daemon --console=plain
) else (
  call gradlew.bat %* --no-daemon --console=plain
)
exit /b %ERRORLEVEL%
