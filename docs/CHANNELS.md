# 消息渠道配置

> 支持 QQ、飞书、钉钉、企业微信、Telegram、WhatsApp

---

## 配置示例

编辑 `~/.openclaw-deploy/config/config.json`:

```json
{
  "channels": {
    "qqbot": {
      "enabled": true,
      "token": "your-qq-bot-token",
      "apiUrl": "https://api.qbot.qq.com"
    },
    "feishu": {
      "enabled": false,
      "appId": "cli_a1b2c3d4e5f6",
      "appSecret": "xxxxxxxxxxxx"
    },
    "dingtalk": {
      "enabled": false,
      "webhookUrl": "https://oapi.dingtalk.com/robot/send?access_token=xxx",
      "secret": "SECxxxxxxxxxxxx",
      "appKey": "your-app-key",
      "appSecret": "your-app-secret",
      "agentId": 123456
    },
    "wecom": {
      "enabled": false,
      "corpId": "wwxxxxxxxxxxxx",
      "corpSecret": "xxxxxxxxxxxx",
      "agentId": 123456
    },
    "telegram": {
      "enabled": false,
      "token": "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
    },
    "whatsapp": {
      "enabled": false,
      "token": "EAAxxxxxxxxxxxx",
      "phoneNumberId": "123456789012345"
    }
  }
}
```

---

## 各渠道配置说明

### QQ 机器人

**获取 Token：**
1. 联系 QQ Bot 服务商
2. 创建机器人应用
3. 获取 Bot Token

**配置：**
```json
{
  "qqbot": {
    "enabled": true,
    "token": "your-bot-token"
  }
}
```

---

### 飞书

**获取 App ID 和 Secret：**
1. 访问 https://open.feishu.cn/
2. 创建企业应用
3. 获取 App ID 和 App Secret

**配置：**
```json
{
  "feishu": {
    "enabled": true,
    "appId": "cli_a1b2c3d4e5f6",
    "appSecret": "xxxxxxxxxxxx"
  }
}
```

**获取用户 Open ID：**
- 通过飞书 API 查询
- 或使用用户手机号

---

### 钉钉

#### 方式 1：Webhook 机器人（简单）

**创建步骤：**
1. 钉钉群 → 群设置 → 智能群助手
2. 添加机器人 → 自定义
3. 获取 Webhook URL
4. （可选）设置签名密钥

**配置：**
```json
{
  "dingtalk": {
    "enabled": true,
    "webhookUrl": "https://oapi.dingtalk.com/robot/send?access_token=xxx",
    "secret": "SECxxxxxxxxxxxx"
  }
}
```

#### 方式 2：企业应用（完整功能）

**创建步骤：**
1. 访问 https://dingtalk-dev.developer.aliyun.com/
2. 创建企业内部应用
3. 获取 AppKey、AppSecret、AgentId

**配置：**
```json
{
  "dingtalk": {
    "enabled": true,
    "appKey": "your-app-key",
    "appSecret": "your-app-secret",
    "agentId": 123456
  }
}
```

---

### 企业微信

**获取配置信息：**
1. 访问 https://work.weixin.qq.com/
2. 创建企业应用
3. 获取 Corp ID、Secret、AgentId

**配置：**
```json
{
  "wecom": {
    "enabled": true,
    "corpId": "wwxxxxxxxxxxxx",
    "corpSecret": "xxxxxxxxxxxx",
    "agentId": 123456
  }
}
```

**获取用户 ID：**
- 企业微信后台 → 通讯录
- 或通过 API 查询

---

### Telegram

**获取 Bot Token：**
1. Telegram 搜索 @BotFather
2. 发送 `/newbot` 创建机器人
3. 设置名称和用户名
4. 获取 Token（格式：`123456:ABC-DEF...`）

**配置：**
```json
{
  "telegram": {
    "enabled": true,
    "token": "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
  }
}
```

**获取 Chat ID：**
- 发送消息给机器人
- 访问 `https://api.telegram.org/bot<token>/getUpdates`
- 查看返回的 `chat.id`

---

### WhatsApp

**获取配置信息：**
1. 访问 https://developers.facebook.com/
2. 创建 WhatsApp Business 应用
3. 获取 Token 和 Phone Number ID

**配置：**
```json
{
  "whatsapp": {
    "enabled": true,
    "token": "EAAXxxxxxxxxxxxx",
    "phoneNumberId": "123456789012345"
  }
}
```

**注意：** WhatsApp 需要审核才能发送给非 24 小时会话用户

---

## 使用示例

### 代码中使用

```javascript
const { ChannelManager } = require('./src/channels/base');
const QQBotChannel = require('./src/channels/qqbot');
const DingTalkChannel = require('./src/channels/dingtalk');

// 创建管理器
const manager = new ChannelManager();

// 注册渠道
manager.registerChannel('qq', new QQBotChannel(config.qqbot));
manager.registerChannel('dingtalk', new DingTalkChannel(config.dingtalk));

// 发送消息
await manager.send('qq', 'Hello QQ!');
await manager.send('dingtalk', 'Hello DingTalk!');

// 广播消息
const results = await manager.broadcast('Hello All!');
console.log(results);
```

---

## 消息格式

### 纯文本
所有渠道都支持

### Markdown
支持渠道：钉钉、企业微信、Telegram

### 富文本/卡片
支持渠道：飞书、钉钉、企业微信

### 图片
支持渠道：QQ、Telegram、WhatsApp

---

## 最佳实践

### 多渠道路由
```javascript
// 根据用户偏好选择渠道
async function notifyUser(userId, message) {
  const user = await getUser(userId);
  
  if (user.preferredChannel === 'qq') {
    await manager.send('qq', message, { to: user.qqId });
  } else if (user.preferredChannel === 'dingtalk') {
    await manager.send('dingtalk', message, { to: user.dingtalkId });
  }
}
```

### 失败重试
```javascript
async function sendWithRetry(channel, message, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await manager.send(channel, message);
    } catch (error) {
      if (i === retries - 1) throw error;
      await sleep(1000 * (i + 1));
    }
  }
}
```

---

**🐾 全渠道消息，触达无处不在！**
