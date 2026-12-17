@echo off
set APP=%1
if "%APP%"=="" (
    set APP=36flow-ai
)
echo Building Docker image for %APP%...
node scripts/build-docker.mjs %APP% %2 %3 %4 %5
