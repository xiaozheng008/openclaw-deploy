/**
 * 自动更新模块
 * 检测更新 + 下载 + 安装
 * 版本：v1.0.0
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class AutoUpdater {
    constructor(config) {
        this.config = config || {};
        this.currentVersion = config.currentVersion || '1.0.0';
        this.updateServer = config.updateServer || 'https://update.openclaw.ai';
        this.installDir = config.installDir || process.cwd();
        this.tempDir = path.join(require('os').tmpdir(), 'openclaw-update');
    }

    // 检查更新
    async checkUpdate() {
        return new Promise((resolve, reject) => {
            const url = `${this.updateServer}/api/version?current=${this.currentVersion}&platform=${process.platform}`;
            
            const lib = url.startsWith('https') ? https : http;
            
            lib.get(url, (res) => {
                if (res.statusCode !== 200) {
                    return reject(new Error(`检查更新失败：${res.statusCode}`));
                }

                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const result = JSON.parse(data);
                        resolve(result);
                    } catch (error) {
                        reject(new Error('解析更新信息失败'));
                    }
                });
            }).on('error', reject);
        });
    }

    // 下载更新包
    async downloadUpdate(updateUrl) {
        return new Promise((resolve, reject) => {
            // 创建临时目录
            if (!fs.existsSync(this.tempDir)) {
                fs.mkdirSync(this.tempDir, { recursive: true });
            }

            const filePath = path.join(this.tempDir, 'update.zip');
            const file = fs.createWriteStream(filePath);

            const lib = updateUrl.startsWith('https') ? https : http;

            lib.get(updateUrl, (res) => {
                if (res.statusCode === 302 || res.statusCode === 301) {
                    // 重定向
                    this.downloadUpdate(res.headers.location).then(resolve).catch(reject);
                    return;
                }

                if (res.statusCode !== 200) {
                    return reject(new Error(`下载失败：${res.statusCode}`));
                }

                res.pipe(file);

                file.on('finish', () => {
                    file.close();
                    resolve(filePath);
                });
            }).on('error', (err) => {
                fs.unlink(filePath, () => {});
                reject(err);
            });
        });
    }

    // 解压更新包
    async extractUpdate(archivePath) {
        return new Promise((resolve, reject) => {
            const extractDir = path.join(this.tempDir, 'extracted');
            
            if (!fs.existsSync(extractDir)) {
                fs.mkdirSync(extractDir, { recursive: true });
            }

            try {
                // 使用系统命令解压
                if (process.platform === 'win32') {
                    // Windows: 使用 PowerShell
                    execSync(`powershell -command "Expand-Archive -Path '${archivePath}' -DestinationPath '${extractDir}' -Force"`);
                } else {
                    // Linux/macOS: 使用 unzip
                    execSync(`unzip -o '${archivePath}' -d '${extractDir}'`);
                }
                resolve(extractDir);
            } catch (error) {
                reject(new Error(`解压失败：${error.message}`));
            }
        });
    }

    // 备份当前版本
    backupCurrent() {
        const backupDir = path.join(this.installDir, `backup-${Date.now()}`);
        
        try {
            if (!fs.existsSync(backupDir)) {
                fs.mkdirSync(backupDir, { recursive: true });
            }

            // 复制重要文件
            const filesToBackup = ['src', 'scripts', 'config', 'package.json'];
            
            for (const file of filesToBackup) {
                const srcPath = path.join(this.installDir, file);
                const dstPath = path.join(backupDir, file);
                
                if (fs.existsSync(srcPath)) {
                    fs.cpSync(srcPath, dstPath, { recursive: true });
                }
            }

            console.log(`✅ 备份完成：${backupDir}`);
            return backupDir;
        } catch (error) {
            console.error('❌ 备份失败:', error.message);
            return null;
        }
    }

    // 安装更新
    async installUpdate(extractedDir) {
        try {
            // 复制文件到安装目录
            const files = fs.readdirSync(extractedDir);
            
            for (const file of files) {
                const srcPath = path.join(extractedDir, file);
                const dstPath = path.join(this.installDir, file);
                
                if (fs.statSync(srcPath).isDirectory()) {
                    if (fs.existsSync(dstPath)) {
                        fs.cpSync(srcPath, dstPath, { recursive: true, force: true });
                    } else {
                        fs.cpSync(srcPath, dstPath, { recursive: true });
                    }
                } else {
                    fs.copyFileSync(srcPath, dstPath);
                }
            }

            console.log('✅ 文件更新完成');

            // 安装依赖
            const packageJsonPath = path.join(this.installDir, 'package.json');
            if (fs.existsSync(packageJsonPath)) {
                console.log('📦 正在安装依赖...');
                execSync('npm install --production', {
                    cwd: this.installDir,
                    stdio: 'inherit'
                });
            }

            return true;
        } catch (error) {
            console.error('❌ 安装更新失败:', error.message);
            return false;
        }
    }

    // 清理临时文件
    cleanup() {
        try {
            if (fs.existsSync(this.tempDir)) {
                fs.rmSync(this.tempDir, { recursive: true, force: true });
            }
            console.log('🧹 临时文件已清理');
        } catch (error) {
            console.error('清理临时文件失败:', error.message);
        }
    }

    // 执行完整更新流程
    async update() {
        console.log('🔍 检查更新...');
        
        const updateInfo = await this.checkUpdate();
        
        if (!updateInfo.hasUpdate) {
            console.log('✅ 已是最新版本');
            return { updated: false, reason: '已是最新版本' };
        }

        console.log(`📥 发现新版本：${this.currentVersion} → ${updateInfo.version}`);
        console.log(`📝 更新说明：${updateInfo.changelog || ''}`);

        // 备份当前版本
        console.log('💾 备份当前版本...');
        const backupDir = this.backupCurrent();

        try {
            // 下载更新包
            console.log('📥 下载更新包...');
            const archivePath = await this.downloadUpdate(updateInfo.downloadUrl);

            // 解压
            console.log('📦 解压更新包...');
            const extractedDir = await this.extractUpdate(archivePath);

            // 安装
            console.log('🔧 安装更新...');
            const success = await this.installUpdate(extractedDir);

            if (success) {
                console.log('✅ 更新完成！请重启服务');
                
                // 清理临时文件
                this.cleanup();

                return {
                    updated: true,
                    fromVersion: this.currentVersion,
                    toVersion: updateInfo.version,
                    backupDir
                };
            } else {
                // 更新失败，恢复备份
                if (backupDir) {
                    console.log('⚠️ 更新失败，恢复备份...');
                    fs.cpSync(backupDir, this.installDir, { recursive: true, force: true });
                }
                throw new Error('更新安装失败');
            }
        } catch (error) {
            console.error('❌ 更新失败:', error.message);
            this.cleanup();
            throw error;
        }
    }

    // 设置更新后重启
    scheduleRestart(delay = 5000) {
        console.log(`⏰ ${delay/1000}秒后重启服务...`);
        setTimeout(() => {
            console.log('🔄 重启服务...');
            
            if (process.platform === 'win32') {
                execSync(`timeout /t ${delay/1000} /nobreak & node gateway.js`, {
                    cwd: this.installDir,
                    detached: true,
                    stdio: 'ignore'
                });
            } else {
                execSync(`sleep ${delay/1000} && node gateway.js`, {
                    cwd: this.installDir,
                    detached: true,
                    stdio: 'ignore'
                });
            }
            
            process.exit(0);
        }, delay);
    }
}

// 导出
module.exports = AutoUpdater;

// 命令行运行
if (require.main === module) {
    const updater = new AutoUpdater({
        currentVersion: process.argv[2] || '1.0.0',
        installDir: process.cwd()
    });

    updater.update()
        .then(result => {
            if (result.updated) {
                console.log('✅ 更新成功！');
                if (process.argv.includes('--restart')) {
                    updater.scheduleRestart();
                }
            }
        })
        .catch(error => {
            console.error('❌ 更新失败:', error.message);
            process.exit(1);
        });
}
