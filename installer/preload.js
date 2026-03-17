/**
 * OpenClaw 安装器 - Preload 脚本
 * 安全地暴露 IPC 接口给渲染进程
 */

const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
    // 系统检测
    detectSystem: () => ipcRenderer.invoke('detect-system'),
    
    // 安装 Node.js
    installNode: () => ipcRenderer.invoke('install-node'),
    
    // 开始安装
    startInstall: (config) => ipcRenderer.invoke('start-install', config),
    
    // 取消安装
    cancelInstall: () => ipcRenderer.invoke('cancel-install'),
    
    // 选择目录
    selectDirectory: () => ipcRenderer.invoke('select-directory'),
    
    // 验证 API Key
    validateApiKey: (provider, apiKey) => ipcRenderer.invoke('validate-api-key', provider, apiKey),
    
    // 获取模型列表
    getModels: (provider) => ipcRenderer.invoke('get-models', provider),
    
    // 打开日志
    openLog: () => ipcRenderer.invoke('open-log'),
    
    // 打开管理界面
    openAdmin: (port) => ipcRenderer.invoke('open-admin', port),
    
    // 监听安装输出
    onInstallOutput: (callback) => {
        ipcRenderer.on('install-output', (event, data) => callback(data));
    },
    
    // 移除监听
    removeInstallOutputListener: () => {
        ipcRenderer.removeAllListeners('install-output');
    }
});
