<#
.SYNOPSIS
  Executa pipelines de dados da Rede Teresinapédia e roda resumo + auditoria no final.

.EXAMPLE
  powershell -File scripts/sync-dados.ps1 -Mode 03 -Offline
  powershell -File scripts/sync-dados.ps1 -Mode 04 -Offline
  powershell -File scripts/sync-dados.ps1 -Mode semanal
  powershell -File scripts/sync-dados.ps1 -Mode mensal
  powershell -File scripts/sync-dados.ps1 -Mode all -Offline
#>
param(
  [ValidateSet("semanal", "mensal", "01", "02", "03", "04", "07", "all")]
  [string]$Mode = "semanal",
  [switch]$Offline
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$ok = $true
$offlineFlag = if ($Offline) { " --offline" } else { "" }

function Run-Py {
  param([string]$Label, [string]$WorkDir, [string]$ArgsLine)
  Push-Location $WorkDir
  $out = Invoke-Expression "python $ArgsLine" 2>&1 | Out-String
  $code = $LASTEXITCODE
  Pop-Location
  if ($code -eq 0) {
    Write-Output "[PASS] $Label"
  } else {
    $script:ok = $false
    Write-Output "[FAIL] $Label (code $code)"
    ($out -split "`r?`n" | Where-Object { $_ -ne "" } | Select-Object -Last 20) -join "`n" | Write-Output
  }
}

if ($Mode -eq "semanal") {
  Run-Py "01:infodengue" (Join-Path $root "01-bairros-e-clima") "pipelines/fetch_infodengue.py"
  Run-Py "02:sync" (Join-Path $root "02-bolso-teresina") "pipelines/sync_all.py$offlineFlag"
  Run-Py "04:sync" (Join-Path $root "04-calor-queimadas-40anos") "pipelines/sync_all.py$offlineFlag"
}
if ($Mode -eq "mensal") {
  Run-Py "03:sync" (Join-Path $root "03-energia-e-onibus") "pipelines/sync_all.py$offlineFlag"
  Run-Py "04:sync" (Join-Path $root "04-calor-queimadas-40anos") "pipelines/sync_all.py$offlineFlag"
  Run-Py "07:inflacao" (Join-Path $root "07-inflacao-e-precos") "pipelines/inflacao.py$offlineFlag"
}
if ($Mode -in @("01", "all")) {
  Run-Py "01:sync_all" (Join-Path $root "01-bairros-e-clima") "pipelines/sync_all.py"
}
if ($Mode -in @("02", "all")) {
  Run-Py "02:sync_all" (Join-Path $root "02-bolso-teresina") "pipelines/sync_all.py$offlineFlag"
}
if ($Mode -in @("03", "all")) {
  Run-Py "03:sync_all" (Join-Path $root "03-energia-e-onibus") "pipelines/sync_all.py$offlineFlag"
}
if ($Mode -in @("04", "all")) {
  Run-Py "04:sync_all" (Join-Path $root "04-calor-queimadas-40anos") "pipelines/sync_all.py$offlineFlag"
}
if ($Mode -in @("07", "all")) {
  Run-Py "07:inflacao" (Join-Path $root "07-inflacao-e-precos") "pipelines/inflacao.py$offlineFlag"
}

Write-Output "---"
python (Join-Path $PSScriptRoot "build-rede-resumo.py")
python (Join-Path $PSScriptRoot "audit-dados.py")
if (-not $ok) { exit 1 }
