################################################################################
# MCP Servers - Windows Installation Script
# Description: Installs and configures MCP servers on Windows with comprehensive error handling
# Usage: .\install.ps1 [-DryRun] [-Verbose] [-Help]
################################################################################

[CmdletBinding()]
param(
    [Parameter(Mandatory=$false)]
    [switch]$DryRun,

    [Parameter(Mandatory=$false)]
    [switch]$Help
)

# Set strict mode
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Constants
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$PROJECT_ROOT = Split-Path -Parent $SCRIPT_DIR
$LOG_DIR = Join-Path $PROJECT_ROOT "logs"
$TIMESTAMP = Get-Date -Format "yyyyMMdd-HHmmss"
$LOG_FILE = Join-Path $LOG_DIR "install-$TIMESTAMP.log"
$CONFIG_DIR = Join-Path $env:APPDATA "mcp-servers"
$VERSION = "1.0.0"

################################################################################
# Logging Functions
################################################################################

function Write-Log {
    param(
        [Parameter(Mandatory=$true)]
        [ValidateSet("INFO", "SUCCESS", "WARNING", "ERROR")]
        [string]$Level,

        [Parameter(Mandatory=$true)]
        [string]$Message
    )

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] [$Level] $Message"

    # Write to log file
    Add-Content -Path $LOG_FILE -Value $logMessage

    # Write to console with colors
    switch ($Level) {
        "INFO"    { Write-Host "ℹ $Message" -ForegroundColor Blue }
        "SUCCESS" { Write-Host "✓ $Message" -ForegroundColor Green }
        "WARNING" { Write-Host "⚠ $Message" -ForegroundColor Yellow }
        "ERROR"   { Write-Host "✗ $Message" -ForegroundColor Red }
    }
}

function Write-LogVerbose {
    param([string]$Message)

    if ($VerbosePreference -eq "Continue") {
        Write-Log -Level INFO -Message $Message
    }
}

################################################################################
# Utility Functions
################################################################################

function Show-Help {
    @"
MCP Servers Installation Script v$VERSION

USAGE:
    .\install.ps1 [OPTIONS]

OPTIONS:
    -DryRun         Show what would be installed without making changes
    -Verbose        Enable verbose logging
    -Help           Show this help message

DESCRIPTION:
    Installs MCP servers and all dependencies with proper error handling
    and logging. Supports Node.js, Python, and Docker-based servers.

EXAMPLES:
    .\install.ps1                   # Normal installation
    .\install.ps1 -DryRun           # Preview installation steps
    .\install.ps1 -Verbose          # Detailed output

REQUIREMENTS:
    - PowerShell 5.1 or higher
    - Node.js 18.0.0 or higher
    - npm
    - Git

"@
    exit 0
}

function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Test-Requirements {
    Write-Log -Level INFO -Message "Checking system requirements..."

    $missingDeps = @()

    # Check for required commands
    $requiredCommands = @("node", "npm", "git")

    foreach ($cmd in $requiredCommands) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
            $missingDeps += $cmd
        }
    }

    if ($missingDeps.Count -gt 0) {
        Write-Log -Level ERROR -Message "Missing required dependencies: $($missingDeps -join ', ')"
        Write-Log -Level INFO -Message "Please install: $($missingDeps -join ', ')"
        return $false
    }

    # Check Node.js version
    $nodeVersion = (node -v) -replace 'v', ''
    $requiredVersion = [version]"18.0.0"
    $currentVersion = [version]$nodeVersion

    if ($currentVersion -lt $requiredVersion) {
        Write-Log -Level WARNING -Message "Node.js version $nodeVersion found. Recommended: >= 18.0.0"
    }

    # Check PowerShell version
    if ($PSVersionTable.PSVersion.Major -lt 5) {
        Write-Log -Level ERROR -Message "PowerShell 5.0 or higher is required"
        return $false
    }

    Write-Log -Level SUCCESS -Message "All system requirements met"
    return $true
}

function New-Directories {
    Write-Log -Level INFO -Message "Creating necessary directories..."

    $dirs = @(
        $LOG_DIR,
        $CONFIG_DIR,
        (Join-Path $CONFIG_DIR "backups")
    )

    foreach ($dir in $dirs) {
        if ($DryRun) {
            Write-Log -Level INFO -Message "[DRY RUN] Would create directory: $dir"
        } else {
            if (-not (Test-Path $dir)) {
                New-Item -ItemType Directory -Path $dir -Force | Out-Null
                Write-LogVerbose "Created directory: $dir"
            } else {
                Write-LogVerbose "Directory already exists: $dir"
            }
        }
    }

    Write-Log -Level SUCCESS -Message "Directories created"
}

function Install-Dependencies {
    Write-Log -Level INFO -Message "Installing npm dependencies..."

    $packageJson = Join-Path $PROJECT_ROOT "package.json"

    if (-not (Test-Path $packageJson)) {
        Write-Log -Level WARNING -Message "No package.json found. Skipping npm install."
        return
    }

    Push-Location $PROJECT_ROOT

    try {
        if ($DryRun) {
            Write-Log -Level INFO -Message "[DRY RUN] Would run: npm install"
        } else {
            if ($VerbosePreference -eq "Continue") {
                npm install
            } else {
                npm install --silent 2>&1 | Out-Null
            }
            Write-Log -Level SUCCESS -Message "Dependencies installed"
        }
    } finally {
        Pop-Location
    }
}

function Set-Configuration {
    Write-Log -Level INFO -Message "Setting up configuration files..."

    $configFile = Join-Path $CONFIG_DIR "config.json"

    if (Test-Path $configFile) {
        Write-Log -Level WARNING -Message "Configuration file already exists: $configFile"
        Write-Log -Level INFO -Message "Creating backup..."
        $backupFile = "$configFile.backup-$TIMESTAMP"
        Copy-Item -Path $configFile -Destination $backupFile
    }

    if ($DryRun) {
        Write-Log -Level INFO -Message "[DRY RUN] Would create configuration at: $configFile"
    } else {
        $config = @{
            version = "1.0.0"
            servers = @()
            logging = @{
                level = "info"
                file = "$env:APPDATA\mcp-servers\logs\mcp-servers.log"
            }
            autoUpdate = $false
            telemetry = $false
        }

        $config | ConvertTo-Json -Depth 10 | Set-Content -Path $configFile
        Write-Log -Level SUCCESS -Message "Configuration created at: $configFile"
    }
}

function Set-Environment {
    Write-Log -Level INFO -Message "Setting up environment variables..."

    $envVar = "MCP_SERVERS_HOME"
    $envValue = $CONFIG_DIR

    if ($DryRun) {
        Write-Log -Level INFO -Message "[DRY RUN] Would set environment variable: $envVar=$envValue"
    } else {
        # Set user environment variable
        [System.Environment]::SetEnvironmentVariable($envVar, $envValue, [System.EnvironmentVariableTarget]::User)

        # Also set for current session
        Set-Item -Path "env:$envVar" -Value $envValue

        Write-Log -Level SUCCESS -Message "Environment variable set: $envVar=$envValue"
    }
}

function Test-Installation {
    Write-Log -Level INFO -Message "Running post-installation checks..."

    # Verify installation
    if (Test-Path $CONFIG_DIR) {
        Write-Log -Level SUCCESS -Message "Configuration directory exists"
    } else {
        Write-Log -Level ERROR -Message "Configuration directory not found"
        return $false
    }

    # Check permissions
    try {
        $testFile = Join-Path $CONFIG_DIR "test.tmp"
        New-Item -ItemType File -Path $testFile -Force | Out-Null
        Remove-Item $testFile
        Write-Log -Level SUCCESS -Message "Configuration directory is writable"
    } catch {
        Write-Log -Level ERROR -Message "Configuration directory is not writable"
        return $false
    }

    Write-Log -Level SUCCESS -Message "Post-installation checks passed"
    return $true
}

################################################################################
# Main Installation Flow
################################################################################

function Main {
    if ($Help) {
        Show-Help
    }

    # Create log directory first
    if (-not (Test-Path $LOG_DIR)) {
        New-Item -ItemType Directory -Path $LOG_DIR -Force | Out-Null
    }

    # Start installation
    Write-Log -Level INFO -Message "Starting MCP Servers installation v$VERSION..."

    if ($DryRun) {
        Write-Log -Level WARNING -Message "DRY RUN MODE - No changes will be made"
    }

    # Check if running as administrator (optional but recommended)
    if (-not (Test-Administrator)) {
        Write-Log -Level WARNING -Message "Not running as Administrator. Some features may be limited."
    }

    # Run installation steps
    try {
        if (-not (Test-Requirements)) {
            Write-Log -Level ERROR -Message "Requirements check failed"
            exit 1
        }

        New-Directories
        Install-Dependencies
        Set-Configuration
        Set-Environment

        if (-not $DryRun) {
            if (Test-Installation) {
                Write-Log -Level SUCCESS -Message "Installation completed successfully!"
                Write-Log -Level INFO -Message "Log file: $LOG_FILE"
                Write-Log -Level INFO -Message "Configuration: $CONFIG_DIR"
                Write-Host "`nNext steps:" -ForegroundColor Cyan
                Write-Host "  1. Review configuration: $CONFIG_DIR\config.json"
                Write-Host "  2. Run health check: .\scripts\health-check.ps1"
                Write-Host "  3. Restart PowerShell to load environment variables"
            } else {
                Write-Log -Level ERROR -Message "Installation completed with errors"
                exit 1
            }
        } else {
            Write-Log -Level INFO -Message "Dry run completed. Run without -DryRun to perform installation."
        }
    } catch {
        Write-Log -Level ERROR -Message "Installation failed: $_"
        Write-Log -Level ERROR -Message $_.ScriptStackTrace
        exit 1
    }
}

# Run main function
Main
