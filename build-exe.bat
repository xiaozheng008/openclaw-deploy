@echo off
chcp 65001 >nul
title OpenClaw 打包工具

echo ========================================
echo   OpenClaw 打包工具 v1.0.0
echo ========================================
echo.

:: 检查 7-Zip
where 7z >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到 7-Zip
    echo.
    echo 请先安装 7-Zip: https://www.7-zip.org/
    echo.
    pause
    exit /b 1
)

echo ✅ 7-Zip 已检测

:: 检查 Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  未检测到 Node.js
    echo.
    echo 提示：如果要创建真正的独立 exe，需要 Node.js 绿色版
    echo 可以跳过此步骤，但生成的包需要用户自己有 Node.js
    echo.
    set /p "skipNode=是否继续？(Y/N): "
    if /i not "%skipNode%"=="Y" exit /b 1
) else (
    echo ✅ Node.js 已检测
)

echo.
echo ========================================
echo   开始打包
echo ========================================
echo.

:: 创建输出目录
set OUTPUT_DIR=Output
if not exist "%OUTPUT_DIR%" mkdir "%OUTPUT_DIR%"

:: 检查 Node.js 绿色版
if exist "node\node.exe" (
    echo ✅ 发现 Node.js 绿色版
    set INCLUDE_NODE=1
) else (
    echo ⚠️  未发现 Node.js 绿色版
    echo.
    echo 提示：下载 Node.js 绿色版可获得更好的用户体验
    echo 下载地址：https://nodejs.org/dist/v20.10.0/node-v20.10.0-win-x64.zip
    echo.
    set INCLUDE_NODE=0
)

echo.
echo 正在创建自解压安装包...
echo.

:: 创建 SFX 配置
(
echo ;!@Install@!UTF-8!
echo RunProgram="Start-OpenClaw.bat"
echo ;!@InstallEnd@!
) > "%OUTPUT_DIR%\config.txt"

:: 用 7-Zip 打包
"7z" a -sfx -m0=BCJ2 -m1=LZMA:d256 -m2=LZMA:d192 -m3=LZMA:d192 -mb0:1 -mb0s1:2 -mb0s2:3 "%OUTPUT_DIR%\OpenClaw-Setup.exe" -x!Output -x!node_modules\.cache @config.txt

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo   ✅ 打包完成！
    echo ========================================
    echo.
    echo 安装包位置：%OUTPUT_DIR%\OpenClaw-Setup.exe
    echo.
    
    dir "%OUTPUT_DIR%\OpenClaw-Setup.exe"
    
    echo.
    echo 下一步：
    echo 1. 测试安装包（在无 Node.js 的电脑上运行）
    echo 2. 确认功能正常
    echo 3. 分发给用户
    echo.
) else (
    echo.
    echo ========================================
    echo   ❌ 打包失败
    echo ========================================
    echo.
)

pause
