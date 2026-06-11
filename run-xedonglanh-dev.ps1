$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$be = Join-Path $root 'XEDONGLANH\be_xe_dong_lanh'
$fe = Join-Path $root 'XEDONGLANH\fe_xe_dong_lanh'

if (-not (Test-Path $be)) { throw "Backend folder not found: $be" }
if (-not (Test-Path $fe)) { throw "Frontend folder not found: $fe" }

Write-Host 'Starting backend on http://localhost:3001 ...'
Start-Process powershell -ArgumentList @(
  '-NoExit',
  '-Command',
  "Set-Location '$be'; npm run start:dev"
)

Start-Sleep -Seconds 2

Write-Host 'Starting frontend on http://localhost:3000 ...'
Start-Process powershell -ArgumentList @(
  '-NoExit',
  '-Command',
  "Set-Location '$fe'; npm run dev"
)

Write-Host ''
Write-Host 'Done. Two PowerShell windows were opened:' -ForegroundColor Green
Write-Host '  - Backend:  npm run start:dev'
Write-Host '  - Frontend: npm run dev'
Write-Host ''
Write-Host 'If MongoDB Atlas is configured correctly in the backend .env, both should boot normally.' -ForegroundColor Yellow
