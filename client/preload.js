/**
 * OpenClaw 客户端 - Preload 脚本
 * 安全地暴露 IPC 接口给渲染进程
 */

const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('openclawAPI', {
    // 获取后端状态
    getBackendStatus: () => ipcRenderer.invoke('get-backend-status'),
    
    // 重启后端
    restartBackend: () => ipcRenderer.invoke('restart-backend'),
    
    // 打开外部链接
    openExternal: (url) => ipcRenderer.invoke('open-external', url),
    
    // 最小化窗口
    minimizeWindow: () => {
        const { BrowserWindow } = require('@electron/remote');
        const win = BrowserWindow.getFocusedWindow();
        if (win) win.minimize();
    },
    
    // 最大化窗口
    maximizeWindow: () => {
        const { BrowserWindow } = require('@electron/remote');
        const win = BrowserWindow.getFocusedWindow();
        if (win) {
            win.isMaximized() ? win.unmaximize() : win.maximize();
        }
    },
    
    // 关闭窗口
    closeWindow: () => {
        const { BrowserWindow } = require('@electron/remote');
        const win = BrowserWindow.getFocusedWindow();
        if (win) win.close();
    }
});
