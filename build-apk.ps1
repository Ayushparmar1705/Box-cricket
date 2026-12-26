param(
    [string]$Profile = "preview",
    [switch]$Local,
    [switch]$SkipTypeCheck
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Box Cricket Mobile App - APK Builder   " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Install dependencies if node_modules is missing
if (-not (Test-Path "node_modules")) {
    Write-Host "`n[1/4] Installing npm dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
} else {
    Write-Host "`n[1/4] Dependencies found (node_modules)." -ForegroundColor Green
}

# 2. TypeScript check
if (-not $SkipTypeCheck) {
    Write-Host "`n[2/4] Running TypeScript check (npx tsc --noEmit)..." -ForegroundColor Yellow
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed. Fix errors before building APK." }
    Write-Host "TypeScript check passed." -ForegroundColor Green
} else {
    Write-Host "`n[2/4] Skipping TypeScript check." -ForegroundColor DarkYellow
}

# 3. Ensure EAS CLI & login
Write-Host "`n[3/4] Checking Expo EAS authentication..." -ForegroundColor Yellow
$easCmd = Get-Command eas -ErrorAction SilentlyContinue
$prevErrorPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
if ($null -eq $easCmd) {
    Write-Host "Using npx eas-cli (global eas not found)..." -ForegroundColor DarkGray
    $whoOutput = npx --yes eas-cli whoami 2>&1
} else {
    $whoOutput = eas whoami 2>&1
}
$whoExitCode = $LASTEXITCODE
$ErrorActionPreference = $prevErrorPref

$who = ($whoOutput | Where-Object { $_ -is [string] -and $_ -notmatch "eas-cli@.*is now available|To upgrade, run:|npm install -g eas-cli|Proceeding with outdated" } | Select-Object -Last 1)
if (-not $who) {
    $who = ($whoOutput | Select-Object -Last 1)
}

if ($whoExitCode -ne 0) {
    Write-Host "Not logged in to Expo EAS. Launching 'eas login'..." -ForegroundColor Yellow
    if ($null -eq $easCmd) { npx --yes eas-cli login } else { eas login }
    if ($LASTEXITCODE -ne 0) { throw "EAS login failed." }
} else {
    Write-Host "Logged in as: $who" -ForegroundColor Green
}

# 4. Build Android APK
Write-Host "`n[4/4] Starting Android APK build (profile: $Profile)..." -ForegroundColor Yellow
$buildArgs = @("build", "--platform", "android", "--profile", $Profile)
if ($Local) {
    $buildArgs += "--local"
}

$ErrorActionPreference = "Continue"
if ($null -eq $easCmd) {
    npx --yes eas-cli @buildArgs
} else {
    eas @buildArgs
}
$buildExitCode = $LASTEXITCODE
$ErrorActionPreference = $prevErrorPref

if ($buildExitCode -ne 0) { throw "EAS APK build failed." }

Write-Host "`nAPK build completed successfully!" -ForegroundColor Green
