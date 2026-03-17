/**
 * 钉钉渠道
 * 基于钉钉开放平台 API
 * 版本：v1.0.0
 */

const crypto = require('crypto');
const { BaseChannel } = require('./base');

class DingTalkChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'dingtalk';
        this.appKey = config.appKey;
        this.appSecret = config.appSecret;
        this.webhookUrl = config.webhookUrl; // 机器人 webhook（简单模式）
        this.apiUrl = 'https://oapi.dingtalk.com';
        this.accessToken = null;
        this.tokenExpireAt = 0;
    }

    // 获取访问令牌（企业模式）
    async getAccessToken() {
        if (this.accessToken && Date.now() < this.tokenExpireAt) {
            return this.accessToken;
        }

        const response = await fetch(
            `${this.apiUrl}/gettoken?appkey=${this.appKey}&appsecret=${this.appSecret}`
        );

        const result = await response.json();
        
        if (result.errcode !== 0) {
            throw new Error(`获取 Token 失败：${result.errmsg}`);
        }

        this.accessToken = result.access_token;
        this.tokenExpireAt = Date.now() + (result.expires_in - 100) * 1000;

        return this.accessToken;
    }

    // 发送消息（webhook 简单模式）
    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('钉钉未启用');
        }

        // 如果有 webhook，使用 webhook 发送（简单）
        if (this.webhookUrl) {
            return await this.sendViaWebhook(message, options);
        }

        // 否则使用企业 API
        return await this.sendViaAPI(message, options);
    }

    // 通过 Webhook 发送
    async sendViaWebhook(message, options = {}) {
        const atUserIds = options.atUsers || [];
        
        const payload = {
            msgtype: 'text',
            text: {
                content: message
            },
            at: {
                atUserIds: atUserIds,
                isAtAll: options.atAll || false
            }
        };

        // 添加签名（如果配置了）
        if (this.config.secret) {
            const timestamp = Date.now();
            const stringToSign = `${timestamp}\n${this.config.secret}`;
            const sign = crypto
                .createHmac('sha256', this.config.secret)
                .update(stringToSign)
                .digest('base64');
            
            payload.sign = sign;
            payload.timestamp = timestamp;
        }

        const response = await fetch(this.webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.errcode !== 0) {
            throw new Error(`发送失败：${result.errmsg}`);
        }

        return { status: 'sent' };
    }

    // 通过企业 API 发送
    async sendViaAPI(message, options = {}) {
        const userId = options.to || options.userId;
        if (!userId) {
            throw new Error('缺少用户 ID');
        }

        const token = await this.getAccessToken();

        const response = await fetch(`${this.apiUrl}/topapi/message/corpconversation/asyncsend_v2`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                agent_id: this.config.agentId,
                userid_list: userId,
                msgtype: 'text',
                text: {
                    content: message
                }
            })
        });

        const result = await response.json();

        if (result.errcode !== 0) {
            throw new Error(`发送失败：${result.errmsg}`);
        }

        return {
            taskId: result.task_id,
            status: 'sent'
        };
    }

    // 发送 Markdown 消息
    async sendMarkdown(markdown, options = {}) {
        if (!this.webhookUrl) {
            throw new Error('Webhook 模式才支持 Markdown');
        }

        const payload = {
            msgtype: 'markdown',
            markdown: {
                title: options.title || '消息',
                text: markdown
            }
        };

        const response = await fetch(this.webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        return await response.json();
    }

    // 发送链接消息
    async sendLink(title, text, picUrl, messageUrl, options = {}) {
        if (!this.webhookUrl) {
            throw new Error('Webhook 模式才支持链接消息');
        }

        const payload = {
            msgtype: 'link',
            link: {
                title: title,
                text: text,
                picUrl: picUrl,
                messageUrl: messageUrl
            }
        };

        const response = await fetch(this.webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        return await response.json();
    }
}

module.exports = DingTalkChannel;
