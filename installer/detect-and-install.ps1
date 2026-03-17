# OpenClaw 环境检测与安装脚本
# 版本：1.0.0
# 功能：自动检测 Node.js，询问用户是否自动安装

param(
    [switch]$SkipNodeCheck = $false,
    [string]$InstallDir = "$env:ProgramFiles\OpenClaw"
)

# 设置控制台颜色
function Write-Color {
    param($Text, $Color)
    $oldColor = $Host.UI.RawUI.ForegroundColor
    $Host.UI.RawUI.ForegroundColor = $Color
    Write-Host $Text
    $Host.UI.RawUI.ForegroundColor = $oldColor
}

# 显示横幅
function Show-Banner {
    Clear-Host
    Write-Color "========================================" "Cyan"
    Write-Color "  OpenClaw 一键部署助手 v1.0.0" "Cyan"
    Write-Color "========================================" "Cyan"
    Write-Host ""
}

# 检测 Node.js
function Test-NodeJS {
    try {
        $nodeVersion = node --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            return @{
                Installed = $true
                Version = $nodeVersion
            }
        }
    } catch {
        # ignore
    }
    
    return @{
        Installed = $false
        Version = $null
    }
}

# 检测 npm
function Test-NPM {
    try {
        $npmVersion = npm --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            return @{
                Installed = $true
                Version = $npmVersion
            }
        }
    } catch {
        # ignore
    }
    
    return @{
        Installed = $false
        Version = $null
    }
}

# 下载 Node.js
function Invoke-NodeDownload {
    param(
        [string]$Url = "https://registry.npmmirror.com/-/binary/node/latest-v20.x/node-v20.10.0-x64.msi",
        [string]$OutputPath = "$env:TEMP\node-installer.msi"
    )
    
    Write-Color "📥 正在下载 Node.js v20 LTS..." "Yellow"
    Write-Host "下载链接：$Url"
    Write-Host "保存位置：$OutputPath"
    Write-Host ""
    
    try {
        # 使用 Invoke-WebRequest 下载
        Invoke-WebRequest -Uri $Url -OutFile $OutputPath -UseBasicParsing
        
        Write-Color "✅ Node.js 下载完成" "Green"
        return $true
    } catch {
        Write-Color "❌ Node.js 下载失败：$($_.Exception.Message)" "Red"
        return $false
    }
}

# 安装 Node.js
function Install-NodeJS {
    param(
        [string]$MsiPath = "$env:TEMP\node-installer.msi"
    )
    
    if (-not (Test-Path $MsiPath)) {
        Write-Color "❌ Node.js 安装包不存在" "Red"
        return $false
    }
    
    Write-Color "📦 正在安装 Node.js..." "Yellow"
    Write-Host "安装包：$MsiPath"
    Write-Host ""
    
    try {
        # 静默安装
        $process = Start-Process msiexec.exe -ArgumentList "/i `"$MsiPath`" /qn" -Wait -PassThru
        
        if ($process.ExitCode -eq 0) {
            Write-Color "✅ Node.js 安装成功" "Green"
            return $true
        } else {
            Write-Color "❌ Node.js 安装失败，退出代码：$($process.ExitCode)" "Red"
            return $false
        }
    } catch {
        Write-Color "❌ Node.js 安装异常：$($_.Exception.Message)" "Red"
        return $false
    }
}

# 解压安装包
function Invoke-OpenClawInstall {
    param(
        [string]$ZipPath = "$PSScriptRoot\OpenClaw-Deploy.zip",
        [string]$InstallDir = "$env:ProgramFiles\OpenClaw"
    )
    
    Write-Color "📦 正在安装 OpenClaw..." "Yellow"
    Write-Host "安装包：$ZipPath"
    Write-Host "安装目录：$InstallDir"
    Write-Host ""
    
    if (-not (Test-Path $ZipPath)) {
        Write-Color "❌ 安装包不存在：$ZipPath" "Red"
        return $false
    }
    
    try {
        # 创建安装目录
        if (-not (Test-Path $InstallDir)) {
            New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
        }
        
        # 解压 ZIP
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [System.IO.Compression.ZipFile]::ExtractToDirectory($ZipPath, $InstallDir)
        
        Write-Color "✅ OpenClaw 解压完成" "Green"
        return $true
    } catch {
        Write-Color "❌ OpenClaw 解压失败：$($_.Exception.Message)" "Red"
        return $false
    }
}

# 创建快捷方式
function New-DesktopShortcut {
    param(
        [string]$TargetPath = "$env:ProgramFiles\OpenClaw\start.bat",
        [string]$ShortcutPath = "$([Environment]::GetFolderPath('Desktop'))\OpenClaw.lnk"
    )
    
    try {
        $WScriptShell = New-Object -ComObject WScript.Shell
        $Shortcut = $WScriptShell.CreateShortcut($ShortcutPath)
        $Shortcut.TargetPath = $TargetPath
        $Shortcut.WorkingDirectory = Split-Path $TargetPath
        $Shortcut.Description = "OpenClaw 一键部署助手"
        $Shortcut.Save()
        
        Write-Color "✅ 桌面快捷方式已创建" "Green"
        return $true
    } catch {
        Write-Color "❌ 快捷方式创建失败：$($_.Exception.Message)" "Red"
        return $false
    }
}

# 主函数
function Main {
    Show-Banner
    
    # 检测环境
    Write-Color "[1/4] 检测系统环境..." "Cyan"
    $nodeInfo = Test-NodeJS
    $npmInfo = Test-NPM
    
    if ($nodeInfo.Installed) {
        Write-Color "  ✅ Node.js: $($nodeInfo.Version)" "Green"
    } else {
        Write-Color "  ❌ Node.js: 未安装" "Red"
    }
    
    if ($npmInfo.Installed) {
        Write-Color "  ✅ npm: $($npmInfo.Version)" "Green"
    } else {
        Write-Color "  ⚠️  npm: 未安装（不影响使用）" "Yellow"
    }
    
    Write-Host ""
    
    # 如果未安装 Node.js，询问是否自动安装
    if (-not $nodeInfo.Installed -and -not $SkipNodeCheck) {
        Write-Color "未检测到 Node.js（v18+），是否自动安装？" "Yellow"
        Write-Host ""
        Write-Host "  [Y] 自动下载并安装 Node.js v20 LTS（推荐）"
        Write-Host "  [N] 手动安装（需要访问 https://nodejs.org/）"
        Write-Host ""
        
        $choice = Read-Host "请选择 (Y/N)"
        
        if ($choice -eq 'Y' -or $choice -eq 'y') {
            # 下载并安装 Node.js
            if (Invoke-NodeDownload) {
                if (Install-NodeJS) {
                    Write-Host ""
                    Write-Color "Node.js 安装成功，请重新运行此脚本" "Green"
                    Write-Host ""
                    Start-Sleep -Seconds 3
                    exit 0
                }
            } else {
                Write-Host ""
                Write-Color "安装失败，请手动安装 Node.js" "Red"
                Write-Host "下载地址：https://nodejs.org/"
                Write-Host ""
                Start-Sleep -Seconds 3
                exit 1
            }
        } else {
            Write-Host ""
            Write-Color "请先手动安装 Node.js" "Yellow"
            Write-Host "1. 访问 https://nodejs.org/"
            Write-Host "2. 下载并安装 Node.js LTS (v20.x)"
            Write-Host "3. 重新运行此安装脚本"
            Write-Host ""
            Start-Sleep -Seconds 3
            exit 1
        }
    }
    
    # 安装 OpenClaw
    Write-Color "[2/4] 安装 OpenClaw..." "Cyan"
    $installSuccess = Invoke-OpenClawInstall -ZipPath "$PSScriptRoot\OpenClaw-Deploy.zip" -InstallDir $InstallDir
    
    if (-not $installSuccess) {
        Write-Host ""
        Write-Color "安装失败" "Red"
        Start-Sleep -Seconds 3
        exit 1
    }
    
    Write-Host ""
    
    # 创建快捷方式
    Write-Color "[3/4] 创建桌面快捷方式..." "Cyan"
    New-DesktopShortcut -TargetPath "$InstallDir\start.bat"
    
    Write-Host ""
    
    # 配置 API Key
    Write-Color "[4/4] 配置向导..." "Cyan"
    $configFile = "$InstallDir\config\config.json"
    
    if (Test-Path $configFile) {
        Write-Host ""
        Write-Color "⚠️  需要配置 API Key 才能使用" "Yellow"
        Write-Host ""
        Write-Host "配置文件位置：$configFile"
        Write-Host ""
        Write-Host "请按以下步骤配置："
        Write-Host "1. 用记事本打开 config.json"
        Write-Host "2. 找到 `"apiKey`" 字段"
        Write-Host "3. 替换为你的 DashScope API Key"
        Write-Host "4. 保存文件"
        Write-Host ""
        Write-Host "获取 API Key: https://dashscope.console.aliyun.com/"
        Write-Host ""
        
        $openConfig = Read-Host "现在打开配置文件？(Y/N)"
        if ($openConfig -eq 'Y' -or $openConfig -eq 'y') {
            notepad $configFile
        }
    }
    
    Write-Host ""
    Write-Color "========================================" "Green"
    Write-Color "  ✅ 安装完成！" "Green"
    Write-Color "========================================" "Green"
    Write-Host ""
    Write-Host "📂 安装目录：$InstallDir"
    Write-Host "🚀 启动方式：双击桌面的 OpenClaw 快捷方式"
    Write-Host "📝 管理后台：http://localhost:8082/admin"
    Write-Host ""
    
    $startNow = Read-Host "是否立即启动 OpenClaw？(Y/N)"
    if ($startNow -eq 'Y' -or $startNow -eq 'y') {
        Write-Host ""
        Write-Color "正在启动 OpenClaw..." "Cyan"
        Start-Process "$InstallDir\start.bat"
    }
    
    Write-Host ""
    Write-Host "按任意键退出..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}

# 运行主函数
Main
