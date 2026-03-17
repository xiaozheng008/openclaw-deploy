@echo off
chcp 65001 >nul
title OpenClaw 一键部署助手

echo ========================================
echo   OpenClaw 一键部署助手 v1.0.0
echo ========================================
echo.

:: 检查是否已解压
if not exist "OpenClaw-Deploy\" (
    echo ❌ 错误：未找到 OpenClaw 目录
    echo 请确保此文件与 OpenClaw-Deploy 文件夹在同一目录
    pause
    exit /b 1
)

cd OpenClaw-Deploy

:: 启动服务
echo 🚀 正在启动 OpenClaw...
echo.

start "" "node.exe" "launcher.js"

echo.
echo ✅ 已启动！
echo 📝 管理后台：http://localhost:8082/admin
echo.
echo 浏览器应该会自动打开
echo 如果没有打开，请手动访问上面的地址
echo.
echo 按任意键退出此窗口...
pause >nul
