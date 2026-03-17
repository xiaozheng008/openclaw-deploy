/**
 * 支付集成模块
 * 支持支付宝、微信支付
 * 版本：v1.0.0
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class PaymentGateway {
    constructor(config) {
        this.config = config || {};
        this.alipay = config.alipay || {};
        this.wechat = config.wechat || {};
        this.ordersFile = path.join(__dirname, '../data/orders.json');
        this.orders = this.loadOrders();
    }

    // 加载订单数据
    loadOrders() {
        try {
            if (fs.existsSync(this.ordersFile)) {
                return JSON.parse(fs.readFileSync(this.ordersFile, 'utf8'));
            }
        } catch (error) {
            console.error('加载订单数据失败:', error.message);
        }
        return { orders: [] };
    }

    // 保存订单数据
    saveOrders() {
        try {
            const dir = path.dirname(this.ordersFile);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.ordersFile, JSON.stringify(this.orders, null, 2), 'utf8');
        } catch (error) {
            console.error('保存订单数据失败:', error.message);
        }
    }

    // 生成订单号
    generateOrderId() {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `OC${timestamp}${random}`;
    }

    // 创建订单
    createOrder(options = {}) {
        const {
            userId,
            email,
            product, // license_basic, license_premium, license_enterprise, tokens_100k, etc.
            amount,
            quantity = 1
        } = options;

        const orderId = this.generateOrderId();
        const totalAmount = amount * quantity;

        const order = {
            orderId,
            userId,
            email,
            product,
            amount,
            quantity,
            totalAmount,
            status: 'pending', // pending, paid, cancelled, refunded
            createdAt: Date.now(),
            paidAt: null,
            paymentMethod: null,
            transactionId: null
        };

        this.orders.orders.push(order);
        this.saveOrders();

        return order;
    }

    // 生成支付宝支付链接（简化版）
    async createAlipayPayment(orderId) {
        const order = this.orders.orders.find(o => o.orderId === orderId);
        
        if (!order) {
            throw new Error('订单不存在');
        }

        if (!this.alipay.appId || !this.alipay.privateKey) {
            // 返回模拟支付链接（测试用）
            return {
                paymentUrl: `https://open.alipay.com/pay?order_id=${orderId}&amount=${order.totalAmount}`,
                qrCode: `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(`alipay://${orderId}`)}`,
                mock: true
            };
        }

        // 真实支付宝签名（需要完整实现）
        const params = {
            app_id: this.alipay.appId,
            method: 'alipay.trade.page.pay',
            sign_type: 'RSA2',
            timestamp: new Date().toISOString().replace('Z', '+08:00'),
            version: '1.0',
            biz_content: JSON.stringify({
                out_trade_no: orderId,
                total_amount: order.totalAmount.toFixed(2),
                subject: `OpenClaw ${order.product}`,
                product_code: 'FAST_INSTANT_TRADE_PAY'
            })
        };

        // 生成签名
        const sign = this.rsaSign(params, this.alipay.privateKey);
        params.sign = sign;

        // 构建支付链接
        const queryString = Object.entries(params)
            .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
            .join('&');

        return {
            paymentUrl: `https://openapi.alipay.com/gateway.do?${queryString}`,
            qrCode: null,
            mock: false
        };
    }

    // 生成微信支付链接（简化版）
    async createWechatPayment(orderId) {
        const order = this.orders.orders.find(o => o.orderId === orderId);
        
        if (!order) {
            throw new Error('订单不存在');
        }

        if (!this.wechat.appId || !this.wechat.mchId) {
            // 返回模拟支付链接（测试用）
            return {
                paymentUrl: `https://pay.weixin.qq.com/pay?order_id=${orderId}&amount=${order.totalAmount}`,
                qrCode: `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(`wechat://${orderId}`)}`,
                mock: true
            };
        }

        // 真实微信支付需要调用 API 获取预支付 ID
        // 这里简化处理

        return {
            paymentUrl: `https://pay.weixin.qq.com/pay?order_id=${orderId}`,
            qrCode: null,
            mock: false
        };
    }

    // RSA 签名（简化版）
    rsaSign(params, privateKey) {
        const sortedParams = Object.entries(params)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join('&');

        const sign = crypto
            .createSign('RSA-SHA256')
            .update(sortedParams)
            .sign(privateKey, 'base64');

        return sign;
    }

    // 处理支付回调（支付宝）
    async handleAlipayCallback(params) {
        const { out_trade_no: orderId, trade_status, trade_no } = params;

        const order = this.orders.orders.find(o => o.orderId === orderId);
        
        if (!order) {
            return { success: false, error: '订单不存在' };
        }

        if (trade_status === 'TRADE_SUCCESS' || trade_status === 'TRADE_FINISHED') {
            order.status = 'paid';
            order.paidAt = Date.now();
            order.paymentMethod = 'alipay';
            order.transactionId = trade_no;
            this.saveOrders();

            return { success: true, order };
        }

        return { success: false, error: '支付状态异常' };
    }

    // 处理支付回调（微信）
    async handleWechatCallback(params) {
        const { out_trade_no: orderId, transaction_id: transactionId, trade_state } = params;

        const order = this.orders.orders.find(o => o.orderId === orderId);
        
        if (!order) {
            return { success: false, error: '订单不存在' };
        }

        if (trade_state === 'SUCCESS') {
            order.status = 'paid';
            order.paidAt = Date.now();
            order.paymentMethod = 'wechat';
            order.transactionId = transactionId;
            this.saveOrders();

            return { success: true, order };
        }

        return { success: false, error: '支付状态异常' };
    }

    // 查询订单
    queryOrder(orderId) {
        const order = this.orders.orders.find(o => o.orderId === orderId);
        
        if (!order) {
            return null;
        }

        return {
            orderId: order.orderId,
            status: order.status,
            totalAmount: order.totalAmount,
            product: order.product,
            paidAt: order.paidAt,
            paymentMethod: order.paymentMethod
        };
    }

    // 获取用户订单列表
    getUserOrders(userId, limit = 20) {
        return this.orders.orders
            .filter(o => o.userId === userId)
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, limit)
            .map(o => ({
                orderId: o.orderId,
                status: o.status,
                totalAmount: o.totalAmount,
                product: o.product,
                createdAt: o.createdAt,
                paidAt: o.paidAt
            }));
    }

    // 统计信息
    getStats() {
        const now = Date.now();
        const today = new Date().setHours(0, 0, 0, 0);

        return {
            total: this.orders.orders.length,
            pending: this.orders.orders.filter(o => o.status === 'pending').length,
            paid: this.orders.orders.filter(o => o.status === 'paid').length,
            todayRevenue: this.orders.orders
                .filter(o => o.status === 'paid' && o.paidAt >= today)
                .reduce((sum, o) => sum + o.totalAmount, 0),
            totalRevenue: this.orders.orders
                .filter(o => o.status === 'paid')
                .reduce((sum, o) => sum + o.totalAmount, 0)
        };
    }

    // 导出订单
    exportOrders(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.orders.orders, null, 2);
        }

        if (format === 'csv') {
            let csv = 'OrderId,User,Product,Amount,Status,Created,Paid\n';
            for (const o of this.orders.orders) {
                csv += `${o.orderId},${o.userId},${o.product},${o.totalAmount},${o.status},${new Date(o.createdAt).toISOString()},${o.paidAt ? new Date(o.paidAt).toISOString() : ''}\n`;
            }
            return csv;
        }

        return this.orders.orders;
    }
}

// 导出
module.exports = PaymentGateway;

// 命令行测试
if (require.main === module) {
    const gateway = new PaymentGateway({});

    // 创建测试订单
    const order = gateway.createOrder({
        userId: 'testuser001',
        email: 'test@example.com',
        product: 'license_premium',
        amount: 29,
        quantity: 1
    });

    console.log('创建订单:');
    console.log(JSON.stringify(order, null, 2));

    // 获取统计
    const stats = gateway.getStats();
    console.log('\n订单统计:');
    console.log(JSON.stringify(stats, null, 2));
}
