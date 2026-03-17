/**
 * Telegram 渠道
 * 基于 Telegram Bot API
 * 版本：v1.0.0
 */

const { BaseChannel } = require('./base');

class TelegramChannel extends BaseChannel {
    constructor(config) {
        super(config);
        this.name = 'telegram';
        this.token = config.token;
        this.apiUrl = `https://api.telegram.org/bot${this.token}`;
    }

    async send(message, options = {}) {
        if (!this.enabled) {
            throw new Error('Telegram 未启用');
        }

        const chatId = options.to || options.chatId;
        if (!chatId) {
            throw new Error('缺少 Chat ID');
        }

        const response = await fetch(`${this.apiUrl}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: options.parseMode || 'Markdown'
            })
        });

        const result = await response.json();

        if (!result.ok) {
            throw new Error(`发送失败：${result.description}`);
        }

        return {
            messageId: result.result.message_id,
            chatId: result.result.chat.id,
            status: 'sent'
        };
    }

    // 发送图片
    async sendImage(imagePath, options = {}) {
        const chatId = options.to || options.chatId;
        
        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('photo', await fetch(`file://${imagePath}`).then(r => r.blob()));
        formData.append('caption', options.caption || '');

        const response = await fetch(`${this.apiUrl}/sendPhoto`, {
            method: 'POST',
            body: formData
        });

        return await response.json();
    }

    // 发送文件
    async sendFile(filePath, options = {}) {
        const chatId = options.to || options.chatId;
        
        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('document', await fetch(`file://${filePath}`).then(r => r.blob()));
        formData.append('caption', options.caption || '');

        const response = await fetch(`${this.apiUrl}/sendDocument`, {
            method: 'POST',
            body: formData
        });

        return await response.json();
    }

    // 编辑消息
    async editMessageText(messageId, newText, chatId) {
        const response = await fetch(`${this.apiUrl}/editMessageText`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: chatId,
                message_id: messageId,
                text: newText,
                parse_mode: 'Markdown'
            })
        });

        return await response.json();
    }

    // 撤回消息
    async deleteMessage(messageId, chatId) {
        const response = await fetch(`${this.apiUrl}/deleteMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: chatId,
                message_id: messageId
            })
        });

        return await response.json();
    }

    // 获取机器人信息
    async getBotInfo() {
        const response = await fetch(`${this.apiUrl}/getMe`);
        const result = await response.json();
        
        if (result.ok) {
            return result.result;
        }
        
        return null;
    }
}

module.exports = TelegramChannel;
