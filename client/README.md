# OpenClaw 桌面客户端打包指南

## 🎯 目标

**制作真正的桌面客户端：**
```
✅ 独立的窗口（不是浏览器）
✅ 系统托盘图标
✅ 开机自启选项
✅ 双击桌面图标启动
✅ 自动启动后端服务
```

---

## 📦 文件结构

```
client/
├── package.json          ← 项目配置
├── main.js               ← Electron 主进程
├── preload.js            ← 预加载脚本
├── index.html            ← 客户端界面
└── icon.png              ← 应用图标（需要添加）
```

---

## 🔧 打包步骤

### 步骤 1：在 Windows 电脑上准备

**复制 client 文件夹到 Windows：**
```
从服务器下载整个 client/ 文件夹
或从 OpenClaw-Lite.zip 解压后获取
```

---

### 步骤 2：安装依赖

```cmd
cd client
npm install
```

**等待安装完成（约 2-5 分钟）**

---

### 步骤 3：添加应用图标

**准备图标文件：**
```
• icon.png (256x256px) - 主图标
• icon.ico (Windows)
• icon.icns (macOS)
```

**放到 client/ 目录下**

---

### 步骤 4：打包客户端

**Windows:**
```cmd
npm run build:win
```

**macOS:**
```cmd
npm run build:mac
```

**Linux:**
```cmd
npm run build:linux
```

**打包完成后在 `dist/` 目录：**
```
dist/
├── OpenClaw AI 私人助理 Setup 1.0.0.exe    ← Windows 安装包
├── OpenClaw-1.0.0.dmg                       ← macOS 安装包
└── OpenClaw-1.0.0.AppImage                  ← Linux 安装包
```

---

## 🎯 用户体验

**安装后：**
```
1. 桌面有快捷方式
2. 双击启动
3. 自动打开客户端窗口
4. 系统托盘有图标
5. 右键托盘可以：
   • 打开窗口
   • 重启服务
   • 退出程序
```

---

## 📊 客户端功能

### 界面组成：

**标题栏：**
```
• 应用名称
• 最小化/最大化/关闭按钮
```

**侧边栏：**
```
• 管理后台
• 智能对话
• 监控面板
• 设置
```

**主内容区：**
```
• 嵌入管理后台（iframe）
• 自动加载 http://localhost:8082/admin
```

**状态栏：**
```
• 服务状态指示器
• 刷新按钮
• 重启服务按钮
```

---

## ⚠️ 注意事项

### 1. 后端服务

**客户端会自动启动后端服务：**
```
• 启动时自动运行 src/admin-api.js
• 退出时自动停止后端
• 服务运行在 http://localhost:8082
```

### 2. 端口占用

**如果 8082 端口被占用：**
```
• 修改 config/config.json 中的端口
• 或先关闭占用端口的程序
```

### 3. 防火墙

**首次运行时 Windows 防火墙可能会提示：**
```
• 允许 Node.js 访问网络
• 点击"允许访问"
```

---

## 🧪 测试

### 开发模式运行：

```cmd
cd client
npm start
```

**应该看到：**
```
• 客户端窗口打开
• 自动加载管理后台
• 状态栏显示"服务运行中"
• 系统托盘有图标
```

### 打包后测试：

```
1. 运行 dist/ 中的安装包
2. 安装完成
3. 桌面有快捷方式
4. 双击启动
5. 功能正常
```

---

## 📋 完整打包流程

**最终用户拿到的：**

```
OpenClaw-Setup.exe (约 200MB)
├── Electron 运行时
├── Node.js 运行时
├── OpenClaw 客户端
└── OpenClaw 后端服务
```

**用户操作：**
```
1. 双击 OpenClaw-Setup.exe
2. 点"下一步" → "安装" → "完成"
3. 桌面有快捷方式
4. 双击启动
5. 客户端窗口打开
6. 自动启动后端服务
7. 显示管理后台
```

**完全零配置！**

---

## 🚀 下一步

### 当前进度：
```
✅ 客户端代码已创建
✅ 打包配置已就绪
⏳ 需要在 Windows 上打包测试
```

### 需要做的：
```
1. 在 Windows 电脑上运行 npm install
2. 添加应用图标
3. 运行 npm run build:win
4. 测试安装包
5. 分发给用户
```

---

## 📞 技术支持

- 官网：http://openclaw.ai
- 文档：http://docs.openclaw.ai
- 邮箱：support@openclaw.ai
