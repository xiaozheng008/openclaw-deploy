# 配置详解

> 完整配置项说明，每个参数都有示例

---

## 配置文件位置

```bash
# Linux/macOS
~/.openclaw-deploy/config/config.json

# Windows
%USERPROFILE%\.openclaw-deploy\config\config.json
```

---

## 完整配置示例

```json
{
  "models": {
    "default": "dashscope-coding/qwen3.5-plus",
    "dashscope": {
      "apiKey": "sk-your-api-key-here",
      "models": ["qwen3.5-plus", "qwen-max", "qwen-turbo"]
    },
    "openai": {
      "apiKey": "sk-your-openai-key",
      "baseUrl": "https://api.openai.com/v1",
      "models": ["gpt-4", "gpt-3.5-turbo"]
    }
  },
  "channels": {
    "qqbot": {
      "enabled": true,
      "token": "your-qq-bot-token"
    },
    "telegram": {
      "enabled": false,
      "token": "your-telegram-bot-token"
    }
  },
  "security": {
    "allowlist": ["918D26EDCF3EC47E923BB62034BE51D7"],
    "execPolicy": "allowlist",
    "maxTokensPerRequest": 10000
  },
  "membership": {
    "enabled": false,
    "licenseKey": "",
    "apiEndpoint": "https://api.openclaw.ai/verify"
  },
  "tokenMetering": {
    "enabled": true,
    "prices": {
      "dashscope/qwen3.5-plus": 0.004,
      "dashscope/qwen-max": 0.02,
      "openai/gpt-4": 0.03
    }
  },
  "backup": {
    "enabled": true,
    "interval": "daily",
    "keepDays": 30,
    "remote": {
      "enabled": false,
      "type": "oss",
      "bucket": "your-bucket",
      "region": "oss-cn-hangzhou"
    }
  },
  "logging": {
    "level": "info",
    "file": "~/.openclaw-deploy/logs/openclaw.log",
    "maxSize": "10MB",
    "maxFiles": 10
  },
  "server": {
    "port": 3000,
    "host": "127.0.0.1",
    "cors": true
  }
}
```

---

## 配置项详解

### 1. 模型配置 (models)

#### default
**说明：** 默认使用的模型  
**类型：** 字符串  
**默认值：** `dashscope-coding/qwen3.5-plus`

```json
{
  "default": "dashscope-coding/qwen3.5-plus"
}
```

**可选值：**
- `dashscope-coding/qwen3.5-plus` - 通义千问代码版（推荐）
- `dashscope/qwen-max` - 通义千问旗舰版
- `dashscope/qwen-turbo` - 通义千问速效版
- `openai/gpt-4` - GPT-4
- `openai/gpt-3.5-turbo` - GPT-3.5

---

#### dashscope.apiKey
**说明：** 阿里云 DashScope API Key  
**类型：** 字符串  
**必需：** 是

**获取方式：**
1. 访问 https://dashscope.console.aliyun.com/
2. 登录/注册阿里云账号
3. API 密钥管理 → 创建密钥

```json
{
  "dashscope": {
    "apiKey": "sk-xxxxxxxxxxxxxxxxxxxx"
  }
}
```

---

#### dashscope.models
**说明：** 可用的 DashScope 模型列表  
**类型：** 数组

```json
{
  "dashscope": {
    "models": ["qwen3.5-plus", "qwen-max", "qwen-turbo"]
  }
}
```

---

#### openai.apiKey
**说明：** OpenAI API Key  
**类型：** 字符串  
**必需：** 否（不使用 OpenAI 可不填）

```json
{
  "openai": {
    "apiKey": "sk-proj-xxxxxxxxxxxx"
  }
}
```

---

#### openai.baseUrl
**说明：** OpenAI API 基础 URL（可自定义代理）  
**类型：** 字符串  
**默认值：** `https://api.openai.com/v1`

```json
{
  "openai": {
    "baseUrl": "https://api.openai.com/v1"
  }
}
```

---

### 2. 渠道配置 (channels)

#### qqbot.enabled
**说明：** 是否启用 QQ 机器人  
**类型：** 布尔值  
**默认值：** `false`

```json
{
  "qqbot": {
    "enabled": true
  }
}
```

---

#### qqbot.token
**说明：** QQ Bot Token  
**类型：** 字符串  
**必需：** 是（启用 QQ 时）

**获取方式：** 联系 QQ Bot 服务商获取

```json
{
  "qqbot": {
    "token": "your-bot-token-here"
  }
}
```

---

#### telegram.enabled
**说明：** 是否启用 Telegram 机器人  
**类型：** 布尔值  
**默认值：** `false`

---

#### telegram.token
**说明：** Telegram Bot Token  
**类型：** 字符串

**获取方式：**
1. 在 Telegram 搜索 @BotFather
2. 发送 `/newbot` 创建机器人
3. 获取 Token

```json
{
  "telegram": {
    "enabled": true,
    "token": "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
  }
}
```

---

### 3. 安全配置 (security)

#### allowlist
**说明：** 授权用户 ID 列表（白名单）  
**类型：** 数组  
**默认值：** `[]`

```json
{
  "security": {
    "allowlist": [
      "918D26EDCF3EC47E923BB62034BE51D7",
      "user-id-2",
      "user-id-3"
    ]
  }
}
```

**说明：** 只有白名单内的用户可以访问

---

#### execPolicy
**说明：** 代码执行策略  
**类型：** 字符串  
**可选值：**
- `allowlist` - 只允许白名单脚本
- `sandbox` - 沙箱模式
- `full` - 完全开放（不推荐）

**默认值：** `allowlist`

```json
{
  "security": {
    "execPolicy": "allowlist"
  }
}
```

---

#### maxTokensPerRequest
**说明：** 单次请求最大 Token 数  
**类型：** 整数  
**默认值：** `10000`

```json
{
  "security": {
    "maxTokensPerRequest": 10000
  }
}
```

---

### 4. 会员配置 (membership)

#### enabled
**说明：** 是否启用会员验证  
**类型：** 布尔值  
**默认值：** `false`

```json
{
  "membership": {
    "enabled": true
  }
}
```

---

#### licenseKey
**说明：** 会员 License Key  
**类型：** 字符串

```json
{
  "membership": {
    "licenseKey": "LIC-XXXX-XXXX-XXXX"
  }
}
```

---

#### apiEndpoint
**说明：** 会员验证 API 地址  
**类型：** 字符串  
**默认值：** `https://api.openclaw.ai/verify`

```json
{
  "membership": {
    "apiEndpoint": "https://your-domain.com/verify"
  }
}
```

---

### 5. Token 计量 (tokenMetering)

#### enabled
**说明：** 是否启用 Token 计量  
**类型：** 布尔值  
**默认值：** `true`

```json
{
  "tokenMetering": {
    "enabled": true
  }
}
```

---

#### prices
**说明：** 各模型价格（元/1000 tokens）  
**类型：** 对象

```json
{
  "tokenMetering": {
    "prices": {
      "dashscope/qwen3.5-plus": 0.004,
      "dashscope/qwen-max": 0.02,
      "openai/gpt-4": 0.03
    }
  }
}
```

---

### 6. 备份配置 (backup)

#### enabled
**说明：** 是否启用自动备份  
**类型：** 布尔值  
**默认值：** `true`

```json
{
  "backup": {
    "enabled": true
  }
}
```

---

#### interval
**说明：** 备份频率  
**类型：** 字符串  
**可选值：** `hourly`, `daily`, `weekly`  
**默认值：** `daily`

```json
{
  "backup": {
    "interval": "daily"
  }
}
```

---

#### keepDays
**说明：** 保留备份天数  
**类型：** 整数  
**默认值：** `30`

```json
{
  "backup": {
    "keepDays": 30
  }
}
```

---

#### remote.enabled
**说明：** 是否启用远程备份  
**类型：** 布尔值  
**默认值：** `false`

---

#### remote.type
**说明：** 远程存储类型  
**类型：** 字符串  
**可选值：** `oss`, `s3`, `cos`

---

#### remote.bucket
**说明：** 存储桶名称

---

#### remote.region
**说明：** 存储区域

---

### 7. 日志配置 (logging)

#### level
**说明：** 日志级别  
**类型：** 字符串  
**可选值：** `debug`, `info`, `warn`, `error`  
**默认值：** `info`

```json
{
  "logging": {
    "level": "info"
  }
}
```

---

#### file
**说明：** 日志文件路径  
**类型：** 字符串  
**默认值：** `~/.openclaw-deploy/logs/openclaw.log`

---

#### maxSize
**说明：** 单个日志文件最大大小  
**类型：** 字符串  
**默认值：** `10MB`

---

#### maxFiles
**说明：** 保留日志文件数量  
**类型：** 整数  
**默认值：** `10`

---

### 8. 服务器配置 (server)

#### port
**说明：** 服务端口  
**类型：** 整数  
**默认值：** `3000`

```json
{
  "server": {
    "port": 3000
  }
}
```

---

#### host
**说明：** 监听地址  
**类型：** 字符串  
**默认值：** `127.0.0.1`

**说明：** 
- `127.0.0.1` - 仅本地访问
- `0.0.0.0` - 允许所有网络访问

---

#### cors
**说明：** 是否启用跨域  
**类型：** 布尔值  
**默认值：** `true`

---

## 最佳实践

### 开发环境
```json
{
  "logging": { "level": "debug" },
  "security": { "execPolicy": "sandbox" },
  "server": { "host": "127.0.0.1" }
}
```

### 生产环境
```json
{
  "logging": { "level": "info" },
  "security": { "execPolicy": "allowlist" },
  "backup": { "enabled": true, "remote": { "enabled": true } }
}
```

### 公开服务
```json
{
  "server": { "host": "0.0.0.0", "port": 443 },
  "security": { "allowlist": [], "maxTokensPerRequest": 5000 },
  "membership": { "enabled": true }
}
```

---

## 常见问题

### Q: 修改配置后需要重启吗？
**A:** 是的，大部分配置需要重启服务才能生效。

### Q: API Key 泄露了怎么办？
**A:** 立即在对应平台控制台删除/重置 API Key，然后更新配置。

### Q: 如何备份配置？
**A:** 运行 `~/.openclaw-deploy/scripts/backup.sh` 会自动备份配置。

---

**🐾 配置愉快！**
