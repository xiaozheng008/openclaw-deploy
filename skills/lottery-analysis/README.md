# 官方技能示例 - 彩票分析助手

> 排列五历史数据分析

---

## 技能信息

```json
{
  "name": "lottery-analysis",
  "displayName": "彩票分析助手",
  "version": "1.0.0",
  "description": "分析排列五历史数据，提供遗漏统计",
  "author": "OpenClaw Team",
  "category": "数据分析",
  "tags": ["彩票", "分析", "统计"],
  "permissions": ["file_read"],
  "config": {
    "dataSource": {
      "type": "string",
      "required": true,
      "description": "数据源路径",
      "default": "~/.openclaw/workspace/data/lottery-p5-report.json"
    },
    "analysisFile": {
      "type": "string",
      "required": true,
      "description": "分析结果路径",
      "default": "~/.openclaw/workspace/scripts/lottery-analysis.json"
    }
  }
}
```

---

## 主脚本

```javascript
/**
 * 彩票分析助手
 * 分析排列五历史数据
 */

const fs = require('fs');
const path = require('path');
const config = require('./config.json');

// 加载数据
function loadData() {
  const dataPath = path.expandTilde(config.dataSource);
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

// 加载分析结果
function loadAnalysis() {
  const analysisPath = path.expandTilde(config.analysisFile);
  return JSON.parse(fs.readFileSync(analysisPath, 'utf8'));
}

// 获取最新开奖
function getLatestResults(limit = 10) {
  const data = loadData();
  const results = data.results || data.data || [];
  return results.slice(0, limit);
}

// 格式化开奖结果
function formatResults(results) {
  let text = '📊 排列五开奖数据（最新 10 期）\n\n';
  text += '**【开奖号码】**\n\n';
  text += '| 日期 | 期号 | 万位 | 千位 | 百位 | 十位 | 个位 |\n';
  text += '|------|------|------|------|------|------|------|\n';
  
  // 反转，最新的在下面
  results.slice().reverse().forEach(r => {
    const date = r.date.substring(5); // MM-DD
    const nums = r.numbers.join(' | ');
    text += `| ${date} | ${r.issue} | ${nums} |\n`;
  });
  
  return text;
}

// 获取遗漏分析
function getMissingAnalysis() {
  const analysis = loadAnalysis();
  return analysis.missing;
}

// 格式化遗漏
function formatMissing(missing) {
  let text = '🔢 遗漏分析（前 4 位）\n\n';
  
  const positions = ['万位', '千位', '百位', '十位'];
  
  positions.forEach((pos, index) => {
    const posKey = `pos${index}`;
    const posMissing = missing[posKey];
    
    // 找出遗漏最大的 3 个数字
    const topMissing = Object.entries(posMissing)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    
    text += `**${pos}** - 遗漏 TOP3:\n`;
    topMissing.forEach(([num, count]) => {
      text += `• 数字${num}: ${count}期未开\n`;
    });
    text += '\n';
  });
  
  return text;
}

// 获取热冷号
function getHotCold() {
  const analysis = loadAnalysis();
  return analysis.hotCold;
}

// 格式化热冷号
function formatHotCold(hotCold) {
  let text = '🔥 热冷号（最近 100 期）\n\n';
  
  const positions = ['万位', '千位', '百位', '十位'];
  
  positions.forEach((pos, index) => {
    const posKey = `pos${index}`;
    const data = hotCold[posKey];
    
    text += `**${pos}**\n`;
    text += `🔥 热号：${data.hot.join(', ')}\n`;
    text += `❄️ 冷号：${data.cold.join(', ')}\n\n`;
  });
  
  return text;
}

// 主函数
async function main(command) {
  switch (command) {
    case 'latest':
      const results = getLatestResults(10);
      const report1 = formatResults(results);
      await sendMessage(report1);
      break;
      
    case 'missing':
      const missing = getMissingAnalysis();
      const report2 = formatMissing(missing);
      await sendMessage(report2);
      break;
      
    case 'hotcold':
      const hotCold = getHotCold();
      const report3 = formatHotCold(hotCold);
      await sendMessage(report3);
      break;
      
    case 'full':
      // 完整报告（分批发送）
      const resultsFull = getLatestResults(10);
      await sendMessage(formatResults(resultsFull));
      
      // 停顿
      await sleep(1000);
      
      const missingFull = getMissingAnalysis();
      await sendMessage(formatMissing(missingFull));
      
      // 停顿
      await sleep(1000);
      
      const hotColdFull = getHotCold();
      await sendMessage(formatHotCold(hotColdFull));
      break;
      
    default:
      await sendMessage(`
📊 彩票分析助手

用法:
• 彩票 最新 - 最新开奖
• 彩票 遗漏 - 遗漏分析
• 彩票 热冷 - 热冷号
• 彩票 完整 - 完整报告

示例:
@助手 彩票 最新
@助手 彩票 完整
      `.trim());
  }
}

// 辅助函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 导出
module.exports = { main, getLatestResults, getMissingAnalysis };

// 直接运行
if (require.main === module) {
  const command = process.argv[2];
  main(command);
}
```

---

## 配置说明

编辑 `~/.openclaw-deploy/skills/lottery-analysis/config.json`:

```json
{
  "dataSource": "/home/admin/.openclaw/workspace/data/lottery-p5-report.json",
  "analysisFile": "/home/admin/.openclaw/workspace/scripts/lottery-analysis.json"
}
```

---

## 使用方法

### 查询最新开奖
```
@助手 彩票 最新
```

### 查询遗漏
```
@助手 彩票 遗漏
```

### 查询热冷号
```
@助手 彩票 热冷
```

### 完整报告（分批）
```
@助手 彩票 完整
```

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
- ✅ 开奖查询
- ✅ 遗漏分析
- ✅ 热冷号统计
- ✅ 分批发送

---

**📊 数据说话，理性购彩！**
