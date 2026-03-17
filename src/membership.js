/**
 * 会员验证模块
 * 验证 License Key，管理会员权限
 * 版本：v1.0.0
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class MembershipValidator {
    constructor(config) {
        this.apiEndpoint = config.apiEndpoint || 'https://api.openclaw.ai/verify';
        this.enabled = config.enabled || false;
        this.licenseKey = config.licenseKey || '';
        this.cacheFile = path.join(__dirname, '../config/membership-cache.json');
        this.cache = this.loadCache();
    }

    // 加载缓存
    loadCache() {
        try {
            if (fs.existsSync(this.cacheFile)) {
                const data = fs.readFileSync(this.cacheFile, 'utf8');
                return JSON.parse(data);
            }
        } catch (error) {
            console.error('加载会员缓存失败:', error.message);
        }
        return { valid: false, expiresAt: 0 };
    }

    // 保存缓存
    saveCache() {
        try {
            fs.writeFileSync(this.cacheFile, JSON.stringify(this.cache, null, 2), 'utf8');
        } catch (error) {
            console.error('保存会员缓存失败:', error.message);
        }
    }

    // 生成设备指纹
    generateDeviceId() {
        const interfaces = require('os').networkInterfaces();
        const macAddresses = [];
        
        for (const name of Object.keys(interfaces)) {
            for (const iface of interfaces[name]) {
                if (iface.family === 'IPv4' && !iface.internal) {
                    macAddresses.push(iface.mac);
                }
            }
        }
        
        const machineId = require('os').hostname() + macAddresses.join('');
        return crypto.createHash('sha256').update(machineId).digest('hex').substring(0, 16);
    }

    // 验证 License
    async verifyLicense(licenseKey) {
        const deviceId = this.generateDeviceId();
        
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    licenseKey: licenseKey || this.licenseKey,
                    deviceId: deviceId,
                    timestamp: Date.now()
                })
            });
            
            const result = await response.json();
            
            if (result.valid) {
                this.cache = {
                    valid: true,
                    licenseKey: licenseKey || this.licenseKey,
                    expiresAt: result.expiresAt || Date.now() + (30 * 24 * 60 * 60 * 1000), // 默认 30 天
                    level: result.level || 'basic',
                    features: result.features || []
                };
                this.saveCache();
                return { valid: true, ...this.cache };
            } else {
                this.cache = { valid: false, expiresAt: 0 };
                this.saveCache();
                return { valid: false, error: result.error || 'License 无效' };
            }
        } catch (error) {
            console.error('验证 License 失败:', error.message);
            // 网络错误时，检查缓存是否过期
            if (this.cache.valid && this.cache.expiresAt > Date.now()) {
                console.log('使用缓存的会员状态（离线模式）');
                return { valid: true, ...this.cache, offline: true };
            }
            return { valid: false, error: '验证服务不可用' };
        }
    }

    // 检查会员状态
    async checkStatus() {
        // 如果未启用会员验证，直接返回 true
        if (!this.enabled) {
            return { valid: true, level: 'free' };
        }

        // 检查缓存是否有效
        if (this.cache.valid && this.cache.expiresAt > Date.now()) {
            return { valid: true, ...this.cache };
        }

        // 缓存过期，重新验证
        return await this.verifyLicense();
    }

    // 检查权限
    async hasPermission(feature) {
        const status = await this.checkStatus();
        
        if (!status.valid) {
            return false;
        }

        // 免费版权限
        if (status.level === 'free') {
            const freeFeatures = ['basic_install', 'basic_docs'];
            return freeFeatures.includes(feature);
        }

        // 会员权限
        if (status.features && status.features.includes('*')) {
            return true; // 通配符，所有权限
        }

        return status.features && status.features.includes(feature);
    }

    // 获取会员信息
    async getMembershipInfo() {
        const status = await this.checkStatus();
        
        return {
            valid: status.valid,
            level: status.level || 'free',
            expiresAt: status.expiresAt,
            expiresDays: status.expiresAt ? Math.floor((status.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)) : 0,
            features: status.features || []
        };
    }
}

// 导出
module.exports = MembershipValidator;

// 命令行测试
if (require.main === module) {
    const config = {
        enabled: true,
        licenseKey: process.argv[2] || '',
        apiEndpoint: 'https://api.openclaw.ai/verify'
    };

    const validator = new MembershipValidator(config);

    console.log('测试会员验证...');
    validator.getMembershipInfo().then(info => {
        console.log('会员信息:', JSON.stringify(info, null, 2));
    });
}
