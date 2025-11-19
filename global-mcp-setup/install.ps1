# Global MCP Server Installation Script for Windows
# This script installs MCP servers globally and configures Claude Desktop

param(
    [string]$McpHome = "$env:USERPROFILE\.mcp",
    [string]$ClaudeConfigDir = "$env:APPDATA\Claude"
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-Info {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# Check for required dependencies
function Test-Dependencies {
    Write-Info "Checking dependencies..."

    $missingDeps = @()

    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        $missingDeps += "node"
    }

    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        $missingDeps += "npm"
    }

    if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
        $missingDeps += "git"
    }

    if ($missingDeps.Count -gt 0) {
        Write-Error "Missing required dependencies: $($missingDeps -join ', ')"
        Write-Info "Please install the missing dependencies and try again."
        exit 1
    }

    Write-Success "All dependencies found"
}

# Create MCP directories
function New-McpDirectories {
    Write-Info "Creating MCP directories..."

    $directories = @(
        "$McpHome\servers",
        "$McpHome\configs",
        "$McpHome\logs",
        $ClaudeConfigDir
    )

    foreach ($dir in $directories) {
        if (-not (Test-Path $dir)) {
            New-Item -ItemType Directory -Path $dir -Force | Out-Null
        }
    }

    Write-Success "MCP directories created at $McpHome"
}

# Initialize global registry
function Initialize-Registry {
    Write-Info "Initializing global MCP registry..."

    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $registrySource = Join-Path $scriptDir "config\global-mcp-registry.json"
    $registryDest = Join-Path $McpHome "global-mcp-registry.json"

    Copy-Item -Path $registrySource -Destination $registryDest -Force

    Write-Success "Global registry initialized"
}

# Install MCP servers from registry
function Install-Servers {
    Write-Info "Installing MCP servers..."

    $registryPath = Join-Path $McpHome "global-mcp-registry.json"

    if (-not (Test-Path $registryPath)) {
        Write-Error "Registry file not found: $registryPath"
        exit 1
    }

    $registry = Get-Content $registryPath | ConvertFrom-Json

    foreach ($server in $registry.servers) {
        Write-Info "Installing $($server.name)..."
        Install-Server -ServerName $server.name
    }

    Write-Success "All servers installed"
}

# Install a single MCP server
function Install-Server {
    param([string]$ServerName)

    $registryPath = Join-Path $McpHome "global-mcp-registry.json"
    $registry = Get-Content $registryPath | ConvertFrom-Json
    $server = $registry.servers | Where-Object { $_.name -eq $ServerName }

    if (-not $server) {
        Write-Warning "Server $ServerName not found in registry"
        return
    }

    $serverDir = Join-Path $McpHome "servers\$ServerName"

    if (-not (Test-Path $serverDir)) {
        New-Item -ItemType Directory -Path $serverDir -Force | Out-Null
    }

    switch ($server.installType) {
        "git" {
            if (Test-Path "$serverDir\.git") {
                Write-Info "Updating $ServerName..."
                Push-Location $serverDir
                git pull
                Pop-Location
            } else {
                Write-Info "Cloning $ServerName..."
                git clone $server.repository $serverDir
            }

            # Install dependencies if package.json exists
            if (Test-Path "$serverDir\package.json") {
                Push-Location $serverDir
                npm install --production
                Pop-Location
            }
        }
        "npm" {
            Push-Location $serverDir
            npm install $server.repository --production
            Pop-Location
        }
        default {
            Write-Warning "Unknown install type: $($server.installType)"
            return
        }
    }

    Write-Success "$ServerName installed successfully"
}

# Configure Claude Desktop
function Set-ClaudeDesktopConfig {
    Write-Info "Configuring Claude Desktop..."

    $claudeConfig = Join-Path $ClaudeConfigDir "claude_desktop_config.json"
    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $template = Join-Path $scriptDir "config\claude_desktop_config.json"

    # Backup existing config
    if (Test-Path $claudeConfig) {
        $backupPath = "$claudeConfig.backup.$(Get-Date -Format 'yyyyMMddHHmmss')"
        Copy-Item -Path $claudeConfig -Destination $backupPath
        Write-Info "Backed up existing config"
    }

    # Generate config from template
    $content = Get-Content $template -Raw
    $content = $content -replace '\$MCP_HOME', $McpHome.Replace('\', '\\')
    $content | Set-Content $claudeConfig

    Write-Success "Claude Desktop configured"
}

# Main installation flow
function Main {
    Write-Info "Starting Global MCP Server Installation"
    Write-Info "========================================"
    Write-Host ""

    Test-Dependencies
    New-McpDirectories
    Initialize-Registry
    Install-Servers
    Set-ClaudeDesktopConfig

    Write-Host ""
    Write-Success "========================================"
    Write-Success "Global MCP installation completed!"
    Write-Success "========================================"
    Write-Host ""
    Write-Info "MCP Home: $McpHome"
    Write-Info "Claude Config: $ClaudeConfigDir"
    Write-Host ""
    Write-Info "Next steps:"
    Write-Info "  1. Restart Claude Desktop to load the new configuration"
    Write-Info "  2. Use 'mcp-cli' to manage your servers"
    Write-Info "  3. Run 'setup-mcp.ps1' in individual repositories for repo-specific configs"
}

# Run main installation
Main
