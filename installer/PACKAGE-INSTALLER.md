# OpenClaw 安装包制作指南

## 🎯 目标

**制作一个像"160 AI"一样专业的安装包：**
```
1. 用户下载 OpenClaw-Setup.exe (约 150MB)
2. 双击运行
3. 点"下一步" → "安装" → "完成"
4. 桌面自动创建快捷方式
5. 双击桌面图标启动
6. 自动打开浏览器访问管理后台
```

---

## 📦 准备工作

### 1. 安装 Inno Setup 6

**下载地址：** https://jrsoftware.org/isdl.php#stable

**安装步骤：**
```
1. 下载 is.exe 安装程序
2. 双击运行
3. 按提示安装（默认路径）
4. 安装完成后，打开 Inno Setup Compiler
```

**验证安装：**
```
检查这个文件是否存在：
C:\Program Files (x86)\Inno Setup 6\ISCC.exe
```

---

### 2. 准备 Node.js 绿色版

**下载：** https://registry.npmmirror.com/-/binary/node/v20.10.0/node-v20.10.0-win-x64.zip

**操作：**
```
1. 下载 node-v20.10.0-win-x64.zip
2. 解压到任意目录
3. 把解压后的文件夹重命名为 node
4. 复制到 openclaw-deploy/installer/ 目录下
```

**最终目录结构：**
```
installer/
├── node/                    ← Node.js 绿色版
│   ├── node.exe
│   ├── npm.cmd
│   ├── npx.cmd
│   └── node_modules/        ← Node.js 自带模块
├── OpenClaw-Installer-Full.iss
├── build-installer.bat
└── ...
```

---

### 3. 安装 npm 依赖

**打开命令提示符：**
```cmd
cd openclaw-deploy\installer

# 使用 Node.js 绿色版安装依赖
node\node.exe node\npm.cmd install --registry=https://registry.npmmirror.com
```

**等待安装完成（约 2-5 分钟）：**
```
看到这些提示表示成功：
added XX packages in Xs
```

**验证：**
```
确保生成了 node_modules 文件夹
```

---

## 🔧 打包步骤

### 方法 1：双击打包（推荐）

**步骤：**
```
1. 打开 installer 文件夹
2. 找到 build-installer.bat
3. 双击运行
4. 等待编译完成（约 1-2 分钟）
5. 安装包在 Output\OpenClaw-Setup.exe
```

**运行过程：**
```
========================================
  OpenClaw 安装包打包工具 v1.0.0
========================================

✅ Inno Setup 已检测
✅ Node.js 绿色版已检测
✅ npm 依赖已检测

========================================
  开始编译安装包
========================================

Compiling [OpenClaw-Installer-Full.iss]...
Creating Output\OpenClaw-Setup.exe...
Successfully compiled.

========================================
  ✅ 打包完成！
========================================

安装包位置：Output\OpenClaw-Setup.exe

 2026-03-17  16:30    156,789,123 OpenClaw-Setup.exe
```

---

### 方法 2：手动编译

**步骤：**
```
1. 打开 Inno Setup Compiler
2. File → Open
3. 选择 OpenClaw-Installer-Full.iss
4. Build → Compile
5. 等待编译完成
6. 安装包在 Output\OpenClaw-Setup.exe
```

---

## 📊 安装包信息

| 属性 | 值 |
|------|-----|
| **文件名** | OpenClaw-Setup.exe |
| **大小** | 约 150-200MB |
| **支持系统** | Windows 10/11 (64 位) |
| **安装位置** | C:\Program Files\OpenClaw |
| **桌面快捷方式** | 自动创建 |
| **卸载程序** | 自动创建 |

---

## 🧪 测试安装包

### 测试环境准备

**找一台干净的 Windows 电脑：**
```
• 没有安装 Node.js
• 没有安装 OpenClaw
• 最好是虚拟机或新电脑
```

### 测试步骤

**1. 复制安装包到测试电脑**
```
复制 Output\OpenClaw-Setup.exe
```

**2. 双击运行安装包**
```
应该看到：
• 欢迎界面
• 许可协议
• 选择安装目录
• 选择附加任务
• 准备安装
• 安装进度
• 完成安装
```

**3. 验证安装结果**
```
检查项：
□ C:\Program Files\OpenClaw 目录存在
□ 桌面有 OpenClaw 快捷方式
□ 开始菜单有 OpenClaw 文件夹
□ 控制面板有卸载程序
```

**4. 启动测试**
```
双击桌面快捷方式
应该：
• 启动服务
• 自动打开浏览器
• 访问 http://localhost:8082/admin
• 管理后台正常显示
```

**5. 功能测试**
```
□ 管理后台能正常访问
□ 可以配置 API Key
□ 服务可以正常停止
□ 卸载程序正常工作
```

---

## ⚠️ 常见问题

### Q1: 编译时报错 "Source file not found"

**原因：** 文件路径不对

**解决：**
```
1. 检查 node/node.exe 是否存在
2. 检查 launcher.js 等文件是否存在
3. 确保所有文件在正确位置
```

---

### Q2: 安装包太大（>300MB）

**原因：** 包含了不必要的文件

**解决：**
```
1. 检查 node_modules 是否太大
2. 只保留必需的依赖
3. 清理缓存文件
```

---

### Q3: 安装包太小（<50MB）

**原因：** Node.js 没打包进去

**解决：**
```
1. 检查 node/ 目录是否存在
2. 检查 .iss 文件中的 Source 路径
3. 重新编译
```

---

### Q4: 安装后无法启动

**原因：** 可能是端口占用或配置问题

**解决：**
```
1. 检查 8082 端口是否被占用
2. 检查 config/config.json 是否存在
3. 查看日志文件排查问题
```

---

## 📋 完整目录结构

**打包前的目录：**
```
installer/
├── node/                          ← Node.js 绿色版（必需）
│   ├── node.exe
│   ├── npm.cmd
│   └── node_modules/
├── node_modules/                  ← npm 依赖（必需）
│   ├── express/
│   └── ...
├── src/                           ← 源代码
├── admin/                         ← 管理后台
├── config/                        ← 配置文件
├── scripts/                       ← 脚本
├── skills/                        ← 技能
├── launcher.js                    ← 启动器
├── Start-OpenClaw.bat             ← 启动脚本
├── OpenClaw-Installer-Full.iss    ← Inno Setup 脚本
├── build-installer.bat            ← 打包脚本
└── PACKAGE-INSTALLER.md           ← 说明文档
```

**打包后的输出：**
```
installer/Output/
└── OpenClaw-Setup.exe             ← 最终安装包（150-200MB）
```

---

## 🎯 用户体验

**最终用户看到的：**
```
1. 下载 OpenClaw-Setup.exe (150MB)
   ↓
2. 双击运行
   ↓
3. 点"下一步"
   ↓
4. 点"安装"
   ↓
5. 点"完成"
   ↓
6. 桌面出现快捷方式
   ↓
7. 双击快捷方式启动
   ↓
8. 浏览器自动打开
   ↓
9. 管理后台显示
```

**用户完全不需要：**
```
❌ 安装 Node.js
❌ 运行任何命令
❌ 配置任何东西（除了 API Key）
❌ 解压文件
❌ 安装依赖
```

---

## 📞 技术支持

- 官网：http://openclaw.ai
- 文档：http://docs.openclaw.ai
- 邮箱：support@openclaw.ai
