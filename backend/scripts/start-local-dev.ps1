[CmdletBinding()]
param(
    [ValidateRange(1, 65535)][int]$DatabasePort = 5432,
    [ValidatePattern('^[a-z_][a-z0-9_]*$')][string]$DatabaseUser = 'library_test_runner',
    [ValidateRange(1, 65535)][int]$BackendPort = 1338,
    [ValidateRange(1, 65535)][int]$FrontendPort = 5174,
    [switch]$SkipChecks,
    [switch]$SkipBuild,
    [switch]$ReuseExisting,
    [switch]$WaitForTestRetry
)

$ErrorActionPreference = 'Stop'
$backendPath = Split-Path -Parent $PSScriptRoot
$projectPath = Split-Path -Parent $backendPath
$frontendPath = Join-Path $projectPath 'frontend'
$previousSession = $null
if ($ReuseExisting) {
    $previousSession = Get-Content -LiteralPath (Join-Path $backendPath '.tmp\local-dev-current.json') -Raw | ConvertFrom-Json
    if ($previousSession.database -notmatch '^library_dev_local_\d{8}_\d{6}_[a-f0-9]{8}$') { throw 'Only a recorded private development database can be reused.' }
    if ($previousSession.backendUrl -ne "http://127.0.0.1:$BackendPort" -or $previousSession.frontendUrl -ne "http://127.0.0.1:$FrontendPort") { throw 'Reuse must retain the recorded local ports.' }
}
$localRunId = (Get-Date -Format 'yyyyMMdd_HHmmss') + '_' + [Guid]::NewGuid().ToString('N').Substring(0, 8)
$localDirectory = Join-Path $backendPath ('.tmp\local-dev\' + $localRunId)
New-Item -ItemType Directory -Path $localDirectory -Force | Out-Null
$statusPath = Join-Path $backendPath '.tmp\local-dev-current.json'
$status = [ordered]@{
    phase = 'preflight'; database = ('library_dev_local_' + $localRunId)
    backendUrl = "http://127.0.0.1:$BackendPort"; frontendUrl = "http://127.0.0.1:$FrontendPort"
    directory = $localDirectory; backendPid = $null; frontendPid = $null; checksExitCode = $null
}
if ($ReuseExisting) {
    $status.database = $previousSession.database
    $status.backendPid = $previousSession.backendPid
    $status.frontendPid = $previousSession.frontendPid
}
function Save-LocalStatus {
    [IO.File]::WriteAllText($statusPath, ($status | ConvertTo-Json -Depth 4))
}
function New-LocalSecret {
    $localBytes = New-Object byte[] 32
    $localRng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $localRng.GetBytes($localBytes) } finally { $localRng.Dispose() }
    return [Convert]::ToBase64String($localBytes)
}
function Start-LocalNode([string[]]$NodeArguments, [string]$WorkingDirectory, [string]$LogName, [switch]$Wait) {
    Start-Process -FilePath $nodePath -ArgumentList $NodeArguments -WorkingDirectory $WorkingDirectory `
        -WindowStyle Hidden -PassThru -Wait:$Wait `
        -RedirectStandardOutput (Join-Path $localDirectory "$LogName.stdout.log") `
        -RedirectStandardError (Join-Path $localDirectory "$LogName.stderr.log")
}
function Wait-LocalHttp([string]$Url, $Process) {
    for ($attempt = 0; $attempt -lt 90; $attempt++) {
        $Process.Refresh()
        if ($Process.HasExited) { throw "Process exited before $Url was ready. Logs: $localDirectory" }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 2
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 300) { return }
        } catch { }
        Start-Sleep -Seconds 1
    }
    throw "Startup timeout for $Url. Logs: $localDirectory"
}

$localEnvironmentNames = @(
    'DATABASE_CLIENT','DATABASE_CLIENT_RESOLVED','DATABASE_HOST','DATABASE_PORT','DATABASE_NAME',
    'DATABASE_SCHEMA','DATABASE_USERNAME','DATABASE_PASSWORD','DATABASE_URL','DATABASE_SSL',
    'DATABASE_POOL_MIN','DATABASE_POOL_MAX','NODE_ENV','HOST','PORT','ENV_PATH','PGAPPNAME',
    'APP_KEYS','API_TOKEN_SALT','ADMIN_JWT_SECRET','TRANSFER_TOKEN_SALT','JWT_SECRET','ENCRYPTION_KEY',
    'STRAPI_TELEMETRY_DISABLED','VITE_API_URL','LOCAL_DEV_BASELINE','READING_PASSPORT_RESULTS'
)
$localPreviousEnvironment = @{}
foreach ($name in $localEnvironmentNames) { $localPreviousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
Push-Location -LiteralPath $backendPath
Save-LocalStatus
try {
    $branch = (& git -C $projectPath branch --show-current).Trim()
    if ($branch -ne 'fix-bugs') { throw 'Start this development session from branch fix-bugs.' }
    foreach ($port in @($BackendPort, $FrontendPort)) {
        $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
        if ($listeners.Count -gt 0) {
            $expectedPid = if ($port -eq $BackendPort) { $previousSession.backendPid } else { $previousSession.frontendPid }
            if (-not $ReuseExisting -or @($listeners | Where-Object OwningProcess -ne $expectedPid).Count -gt 0) { throw "Port $port is occupied by another process; nothing was stopped." }
        }
    }
    $nodePath = (Get-Command node -ErrorAction Stop).Source
    $status.phase = 'awaiting-password'; Save-LocalStatus
    Write-Host "Local PostgreSQL development; account=$DatabaseUser; port=$DatabasePort"
    Write-Host 'Type the DATABASE password here. It will not be written to files or chat.'
    $localSecurePassword = Read-Host 'PostgreSQL password' -AsSecureString
    $localPasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($localSecurePassword)
    try { $env:DATABASE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($localPasswordPointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($localPasswordPointer); $localSecurePassword.Dispose() }
    if ([string]::IsNullOrEmpty($env:DATABASE_PASSWORD)) { throw 'A PostgreSQL password is required.' }
    $env:DATABASE_CLIENT = 'postgres'; $env:DATABASE_CLIENT_RESOLVED = 'postgres'
    $env:DATABASE_HOST = '127.0.0.1'; $env:DATABASE_PORT = [string]$DatabasePort
    $env:DATABASE_USERNAME = $DatabaseUser; $env:DATABASE_NAME = $status.database
    $env:DATABASE_SCHEMA = 'public'; $env:DATABASE_URL = ''; $env:DATABASE_SSL = 'false'
    $env:DATABASE_POOL_MIN = '0'; $env:DATABASE_POOL_MAX = '5'
    $env:NODE_ENV = 'development'; $env:HOST = '127.0.0.1'; $env:PORT = [string]$BackendPort
    $env:PGAPPNAME = 'library_dev_' + $localRunId
    $env:STRAPI_TELEMETRY_DISABLED = 'true'
    $env:READING_PASSPORT_RESULTS = Join-Path $localDirectory 'reading-passport-results.json'
    $env:APP_KEYS = ((1..4 | ForEach-Object { New-LocalSecret }) -join ',')
    foreach ($name in @('API_TOKEN_SALT','ADMIN_JWT_SECRET','TRANSFER_TOKEN_SALT','JWT_SECRET','ENCRYPTION_KEY')) {
        [Environment]::SetEnvironmentVariable($name, (New-LocalSecret), 'Process')
    }
    $env:ENV_PATH = Join-Path $localDirectory 'runtime.env'
    [IO.File]::WriteAllText($env:ENV_PATH, "# Local development configuration is inherited from the launching process.`n")

    & node scripts\integration-test-support.cjs
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL login/CREATEDB verification failed.' }
    if (-not $SkipBuild) {
        $status.phase = 'building'; Save-LocalStatus
        Write-Host 'Building backend...'
        $build = Start-LocalNode @('node_modules\@strapi\strapi\bin\strapi.js','build') $backendPath 'build' -Wait
        if ($build.ExitCode -ne 0) { throw "Backend build failed. Logs: $localDirectory" }
    }
    if (-not $SkipChecks) {
        for ($checkAttempt = 1; $checkAttempt -le 4; $checkAttempt++) {
            $status.phase = 'testing'; $status.checkAttempt = $checkAttempt; Save-LocalStatus
            Write-Host 'Running PostgreSQL integration scripts on disposable databases...'
            $checks = Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File','scripts\run-postgresql-checks.ps1','-NonInteractive','-SkipBuild','-DatabasePort',[string]$DatabasePort,'-DatabaseUser',$DatabaseUser) `
                -WorkingDirectory $backendPath -WindowStyle Hidden -PassThru -Wait `
                -RedirectStandardOutput (Join-Path $localDirectory "checks-$checkAttempt.stdout.log") -RedirectStandardError (Join-Path $localDirectory "checks-$checkAttempt.stderr.log")
            $status.checksExitCode = $checks.ExitCode; Save-LocalStatus
            if ($checks.ExitCode -eq 0) { break }
            if (-not $WaitForTestRetry -or $checkAttempt -eq 4) { throw "PostgreSQL checks failed. Logs: $localDirectory" }
            $retryPath = Join-Path $localDirectory 'retry-checks.flag'
            $status.phase = 'awaiting-test-fix'; $status.retryFile = $retryPath; Save-LocalStatus
            Write-Host "Checks need a fix. Waiting for a retry flag; credentials stay in this Terminal only. Logs: $localDirectory"
            $retryDeadline = (Get-Date).AddMinutes(10)
            while (-not (Test-Path -LiteralPath $retryPath) -and (Get-Date) -lt $retryDeadline) { Start-Sleep -Seconds 1 }
            if (-not (Test-Path -LiteralPath $retryPath)) { throw 'Test retry timed out; no development process was stopped.' }
            Remove-Item -LiteralPath $retryPath -Force
        }
    }
    $status.phase = 'preparing-development-database'; Save-LocalStatus
    if ($ReuseExisting) {
        $env:LOCAL_DEV_BASELINE = Join-Path $localDirectory 'development-baseline.json'
        & node scripts\local-development.cjs reuse
    } else { & node scripts\local-development.cjs create }
    if ($LASTEXITCODE -ne 0) { throw 'Private development database setup failed; backend was not started.' }

    $status.phase = 'starting-backend'; Save-LocalStatus
    if ($ReuseExisting) {
        $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $BackendPort -ErrorAction SilentlyContinue)
        if (@($listeners | Where-Object OwningProcess -ne $previousSession.backendPid).Count -gt 0) { throw 'Backend port owner changed; no process was stopped.' }
        if ($listeners.Count -gt 0) {
            Stop-Process -Id $previousSession.backendPid -ErrorAction Stop
            Start-Sleep -Seconds 1
        }
    }
    # Equivalent to npm run start, using the built backend and the private development database.
    $backend = Start-LocalNode @('node_modules\@strapi\strapi\bin\strapi.js','start') $backendPath 'backend'
    $status.backendPid = $backend.Id; Save-LocalStatus
    Wait-LocalHttp ($status.backendUrl + '/_health') $backend
    Invoke-WebRequest -UseBasicParsing -Uri ($status.backendUrl + '/admin/init') -TimeoutSec 5 | Out-Null
    $verification = Start-LocalNode @('scripts\local-development.cjs','verify') $backendPath 'database-verification' -Wait
    if ($verification.ExitCode -ne 0) { throw 'Running backend database verification failed.' }

    $status.phase = 'starting-frontend'; Save-LocalStatus
    $env:VITE_API_URL = $status.backendUrl
    # The Vite process does not need any database or application secrets.
    $frontendHiddenEnvironment = @{}
    foreach ($name in @('DATABASE_PASSWORD','APP_KEYS','API_TOKEN_SALT','ADMIN_JWT_SECRET','TRANSFER_TOKEN_SALT','JWT_SECRET','ENCRYPTION_KEY')) {
        $frontendHiddenEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    try {
        $existingFrontend = if ($ReuseExisting) { @(Get-NetTCPConnection -State Listen -LocalPort $FrontendPort -ErrorAction SilentlyContinue) } else { @() }
        if ($existingFrontend.Count -gt 0) {
            if (@($existingFrontend | Where-Object OwningProcess -ne $previousSession.frontendPid).Count -gt 0) { throw 'Frontend port owner changed; no process was stopped.' }
            $frontend = Get-Process -Id $previousSession.frontendPid -ErrorAction Stop
        } else {
            $frontend = Start-LocalNode @('node_modules\vite\bin\vite.js','--host','127.0.0.1','--port',[string]$FrontendPort,'--strictPort') $frontendPath 'frontend'
        }
    }
    finally { foreach ($name in $frontendHiddenEnvironment.Keys) { [Environment]::SetEnvironmentVariable($name, $frontendHiddenEnvironment[$name], 'Process') }; $frontendHiddenEnvironment.Clear() }
    $status.frontendPid = $frontend.Id; Save-LocalStatus
    Wait-LocalHttp ($status.frontendUrl + '/') $frontend
    $status.phase = 'ready'; Save-LocalStatus
    Write-Host ('READY frontend: ' + $status.frontendUrl + '/#/login') -ForegroundColor Green
    Write-Host ('READY backend:  ' + $status.backendUrl)
    Write-Host ('Private database: ' + $status.database)
    Write-Host ('Logs: ' + $localDirectory)
} catch {
    $status.phase = 'blocked'; $status.message = $_.Exception.Message; Save-LocalStatus
    Write-Host ('BLOCKED: ' + $_.Exception.Message) -ForegroundColor Red
} finally {
    foreach ($name in $localEnvironmentNames) { [Environment]::SetEnvironmentVariable($name, $localPreviousEnvironment[$name], 'Process') }
    Pop-Location
}
