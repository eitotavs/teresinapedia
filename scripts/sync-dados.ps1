<#
.SYNOPSIS
  Executa pipelines de dados e roda auditoria enxuta no final.

.EXAMPLE
  powershell -File scripts/sync-dados.ps1 -Mode 01
  powershell -File scripts/sync-dados.ps1 -Mode 02 -Offline
  powershell -File scripts/sync-dados.ps1 -Mode 07 -Offline
  powershell -File scripts/sync-dados.ps1 -Mode semanal
#>
param(
  [ValidateSet("semanal", "01", "02", "07", "all")]
  [string]$Mode = "semanal",
  [switch]$Offline
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$ok = $true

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
  $flag02 = if ($Offline) { " --offline" } else { "" }
  Run-Py "02:sync" (Join-Path $root "02-bolso-teresina") "pipelines/sync_all.py$flag02"
}
if ($Mode -in @("01", "all")) {
  Run-Py "01:sync_all" (Join-Path $root "01-bairros-e-clima") "pipelines/sync_all.py"
}
if ($Mode -in @("02", "all")) {
  $flag02 = if ($Offline) { " --offline" } else { "" }
  Run-Py "02:sync_all" (Join-Path $root "02-bolso-teresina") "pipelines/sync_all.py$flag02"
}
if ($Mode -in @("07", "all")) {
  $flag07 = if ($Offline) { " --offline" } else { "" }
  Run-Py "07:inflacao" (Join-Path $root "07-inflacao-e-precos") "pipelines/inflacao.py$flag07"
}

Write-Output "---"
python (Join-Path $PSScriptRoot "build-rede-resumo.py")
python (Join-Path $PSScriptRoot "audit-dados.py")
if (-not $ok) { exit 1 }
