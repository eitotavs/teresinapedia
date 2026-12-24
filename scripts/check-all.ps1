<#
.SYNOPSIS
  Validação enxuta para agentes (Projetos 01, 02 e 07).
  Suprime logs ruidosos em sucesso e mostra apenas as últimas linhas em falha.

.EXAMPLE
  powershell -File scripts/check-all.ps1
  powershell -File scripts/check-all.ps1 -Only 07 -SkipBuild
  powershell -File scripts/check-all.ps1 -Json
#>
param(
  [ValidateSet("all", "01", "02", "07")]
  [string]$Only = "all",
  [switch]$SkipBuild,
  [switch]$SkipLint,
  [switch]$Json
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$results = @()

function Invoke-Step {
  param(
    [string]$Project,
    [string]$Step,
    [string]$WorkDir,
    [string]$Command
  )
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  Push-Location $WorkDir
  $output = Invoke-Expression $Command 2>&1 | Out-String
  $code = $LASTEXITCODE
  Pop-Location
  $sw.Stop()

  $tail = ""
  if ($code -ne 0) {
    $lines = $output -split "`r?`n" | Where-Object { $_ -ne "" }
    $tail = ($lines | Select-Object -Last 25) -join "`n"
  }

  return [pscustomobject]@{
    project = $Project
    step    = $Step
    ok      = ($code -eq 0)
    code    = $code
    ms      = [int]$sw.ElapsedMilliseconds
    tail    = $tail
  }
}

if ($Only -in @("all", "01")) {
  $dir01 = Join-Path $root "01-bairros-e-clima"
  $results += Invoke-Step "01" "tsc" $dir01 "npx.cmd tsc --noEmit"
  if (-not $SkipBuild) {
    $results += Invoke-Step "01" "build" $dir01 "npm.cmd run build"
  }
}

if ($Only -in @("all", "02")) {
  $dir02 = Join-Path $root "02-bolso-teresina"
  $results += Invoke-Step "02" "test" $dir02 "npm.cmd test"
  $results += Invoke-Step "02" "typecheck" $dir02 "npm.cmd run typecheck"
  if (-not $SkipLint) {
    $results += Invoke-Step "02" "lint" $dir02 "npm.cmd run lint"
  }
  if (-not $SkipBuild) {
    $results += Invoke-Step "02" "build" $dir02 "npm.cmd run build"
  }
}

if ($Only -in @("all", "07")) {
  $dir07 = Join-Path $root "07-inflacao-e-precos"
  $results += Invoke-Step "07" "test" $dir07 "npm.cmd test"
  $results += Invoke-Step "07" "typecheck" $dir07 "npm.cmd run typecheck"
  if (-not $SkipLint) {
    $results += Invoke-Step "07" "lint" $dir07 "npm.cmd run lint"
  }
  if (-not $SkipBuild) {
    $results += Invoke-Step "07" "build" $dir07 "npm.cmd run build"
  }
}

$failed = @($results | Where-Object { -not $_.ok })

if ($Json) {
  [pscustomobject]@{
    ok      = ($failed.Count -eq 0)
    steps   = $results
  } | ConvertTo-Json -Depth 4
} else {
  foreach ($r in $results) {
    $tag = if ($r.ok) { "PASS" } else { "FAIL" }
    Write-Output "[$tag] $($r.project):$($r.step) ($($r.ms)ms)"
    if (-not $r.ok -and $r.tail) {
      Write-Output $r.tail
      Write-Output "---"
    }
  }
  $summary = if ($failed.Count -eq 0) { "ALL OK" } else { "$($failed.Count) FAILED" }
  Write-Output "SUMMARY: $summary ($($results.Count) checks)"
}

if ($failed.Count -gt 0) { exit 1 } else { exit 0 }
