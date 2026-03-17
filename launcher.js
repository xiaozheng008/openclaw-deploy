/**
 * OpenClaw 一键启动器
 * 功能：自动启动服务 + 自动打开浏览器
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 OpenClaw 一键部署助手 v1.0.0');
console.log('========================================');

// 检查是否首次运行
const isFirstRun = !fs.existsSync(path.join(__dirname, 'config', 'config.json'));

if (isFirstRun) {
    console.log('⚠️  首次运行，正在初始化...');
    
    // 创建配置目录
    const configDir = path.join(__dirname, 'config');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }
    
    // 复制配置模板
    const templatePath = path.join(__dirname, 'config', 'config.template.json');
    const configPath = path.join(__dirname, 'config', 'config.json');
    
    if (fs.existsSync(templatePath)) {
        fs.copyFileSync(templatePath, configPath);
        console.log('✅ 配置文件已生成');
    }
}

// 启动 OpenClaw 服务
console.log('📦 正在启动 OpenClaw 服务...');

const adminApi = spawn('node', [path.join(__dirname, 'src', 'admin-api.js')], {
    cwd: __dirname,
    detached: false,
    stdio: 'inherit'
});

adminApi.on('error', (err) => {
    console.error('❌ 启动失败:', err.message);
    console.log('');
    console.log('请按任意键退出...');
    process.stdin.resume();
});

adminApi.on('close', (code) => {
    if (code !== 0) {
        console.error('❌ 服务异常退出，代码:', code);
    }
    console.log('');
    console.log('服务已停止');
    console.log('按任意键退出...');
    process.stdin.resume();
});

// 等待服务启动后打开浏览器
console.log('⏳ 等待服务启动...');

setTimeout(() => {
    const openUrl = 'http://localhost:8082/admin';
    
    console.log('');
    console.log('✅ 服务已启动！');
    console.log(`🌐 管理后台：${openUrl}`);
    console.log('');
    console.log('正在自动打开浏览器...');
    
    // 自动打开浏览器
    let openCommand;
    let openArgs;
    
    if (process.platform === 'win32') {
        openCommand = 'cmd';
        openArgs = ['/c', 'start', openUrl];
    } else if (process.platform === 'darwin') {
        openCommand = 'open';
        openArgs = [openUrl];
    } else {
        openCommand = 'xdg-open';
        openArgs = [openUrl];
    }
    
    const browser = spawn(openCommand, openArgs, {
        detached: true,
        stdio: 'ignore'
    });
    
    browser.unref();
    
    console.log('');
    console.log('========================================');
    console.log('💡 提示：');
    console.log('  • 浏览器会自动打开管理后台');
    console.log('  • 如果浏览器没有打开，请手动访问：' + openUrl);
    console.log('  • 按 Ctrl+C 停止服务');
    console.log('========================================');
    console.log('');
    
}, 3000); // 等待 3 秒让服务完全启动

// 处理退出
process.on('SIGINT', () => {
    console.log('');
    console.log('正在停止服务...');
    adminApi.kill('SIGTERM');
    process.exit();
});
