/**
 * License 生成与管理工具
 * 用于生成/验证/管理会员 License
 * 版本：v1.0.0
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class LicenseManager {
    constructor(config) {
        this.secretKey = config.secretKey || this.generateSecretKey();
        this.licensesFile = config.licensesFile || path.join(__dirname, '../data/licenses.json');
        this.licenses = this.loadLicenses();
    }

    // 生成密钥（如果没有）
    generateSecretKey() {
        return crypto.randomBytes(32).toString('hex');
    }

    // 加载 License 数据
    loadLicenses() {
        try {
            if (fs.existsSync(this.licensesFile)) {
                const dir = path.dirname(this.licensesFile);
                if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                }
                return JSON.parse(fs.readFileSync(this.licensesFile, 'utf8'));
            }
        } catch (error) {
            console.error('加载 License 数据失败:', error.message);
        }
        return { licenses: [], revoked: [] };
    }

    // 保存 License 数据
    saveLicenses() {
        try {
            const dir = path.dirname(this.licensesFile);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.licensesFile, JSON.stringify(this.licenses, null, 2), 'utf8');
        } catch (error) {
            console.error('保存 License 数据失败:', error.message);
        }
    }

    // 生成 License Key
    generateLicense(options = {}) {
        const {
            userId,
            email,
            level = 'basic', // basic, premium, enterprise
            duration = 30, // 天数
            maxDevices = 3,
            features = []
        } = options;

        // 生成随机部分
        const randomPart = crypto.randomBytes(8).toString('hex').toUpperCase();
        
        // 生成时间戳
        const timestamp = Date.now();
        const expiresAt = timestamp + (duration * 24 * 60 * 60 * 1000);

        // 生成签名
        const dataToSign = `${userId}:${email}:${level}:${timestamp}:${randomPart}`;
        const signature = crypto
            .createHmac('sha256', this.secretKey)
            .update(dataToSign)
            .digest('hex')
            .substring(0, 16)
            .toUpperCase();

        // 生成 License Key
        const licenseKey = `LIC-${randomPart}-${signature}`;

        // 保存 License 信息
        const license = {
            key: licenseKey,
            userId,
            email,
            level,
            createdAt: timestamp,
            expiresAt,
            maxDevices,
            features: features.length > 0 ? features : this.getDefaultFeatures(level),
            devices: [],
            status: 'active',
            activatedAt: null
        };

        this.licenses.licenses.push(license);
        this.saveLicenses();

        return {
            key: licenseKey,
            ...license
        };
    }

    // 获取默认权限
    getDefaultFeatures(level) {
        const features = {
            basic: ['basic_install', 'basic_docs', 'basic_support'],
            premium: ['basic_install', 'basic_docs', 'premium_support', 'skill_market', 'token_discount'],
            enterprise: ['*'] // 所有权限
        };
        return features[level] || features.basic;
    }

    // 验证 License
    validateLicense(licenseKey, deviceId = null) {
        const license = this.licenses.licenses.find(l => l.key === licenseKey);

        if (!license) {
            return { valid: false, error: 'License 不存在' };
        }

        if (license.status !== 'active') {
            return { valid: false, error: 'License 已失效' };
        }

        if (Date.now() > license.expiresAt) {
            return { valid: false, error: 'License 已过期' };
        }

        // 设备绑定验证
        if (deviceId) {
            if (!license.activatedAt) {
                // 首次激活
                license.activatedAt = Date.now();
                license.devices.push(deviceId);
                this.saveLicenses();
            } else if (!license.devices.includes(deviceId)) {
                if (license.devices.length >= license.maxDevices) {
                    return { 
                        valid: false, 
                        error: '已达到最大设备数',
                        maxDevices: license.maxDevices,
                        currentDevices: license.devices.length
                    };
                }
                license.devices.push(deviceId);
                this.saveLicenses();
            }
        }

        return {
            valid: true,
            level: license.level,
            expiresAt: license.expiresAt,
            features: license.features,
            expiresDays: Math.floor((license.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))
        };
    }

    // 撤销 License
    revokeLicense(licenseKey, reason = '') {
        const license = this.licenses.licenses.find(l => l.key === licenseKey);

        if (!license) {
            return { success: false, error: 'License 不存在' };
        }

        license.status = 'revoked';
        license.revokedAt = Date.now();
        license.revokedReason = reason;

        this.licenses.revoked.push({
            key: licenseKey,
            reason,
            revokedAt: Date.now()
        });

        this.saveLicenses();

        return { success: true };
    }

    // 续期 License
    renewLicense(licenseKey, additionalDays) {
        const license = this.licenses.licenses.find(l => l.key === licenseKey);

        if (!license) {
            return { success: false, error: 'License 不存在' };
        }

        if (license.status !== 'active') {
            return { success: false, error: 'License 已失效' };
        }

        license.expiresAt += (additionalDays * 24 * 60 * 60 * 1000);
        this.saveLicenses();

        return { 
            success: true, 
            newExpiresAt: license.expiresAt,
            expiresDays: Math.floor((license.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))
        };
    }

    // 查询 License
    queryLicense(licenseKey) {
        const license = this.licenses.licenses.find(l => l.key === licenseKey);

        if (!license) {
            return null;
        }

        return {
            key: license.key,
            userId: license.userId,
            email: license.email,
            level: license.level,
            status: license.status,
            createdAt: license.createdAt,
            expiresAt: license.expiresAt,
            maxDevices: license.maxDevices,
            activatedDevices: license.devices.length,
            features: license.features
        };
    }

    // 统计信息
    getStats() {
        const now = Date.now();
        
        return {
            total: this.licenses.licenses.length,
            active: this.licenses.licenses.filter(l => l.status === 'active').length,
            expired: this.licenses.licenses.filter(l => l.expiresAt < now).length,
            revoked: this.licenses.licenses.filter(l => l.status === 'revoked').length,
            byLevel: {
                basic: this.licenses.licenses.filter(l => l.level === 'basic').length,
                premium: this.licenses.licenses.filter(l => l.level === 'premium').length,
                enterprise: this.licenses.licenses.filter(l => l.level === 'enterprise').length
            }
        };
    }

    // 导出 License 列表
    exportLicenses(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.licenses.licenses, null, 2);
        }

        if (format === 'csv') {
            let csv = 'Key,User,Email,Level,Status,Created,Expires,Devices\n';
            for (const l of this.licenses.licenses) {
                csv += `${l.key},${l.userId},${l.email},${l.level},${l.status},${new Date(l.createdAt).toISOString()},${new Date(l.expiresAt).toISOString()},${l.devices.length}\n`;
            }
            return csv;
        }

        return this.licenses.licenses;
    }
}

// 导出
module.exports = LicenseManager;

// 命令行工具
if (require.main === module) {
    const command = process.argv[2];
    const arg = process.argv[3];

    const manager = new LicenseManager({});

    switch (command) {
        case 'generate':
            const license = manager.generateLicense({
                userId: arg || 'user123',
                email: 'test@example.com',
                level: 'premium',
                duration: 30
            });
            console.log('生成的 License:');
            console.log(JSON.stringify(license, null, 2));
            break;

        case 'validate':
            if (!arg) {
                console.error('请提供 License Key');
                process.exit(1);
            }
            const result = manager.validateLicense(arg);
            console.log('验证结果:');
            console.log(JSON.stringify(result, null, 2));
            break;

        case 'query':
            if (!arg) {
                console.error('请提供 License Key');
                process.exit(1);
            }
            const info = manager.queryLicense(arg);
            console.log('License 信息:');
            console.log(JSON.stringify(info, null, 2));
            break;

        case 'stats':
            const stats = manager.getStats();
            console.log('License 统计:');
            console.log(JSON.stringify(stats, null, 2));
            break;

        default:
            console.log('用法：node license-manager.js <command> [args]');
            console.log('命令:');
            console.log('  generate [userId]  - 生成 License');
            console.log('  validate <key>     - 验证 License');
            console.log('  query <key>        - 查询 License');
            console.log('  stats              - 统计信息');
    }
}
