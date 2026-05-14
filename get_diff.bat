@echo off
setlocal

REM Name of the output file
set OUTPUT_FILE=git-diff.txt

echo Running git diff...
git diff > "%OUTPUT_FILE%"

if errorlevel 1 (
    echo.
    echo [ERROR] git diff failed. Are you in a Git repository?
    exit /b 1
)

echo.
echo Diff written to "%OUTPUT_FILE%".
endlocal
