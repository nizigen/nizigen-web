param(
  [string]$BaseUrl = "http://127.0.0.1:3000",
  [string]$SessionPrefix = "nizigen-smoke",
  [string]$ScreenshotDir = "C:\tmp\opencli-smoke",
  [string[]]$Case = @("all"),
  [switch]$NoScreenshot
)

$ErrorActionPreference = "Stop"

$cases = @(
  @{
    Name = "settings-layering"
    Path = "/settings"
    Eval = @"
(() => {
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasDailySettings: text.includes("日常设置"),
    hasAdvanced: text.includes("高级能力"),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "library-organization"
    Path = "/library/anime"
    Eval = @"
(() => {
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasOrganizationCenter: text.includes("整理中心"),
    hasFilterCount: /当前筛选\s*\d+\s*\/\s*总计\s*\d+/.test(text),
    hasCreateFolder: text.includes("新建目录"),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "mine-public-identity"
    Path = "/mine"
    Eval = @"
(() => {
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasCircleSync: text.includes("同步到朋友圈身份"),
    hasPublicProfileSync: text.includes("同步到公开资料页"),
    hasPublicIdentityPreview: text.includes("公开身份预览"),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  }
)

function Get-JsonPayload {
  param([string]$Text)

  $start = $Text.IndexOf("{")
  $end = $Text.LastIndexOf("}")
  if ($start -lt 0 -or $end -lt $start) {
    throw "OpenCLI output did not contain a JSON object: $Text"
  }
  return $Text.Substring($start, $end - $start + 1) | ConvertFrom-Json
}

function Invoke-OpenCliText {
  param([string[]]$OpenCliArgs)

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & opencli @OpenCliArgs 2>&1 | ForEach-Object { "$_" } | Out-String
  } finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }
  if ($LASTEXITCODE -ne 0) {
    throw "opencli $($OpenCliArgs -join ' ') failed with exit code $LASTEXITCODE`n$output"
  }
  return $output
}

function Test-OpenCliCase {
  param([hashtable]$Spec)

  $session = "$SessionPrefix-$($Spec.Name)"
  $url = "$($BaseUrl.TrimEnd('/'))$($Spec.Path)"
  Write-Host "== $($Spec.Name) ==" -ForegroundColor Cyan
  Write-Host "open $url"

  Invoke-OpenCliText -OpenCliArgs @("browser", $session, "open", $url) | Out-Null

  $evalOutput = Invoke-OpenCliText -OpenCliArgs @("browser", $session, "eval", $Spec.Eval)
  $result = Get-JsonPayload $evalOutput

  $consoleOutput = Invoke-OpenCliText -OpenCliArgs @("browser", $session, "console", "--level", "error")
  $console = Get-JsonPayload $consoleOutput

  if (-not $NoScreenshot) {
    New-Item -ItemType Directory -Force -Path $ScreenshotDir | Out-Null
    $screenshotPath = Join-Path $ScreenshotDir "$($Spec.Name).png"
    Invoke-OpenCliText -OpenCliArgs @("browser", $session, "screenshot", $screenshotPath) | Out-Null
    Write-Host "screenshot $screenshotPath"
  }

  $failed = @()
  foreach ($property in $result.PSObject.Properties) {
    if ($property.Value -is [bool] -and -not $property.Value) {
      $failed += $property.Name
    }
  }
  if (($console.count -as [int]) -gt 0) {
    $failed += "consoleErrors=$($console.count)"
  }

  $summary = $result | ConvertTo-Json -Compress
  if ($failed.Count -gt 0) {
    Write-Host "FAIL $summary" -ForegroundColor Red
    throw "$($Spec.Name) failed: $($failed -join ', ')"
  }

  Write-Host "PASS $summary" -ForegroundColor Green
}

$selectedCases = if ($Case -contains "all") {
  $cases
} else {
  $wanted = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($name in $Case) {
    [void]$wanted.Add($name)
  }
  $cases | Where-Object { $wanted.Contains($_.Name) }
}

if ($selectedCases.Count -eq 0) {
  $available = ($cases | ForEach-Object { $_.Name }) -join ", "
  throw "No matching opencli smoke cases. Available: $available"
}

foreach ($spec in $selectedCases) {
  Test-OpenCliCase $spec
}

Write-Host "OpenCLI page smoke passed: $($selectedCases.Count) case(s)." -ForegroundColor Green
