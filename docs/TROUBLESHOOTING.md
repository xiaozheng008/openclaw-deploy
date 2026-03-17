# 故障排查手册

> 常见问题解决方案，90% 的问题这里都能找到答案

---

## 🔍 诊断工具

遇到问题先运行诊断脚本：

```bash
# Linux/macOS
~/.openclaw-deploy/scripts/diagnose.sh

# Windows
& ~/.openclaw-deploy/scripts/diagnose.ps1
```

将生成的 JSON 报告发送给技术支持。

---

## 安装问题

### Q1: 安装脚本报错 "Permission denied"

**症状：**
```
bash: ./install.sh: Permission denied
```

**解决：**
```bash
chmod +x install.sh
./install.sh
```

---

### Q2: Node.js 版本过低

**症状：**
```
Node.js 版本过低 (v16.0.0)，建议升级到 18+
```

**解决：**

**方法 1：使用 nvm（推荐）**
```bash
# 安装 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 重启终端后
nvm install 20
nvm use 20
nvm alias default 20
```

**方法 2：手动下载**
```
访问 https://nodejs.org/ 下载 v20 LTS 版本
```

---

### Q3: npm install 失败/超时

**症状：**
```
npm ERR! network timeout at: https://registry.npmjs.org/
```

**解决：** 使用淘宝镜像
```bash
npm config set registry https://registry.npmmirror.com
npm install
```

---

### Q4: Windows PowerShell 无法运行脚本

**症状：**
```
无法加载文件，因为在此系统上禁止运行脚本
```

**解决：**
```powershell
# 以管理员身份打开 PowerShell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

### Q5: git 命令不存在

**症状：**
```
git: command not found
```

**解决：**

**Linux:**
```bash
sudo apt update && sudo apt install git -y  # Ubuntu/Debian
sudo yum install git -y  # CentOS
```

**macOS:**
```bash
xcode-select --install
```

**Windows:**
```
下载：https://git-scm.com/download/win
```

---

## 启动问题

### Q6: 服务启动失败

**症状：**
```
node:internal/modules/cjs/loader:1143
  throw err;
  ^
Error: Cannot find module 'xxx'
```

**解决：**
```bash
cd ~/.openclaw-deploy/openclaw
npm install --production
```

---

### Q7: 端口被占用

**症状：**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**解决：**

**查找占用进程：**
```bash
# Linux/macOS
lsof -i :3000

# Windows
netstat -ano | findstr :3000
```

**杀死进程：**
```bash
# Linux/macOS
kill -9 <PID>

# Windows
taskkill /F /PID <PID>
```

**或修改端口：**
```json
// config/config.json
{
  "port": 3001  // 改为其他端口
}
```

---

### Q8: API Key 未配置

**症状：**
```
Error: DashScope API Key is required
```

**解决：**
```bash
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

**获取 API Key：**
1. 访问 https://dashscope.console.aliyun.com/
2. 登录/注册
3. API 密钥管理 → 创建密钥

---

## 运行问题

### Q9: 大模型调用失败

**症状：**
```
401 Unauthorized: Invalid API Key
```

**解决：**
1. 检查 API Key 是否正确（无空格）
2. 检查 API Key 是否过期
3. 检查账户余额

**验证 API Key：**
```bash
curl https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation \
  -H "Authorization: Bearer sk-your-key" \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen-turbo","input":{"messages":[]}}'
```

---

### Q10: 内存不足

**症状：**
```
<--- Last few GCs --->
FATAL ERROR: Ineffective mark-compacts near heap limit
```

**解决：**

**临时方案：**
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
node gateway.js
```

**长期方案：** 增加服务器内存或启用 swap

---

### Q11: 日志文件过大

**症状：**
```
df -h 显示磁盘空间不足
```

**解决：**

**清理日志：**
```bash
# 删除旧日志
rm ~/.openclaw-deploy/logs/*.log.*

# 保留最近 7 天日志
find ~/.openclaw-deploy/logs -name "*.log.*" -mtime +7 -delete
```

**配置日志轮转：**
```bash
# 编辑 logrotate 配置
sudo nano /etc/logrotate.d/openclaw
```

---

## 网络问题

### Q12: 无法连接 API 服务

**症状：**
```
Error: connect ETIMEDOUT
```

**解决：**

**测试连通性：**
```bash
curl -I https://dashscope.aliyuncs.com
```

**检查防火墙：**
```bash
# 开放出站端口
sudo ufw allow out 443/tcp  # HTTPS
```

**使用代理（如果需要）：**
```bash
export https_proxy=http://proxy-server:port
export http_proxy=http://proxy-server:port
```

---

### Q13: WebSocket 连接失败

**症状：**
```
WebSocket connection failed
```

**解决：**

**检查防火墙：**
```bash
# 开放 WebSocket 端口
sudo ufw allow 3000/tcp
```

**检查反向代理配置（如使用 nginx）：**
```nginx
location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

---

## 数据问题

### Q14: 配置文件丢失

**解决：**
```bash
# 从备份恢复
~/.openclaw-deploy/scripts/restore.sh

# 或重新生成
cp ~/.openclaw-deploy/openclaw/config.template.json \
   ~/.openclaw-deploy/config/config.json
```

---

### Q15: 记忆文件损坏

**症状：**
```
Error parsing memory file: Unexpected token
```

**解决：**
```bash
# 备份损坏文件
mv ~/.openclaw/workspace/MEMORY.md \
   ~/.openclaw/workspace/MEMORY.md.corrupt

# 创建新文件
echo "# MEMORY.md - Long-Term Memory" > \
     ~/.openclaw/workspace/MEMORY.md
```

---

## 性能问题

### Q16: 响应速度慢

**可能原因：**
1. 网络延迟
2. 服务器负载高
3. 模型响应慢

**解决：**

**检查网络延迟：**
```bash
ping dashscope.aliyuncs.com
```

**检查服务器负载：**
```bash
top  # Linux/macOS
```

**优化建议：**
- 使用更快的模型（qwen-turbo）
- 增加服务器资源
- 启用缓存

---

## 安全问题

### Q17: 怀疑被入侵

**症状：**
- 配置被修改
- 未知进程
- 异常网络流量

**应急处理：**

1. **立即停止服务：**
```bash
~/.openclaw-deploy/scripts/stop.sh
```

2. **备份现场：**
```bash
cp -r ~/.openclaw-deploy ~/.openclaw-deploy.backup.$(date +%Y%m%d)
```

3. **检查日志：**
```bash
tail -100 ~/.openclaw-deploy/logs/openclaw.log
```

4. **修改所有密码/API Key**

5. **重新安装：**
```bash
rm -rf ~/.openclaw-deploy
curl -sSL https://install.openclaw.ai/install.sh | bash
```

---

## 获取帮助

### 仍然无法解决？

1. **运行诊断：**
```bash
~/.openclaw-deploy/scripts/diagnose.sh
```

2. **收集日志：**
```bash
tail -500 ~/.openclaw-deploy/logs/openclaw.log > ~/openclaw-issue.log
```

3. **联系技术支持：**
- 📧 工单：https://support.openclaw.ai
- 💬 社区：https://community.openclaw.ai
- 📖 文档：https://docs.openclaw.ai

**提供以下信息：**
- 诊断报告 JSON
- 日志文件
- 问题描述（何时发生、如何复现）
- 系统信息（OS、Node.js 版本）

---

**🐾 祝问题早日解决！**
