$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"
$PythonExe = Join-Path $BackendDir ".venv\Scripts\python.exe"
$NodeDir = "C:\Program Files\nodejs"

if (Test-Path $NodeDir) {
    $env:Path = "$NodeDir;$env:Path"
}

Write-Host "1) FastAPI 백엔드 시작 (http://127.0.0.1:8000)..." -ForegroundColor Cyan
$BackendProc = Start-Process -FilePath $PythonExe `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $BackendDir `
    -PassThru

try {
    Write-Host "2) Next.js 프론트엔드 시작 (http://localhost:3000)..." -ForegroundColor Green
    Write-Host "   종료하려면 Ctrl+C를 누르세요." -ForegroundColor Yellow
    Set-Location $FrontendDir
    & "$NodeDir\npm.cmd" run dev
}
finally {
    if ($BackendProc -and -not $BackendProc.HasExited) {
        Write-Host "백엔드 서버를 종료합니다..." -ForegroundColor DarkGray
        Stop-Process -Id $BackendProc.Id -Force -ErrorAction SilentlyContinue
    }
}
