# OpenClaw 安装器编译说明

## 📋 准备工作

### 1. 安装 Inno Setup

**下载地址：** https://jrsoftware.org/isdl.php#stable

**推荐版本：** Inno Setup 6.x

**安装步骤：**
1. 下载 `is.exe` 安装程序
2. 双击运行，按提示安装
3. 安装完成后，打开 `Inno Setup Compiler`

---

## 🔧 编译步骤

### 方法 1：使用图形界面（推荐）

1. **打开 Inno Setup Compiler**
   - 开始菜单 → Inno Setup → Inno Setup Compiler

2. **打开脚本文件**
   - File → Open
   - 选择 `OpenClaw-Installer-Simple.iss`

3. **检查文件**
   - 确保以下文件在同一目录：
     - `OpenClaw-Installer-Simple.iss`
     - `detect-and-install.ps1`
     - `OpenClaw-Deploy.zip`

4. **编译**
   - Build → Compile
   - 等待编译完成

5. **获取安装包**
   - 编译完成后，安装包在 `Output\OpenClaw-Installer.exe`
   - 大小约 5-10MB

---

### 方法 2：使用命令行

```cmd
# 打开命令提示符，进入脚本目录
cd openclaw-deploy\installer

# 编译
"C:\Program Files (x86)\Inno Setup 6\ISCC.exe" OpenClaw-Installer-Simple.iss

# 安装包位置
Output\OpenClaw-Installer.exe
```

---

## 📦 文件说明

| 文件 | 说明 | 必需 |
|------|------|------|
| `OpenClaw-Installer-Simple.iss` | Inno Setup 脚本 | ✅ |
| `detect-and-install.ps1` | PowerShell 安装脚本 | ✅ |
| `OpenClaw-Deploy.zip` | 主程序包（53KB） | ✅ |
| `OpenClaw-Installer.exe` | 编译后的安装包 | ❌（编译生成） |

---

## 🎯 安装包功能

### 用户体验流程

```
1. 用户双击 OpenClaw-Installer.exe
   ↓
2. 自动检测 Node.js
   ↓
3. 未安装 → 弹窗询问是否自动安装
   • 是 → 打开下载页面
   • 否 → 退出安装
   ↓
4. 已安装 → 继续安装
   ↓
5. 选择安装目录
   ↓
6. 自动解压并安装 OpenClaw
   ↓
7. 创建桌面快捷方式
   ↓
8. 询问是否立即启动
```

---

## 🧪 测试场景

### 场景 1：无 Node.js 环境

1. 在未安装 Node.js 的电脑上运行安装包
2. 应该弹窗询问是否安装 Node.js
3. 点击"是"应该打开下载页面
4. 点击"否"应该退出安装

### 场景 2：已安装 Node.js

1. 在已安装 Node.js v18+ 的电脑上运行安装包
2. 应该直接继续安装
3. 选择安装目录
4. 自动解压并安装 OpenClaw
5. 创建桌面快捷方式
6. 询问是否启动

---

## 📊 安装包大小

| 组件 | 大小 |
|------|------|
| Inno Setup 运行时 | ~2MB |
| PowerShell 脚本 | ~10KB |
| OpenClaw-Deploy.zip | ~53KB |
| **总计** | **~2-3MB** |

**注意：** Node.js 在线下载，不打包进安装包

---

## ⚠️ 常见问题

### Q1: 编译时报错 "Source file not found"

**解决：** 确保所有文件在同一目录

### Q2: 安装时 PowerShell 脚本报错

**解决：** 以管理员身份运行安装包

### Q3: Node.js 检测失败

**解决：** 确保 Node.js 已添加到系统 PATH

---

## 🚀 快速开始

**最简单的方法：**

1. 在 Windows 电脑上安装 Inno Setup 6
2. 把这 3 个文件复制到同一目录：
   - `OpenClaw-Installer-Simple.iss`
   - `detect-and-install.ps1`
   - `OpenClaw-Deploy.zip`
3. 右键 `OpenClaw-Installer-Simple.iss` → Compile
4. 完成！安装包在 `Output\` 目录

---

## 📞 技术支持

- 官网：http://openclaw.ai
- 文档：http://docs.openclaw.ai
- 邮箱：support@openclaw.ai
