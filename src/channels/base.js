/**
 * 消息渠道统一接口
 * 支持 QQ、飞书、钉钉、企业微信、Telegram、WhatsApp 等
 * 版本：v1.0.0
 */

const EventEmitter = require('events');

class ChannelManager extends EventEmitter {
    constructor(config) {
        super();
        this.channels = {};
        this.config = config || {};
    }

    // 注册渠道
    registerChannel(name, channel) {
        this.channels[name] = channel;
        console.log(`✅ 渠道已注册：${name}`);
    }

    // 获取渠道
    getChannel(name) {
        return this.channels[name];
    }

    // 发送消息
    async send(channelName, message, options = {}) {
        const channel = this.channels[channelName];
        if (!channel) {
            throw new Error(`渠道不存在：${channelName}`);
        }
        return await channel.send(message, options);
    }

    // 广播消息（发送到所有启用的渠道）
    async broadcast(message, options = {}) {
        const results = [];
        
        for (const [name, channel] of Object.entries(this.channels)) {
            try {
                const result = await channel.send(message, options);
                results.push({ channel: name, success: true, result });
            } catch (error) {
                results.push({ channel: name, success: false, error: error.message });
            }
        }
        
        return results;
    }

    // 初始化所有渠道
    async initializeAll() {
        for (const channel of Object.values(this.channels)) {
            if (channel.initialize) {
                await channel.initialize();
            }
        }
    }

    // 关闭所有渠道
    async shutdownAll() {
        for (const channel of Object.values(this.channels)) {
            if (channel.shutdown) {
                await channel.shutdown();
            }
        }
    }
}

// 基础渠道类
class BaseChannel {
    constructor(config) {
        this.config = config;
        this.enabled = config.enabled || false;
        this.name = config.name || 'unknown';
    }

    async send(message, options = {}) {
        throw new Error('send method must be implemented by subclass');
    }

    async initialize() {
        if (this.enabled) {
            console.log(`初始化渠道：${this.name}`);
        }
    }

    async shutdown() {
        console.log(`关闭渠道：${this.name}`);
    }
}

// 导出
module.exports = {
    ChannelManager,
    BaseChannel
};
