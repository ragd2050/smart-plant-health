# Smart Plant Health Inspection - Windows integration setup
# Run in PowerShell from the project root: .\setup-integration.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$modelDestination = Join-Path $root 'backend\models\basil_health_model.keras'
# The model is not in the ZIP: retrieve it from the original training folder.
$original = Join-Path (Split-Path -Parent $root) 'Smart-Plant-Health-Inspection\models\basil_health_model.keras'
if (-not (Test-Path $modelDestination)) {
    if (Test-Path $original) {
        Copy-Item -LiteralPath $original -Destination $modelDestination
        Write-Host "Model copied from original training project." -ForegroundColor Green
    } else {
        Write-Host "MODEL MISSING: copy basil_health_model.keras to:" -ForegroundColor Yellow
        Write-Host "  $modelDestination"
        Write-Host "The original file may be in your previous Smart-Plant-Health-Inspection/models folder."
    }
} else {
    Write-Host 'Trained model file exists.' -ForegroundColor Green
}
$backendEnv = Join-Path $root 'backend\.env'
$frontendEnv = Join-Path $root 'frontend\.env.local'
if (-not (Test-Path $backendEnv)) { Copy-Item (Join-Path $root 'backend\.env.example') $backendEnv }
if (-not (Test-Path $frontendEnv)) { Copy-Item (Join-Path $root 'frontend\.env.example') $frontendEnv }
Write-Host 'Configuration files are ready.' -ForegroundColor Green
Write-Host 'Next: install backend requirements and frontend packages as shown in RUN-WINDOWS.md.'
