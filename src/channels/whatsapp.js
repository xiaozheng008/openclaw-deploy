/**
 * WhatsApp 渠道
 * 基于 WhatsApp Business API
 * 版本：v1.0.0
 */

const { BaseChannel } = require('./base');

class WhatsAppChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'whatsapp';
        this.token = config.token;
        this.phoneNumberId = config.phoneNumberId;
        this.apiUrl = 'https://graph.facebook.com/v17.0';
    }

    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('WhatsApp 未启用');
        }

        const to = options.to || options.phoneNumber;
        if (!to) {
            throw new Error('缺少电话号码');
        }

        const response = await fetch(
            `${this.apiUrl}/${this.phoneNumberId}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: to,
                    type: 'text',
                    text: {
                        body: message
                    }
                })
            }
        );

        const result = await response.json();

        if (!result.messages) {
            throw new Error(`发送失败：${JSON.stringify(result)}`);
        }

        return {
            messageId: result.messages[0].id,
            status: 'sent'
        };
    }

    // 发送模板消息
    async sendTemplate(templateName, components, options = {}) {
        const to = options.to || options.phoneNumber;
        
        const response = await fetch(
            `${this.apiUrl}/${this.phoneNumberId}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: to,
                    type: 'template',
                    template: {
                        name: templateName,
                        language: {
                            code: options.language || 'zh_CN'
                        },
                        components: components
                    }
                })
            }
        );

        return await response.json();
    }

    // 发送图片
    async sendImage(imageUrl, caption, options = {}) {
        const to = options.to || options.phoneNumber;
        
        const response = await fetch(
            `${this.apiUrl}/${this.phoneNumberId}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: to,
                    type: 'image',
                    image: {
                        link: imageUrl,
                        caption: caption
                    }
                })
            }
        );

        return await response.json();
    }

    // 发送文件
    async sendFile(fileUrl, caption, options = {}) {
        const to = options.to || options.phoneNumber;
        
        const response = await fetch(
            `${this.apiUrl}/${this.phoneNumberId}/messages`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: to,
                    type: 'document',
                    document: {
                        link: fileUrl,
                        caption: caption
                    }
                })
            }
        );

        return await response.json();
    }

    // 获取消息状态
    async getMessageStatus(messageId) {
        const response = await fetch(
            `${this.apiUrl}/${this.phoneNumberId}/message_details?message_id=${messageId}`,
            {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            }
        );

        return await response.json();
    }
}

module.exports = WhatsAppChannel;
