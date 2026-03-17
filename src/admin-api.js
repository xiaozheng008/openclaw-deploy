/**
 * 管理后台 API
 * 提供用户/订单/License 管理接口
 * 版本：v1.0.0
 */

const express = require('express');
const path = require('path');
const LicenseManager = require('./license-manager');
const PaymentGateway = require('./payment-gateway');

class AdminAPI {
    constructor(config) {
        this.config = config || {};
        this.adminPassword = config.adminPassword || 'admin123'; // 应该从环境变量读取
        this.licenseManager = new LicenseManager(config);
        this.paymentGateway = new PaymentGateway(config);
        this.app = express();
        this.setupMiddleware();
        this.setupRoutes();
    }

    // 设置中间件
    setupMiddleware() {
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // CORS
        this.app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
            res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
            next();
        });

        // 认证中间件
        this.app.use('/api/admin', (req, res, next) => {
            const auth = req.headers.authorization;
            if (!auth || auth !== `Bearer ${this.adminPassword}`) {
                return res.status(401).json({ error: '未授权' });
            }
            next();
        });
    }

    // 设置路由
    setupRoutes() {
        // 健康检查
        this.app.get('/health', (req, res) => {
            res.json({ status: 'ok', timestamp: Date.now() });
        });

        // License 管理
        this.app.post('/api/admin/license/generate', (req, res) => {
            try {
                const license = this.licenseManager.generateLicense(req.body);
                res.json({ success: true, license });
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        this.app.get('/api/admin/license/:key', (req, res) => {
            const license = this.licenseManager.queryLicense(req.params.key);
            if (!license) {
                return res.status(404).json({ error: 'License 不存在' });
            }
            res.json({ success: true, license });
        });

        this.app.post('/api/admin/license/:key/validate', (req, res) => {
            const result = this.licenseManager.validateLicense(req.params.key, req.body.deviceId);
            res.json({ success: true, result });
        });

        this.app.post('/api/admin/license/:key/renew', (req, res) => {
            const result = this.licenseManager.renewLicense(req.params.key, req.body.days);
            res.json({ success: true, result });
        });

        this.app.post('/api/admin/license/:key/revoke', (req, res) => {
            const result = this.licenseManager.revokeLicense(req.params.key, req.body.reason);
            res.json({ success: true, result });
        });

        this.app.get('/api/admin/licenses', (req, res) => {
            const stats = this.licenseManager.getStats();
            const list = this.licenseManager.exportLicenses('json');
            res.json({ success: true, stats, list: JSON.parse(list) });
        });

        // 订单管理
        this.app.post('/api/admin/order/create', (req, res) => {
            try {
                const order = this.paymentGateway.createOrder(req.body);
                res.json({ success: true, order });
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        this.app.get('/api/admin/order/:id', (req, res) => {
            const order = this.paymentGateway.queryOrder(req.params.id);
            if (!order) {
                return res.status(404).json({ error: '订单不存在' });
            }
            res.json({ success: true, order });
        });

        this.app.get('/api/admin/orders', (req, res) => {
            const stats = this.paymentGateway.getStats();
            const list = this.paymentGateway.exportOrders('json');
            res.json({ success: true, stats, list: JSON.parse(list) });
        });

        this.app.get('/api/admin/user/:userId/orders', (req, res) => {
            const orders = this.paymentGateway.getUserOrders(req.params.userId);
            res.json({ success: true, orders });
        });

        // 支付接口
        this.app.post('/api/payment/alipay/create', async (req, res) => {
            try {
                const result = await this.paymentGateway.createAlipayPayment(req.body.orderId);
                res.json({ success: true, ...result });
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        this.app.post('/api/payment/alipay/callback', async (req, res) => {
            try {
                const result = await this.paymentGateway.handleAlipayCallback(req.body);
                res.json(result);
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        this.app.post('/api/payment/wechat/create', async (req, res) => {
            try {
                const result = await this.paymentGateway.createWechatPayment(req.body.orderId);
                res.json({ success: true, ...result });
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        this.app.post('/api/payment/wechat/callback', async (req, res) => {
            try {
                const result = await this.paymentGateway.handleWechatCallback(req.body);
                res.json(result);
            } catch (error) {
                res.status(400).json({ error: error.message });
            }
        });

        // 统计仪表板
        this.app.get('/api/admin/dashboard', (req, res) => {
            const licenseStats = this.licenseManager.getStats();
            const paymentStats = this.paymentGateway.getStats();
            
            res.json({
                success: true,
                dashboard: {
                    licenses: licenseStats,
                    payments: paymentStats,
                    totalUsers: new Set([
                        ...this.licenseManager.licenses.licenses.map(l => l.userId),
                        ...this.paymentGateway.orders.orders.map(o => o.userId)
                    ]).size
                }
            });
        });

        // 静态文件（管理界面）
        // 静态文件服务（安装包下载）
        this.app.use(express.static('/home/admin/.openclaw/public'));
        // 管理后台
        this.app.use('/admin', express.static(path.join(__dirname, '../admin')));
    }

    // 启动服务
    start(port = 8082) {
        return new Promise((resolve, reject) => {
            this.server = this.app.listen(port, () => {
                console.log(`✅ 管理后台 API 已启动：http://localhost:${port}`);
                console.log(`📊 仪表板：http://localhost:${port}/api/admin/dashboard`);
                console.log(`🔧 管理界面：http://localhost:${port}/admin`);
                resolve({ port });
            });
            this.server.on('error', reject);
        });
    }

    // 停止服务
    stop() {
        return new Promise((resolve) => {
            if (this.server) {
                this.server.close(() => {
                    console.log('管理后台 API 已停止');
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }
}

// 导出
module.exports = AdminAPI;

//  standalone 运行
if (require.main === module) {
    const api = new AdminAPI({
        adminPassword: process.env.ADMIN_PASSWORD || 'admin123'
    });

    api.start(8082).catch(console.error);

    // 优雅退出
    process.on('SIGINT', async () => {
        await api.stop();
        process.exit(0);
    });
}
