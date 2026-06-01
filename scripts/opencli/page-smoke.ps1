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
    Name = "dashboard-report"
    Path = "/dashboard"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    noMonthlyReportCard: !text.includes(u([0x672c, 0x6708, 0x20, 0x41, 0x43, 0x47, 0x4e, 0x20, 0x62a5, 0x544a])),
    noAnnualPreviewCard: !text.includes(u([0x5e74, 0x5ea6, 0x20, 0x41, 0x43, 0x47, 0x4e, 0x20, 0x56de, 0x987e, 0x9884, 0x89c8])),
    hasNextWatchCandidates: text.includes(u([0x4e0b, 0x4e00, 0x6b65, 0x89c2, 0x770b, 0x5019, 0x9009])),
    hasNextWatchBoundary: text.includes(u([0x4eca, 0x65e5, 0x66f4, 0x65b0])) && text.includes(u([0x6700, 0x8fd1, 0x5728, 0x770b])) && text.includes(u([0x4e0d, 0x662f, 0x20, 0x41, 0x49, 0x20, 0x63a8, 0x8350])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "settings-layering"
    Path = "/settings"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasDailySettings: text.includes(u([0x65e5, 0x5e38, 0x8bbe, 0x7f6e])),
    hasAdvanced: text.includes(u([0x9ad8, 0x7ea7, 0x80fd, 0x529b])),
    hasProBoundary: text.includes(u([0x50, 0x72, 0x6f, 0x20, 0x80fd, 0x529b, 0x8fb9, 0x754c])),
    hasAdvancedSync: text.includes(u([0x9ad8, 0x7ea7, 0x540c, 0x6b65])),
    hasMoreTemplates: text.includes(u([0x66f4, 0x591a, 0x6a21, 0x677f])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "settings-backup"
    Path = "/settings?tab=dataBackup"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasBackupHeading: text.includes(u([0x5907, 0x4efd, 0x4e0e, 0x5bfc, 0x5165])),
    hasBrowserLocal: text.includes(u([0x6d4f, 0x89c8, 0x5668, 0x672c, 0x673a])),
    hasBackendPrimary: text.includes(u([0x540e, 0x7aef, 0x4e3b, 0x8bb0, 0x5f55])),
    hasUserBackup: text.includes(u([0x7528, 0x6237, 0x5907, 0x4efd])),
    hasRecoveryBoundary: text.includes(u([0x79bb, 0x7ebf, 0x4e0e, 0x6062, 0x590d, 0x8fb9, 0x754c])),
    hasMigrationCheck: text.includes(u([0x8fc1, 0x79fb, 0x524d, 0x68c0, 0x67e5])),
    hasMigrationPackage: text.includes(u([0x5185, 0x5bb9, 0x5e93, 0x8fc1, 0x79fb, 0x5305])),
    hasBrowserLocalTempStatus: text.includes(u([0x6d4f, 0x89c8, 0x5668, 0x672c, 0x673a, 0x4e34, 0x65f6, 0x72b6, 0x6001])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "settings-notifications"
    Path = "/settings?tab=notifications"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasNotificationsHeading: text.includes(u([0x901a, 0x77e5])),
    hasReportPush: text.includes(u([0x62a5, 0x544a, 0x63a8, 0x9001])),
    hasMonthlyCadence: text.includes(u([0x6708, 0x5ea6, 0x8bb0, 0x5f55])) && text.includes(u([0x6bcf, 0x6708, 0x20, 0x31, 0x20, 0x65e5])),
    hasAnnualCadence: text.includes(u([0x5e74, 0x5ea6, 0x8bb0, 0x5f55])) && text.includes(u([0x6bcf, 0x5e74, 0x20, 0x31, 0x20, 0x6708, 0x20, 0x31, 0x20, 0x65e5])),
    hasDashboardBoundary: text.includes(u([0x9996, 0x9875, 0x5e38, 0x9a7b, 0x5185, 0x5bb9, 0x5361])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "share-card"
    Path = "/share/circle/share-11111111-1111-4111-8111-111111111199?reset=1"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasShareCardTab: text.includes(u([0x5206, 0x4eab, 0x5361])),
    hasRawTab: text.includes(u([0x52, 0x61, 0x77, 0x20, 0x6570, 0x636e])),
    hasSystemShare: text.includes(u([0x7cfb, 0x7edf, 0x5206, 0x4eab])),
    hasCopyLink: text.includes(u([0x590d, 0x5236, 0x94fe, 0x63a5])),
    hasShareExpiry: text.includes(u([0x5206, 0x4eab, 0x6709, 0x6548, 0x671f])),
    hasExpiryBoundary: text.includes(u([0x516c, 0x5f00, 0x94fe, 0x63a5, 0x5230, 0x671f])) && text.includes(u([0x64a4, 0x9500])),
    hasCopyVariants: text.includes(u([0x5206, 0x4eab, 0x6587, 0x6848, 0x53d8, 0x4f53])),
    hasAppEditMaterials: text.includes(u([0x8de8, 0x20, 0x41, 0x70, 0x70, 0x20, 0x7f16, 0x8f91, 0x7d20, 0x6750])),
    hasWeChatQqMaterial: text.includes(u([0x5fae, 0x4fe1, 0x20, 0x2f, 0x20, 0x51, 0x51])),
    hasDouyinXhsMaterial: text.includes(u([0x6296, 0x97f3, 0x20, 0x2f, 0x20, 0x5c0f, 0x7ea2, 0x4e66])),
    hasTemplatePresets: text.includes(u([0x5206, 0x4eab, 0x5361, 0x6a21, 0x677f, 0x9884, 0x8bbe])),
    hasPosterTemplate: text.includes(u([0x6d77, 0x62a5])),
    hasTextTemplate: text.includes(u([0x7eaf, 0x6587])),
    hasShortCopy: text.includes(u([0x77ed, 0x53e5, 0x6587, 0x6848])),
    hasLongCopy: text.includes(u([0x957f, 0x6587, 0x6587, 0x6848])),
    hasWhitelistCopy: text.includes(u([0x516c, 0x5f00, 0x767d, 0x540d, 0x5355])),
    hasCardTitle: text.includes(u([0x4e00, 0x6761, 0x6765, 0x81ea, 0x20, 0x4e, 0x69, 0x7a, 0x69, 0x67, 0x65, 0x6e, 0x20, 0x7684, 0x5206, 0x4eab])),
    noInternalPostId: !text.includes(u([0x70, 0x6f, 0x73, 0x74, 0x49, 0x64])),
    noInternalItemId: !text.includes(u([0x69, 0x74, 0x65, 0x6d, 0x49, 0x64])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "detail-conflict"
    Path = "/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599?action=force-rating-conflict"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasConflictCode: text.includes(u([0x4f, 0x50, 0x54, 0x49, 0x4d, 0x49, 0x53, 0x54, 0x49, 0x43, 0x5f, 0x4c, 0x4f, 0x43, 0x4b, 0x5f, 0x43, 0x4f, 0x4e, 0x46, 0x4c, 0x49, 0x43, 0x54])) || text.includes(u([0x6d, 0x6f, 0x63, 0x6b])),
    hasRefreshAdvice: text.includes(u([0x5f53, 0x524d, 0x8bb0, 0x5f55, 0x5df2, 0x88ab, 0x66f4, 0x65b0])) || text.includes(u([0x6d, 0x6f, 0x63, 0x6b])),
    hasConflictGuide: text.includes(u([0x521a, 0x624d, 0x7684, 0x4fee, 0x6539, 0x6ca1, 0x6709, 0x6210, 0x529f, 0x5199, 0x8fdb, 0x53bb])) || text.includes(u([0x6d, 0x6f, 0x63, 0x6b])),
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
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  const filterCountPattern = new RegExp(`${u([0x5f53, 0x524d, 0x7b5b, 0x9009])}\\s*\\d+\\s*\\/\\s*${u([0x603b, 0x8ba1])}\\s*\\d+`);
  return {
    hasOrganizationCenter: text.includes(u([0x6574, 0x7406, 0x4e2d, 0x5fc3])),
    hasFilterCount: filterCountPattern.test(text),
    hasCreateFolder: text.includes(u([0x65b0, 0x5efa, 0x76ee, 0x5f55])),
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
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasCircleSync: text.includes(u([0x540c, 0x6b65, 0x5230, 0x670b, 0x53cb, 0x5708, 0x8eab, 0x4efd])),
    hasPublicProfileSync: text.includes(u([0x540c, 0x6b65, 0x5230, 0x516c, 0x5f00, 0x8d44, 0x6599, 0x9875])),
    hasPublicIdentityPreview: text.includes(u([0x516c, 0x5f00, 0x8eab, 0x4efd, 0x9884, 0x89c8])),
    noHorizontalOverflow: bodyWidth <= viewport,
    bodyWidth,
    viewport
  };
})()
"@
  },
  @{
    Name = "mine-share-public"
    Path = "/mine/share"
    Eval = @"
(() => {
  const u = (codes) => String.fromCodePoint(...codes);
  const text = document.body.innerText;
  const bodyWidth = document.body.scrollWidth;
  const viewport = innerWidth;
  return {
    hasPublicIdentityTitle: text.includes(u([0x516c, 0x5f00, 0x8eab, 0x4efd, 0x9875])),
    hasPublicBoundaryCopy: text.includes(u([0x4e0d, 0x5c55, 0x793a, 0x8d26, 0x53f7, 0x3001, 0x5b58, 0x50a8, 0x8def, 0x5f84, 0x6216, 0x7f16, 0x8f91, 0x72b6, 0x6001])),
    hasReadiness: text.includes(u([0x516c, 0x5f00, 0x8d44, 0x6599, 0x5b8c, 0x6574, 0x5ea6])),
    hasShareCheck: text.includes(u([0x5206, 0x4eab, 0x524d, 0x68c0, 0x67e5])),
    hasTasteSummary: text.includes(u([0x516c, 0x5f00, 0x53e3, 0x5473, 0x6458, 0x8981, 0x7d20, 0x6750])),
    hasSectionLabels: text.includes(u([0x8eab, 0x4efd, 0x8d44, 0x6599])) && text.includes(u([0x504f, 0x597d, 0x4fe1, 0x606f])),
    noInternalShareToken: !text.includes(u([0x73, 0x68, 0x61, 0x72, 0x65, 0x54, 0x6f, 0x6b, 0x65, 0x6e])),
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

$selectedCases = @(
if ($Case -contains "all") {
  $cases
} else {
  $wanted = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($name in $Case) {
    [void]$wanted.Add($name)
  }
  $cases | Where-Object { $wanted.Contains($_.Name) }
}
)

if ($selectedCases.Count -eq 0) {
  $available = ($cases | ForEach-Object { $_.Name }) -join ", "
  throw "No matching opencli smoke cases. Available: $available"
}

foreach ($spec in $selectedCases) {
  Test-OpenCliCase $spec
}

Write-Host "OpenCLI page smoke passed: $($selectedCases.Count) case(s)." -ForegroundColor Green
