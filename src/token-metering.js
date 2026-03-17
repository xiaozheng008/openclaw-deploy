/**
 * Token 计量模块
 * 统计用量、扣费、余额管理
 * 版本：v1.0.0
 */

const fs = require('fs');
const path = require('path');

class TokenMetering {
    constructor(config) {
        this.dataFile = config.dataFile || path.join(__dirname, '../data/token-usage.json');
        this.prices = config.prices || {
            // 默认价格（元/1000 tokens）
            'dashscope/qwen3.5-plus': 0.004,
            'dashscope/qwen-max': 0.02,
            'dashscope/qwen-turbo': 0.002,
            'openai/gpt-4': 0.03,
            'openai/gpt-3.5-turbo': 0.002
        };
        this.data = this.loadData();
    }

    // 加载数据
    loadData() {
        try {
            if (fs.existsSync(this.dataFile)) {
                return JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
            }
        } catch (error) {
            console.error('加载 Token 数据失败:', error.message);
        }
        
        // 初始化数据结构
        return {
            users: {},  // 用户用量
            daily: {},  // 每日统计
            monthly: {} // 每月统计
        };
    }

    // 保存数据
    saveData() {
        try {
            const dir = path.dirname(this.dataFile);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.dataFile, JSON.stringify(this.data, null, 2), 'utf8');
        } catch (error) {
            console.error('保存 Token 数据失败:', error.message);
        }
    }

    // 记录用量
    recordUsage(userId, model, inputTokens, outputTokens) {
        const timestamp = Date.now();
        const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const month = date.substring(0, 7); // YYYY-MM
        
        const price = this.prices[model] || 0.004; // 默认价格
        const totalTokens = inputTokens + outputTokens;
        const cost = (totalTokens / 1000) * price;

        // 用户维度
        if (!this.data.users[userId]) {
            this.data.users[userId] = {
                totalTokens: 0,
                totalCost: 0,
                history: []
            };
        }
        
        this.data.users[userId].totalTokens += totalTokens;
        this.data.users[userId].totalCost += cost;
        this.data.users[userId].history.push({
            timestamp,
            model,
            inputTokens,
            outputTokens,
            cost
        });

        // 限制历史记录数量（保留最近 1000 条）
        if (this.data.users[userId].history.length > 1000) {
            this.data.users[userId].history = this.data.users[userId].history.slice(-1000);
        }

        // 每日维度
        if (!this.data.daily[date]) {
            this.data.daily[date] = {
                totalTokens: 0,
                totalCost: 0,
                userCount: 0,
                requests: 0
            };
        }
        
        this.data.daily[date].totalTokens += totalTokens;
        this.data.daily[date].totalCost += cost;
        this.data.daily[date].requests++;
        this.data.daily[date].userCount = Object.keys(this.data.users).length;

        // 每月维度
        if (!this.data.monthly[month]) {
            this.data.monthly[month] = {
                totalTokens: 0,
                totalCost: 0,
                userCount: 0,
                requests: 0
            };
        }
        
        this.data.monthly[month].totalTokens += totalTokens;
        this.data.monthly[month].totalCost += cost;
        this.data.monthly[month].requests++;
        this.data.monthly[month].userCount = Object.keys(this.data.users).length;

        this.saveData();

        return {
            tokens: totalTokens,
            cost,
            balance: this.getBalance(userId)
        };
    }

    // 获取用户余额
    getBalance(userId) {
        const user = this.data.users[userId];
        if (!user) {
            return { tokens: 0, cost: 0 };
        }
        return {
            tokens: user.totalTokens,
            cost: user.totalCost
        };
    }

    // 获取用量统计
    getUsageStats(userId, period = 'daily') {
        if (period === 'daily') {
            const today = new Date().toISOString().split('T')[0];
            return this.data.daily[today] || { totalTokens: 0, totalCost: 0, requests: 0 };
        }
        
        if (period === 'monthly') {
            const month = new Date().toISOString().substring(0, 7);
            return this.data.monthly[month] || { totalTokens: 0, totalCost: 0, requests: 0 };
        }
        
        if (period === 'all') {
            const user = this.data.users[userId];
            return user ? {
                totalTokens: user.totalTokens,
                totalCost: user.totalCost,
                requests: user.history.length
            } : { totalTokens: 0, totalCost: 0, requests: 0 };
        }

        return { totalTokens: 0, totalCost: 0, requests: 0 };
    }

    // 获取用户历史
    getUserHistory(userId, limit = 50) {
        const user = this.data.users[userId];
        if (!user || !user.history) {
            return [];
        }
        return user.history.slice(-limit);
    }

    // 设置价格
    setPrice(model, price) {
        this.prices[model] = price;
        // 可选：保存到配置文件
    }

    // 获取价格表
    getPriceList() {
        return { ...this.prices };
    }

    // 导出报表
    exportReport(startDate, endDate, format = 'json') {
        const report = {
            period: { startDate, endDate },
            generatedAt: new Date().toISOString(),
            daily: {},
            summary: {
                totalTokens: 0,
                totalCost: 0,
                totalRequests: 0,
                uniqueUsers: 0
            }
        };

        // 筛选日期范围内的数据
        for (const [date, stats] of Object.entries(this.data.daily)) {
            if (date >= startDate && date <= endDate) {
                report.daily[date] = stats;
                report.summary.totalTokens += stats.totalTokens;
                report.summary.totalCost += stats.totalCost;
                report.summary.totalRequests += stats.requests;
            }
        }

        report.summary.uniqueUsers = Object.keys(this.data.users).length;

        if (format === 'json') {
            return JSON.stringify(report, null, 2);
        }

        if (format === 'csv') {
            let csv = 'Date,Tokens,Cost,Requests,Users\n';
            for (const [date, stats] of Object.entries(report.daily)) {
                csv += `${date},${stats.totalTokens},${stats.totalCost.toFixed(4)},${stats.requests},${stats.userCount}\n`;
            }
            return csv;
        }

        return report;
    }

    // 清理旧数据（保留最近 N 天）
    cleanupOldData(daysToKeep = 90) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
        const cutoffStr = cutoffDate.toISOString().split('T')[0];

        let deletedDays = 0;
        
        // 清理每日数据
        for (const date of Object.keys(this.data.daily)) {
            if (date < cutoffStr) {
                delete this.data.daily[date];
                deletedDays++;
            }
        }

        // 清理每月数据（保留最近 12 个月）
        const monthCutoff = new Date();
        monthCutoff.setMonth(monthCutoff.getMonth() - 12);
        const monthCutoffStr = monthCutoff.toISOString().substring(0, 7);

        let deletedMonths = 0;
        for (const month of Object.keys(this.data.monthly)) {
            if (month < monthCutoffStr) {
                delete this.data.monthly[month];
                deletedMonths++;
            }
        }

        this.saveData();

        return { deletedDays, deletedMonths };
    }
}

// 导出
module.exports = TokenMetering;

// 命令行测试
if (require.main === module) {
    const metering = new TokenMetering({});
    
    // 测试记录用量
    const result = metering.recordUsage('user123', 'dashscope/qwen3.5-plus', 1000, 500);
    console.log('用量记录:', result);
    
    // 测试查询余额
    const balance = metering.getBalance('user123');
    console.log('用户余额:', balance);
    
    // 测试导出报表
    const today = new Date().toISOString().split('T')[0];
    const report = metering.exportReport(today, today, 'json');
    console.log('日报表:', report);
}
