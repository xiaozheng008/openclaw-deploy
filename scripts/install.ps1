################################################################################
# OpenClaw 一键安装脚本 (Windows PowerShell)
# 版本：v1.0.0
# 最后更新：2026-03-17
################################################################################

param(
    [string]$INSTALL_DIR = "$HOME\.openclaw-deploy",
    [string]$GIT_REPO = "https://gitee.com/openclaw/openclaw.git",
    [switch]$NoPrompt = $false
)

# 颜色函数
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Blue }
function Write-Success { Write-Host "[SUCCESS] $args" -ForegroundColor Green }
function Write-Warning { Write-Host "[WARNING] $args" -ForegroundColor Yellow }
function Write-Error { Write-Host "[ERROR] $args" -ForegroundColor Red }

# 检测管理员权限
function Test-Admin {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# 检测 Node.js
function Test-NodeJS {
    try {
        $nodeVersion = node --version
        Write-Success "Node.js 已安装：$nodeVersion"
        
        # 检查版本
        $nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
        if ($nodeMajor -lt 18) {
            Write-Warning "Node.js 版本过低 ($nodeVersion)，建议升级到 18+"
            if (-not $NoPrompt) {
                $upgrade = Read-Host "是否自动升级？(y/n)"
                if ($upgrade -eq 'y') {
                    Install-NodeJS
                }
            }
        }
        return $true
    } catch {
        Write-Warning "Node.js 未安装"
        return $false
    }
}

# 安装 Node.js
function Install-NodeJS {
    Write-Info "开始安装 Node.js..."
    
    # 使用 winget 安装
    try {
        winget install OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
        Write-Success "Node.js 安装完成"
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    } catch {
        Write-Error "winget 安装失败，请手动下载：https://nodejs.org/"
        exit 1
    }
}

# 检测 git
function Test-Git {
    try {
        git --version | Out-Null
        Write-Success "git 已安装"
        return $true
    } catch {
        Write-Warning "git 未安装"
        return $false
    }
}

# 安装 git
function Install-Git {
    Write-Info "开始安装 git..."
    
    try {
        winget install Git.Git --silent --accept-package-agreements --accept-source-agreements
        Write-Success "git 安装完成"
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    } catch {
        Write-Error "git 安装失败，请手动下载：https://git-scm.com/"
        exit 1
    }
}

# 创建目录
function Create-Directories {
    Write-Info "创建安装目录..."
    $directories = @("scripts", "config", "data", "logs")
    foreach ($dir in $directories) {
        $path = Join-Path $INSTALL_DIR $dir
        if (!(Test-Path $path)) {
            New-Item -ItemType Directory -Path $path -Force | Out-Null
        }
    }
    Write-Success "安装目录：$INSTALL_DIR"
}

# 下载 OpenClaw
function Download-OpenClaw {
    Write-Info "下载 OpenClaw..."
    
    $targetPath = Join-Path $INSTALL_DIR "openclaw"
    
    if (Test-Git) {
        git clone $GIT_REPO $targetPath
    } else {
        Install-Git
        git clone $GIT_REPO $targetPath
    }
    
    Write-Success "OpenClaw 下载完成"
}

# 安装依赖
function Install-Dependencies {
    Write-Info "安装 npm 依赖..."
    Set-Location (Join-Path $INSTALL_DIR "openclaw")
    npm install --production
    Write-Success "依赖安装完成"
}

# 生成配置文件
function Generate-Config {
    Write-Info "生成配置文件..."
    
    $configPath = Join-Path $INSTALL_DIR "config\config.json"
    
    $config = @{
        models = @{
            default = "dashscope-coding/qwen3.5-plus"
            dashscope = @{
                apiKey = ""
                models = @("qwen3.5-plus", "qwen-max")
            }
        }
        channels = @{
            qqbot = @{
                token = ""
                enabled = $false
            }
        }
        security = @{
            allowlist = @()
            execPolicy = "allowlist"
        }
        membership = @{
            enabled = $false
            licenseKey = ""
            apiEndpoint = "https://api.openclaw.ai/verify"
        }
    }
    
    $config | ConvertTo-Json -Depth 10 | Out-File -FilePath $configPath -Encoding utf8
    
    Write-Success "配置文件已生成：$configPath"
    Write-Warning "请编辑配置文件填写 API Key"
}

# 创建 Windows 服务
function Create-Service {
    Write-Info "创建 Windows 服务..."
    
    # 检查 nssm
    $nssmPath = "C:\Windows\System32\nssm.exe"
    if (!(Test-Path $nssmPath)) {
        Write-Warning "nssm 未找到，跳过服务创建"
        Write-Info "可以手动使用 nssm 创建服务：nssm install OpenClaw"
        return
    }
    
    $gatewayPath = Join-Path $INSTALL_DIR "openclaw\gateway.js"
    $nodePath = (Get-Command node).Source
    
    & $nssmPath install OpenClaw $nodePath $gatewayPath
    & $nssmPath set OpenClaw DisplayName "OpenClaw Gateway"
    & $nssmPath set OpenClaw StartService SERVICE_AUTO_START
    & $nssmPath set OpenClaw ApplicationPriority CLASS_NORMAL
    
    Write-Success "Windows 服务已创建"
}

# 生成管理脚本
function Generate-Scripts {
    Write-Info "生成管理脚本..."
    
    $scriptsDir = Join-Path $INSTALL_DIR "scripts"
    
    # start.ps1
    @'
Set-Location $HOME\.openclaw-deploy\openclaw
node gateway.js
'@ | Out-File -FilePath "$scriptsDir\start.ps1" -Encoding utf8
    
    # stop.ps1
    @'
Get-Process | Where-Object {$_.ProcessName -eq "node"} | Stop-Process -Force
Write-Host "OpenClaw 已停止"
'@ | Out-File -FilePath "$scriptsDir\stop.ps1" -Encoding utf8
    
    # status.ps1
    @'
$process = Get-Process | Where-Object {$_.ProcessName -eq "node"}
if ($process) {
    Write-Host "✅ OpenClaw 运行中" -ForegroundColor Green
    $process
} else {
    Write-Host "❌ OpenClaw 未运行" -ForegroundColor Red
}
'@ | Out-File -FilePath "$scriptsDir\status.ps1" -Encoding utf8
    
    Write-Success "管理脚本已生成"
}

# 主函数
function Main {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  OpenClaw 一键安装脚本 v1.0.0" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    # 检测权限
    if (!(Test-Admin)) {
        Write-Warning "建议以管理员身份运行"
        if (-not $NoPrompt) {
            $continue = Read-Host "是否继续？(y/n)"
            if ($continue -ne 'y') {
                exit 1
            }
        }
    }
    
    # 检测 Node.js
    if (!(Test-NodeJS)) {
        if (-not $NoPrompt) {
            $install = Read-Host "是否自动安装 Node.js？(y/n)"
            if ($install -eq 'y') {
                Install-NodeJS
            } else {
                Write-Error "Node.js 是必需的，安装终止"
                exit 1
            }
        } else {
            Install-NodeJS
        }
    }
    
    Create-Directories
    Download-OpenClaw
    Install-Dependencies
    Generate-Config
    Create-Service
    Generate-Scripts
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  ✅ 安装完成！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 下一步：" -ForegroundColor Yellow
    Write-Host "1. 编辑配置：notepad $INSTALL_DIR\config\config.json"
    Write-Host "2. 启动服务：& $INSTALL_DIR\scripts\start.ps1"
    Write-Host "3. 查看状态：& $INSTALL_DIR\scripts\status.ps1"
    Write-Host ""
    Write-Host "📚 文档：https://docs.openclaw.ai" -ForegroundColor Cyan
    Write-Host ""
}

# 运行主函数
Main
