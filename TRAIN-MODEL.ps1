Set-Location $PSScriptRoot
if (-not (Test-Path "backend\.venv\Scripts\python.exe")) { py -3.12 -m venv backend\.venv }
& ".\backend\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt -r scripts\requirements-training.txt
& ".\backend\.venv\Scripts\python.exe" scripts\train_model.py
& ".\backend\.venv\Scripts\python.exe" scripts\evaluate_model.py
