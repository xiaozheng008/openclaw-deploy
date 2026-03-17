# Node.js 绿色版断点续传下载脚本
# 使用方法：.\download-node.ps1

$downloadUrl = "https://registry.npmmirror.com/-/binary/node/v20.10.0/node-v20.10.0-win-x64.zip"
$outputFile = "node-v20.10.0-win-x64.zip"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Node.js 绿色版断点续传下载工具" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查是否已部分下载
$existingFile = $null
if (Test-Path $outputFile) {
    $existingFile = Get-Item $outputFile
    Write-Host "✅ 发现已下载的文件" -ForegroundColor Green
    Write-Host "   文件大小：$([math]::Round($existingFile.Length / 1MB, 2)) MB" -ForegroundColor Yellow
    Write-Host ""
    
    $choice = Read-Host "是否删除后重新下载？(Y/N)"
    if ($choice -eq 'Y' -or $choice -eq 'y') {
        Remove-Item $outputFile
        Write-Host "✅ 已删除旧文件" -ForegroundColor Green
    } else {
        Write-Host "⚠️  PowerShell 不支持断点续传，建议用迅雷或 IDM 下载" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "推荐工具：" -ForegroundColor Cyan
        Write-Host "  1. 迅雷：https://www.xunlei.com/" -ForegroundColor White
        Write-Host "  2. IDM：https://www.internetdownloadmanager.com/" -ForegroundColor White
        Write-Host "  3. 或直接用浏览器下载（支持断点续传）" -ForegroundColor White
        Write-Host ""
        pause
        exit
    }
}

Write-Host "📥 开始下载..." -ForegroundColor Cyan
Write-Host "下载链接：$downloadUrl" -ForegroundColor White
Write-Host "保存位置：$PWD\$outputFile" -ForegroundColor White
Write-Host ""
Write-Host "提示：如果下载中断，建议用迅雷或 IDM 继续下载" -ForegroundColor Yellow
Write-Host ""

try {
    # 使用 WebClient 下载（不支持断点续传，但简单）
    $client = New-Object System.Net.WebClient
    $client.DownloadFile($downloadUrl, $outputFile)
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  ✅ 下载完成！" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    
    $finalFile = Get-Item $outputFile
    Write-Host "文件大小：$([math]::Round($finalFile.Length / 1MB, 2)) MB" -ForegroundColor Cyan
    Write-Host ""
    
    # 验证文件
    Write-Host "正在验证文件..." -ForegroundColor Cyan
    if ($finalFile.Length -lt 50MB) {
        Write-Host "⚠️  文件太小，可能下载不完整" -ForegroundColor Yellow
    } elseif ($finalFile.Length -gt 150MB) {
        Write-Host "⚠️  文件太大，可能有问题" -ForegroundColor Yellow
    } else {
        Write-Host "✅ 文件大小正常" -ForegroundColor Green
    }
    Write-Host ""
    
    Write-Host "下一步：" -ForegroundColor Cyan
    Write-Host "  1. 解压此 ZIP 文件" -ForegroundColor White
    Write-Host "  2. 重命名为 node 文件夹" -ForegroundColor White
    Write-Host "  3. 放到 openclaw-deploy 目录下" -ForegroundColor White
    Write-Host "  4. 运行 build-exe.bat 打包" -ForegroundColor White
    Write-Host ""
    
} catch {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "  ❌ 下载失败" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "错误信息：$($_.Exception.Message)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "建议：" -ForegroundColor Cyan
    Write-Host "  1. 检查网络连接" -ForegroundColor White
    Write-Host "  2. 使用迅雷下载（支持断点续传）" -ForegroundColor White
    Write-Host "  3. 使用 IDM 下载" -ForegroundColor White
    Write-Host "  4. 用浏览器直接下载" -ForegroundColor White
    Write-Host ""
}

Write-Host "按任意键退出..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
