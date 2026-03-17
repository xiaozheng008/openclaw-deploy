# OpenClaw 独立可执行文件打包说明

## 🎯 目标

**创建一个独立的 exe 文件，用户下载后双击即可运行，无需安装任何东西！**

---

## 📦 方案对比

| 方案 | 工具 | 大小 | 优点 | 缺点 |
|------|------|------|------|------|
| **方案 A** | 7-Zip SFX | ~150MB | 简单快速 | 需要临时解压 |
| **方案 B** | pkg | ~150MB | 真正单个 exe | 需要 Node.js 环境打包 |
| **方案 C** | Electron + pkg | ~250MB | 有图形界面 | 文件最大 |

**推荐：方案 A（最快）或 方案 B（最专业）**

---

## 🔧 方案 A：7-Zip SFX（最简单）

### 步骤 1：准备文件

确保有以下文件：
```
openclaw-deploy/
├── Start-OpenClaw.bat      ← 启动脚本
├── launcher.js             ← 启动器
├── package.json            ← 项目配置
├── src/                    ← 源代码
├── admin/                  ← 管理后台
├── config/                 ← 配置文件
├── scripts/                ← 脚本
└── node_modules/           ← 依赖（重要！）
```

### 步骤 2：安装依赖

```bash
cd openclaw-deploy
npm install
```

### 步骤 3：下载 Node.js 绿色版

**下载地址：** https://nodejs.org/dist/v20.10.0/node-v20.10.0-win-x64.zip

**操作：**
1. 下载 node-v20.10.0-win-x64.zip
2. 解压到 openclaw-deploy 目录
3. 重命名为 `node` 文件夹

**目录结构：**
```
openclaw-deploy/
├── node/                   ← Node.js 绿色版
│   ├── node.exe
│   └── ...
├── Start-OpenClaw.bat
└── ...
```

### 步骤 4：用 7-Zip 打包

1. **安装 7-Zip：** https://www.7-zip.org/

2. **全选所有文件** → 右键 → 7-Zip → 添加到压缩包

3. **配置选项：**
   - 压缩格式：`7z`
   - 压缩级别：`标准`
   - ✅ 创建自解压格式（SFX）

4. **添加 SFX 配置：**
   - 在"压缩包选项"中，SFX 脚本填入：
   ```
   ;!@Install@!UTF-8!
   RunProgram="Start-OpenClaw.bat"
   ;!@InstallEnd@!
   ```

5. **点击确定**，生成 `OpenClaw-Setup.exe`

### 步骤 5：测试

1. 找一台**没有安装 Node.js** 的电脑
2. 下载生成的 exe
3. 双击运行
4. 应该自动解压并启动服务
5. 浏览器自动打开 http://localhost:8082/admin

---

## 🔧 方案 B：pkg 打包（更专业）

### 步骤 1：在 Windows 电脑上操作

**需要环境：**
- Node.js v18+（用于打包）
- npm

### 步骤 2：安装 pkg

```bash
cd openclaw-deploy
npm install -g pkg
```

### 步骤 3：修改 package.json

确保有 pkg 配置（已包含在 package.standalone.json 中）

### 步骤 4：打包

```bash
# 打包 Windows 版本
pkg . --out-path dist --targets node18-win-x64

# 或打包所有平台
pkg . --out-path dist --targets node18-win-x64,node18-macos-x64,node18-linux-x64
```

### 步骤 5：获取 exe

打包完成后，在 `dist/` 目录：
```
dist/
├── openclaw-standalone-win.exe    ← Windows 版
├── openclaw-standalone-macos      ← macOS 版
└── openclaw-standalone-linux      ← Linux 版
```

### 步骤 6：测试

在**没有 Node.js** 的电脑上运行生成的 exe，应该能直接启动。

---

## 🎯 推荐流程（最快）

**用方案 A（7-Zip SFX），10 分钟搞定：**

1. 在 Windows 电脑上安装 Node.js（只用于打包）
2. 复制 openclaw-deploy 文件夹到 Windows
3. 运行 `npm install` 安装依赖
4. 下载 Node.js 绿色版，解压到 openclaw-deploy/node/
5. 用 7-Zip 创建自解压 exe
6. 测试

---

## 📊 最终文件大小

| 组件 | 大小 |
|------|------|
| Node.js 绿色版 | ~90MB |
| node_modules | ~50MB |
| OpenClaw 源码 | ~10MB |
| **总计** | **~150MB** |

---

## ⚠️ 注意事项

1. **首次运行会创建配置文件**
   - 位置：`config/config.json`
   - 用户需要填写 API Key

2. **端口占用处理**
   - 如果 8082 端口被占用，服务会启动失败
   - 可以修改 `config/config.json` 中的端口

3. **防火墙**
   - 首次运行时 Windows 防火墙可能会提示
   - 用户需要允许访问

4. **杀毒软件**
   - 某些杀毒软件可能会报毒（误报）
   - 添加到白名单即可

---

## 🚀 用户体验

**最终用户看到的：**

```
1. 下载 OpenClaw-Setup.exe (150MB)
2. 双击运行
3. 选择解压目录（可选）
4. 自动解压
5. 自动启动服务
6. 自动打开浏览器
7. 完成！
```

**用户完全不需要：**
- ❌ 安装 Node.js
- ❌ 安装任何软件
- ❌ 运行任何命令
- ❌ 配置任何东西（除了 API Key）

---

## 📞 技术支持

- 官网：http://openclaw.ai
- 文档：http://docs.openclaw.ai
