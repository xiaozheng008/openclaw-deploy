/**
 * OpenClaw 桌面客户端 - 主进程
 */

const { app, BrowserWindow, Tray, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let tray;
let backendProcess;

// 创建主窗口
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        title: 'OpenClaw AI 私人助理',
        icon: path.join(__dirname, 'icon.png'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        show: false, // 先不显示，加载完成后显示
        backgroundColor: '#ffffff'
    });

    // 加载管理后台
    mainWindow.loadURL('http://localhost:8082/admin');

    // 窗口准备好后显示
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // 阻止外部链接
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (!url.startsWith('http://localhost:8082')) {
            event.preventDefault();
            shell.openExternal(url);
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// 创建系统托盘
function createTray() {
    const iconPath = path.join(__dirname, 'tray-icon.png');
    
    tray = new Tray(iconPath);
    
    const contextMenu = Menu.buildFromTemplate([
        {
            label: '打开 OpenClaw',
            click: () => {
                if (mainWindow) {
                    mainWindow.show();
                }
            }
        },
        {
            label: '重启服务',
            click: () => {
                restartBackend();
            }
        },
        { type: 'separator' },
        {
            label: '退出',
            click: () => {
                app.quit();
            }
        }
    ]);

    tray.setToolTip('OpenClaw AI 私人助理');
    tray.setContextMenu(contextMenu);

    // 点击托盘图标
    tray.on('click', () => {
        if (mainWindow) {
            mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
        }
    });
}

// 启动后端服务
function startBackend() {
    const backendPath = path.join(__dirname, '..', 'src', 'admin-api.js');
    
    backendProcess = spawn('node', [backendPath], {
        cwd: path.join(__dirname, '..'),
        stdio: 'pipe'
    });

    backendProcess.stdout.on('data', (data) => {
        console.log(`[Backend] ${data}`);
    });

    backendProcess.stderr.on('data', (data) => {
        console.error(`[Backend Error] ${data}`);
    });

    backendProcess.on('close', (code) => {
        console.log(`Backend process exited with code ${code}`);
    });
}

// 重启后端服务
function restartBackend() {
    if (backendProcess) {
        backendProcess.kill();
    }
    setTimeout(() => {
        startBackend();
    }, 1000);
}

// 应用就绪时
app.whenReady().then(() => {
    // 启动后端服务
    startBackend();
    
    // 创建托盘
    createTray();
    
    // 创建窗口
    createWindow();
    
    // 等待后端服务启动
    setTimeout(() => {
        if (mainWindow) {
            mainWindow.loadURL('http://localhost:8082/admin');
        }
    }, 3000);
});

// 所有窗口关闭时
app.on('window-all-closed', (e) => {
    e.preventDefault(); // 不退出，保持托盘
});

// 应用激活时
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// 应用退出前
app.on('before-quit', () => {
    if (backendProcess) {
        backendProcess.kill();
    }
});

// IPC 通信处理
ipcMain.handle('get-backend-status', () => {
    return {
        running: backendProcess && !backendProcess.killed,
        pid: backendProcess ? backendProcess.pid : null
    };
});

ipcMain.handle('restart-backend', async () => {
    restartBackend();
    return { success: true };
});

ipcMain.handle('open-external', (event, url) => {
    shell.openExternal(url);
});
