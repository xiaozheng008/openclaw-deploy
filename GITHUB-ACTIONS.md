# GitHub Actions 自动打包指南

## 🎯 目标

**自动在 GitHub 服务器上打包成 Windows exe 安装包**

---

## 📋 步骤

### 步骤 1：创建 GitHub 仓库

**在 https://github.com/ 创建新仓库**
```
1. 登录 GitHub（没有账号先注册）
2. 点击右上角 "+" → "New repository"
3. 仓库名：openclaw-deploy
4. 设为 Public 或 Private 都可以
5. 点击 "Create repository"
```

---

### 步骤 2：上传代码

**方法 A：用 Git 命令**
```bash
cd openclaw-deploy
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/openclaw-deploy.git
git push -u origin main
```

**方法 B：用 GitHub 网页**
```
1. 在 GitHub 仓库页面
2. 点击 "uploading an existing file"
3. 把 openclaw-deploy 文件夹拖进去
4. 点击 "Commit changes"
```

---

### 步骤 3：触发自动打包

**上传后自动触发：**
```
• 代码推送到 main 分支后
• GitHub Actions 自动开始打包
• 约 10-15 分钟完成
```

**手动触发：**
```
1. 进入 GitHub 仓库
2. 点击 "Actions" 标签
3. 选择 "Build Windows Installer"
4. 点击 "Run workflow"
5. 等待完成
```

---

### 步骤 4：下载 exe 安装包

**打包完成后：**

**方法 A：从 Actions 下载**
```
1. 进入 GitHub 仓库
2. 点击 "Actions"
3. 选择最近的成功运行记录
4. 在 "Artifacts" 部分
5. 点击 "OpenClaw-Setup" 下载
```

**方法 B：从 Release 下载（如果打了 tag）**
```
1. 进入 GitHub 仓库
2. 点击 "Releases"
3. 下载 OpenClaw-Setup.exe
```

---

## 📊 打包流程

**GitHub Actions 会自动执行：**
```
1. ✅ 使用 Windows 服务器（windows-latest）
2. ✅ 安装 Node.js v20
3. ✅ 安装 Inno Setup 6
4. ✅ 下载 Node.js 绿色版
5. ✅ 安装 npm 依赖
6. ✅ 编译安装包
7. ✅ 生成 OpenClaw-Setup.exe
8. ✅ 上传为 Artifact
```

**最终产物：**
```
OpenClaw-Setup.exe (约 150-200MB)
• 包含 Node.js 运行时
• 包含 OpenClaw 主程序
• 一键安装
• 双击即用
```

---

## ⚠️ 注意事项

### 1. GitHub 账号

**需要：**
```
• GitHub 账号（免费注册）
• 如果是 Private 仓库，需要验证邮箱
```

### 2. Actions 使用限制

**免费额度：**
```
• 每月 2000 分钟 Actions 时间
• 打包一次约 10-15 分钟
• 可以打包约 100 次/月
```

### 3. Artifact 保留时间

**配置：**
```
• 默认保留 30 天
• 过期后会自动删除
• 可以重新打包
```

---

## 🎯 快速开始

**最简单的方式：**

```
1. 注册 GitHub 账号
2. 创建仓库
3. 上传 openclaw-deploy 文件夹
4. 等待 Actions 完成
5. 下载 exe
```

**总时间：** 约 20-30 分钟

---

## 📞 获取帮助

**如果遇到问题：**
```
1. 检查 Actions 日志
2. 查看错误信息
3. 根据错误修复
4. 重新触发打包
```

---

## 🚀 开始

**现在可以：**
```
1. 去 https://github.com/ 注册账号
2. 创建仓库
3. 上传代码
4. 等待打包完成
```

**祝顺利！** 🐾
