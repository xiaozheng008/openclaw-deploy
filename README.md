# OpenClaw 一键部署助手

> 让 AI 触手可及 - 3 分钟完成 OpenClaw 部署

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/openclaw/openclaw)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 🚀 快速开始

### 一键安装

**Linux/macOS:**
```bash
curl -sSL https://install.openclaw.ai/install.sh | bash
```

**Windows (PowerShell):**
```powershell
iwr https://install.openclaw.ai/install.ps1 -useb | iex
```

### 配置

编辑配置文件：
```bash
# Linux/macOS
nano ~/.openclaw-deploy/config/config.json

# Windows
notepad %USERPROFILE%\.openclaw-deploy\config\config.json
```

填写你的 API Key：
```json
{
  "models": {
    "dashscope": {
      "apiKey": "sk-your-api-key-here"
    }
  }
}
```

### 启动

```bash
# Linux/macOS
~/.openclaw-deploy/scripts/start.sh

# Windows
& ~/.openclaw-deploy/scripts/start.ps1
```

---

## 📋 功能特性

- ✅ **一键安装** - 自动检测环境，缺失自动补全
- ✅ **跨平台** - Windows/macOS/Linux 全支持
- ✅ **会员系统** - License 验证 + 设备绑定
- ✅ **技能市场** - 海量技能免费下载
- ✅ **自动备份** - 定时备份，数据安全
- ✅ **远程诊断** - 一键收集日志，快速定位问题

---

## 💎 会员权益

| 等级 | 价格 | 技能下载 | Token 优惠 | 技术支持 |
|------|------|---------|-----------|---------|
| **免费版** | ¥0 | 基础技能 | 无 | 社区 |
| **月会员** | ¥29/月 | 全部 | 95 折 | 工单 |
| **年会员** | ¥299/年 | 全部 | 9 折 | 优先工单 |
| **企业版** | 面议 | 全部 + 定制 | 8 折 | 专属客服 |

---

## 🛠️ 管理命令

```bash
# 查看状态
~/.openclaw-deploy/scripts/status.sh

# 启动服务
~/.openclaw-deploy/scripts/start.sh

# 停止服务
~/.openclaw-deploy/scripts/stop.sh

# 环境诊断
~/.openclaw-deploy/scripts/diagnose.sh

# 备份数据
~/.openclaw-deploy/scripts/backup.sh

# 恢复数据
~/.openclaw-deploy/scripts/restore.sh
```

---

## 📚 文档

- [安装指南](docs/INSTALL.md)
- [配置详解](docs/CONFIG.md)
- [故障排查](docs/TROUBLESHOOTING.md)
- [技能开发](docs/SKILL_DEV.md)
- [API 文档](docs/API.md)

---

## 🔧 系统要求

| 系统 | 版本 | Node.js |
|------|------|---------|
| Windows | 10/11 | 18+ |
| macOS | 12+ | 18+ |
| Linux | Ubuntu 20.04+/CentOS 7+ | 18+ |

---

## 🆘 获取帮助

### 常见问题

查看 [FAQ](docs/FAQ.md) 解决 80% 的问题

### 技术支持

- 📧 工单系统：https://support.openclaw.ai
- 💬 社区论坛：https://community.openclaw.ai
- 📖 文档中心：https://docs.openclaw.ai

### 诊断工具

遇到问题？运行诊断脚本：
```bash
~/.openclaw-deploy/scripts/diagnose.sh
```
将生成的报告发送给技术支持。

---

## 📦 项目结构

```
openclaw-deploy/
├── scripts/              # 管理脚本
│   ├── install.sh       # Linux/macOS 安装脚本
│   ├── install.ps1      # Windows 安装脚本
│   ├── start.sh         # 启动脚本
│   ├── stop.sh          # 停止脚本
│   ├── status.sh        # 状态检查
│   ├── diagnose.sh      # 环境诊断
│   ├── backup.sh        # 数据备份
│   └── restore.sh       # 数据恢复
├── src/                  # 核心模块
│   ├── membership.js    # 会员验证
│   ├── skill-market.js  # 技能市场
│   └── token-metering.js # Token 计量
├── config/               # 配置文件
│   └── config.json      # 主配置
├── docs/                 # 文档
│   ├── INSTALL.md
│   ├── CONFIG.md
│   └── TROUBLESHOOTING.md
└── dist/                 # 分发文件
    └── releases/        # 历史版本
```

---

## 🤝 贡献

欢迎贡献代码、文档或技能！

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 🎯 路线图

### V1.0 (当前版本)
- ✅ 一键安装脚本
- ✅ 会员验证系统
- ✅ 基础文档

### V1.1 (开发中)
- 🔲 技能市场
- 🔲 Token 计量
- 🔲 官网

### V2.0 (计划中)
- 🔲 桌面应用
- 🔲 图形化界面
- 🔲 工单系统

---

## 📞 联系方式

- 项目官网：https://openclaw.ai
- 技术支持：support@openclaw.ai
- 商务合作：business@openclaw.ai

---

**🐾 OpenClaw - 让 AI 触手可及！**
