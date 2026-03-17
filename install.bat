@echo off
chcp 65001 >nul
title OpenClaw 一键部署助手

echo ========================================
echo   OpenClaw 一键部署助手 v1.0.0
echo ========================================
echo.

:: 检查 Node.js
echo [1/4] 检查 Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js v18+
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)
echo ✅ Node.js 已安装：
node --version
echo.

:: 检查 npm
echo [2/4] 检查 npm...
where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到 npm
    pause
    exit /b 1
)
echo ✅ npm 已安装：
npm --version
echo.

:: 选择安装目录
echo [3/4] 选择安装目录...
set INSTALL_DIR=%USERPROFILE%\openclaw-deploy
echo 默认安装目录：%INSTALL_DIR%
set /p "custom_dir=自定义安装目录（直接回车使用默认）: "
if not "%custom_dir%"=="" set INSTALL_DIR=%custom_dir%
echo.

:: 创建安装目录
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

:: 复制文件
echo [4/4] 复制文件...
xcopy /E /Y /Q "%~dp0*" "%INSTALL_DIR%\" >nul
echo ✅ 文件复制完成
echo.

:: 安装依赖
echo 📦 正在安装依赖...
cd /d "%INSTALL_DIR%"
call npm install --production
echo.

:: 生成配置
echo ⚙️ 生成配置文件...
if not exist "%INSTALL_DIR%\config" mkdir "%INSTALL_DIR%\config"
copy /Y "%INSTALL_DIR%\config\config.template.json" "%INSTALL_DIR%\config\config.json" >nul
echo ✅ 配置已生成
echo.

:: 完成
echo ========================================
echo   ✅ 安装完成！
echo ========================================
echo.
echo 📂 安装目录：%INSTALL_DIR%
echo 📝 配置文件：%INSTALL_DIR%\config\config.json
echo.
echo 下一步：
echo 1. 编辑配置文件填写 API Key
echo 2. 运行：start.bat 启动服务
echo.
pause
