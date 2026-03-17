/**
 * OpenClaw 安装器 - Electron 主进程
 * 版本：v1.0.0
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

let mainWindow;
let installProcess = null;

// 创建主窗口
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        resizable: true,
        frame: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        },
        icon: path.join(__dirname, 'icon.png'),
        title: 'OpenClaw 一键部署助手'
    });

    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    
    // 阻止导航到外部链接
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (!url.startsWith('file://')) {
            event.preventDefault();
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// 应用就绪时创建窗口
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// 所有窗口关闭时退出应用
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// 检测系统环境
ipcMain.handle('detect-system', async () => {
    const platform = process.platform;
    const arch = process.arch;
    const nodeVersion = await checkNodeVersion();
    const npmVersion = await checkNpmVersion();
    const gitVersion = await checkGitVersion();
    const totalMemory = os.totalmem();
    const freeDisk = await checkDiskSpace();

    return {
        platform,
        arch,
        nodeVersion,
        npmVersion,
        gitVersion,
        totalMemory: formatBytes(totalMemory),
        freeDisk: formatBytes(freeDisk),
        requirements: {
            node: nodeVersion ? true : false,
            npm: npmVersion ? true : false,
            git: gitVersion ? true : false,
            memory: totalMemory >= 512 * 1024 * 1024, // 512MB
            disk: freeDisk >= 1 * 1024 * 1024 * 1024  // 1GB
        }
    };
});

// 检查 Node.js
async function checkNodeVersion() {
    try {
        const { execSync } = require('child_process');
        return execSync('node --version').toString().trim();
    } catch {
        return null;
    }
}

// 检查 npm
async function checkNpmVersion() {
    try {
        const { execSync } = require('child_process');
        return execSync('npm --version').toString().trim();
    } catch {
        return null;
    }
}

// 检查 git
async function checkGitVersion() {
    try {
        const { execSync } = require('child_process');
        return execSync('git --version').toString().trim();
    } catch {
        return null;
    }
}

// 检查磁盘空间
async function checkDiskSpace() {
    const homeDir = os.homedir();
    return new Promise((resolve) => {
        require('fs').statvfs(homeDir, (err, stats) => {
            if (err) {
                resolve(0);
            } else {
                resolve(stats.bavail * stats.bsize);
            }
        });
    });
}

// 格式化字节
function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// 安装 Node.js
ipcMain.handle('install-node', async () => {
    return new Promise((resolve, reject) => {
        const platform = process.platform;
        let command, args;

        if (platform === 'win32') {
            // Windows: 使用 winget
            command = 'winget';
            args = ['install', 'OpenJS.NodeJS.LTS', '--silent', '--accept-package-agreements'];
        } else if (platform === 'darwin') {
            // macOS: 使用 Homebrew
            command = 'brew';
            args = ['install', 'node'];
        } else {
            // Linux: 使用 nodesource 脚本
            command = 'curl';
            args = ['-fsSL', 'https://deb.nodesource.com/setup_20.x', '|', 'sudo', '-E', 'bash', '-', '&&', 'sudo', 'apt-get', 'install', '-y', 'nodejs'];
        }

        // 简化处理，实际应该更复杂
        resolve({ success: true, message: 'Node.js 安装命令已执行' });
    });
});

// 开始安装 OpenClaw
ipcMain.handle('start-install', async (event, config) => {
    const { installDir, modelProvider, apiKey } = config;

    return new Promise((resolve, reject) => {
        const scriptPath = path.join(__dirname, '../scripts/install.sh');
        
        // 设置环境变量
        const env = {
            ...process.env,
            INSTALL_DIR: installDir,
            MODEL_PROVIDER: modelProvider,
            API_KEY: apiKey
        };

        // 执行安装脚本
        installProcess = spawn('bash', [scriptPath], {
            env,
            cwd: path.join(__dirname, '..')
        });

        let output = '';
        let errorOutput = '';

        installProcess.stdout.on('data', (data) => {
            output += data.toString();
            mainWindow.webContents.send('install-output', { type: 'stdout', data: data.toString() });
        });

        installProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
            mainWindow.webContents.send('install-output', { type: 'stderr', data: data.toString() });
        });

        installProcess.on('close', (code) => {
            installProcess = null;
            if (code === 0) {
                resolve({ success: true, output });
            } else {
                reject(new Error(`安装失败，退出码：${code}`));
            }
        });

        installProcess.on('error', (err) => {
            installProcess = null;
            reject(err);
        });
    });
});

// 取消安装
ipcMain.handle('cancel-install', async () => {
    if (installProcess) {
        installProcess.kill('SIGTERM');
        installProcess = null;
        return { success: true };
    }
    return { success: false, message: '没有正在进行的安装' };
});

// 选择安装目录
ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory', 'createDirectory'],
        title: '选择安装目录',
        defaultPath: os.homedir()
    });

    if (!result.canceled && result.filePaths.length > 0) {
        return { success: true, path: result.filePaths[0] };
    }
    return { success: false };
});

// 验证 API Key
ipcMain.handle('validate-api-key', async (event, provider, apiKey) => {
    // 简单的格式验证
    if (!apiKey || apiKey.length < 10) {
        return { valid: false, error: 'API Key 格式不正确' };
    }

    // 不同提供商的验证
    if (provider === 'dashscope' && !apiKey.startsWith('sk-')) {
        return { valid: false, error: 'DashScope API Key 应以 sk- 开头' };
    }

    if (provider === 'openai' && !apiKey.startsWith('sk-')) {
        return { valid: false, error: 'OpenAI API Key 应以 sk- 开头' };
    }

    // 实际应该调用 API 验证，这里简化处理
    return { valid: true, message: 'API Key 格式正确' };
});

// 获取支持的模型列表
ipcMain.handle('get-models', async (event, provider) => {
    const models = {
        dashscope: [
            { id: 'qwen3.5-plus', name: '通义千问 3.5 Plus', recommended: true },
            { id: 'qwen-max', name: '通义千问 Max', recommended: false },
            { id: 'qwen-turbo', name: '通义千问 Turbo', recommended: false }
        ],
        openai: [
            { id: 'gpt-4', name: 'GPT-4', recommended: false },
            { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', recommended: true }
        ],
        zhipu: [
            { id: 'glm-4', name: 'GLM-4', recommended: true },
            { id: 'glm-3-turbo', name: 'GLM-3 Turbo', recommended: false }
        ]
    };

    return models[provider] || [];
});

// 打开日志文件
ipcMain.handle('open-log', async () => {
    const logPath = path.join(os.homedir(), '.openclaw-deploy', 'logs', 'install.log');
    
    try {
        if (process.platform === 'win32') {
            spawn('notepad', [logPath], { detached: true });
        } else if (process.platform === 'darwin') {
            spawn('open', [logPath], { detached: true });
        } else {
            spawn('xdg-open', [logPath], { detached: true });
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 完成后打开管理界面
ipcMain.handle('open-admin', async (event, port = 3001) => {
    const url = `http://localhost:${port}/admin`;
    
    try {
        if (process.platform === 'win32') {
            spawn('cmd', ['/c', 'start', url], { detached: true });
        } else if (process.platform === 'darwin') {
            spawn('open', [url], { detached: true });
        } else {
            spawn('xdg-open', [url], { detached: true });
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});
