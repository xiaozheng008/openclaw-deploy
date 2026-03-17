# 官方技能示例 - 文件整理助手

> 自动整理下载文件夹

---

## 技能信息

```json
{
  "name": "file-organizer",
  "displayName": "文件整理助手",
  "version": "1.0.0",
  "description": "自动整理下载文件夹，按类型分类",
  "author": "OpenClaw Team",
  "category": "效率工具",
  "tags": ["文件", "整理", "自动化"],
  "permissions": ["file_read", "file_write", "file_move"],
  "config": {
    "sourceDir": {
      "type": "string",
      "required": true,
      "description": "源目录",
      "default": "~/Downloads"
    },
    "categories": {
      "type": "object",
      "required": false,
      "description": "分类规则"
    }
  }
}
```

---

## 主脚本

```javascript
/**
 * 文件整理助手
 * 自动整理下载文件夹
 */

const fs = require('fs');
const path = require('path');
const config = require('./config.json');

// 文件类型映射
const FILE_TYPES = {
  images: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'],
  documents: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'],
  videos: ['.mp4', '.avi', '.mkv', '.mov', '.wmv'],
  music: ['.mp3', '.wav', '.flac', '.aac'],
  archives: ['.zip', '.rar', '.7z', '.tar', '.gz'],
  code: ['.js', '.ts', '.py', '.java', '.cpp', '.go', '.rs'],
  other: []
};

// 获取文件分类
function getCategory(filename) {
  const ext = path.extname(filename).toLowerCase();
  
  for (const [category, extensions] of Object.entries(FILE_TYPES)) {
    if (extensions.includes(ext)) {
      return category;
    }
  }
  
  return 'other';
}

// 整理文件
function organizeFiles(sourceDir) {
  const files = fs.readdirSync(sourceDir);
  const stats = {
    total: 0,
    moved: 0,
    skipped: 0,
    errors: 0
  };
  
  for (const file of files) {
    // 跳过隐藏文件和目录
    if (file.startsWith('.') || fs.statSync(path.join(sourceDir, file)).isDirectory()) {
      continue;
    }
    
    stats.total++;
    
    try {
      const category = getCategory(file);
      const targetDir = path.join(sourceDir, category);
      
      // 创建目标目录
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      
      // 移动文件
      const sourcePath = path.join(sourceDir, file);
      const targetPath = path.join(targetDir, file);
      
      if (fs.existsSync(targetPath)) {
        // 目标文件已存在，重命名
        const newName = `${Date.now()}-${file}`;
        const newPath = path.join(targetDir, newName);
        fs.renameSync(sourcePath, newPath);
      } else {
        fs.renameSync(sourcePath, targetPath);
      }
      
      stats.moved++;
      console.log(`✅ ${file} → ${category}/`);
      
    } catch (error) {
      stats.errors++;
      console.error(`❌ 移动 ${file} 失败:`, error.message);
    }
  }
  
  return stats;
}

// 生成报告
function formatReport(stats) {
  return `
📁 文件整理完成

📊 统计
• 总文件数：${stats.total}
• 已整理：${stats.moved}
• 已跳过：${stats.skipped}
• 错误：${stats.errors}

📂 分类目录
${Object.keys(FILE_TYPES).map(cat => `• ${cat}/`).join('\n')}
  `.trim();
}

// 主函数
async function main() {
  const sourceDir = config.sourceDir || path.join(require('os').homedir(), 'Downloads');
  
  if (!fs.existsSync(sourceDir)) {
    console.error(`源目录不存在：${sourceDir}`);
    return;
  }
  
  console.log(`开始整理：${sourceDir}`);
  const stats = organizeFiles(sourceDir);
  const report = formatReport(stats);
  
  await sendMessage(report);
  
  console.log('整理完成');
}

// 导出
module.exports = { main, organizeFiles, getCategory };

// 直接运行
if (require.main === module) {
  main();
}
```

---

## 配置说明

编辑 `~/.openclaw-deploy/skills/file-organizer/config.json`:

```json
{
  "sourceDir": "/home/admin/Downloads",
  "categories": {
    "work": [".pdf", ".doc", ".docx"],
    "personal": [".jpg", ".png"]
  }
}
```

---

## 使用方法

### 手动整理
```
@助手 整理文件
```

### 定期整理
可设置每周/每月自动执行

---

## 依赖

```json
{
  "dependencies": {}
}
```

---

## 更新日志

### v1.0.0 (2026-03-17)
- ✅ 初始版本
- ✅ 自动分类
- ✅ 智能重命名
- ✅ 统计报告

---

**📁 让文件井井有条！**
