@echo off
chcp 65001 >nul
title OpenClaw 安装包打包工具

echo ========================================
echo   OpenClaw 安装包打包工具 v1.0.0
echo ========================================
echo.

:: 检查 Inno Setup
set ISCC_PATH="C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if not exist %ISCC_PATH% (
    echo ❌ 未检测到 Inno Setup 6
    echo.
    echo 请先安装 Inno Setup 6:
    echo https://jrsoftware.org/isdl.php#stable
    echo.
    pause
    exit /b 1
)
echo ✅ Inno Setup 已检测

:: 检查 Node.js 绿色版
if not exist "node\node.exe" (
    echo ❌ 未找到 Node.js 绿色版
    echo.
    echo 请下载 Node.js v20 绿色版:
    echo https://registry.npmmirror.com/-/binary/node/v20.10.0/node-v20.10.0-win-x64.zip
    echo.
    echo 解压后重命名为 node 文件夹，放到此目录
    echo.
    pause
    exit /b 1
)
echo ✅ Node.js 绿色版已检测

:: 检查 npm 依赖
if not exist "node_modules\express" (
    echo ⚠️  未检测到 npm 依赖
    echo.
    echo 正在安装依赖...
    call node\node.exe node\npm.cmd install --registry=https://registry.npmmirror.com
    if errorlevel 1 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
    echo ✅ 依赖安装完成
) else (
    echo ✅ npm 依赖已检测
)

:: 创建输出目录
if not exist "Output" mkdir "Output"

:: 编译安装包
echo.
echo ========================================
echo   开始编译安装包
echo ========================================
echo.

%ISCC_PATH% OpenClaw-Installer-Full.iss

if errorlevel 1 (
    echo.
    echo ========================================
    echo   ❌ 编译失败
    echo ========================================
    pause
    exit /b 1
)

echo.
echo ========================================
echo   ✅ 打包完成！
echo ========================================
echo.
echo 安装包位置：Output\OpenClaw-Setup.exe
echo.

dir Output\OpenClaw-Setup.exe

echo.
echo 下一步：
echo 1. 测试安装包（在无 Node.js 的电脑上运行）
echo 2. 确认功能正常
echo 3. 分发给用户
echo.

pause
