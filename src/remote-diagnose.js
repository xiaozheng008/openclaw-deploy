/**
 * 远程诊断模块
 * 收集日志 + 系统信息 + 问题上报
 * 版本：v1.0.0
 */

const os = require('os');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class RemoteDiagnose {
    constructor(config) {
        this.config = config || {};
        this.installDir = config.installDir || process.cwd();
        this.logDir = config.logDir || path.join(this.installDir, 'logs');
        this.reportFile = path.join(this.installDir, 'diagnose-report.json');
    }

    // 收集系统信息
    collectSystemInfo() {
        return {
            platform: process.platform,
            arch: process.arch,
            nodeVersion: process.version,
            npmVersion: this.getNpmVersion(),
            os: {
                type: os.type(),
                release: os.release(),
                platform: os.platform(),
                arch: os.arch(),
                cpus: os.cpus().length,
                totalMemory: os.totalmem(),
                freeMemory: os.freemem()
            },
            user: {
                uid: process.getuid ? process.getuid() : null,
                username: os.userInfo().username
            }
        };
    }

    // 获取 npm 版本
    getNpmVersion() {
        try {
            return execSync('npm --version').toString().trim();
        } catch {
            return 'unknown';
        }
    }

    // 收集应用信息
    collectAppInfo() {
        const packageJsonPath = path.join(this.installDir, 'package.json');
        let packageInfo = {};
        
        try {
            if (fs.existsSync(packageJsonPath)) {
                packageInfo = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
            }
        } catch (error) {
            // ignore
        }

        return {
            name: packageInfo.name || 'openclaw-deploy',
            version: packageInfo.version || '1.0.0',
            installDir: this.installDir,
            uptime: process.uptime(),
            memoryUsage: process.memoryUsage()
        };
    }

    // 收集日志
    collectLogs(lines = 100) {
        const logs = {};
        
        try {
            if (fs.existsSync(this.logDir)) {
                const logFiles = fs.readdirSync(this.logDir)
                    .filter(f => f.endsWith('.log'))
                    .sort()
                    .reverse()
                    .slice(0, 5); // 最近 5 个日志文件

                for (const file of logFiles) {
                    const filePath = path.join(this.logDir, file);
                    const content = execSync(`tail -n ${lines} '${filePath}'`).toString();
                    logs[file] = content;
                }
            }
        } catch (error) {
            logs.error = `收集日志失败：${error.message}`;
        }

        return logs;
    }

    // 收集配置信息（脱敏）
    collectConfig() {
        const configPath = path.join(this.installDir, 'config', 'config.json');
        
        try {
            if (fs.existsSync(configPath)) {
                const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                
                // 脱敏敏感信息
                if (config.models?.dashscope?.apiKey) {
                    config.models.dashscope.apiKey = 'sk-***';
                }
                if (config.models?.openai?.apiKey) {
                    config.models.openai.apiKey = 'sk-***';
                }
                if (config.channels?.qqbot?.token) {
                    config.channels.qqbot.token = '***';
                }
                if (config.channels?.telegram?.token) {
                    config.channels.telegram.token = '***';
                }

                return config;
            }
        } catch (error) {
            return { error: `读取配置失败：${error.message}` };
        }

        return {};
    }

    // 网络诊断
    diagnoseNetwork() {
        const targets = [
            { name: '百度', url: 'https://www.baidu.com' },
            { name: 'Node.js', url: 'https://nodejs.org' },
            { name: 'npm', url: 'https://www.npmjs.com' }
        ];

        const results = {};

        for (const target of targets) {
            try {
                const start = Date.now();
                execSync(`curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 '${target.url}'`);
                const duration = Date.now() - start;
                results[target.name] = { status: 'ok', duration };
            } catch (error) {
                results[target.name] = { status: 'failed', error: error.message };
            }
        }

        return results;
    }

    // 进程诊断
    diagnoseProcess() {
        try {
            // 检查 OpenClaw 是否运行
            const result = execSync('pgrep -f "node.*gateway" || echo "not running"').toString().trim();
            
            return {
                openclawRunning: result !== 'not running',
                pid: result !== 'not running' ? result : null,
                processCount: result !== 'not running' ? 1 : 0
            };
        } catch {
            return {
                openclawRunning: false,
                pid: null,
                processCount: 0
            };
        }
    }

    // 生成诊断报告
    async generateReport(options = {}) {
        const report = {
            generatedAt: new Date().toISOString(),
            version: '1.0.0',
            system: this.collectSystemInfo(),
            app: this.collectAppInfo(),
            config: this.collectConfig(),
            logs: options.includeLogs !== false ? this.collectLogs(options.logLines || 100) : {},
            network: options.includeNetwork !== false ? this.diagnoseNetwork() : {},
            process: this.diagnoseProcess(),
            issue: options.issue || null
        };

        // 保存报告
        fs.writeFileSync(this.reportFile, JSON.stringify(report, null, 2), 'utf8');

        return report;
    }

    // 上报诊断报告
    async uploadReport(serverUrl = 'https://support.openclaw.ai/api/diagnose') {
        const report = await this.generateReport();
        
        return new Promise((resolve, reject) => {
            const https = require('https');
            
            const data = JSON.stringify(report);
            
            const options = {
                hostname: new URL(serverUrl).hostname,
                path: new URL(serverUrl).pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': data.length
                }
            };

            const req = https.request(options, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    if (res.statusCode === 200) {
                        resolve({ success: true, ticketId: body });
                    } else {
                        reject(new Error(`上传失败：${res.statusCode}`));
                    }
                });
            });

            req.on('error', reject);
            req.write(data);
            req.end();
        });
    }

    // 清理旧报告
    cleanupReports(daysToKeep = 7) {
        try {
            const now = Date.now();
            const cutoff = now - (daysToKeep * 24 * 60 * 60 * 1000);
            
            const files = fs.readdirSync(this.installDir)
                .filter(f => f.includes('diagnose-report'))
                .map(f => ({
                    name: f,
                    path: path.join(this.installDir, f),
                    mtime: fs.statSync(path.join(this.installDir, f)).mtimeMs
                }))
                .filter(f => f.mtime < cutoff);

            for (const file of files) {
                fs.unlinkSync(file.path);
            }

            return { cleaned: files.length };
        } catch (error) {
            return { error: error.message };
        }
    }
}

// 导出
module.exports = RemoteDiagnose;

// 命令行运行
if (require.main === module) {
    const diagnose = new RemoteDiagnose({
        installDir: process.cwd()
    });

    const command = process.argv[2];

    if (command === 'upload') {
        const serverUrl = process.argv[3] || 'https://support.openclaw.ai/api/diagnose';
        
        diagnose.uploadReport(serverUrl)
            .then(result => {
                console.log('✅ 报告已上传');
                console.log('工单 ID:', result.ticketId);
            })
            .catch(error => {
                console.error('❌ 上传失败:', error.message);
                process.exit(1);
            });
    } else {
        diagnose.generateReport({
            includeLogs: !process.argv.includes('--no-logs'),
            includeNetwork: !process.argv.includes('--no-network')
        })
        .then(report => {
            console.log('✅ 诊断报告已生成');
            console.log('报告文件:', diagnose.reportFile);
            console.log('');
            console.log('系统信息:');
            console.log(`  平台：${report.system.platform} ${report.system.arch}`);
            console.log(`  Node.js: ${report.system.nodeVersion}`);
            console.log(`  内存：${Math.round(report.system.os.freeMemory / 1024 / 1024)}MB / ${Math.round(report.system.os.totalMemory / 1024 / 1024)}MB`);
            console.log('');
            console.log('应用信息:');
            console.log(`  版本：${report.app.version}`);
            console.log(`  运行时长：${Math.round(report.app.uptime / 60)}分钟`);
            console.log('');
            console.log('进程状态:');
            console.log(`  OpenClaw: ${report.process.openclawRunning ? '运行中' : '未运行'}`);
        })
        .catch(error => {
            console.error('❌ 生成报告失败:', error.message);
            process.exit(1);
        });
    }
}
