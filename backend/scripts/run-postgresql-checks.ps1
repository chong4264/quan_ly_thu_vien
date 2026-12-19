[CmdletBinding()]
param(
    [ValidateSet('127.0.0.1', 'localhost', '::1')]
    [string]$DatabaseHost = '127.0.0.1',
    [ValidateRange(1, 65535)]
    [int]$DatabasePort = 5432,
    [ValidatePattern('^[a-z_][a-z0-9_]*$')]
    [string]$DatabaseUser = 'library_test_runner',
    [switch]$SkipBuild,
    [switch]$NonInteractive
)

$ErrorActionPreference = 'Stop'
$backendPath = Split-Path -Parent $PSScriptRoot
$environmentNames = @(
    'DATABASE_CLIENT', 'DATABASE_CLIENT_RESOLVED', 'DATABASE_HOST', 'DATABASE_PORT',
    'DATABASE_NAME', 'DATABASE_SCHEMA', 'DATABASE_USERNAME', 'DATABASE_PASSWORD',
    'DATABASE_URL', 'DATABASE_SSL', 'DATABASE_POOL_MIN', 'DATABASE_POOL_MAX',
    'DATABASE_CONNECTION_TIMEOUT', 'NODE_ENV', 'HOST', 'PORT', 'ENV_PATH',
    'APP_KEYS', 'API_TOKEN_SALT', 'ADMIN_JWT_SECRET', 'TRANSFER_TOKEN_SALT',
    'JWT_SECRET', 'ENCRYPTION_KEY', 'STRAPI_TELEMETRY_DISABLED'
)
$previousEnvironment = @{}
foreach ($environmentName in $environmentNames) {
    $previousEnvironment[$environmentName] = [Environment]::GetEnvironmentVariable($environmentName, 'Process')
}
$testEnvPath = $null
$runnerExitCode = 0

function New-TestSecret {
    $testBytes = New-Object byte[] 32
    $testRng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $testRng.GetBytes($testBytes) } finally { $testRng.Dispose() }
    return [Convert]::ToBase64String($testBytes)
}

Push-Location -LiteralPath $backendPath
try {
    Get-Command node -ErrorAction Stop | Out-Null
    Get-Command npm.cmd -ErrorAction Stop | Out-Null
    Write-Host "Test target: PostgreSQL $DatabaseHost`:$DatabasePort; user=$DatabaseUser"
    Write-Host 'Each script creates its own fresh database and starts/stops its own backend.'
    $testSocket = New-Object System.Net.Sockets.TcpClient
    try {
        $testConnection = $testSocket.ConnectAsync($DatabaseHost, $DatabasePort)
        if (-not $testConnection.Wait(3000) -or -not $testSocket.Connected) {
            throw 'PostgreSQL is not listening. See docs/KIEM_THU_POSTGRESQL_WINDOWS.md.'
        }
    } catch {
        throw "Cannot reach PostgreSQL at $DatabaseHost`:$DatabasePort. Install/start the local service first."
    } finally {
        $testSocket.Dispose()
    }

    if (-not $NonInteractive) {
        $testSecurePassword = Read-Host "Password for PostgreSQL test role $DatabaseUser (local input only)" -AsSecureString
        $testPasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($testSecurePassword)
        try {
            $env:DATABASE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($testPasswordPointer)
        } finally {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($testPasswordPointer)
            $testSecurePassword.Dispose()
        }
    }
    if ([string]::IsNullOrEmpty($env:DATABASE_PASSWORD)) {
        throw 'Missing password. Run this script interactively and type the test role password on this machine.'
    }

    $env:DATABASE_CLIENT = 'postgres'
    $env:DATABASE_CLIENT_RESOLVED = 'postgres'
    $env:DATABASE_HOST = $DatabaseHost
    $env:DATABASE_PORT = [string]$DatabasePort
    $env:DATABASE_USERNAME = $DatabaseUser
    $env:DATABASE_NAME = 'library_test_local'
    $env:DATABASE_SCHEMA = 'public'
    $env:DATABASE_URL = ''
    $env:DATABASE_SSL = 'false'
    $env:DATABASE_POOL_MIN = '0'
    $env:DATABASE_POOL_MAX = '5'
    $env:DATABASE_CONNECTION_TIMEOUT = '5000'
    $env:NODE_ENV = 'test'
    $env:HOST = '127.0.0.1'
    $env:PORT = '0'
    $env:STRAPI_TELEMETRY_DISABLED = 'true'
    $env:APP_KEYS = ((1..4 | ForEach-Object { New-TestSecret }) -join ',')
    foreach ($secretName in @('API_TOKEN_SALT', 'ADMIN_JWT_SECRET', 'TRANSFER_TOKEN_SALT', 'JWT_SECRET', 'ENCRYPTION_KEY')) {
        [Environment]::SetEnvironmentVariable($secretName, (New-TestSecret), 'Process')
    }

    # Point both scripts and Strapi at an empty, isolated dotenv file.
    # Credentials and random app secrets remain in process memory, never in this file.
    $testEnvDirectory = Join-Path $backendPath '.tmp'
    New-Item -ItemType Directory -Path $testEnvDirectory -Force | Out-Null
    $testEnvPath = Join-Path $testEnvDirectory ('integration-' + [Guid]::NewGuid().ToString('N') + '.env')
    [IO.File]::WriteAllText($testEnvPath, "# Test values are supplied by the parent process.`n")
    $env:ENV_PATH = $testEnvPath

    & node (Join-Path $PSScriptRoot 'integration-test-support.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL login/CREATEDB preflight failed; backend was not started.' }

    if (-not $SkipBuild) {
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'Backend build failed; tests were not started.' }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $backendPath 'dist\config\database.js'))) {
        throw 'Compiled backend configuration is missing. Run the backend build first.'
    }

    # Browser checks must exercise the current frontend sources, not an old dist bundle.
    $frontendBuildSecrets = @{}
    foreach ($secretName in @('DATABASE_PASSWORD','APP_KEYS','API_TOKEN_SALT','ADMIN_JWT_SECRET','TRANSFER_TOKEN_SALT','JWT_SECRET','ENCRYPTION_KEY')) {
        $frontendBuildSecrets[$secretName] = [Environment]::GetEnvironmentVariable($secretName, 'Process')
        [Environment]::SetEnvironmentVariable($secretName, $null, 'Process')
    }
    try {
        & npm.cmd --prefix (Join-Path $backendPath '..\frontend') run build
        if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed; browser tests were not started.' }
    } finally {
        foreach ($secretName in $frontendBuildSecrets.Keys) {
            [Environment]::SetEnvironmentVariable($secretName, $frontendBuildSecrets[$secretName], 'Process')
        }
        $frontendBuildSecrets.Clear()
    }

    foreach ($testScript in @('check-circulation.cjs', 'check-reader-search.cjs', 'check-reading-passport.cjs')) {
        Write-Host "Running $testScript"
        & node (Join-Path $PSScriptRoot $testScript)
        $testExitCode = $LASTEXITCODE
        if ($testExitCode -eq 0) {
            Write-Host "PASS $testScript (exit 0)"
        } else {
            Write-Host "FAIL $testScript (exit $testExitCode)"
            $runnerExitCode = 1
        }
    }
} catch {
    Write-Host ('BLOCKED: ' + $_.Exception.Message) -ForegroundColor Red
    $runnerExitCode = 2
} finally {
    if ($testEnvPath -and (Test-Path -LiteralPath $testEnvPath -PathType Leaf)) {
        Remove-Item -LiteralPath $testEnvPath -Force
    }
    foreach ($environmentName in $environmentNames) {
        [Environment]::SetEnvironmentVariable($environmentName, $previousEnvironment[$environmentName], 'Process')
    }
    Pop-Location
}
exit $runnerExitCode
