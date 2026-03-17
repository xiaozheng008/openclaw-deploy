# 安装指南

> 详细的分平台安装教程

---

## 方式一：一键安装（推荐）

### Linux/macOS

```bash
curl -sSL https://install.openclaw.ai/install.sh | bash
```

### Windows

以**管理员身份**打开 PowerShell，执行：

```powershell
iwr https://install.openclaw.ai/install.ps1 -useb | iex
```

---

## 方式二：手动安装

### 步骤 1：安装 Node.js

**下载：** https://nodejs.org/

**验证安装：**
```bash
node --version  # 应显示 v18 或更高
npm --version   # 应显示 9 或更高
```

### 步骤 2：下载 OpenClaw

```bash
# 使用 git
git clone https://gitee.com/openclaw/openclaw.git ~/.openclaw-deploy/openclaw

# 或手动下载 ZIP 解压
```

### 步骤 3：安装依赖

```bash
cd ~/.openclaw-deploy/openclaw
npm install --production
```

### 步骤 4：配置

```bash
# 创建配置目录
mkdir -p ~/.openclaw-deploy/config

# 复制配置模板
cp ~/.openclaw-deploy/openclaw/config.template.json ~/.openclaw-deploy/config/config.json

# 编辑配置
nano ~/.openclaw-deploy/config/config.json
```

填写 API Key：
```json
{
  "models": {
    "dashscope": {
      "apiKey": "sk-your-api-key-here"
    }
  }
}
```

### 步骤 5：启动

```bash
cd ~/.openclaw-deploy/openclaw
node gateway.js
```

---

## 方式三：Docker 部署

```bash
docker run -d --name openclaw \
  -p 3000:3000 \
  -v ~/.openclaw-deploy/config:/app/config \
  openclaw/openclaw:latest
```

---

## 验证安装

### 检查服务状态

```bash
# Linux/macOS
~/.openclaw-deploy/scripts/status.sh

# Windows
& ~/.openclaw-deploy/scripts/status.ps1
```

### 测试连接

访问：http://localhost:3000

---

## 常见问题

### Q1: 安装脚本报错 "Permission denied"

**解决：**
```bash
chmod +x install.sh
./install.sh
```

### Q2: Node.js 版本过低

**解决：** 升级到 v18+
```bash
# 使用 nvm (推荐)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20
```

### Q3: npm install 失败

**解决：** 使用淘宝镜像
```bash
npm config set registry https://registry.npmmirror.com
npm install
```

### Q4: Windows 无法运行 PowerShell 脚本

**解决：** 修改执行策略
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Q5: 服务启动失败

**解决：** 检查日志
```bash
# 查看日志
tail -f ~/.openclaw-deploy/logs/openclaw.log

# 检查端口占用
lsof -i :3000  # Linux/macOS
netstat -ano | findstr :3000  # Windows
```

---

## 下一步

安装完成后，查看：
- [配置详解](CONFIG.md) - 完整配置说明
- [使用指南](USAGE.md) - 基本使用方法
- [故障排查](TROUBLESHOOTING.md) - 常见问题解决

---

**🐾 安装愉快！**
