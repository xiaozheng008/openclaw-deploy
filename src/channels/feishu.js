/**
 * 飞书渠道
 * 基于飞书开放平台 API
 * 版本：v1.0.0
 */

const { BaseChannel } = require('./base');

class FeishuChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'feishu';
        this.appId = config.appId;
        this.appSecret = config.appSecret;
        this.apiUrl = 'https://open.feishu.cn/open-apis';
        this.accessToken = null;
        this.tokenExpireAt = 0;
    }

    // 获取访问令牌
    async getAccessToken() {
        if (this.accessToken && Date.now() < this.tokenExpireAt) {
            return this.accessToken;
        }

        const response = await fetch(`${this.apiUrl}/auth/v3/tenant_access_token/internal`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                app_id: this.appId,
                app_secret: this.appSecret
            })
        });

        const result = await response.json();
        
        if (result.code !== 0) {
            throw new Error(`获取 Token 失败：${result.message}`);
        }

        this.accessToken = result.tenant_access_token;
        this.tokenExpireAt = Date.now() + (result.expire - 100) * 1000; // 提前 100 秒刷新

        return this.accessToken;
    }

    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('飞书未启用');
        }

        const openId = options.to || options.openId;
        if (!openId) {
            throw new Error('缺少用户 Open ID');
        }

        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/im/v1/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receive_id: openId,
                msg_type: 'text',
                content: JSON.stringify({
                    text: message
                })
            })
        });

        const result = await response.json();

        if (result.code !== 0) {
            throw new Error(`发送失败：${result.message}`);
        }

        return {
            messageId: result.data.message_id,
            status: 'sent'
        };
    }

    // 发送富文本消息
    async sendRichText(title, content, options = {}) {
        const openId = options.to || options.openId;
        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/im/v1/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receive_id: openId,
                msg_type: 'post',
                content: JSON.stringify({
                    post: {
                        zh_cn: {
                            title: title,
                            content: content
                        }
                    }
                })
            })
        });

        return await response.json();
    }

    // 发送卡片消息
    async sendCard(card, options = {}) {
        const openId = options.to || options.openId;
        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/im/v1/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receive_id: openId,
                msg_type: 'interactive',
                content: JSON.stringify(card)
            })
        });

        return await response.json();
    }
}

module.exports = FeishuChannel;
