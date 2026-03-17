/**
 * 企业微信渠道
 * 基于企业微信开放平台 API
 * 版本：v1.0.0
 */

const { BaseChannel } = require('./base');

class WeComChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'wecom';
        this.corpId = config.corpId;
        this.corpSecret = config.corpSecret;
        this.agentId = config.agentId;
        this.apiUrl = 'https://qyapi.weixin.qq.com/cgi-bin';
        this.accessToken = null;
        this.tokenExpireAt = 0;
    }

    // 获取访问令牌
    async getAccessToken() {
        if (this.accessToken && Date.now() < this.tokenExpireAt) {
            return this.accessToken;
        }

        const response = await fetch(
            `${this.apiUrl}/gettoken?corpid=${this.corpId}&corpsecret=${this.corpSecret}`
        );

        const result = await response.json();
        
        if (result.errcode !== 0) {
            throw new Error(`获取 Token 失败：${result.errmsg}`);
        }

        this.accessToken = result.access_token;
        this.tokenExpireAt = Date.now() + (result.expires_in - 100) * 1000;

        return this.accessToken;
    }

    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('企业微信未启用');
        }

        const userId = options.to || options.userId;
        if (!userId) {
            throw new Error('缺少用户 ID');
        }

        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/message/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                touser: userId,
                msgtype: 'text',
                agentid: this.agentId,
                text: {
                    content: message
                },
                safe: 0
            })
        });

        const result = await response.json();

        if (result.errcode !== 0) {
            throw new Error(`发送失败：${result.errmsg}`);
        }

        return {
            messageId: result.msgid,
            status: 'sent'
        };
    }

    // 发送文本卡片消息
    async sendTextCard(title, description, url, options = {}) {
        const userId = options.to || options.userId;
        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/message/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                touser: userId,
                msgtype: 'textcard',
                agentid: this.agentId,
                textcard: {
                    title: title,
                    description: description,
                    url: url,
                    btntxt: options.buttonText || '详情'
                }
            })
        });

        return await response.json();
    }

    // 发送 Markdown 消息
    async sendMarkdown(markdown, options = {}) {
        const userId = options.to || options.userId;
        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/message/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                touser: userId,
                msgtype: 'markdown',
                agentid: this.agentId,
                markdown: {
                    content: markdown
                }
            })
        });

        return await response.json();
    }

    // 群机器人发送消息（webhook 模式）
    async sendViaWebhook(message, webhookUrl) {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                msgtype: 'text',
                text: {
                    content: message,
                    mentioned_list: ['@all']
                }
            })
        });

        return await response.json();
    }
}

module.exports = WeComChannel;
