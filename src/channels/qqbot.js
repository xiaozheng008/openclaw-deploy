/**
 * QQ 机器人渠道
 * 基于 QQ Bot API
 * 版本：v1.0.0
 */

const { BaseChannel } = require('./base');

class QQBotChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'qqbot';
        this.token = config.token;
        this.apiUrl = config.apiUrl || 'https://api.qbot.qq.com';
        this.bot = null;
    }

    async initialize() {
        if (!this.enabled) return;
        
        console.log('初始化 QQ 机器人...');
        
        // 验证 Token
        try {
            const response = await fetch(`${this.apiUrl}/auth`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                console.log('✅ QQ 机器人连接成功');
            } else {
                console.error('❌ QQ 机器人 Token 无效');
            }
        } catch (error) {
            console.error('❌ QQ 机器人连接失败:', error.message);
        }
    }

    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('QQ 机器人未启用');
        }

        const target = options.to || options.chatId;
        if (!target) {
            throw new Error('缺少目标用户/群组 ID');
        }

        const payload = {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                target_type: options.group ? 'group' : 'private',
                target_id: target,
                message: {
                    type: 'text',
                    content: message
                }
            })
        };

        const response = await fetch(`${this.apiUrl}/message/send`, payload);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || '发送失败');
        }

        return {
            messageId: result.message_id,
            timestamp: result.timestamp,
            status: 'sent'
        };
    }

    // 发送图片
    async sendImage(imagePath, options = {}) {
        const target = options.to || options.chatId;
        
        const formData = new FormData();
        formData.append('target_type', options.group ? 'group' : 'private');
        formData.append('target_id', target);
        formData.append('image', await fetch(`file://${imagePath}`).then(r => r.blob()));

        const response = await fetch(`${this.apiUrl}/image/send`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`
            },
            body: formData
        });

        return await response.json();
    }

    // 撤回消息
    async recallMessage(messageId) {
        const response = await fetch(`${this.apiUrl}/message/recall/${messageId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`
            }
        });

        return await response.json();
    }
}

module.exports = QQBotChannel;
