@echo off
title SwaraGuru - Indian Music Studio
echo Starting SwaraGuru Indian Music Studio...
echo Opening http://127.0.0.1:5173 in your browser...
start "" http://127.0.0.1:5173
npm.cmd run dev -- --port 5173 --host 127.0.0.1
pause
