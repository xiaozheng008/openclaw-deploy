# 官方技能示例 - 新闻摘要

> 每日热点资讯自动汇总

---

## 技能信息

```json
{
  "name": "news-digest",
  "displayName": "新闻摘要",
  "version": "1.0.0",
  "description": "每日自动汇总热点新闻",
  "author": "OpenClaw Team",
  "category": "资讯阅读",
  "tags": ["新闻", "摘要", "热点"],
  "permissions": ["http_request", "schedule", "ai_summary"],
  "config": {
    "categories": {
      "type": "array",
      "required": false,
      "description": "新闻分类",
      "default": ["tech", "finance", "sports"]
    },
    "sendTime": {
      "type": "string",
      "required": true,
      "description": "发送时间（HH:MM）",
      "default": "09:00"
    },
    "maxNews": {
      "type": "number",
      "required": false,
      "description": "最大新闻条数",
      "default": 10
    }
  }
}
```

---

## 主脚本

```javascript
/**
 * 新闻摘要技能
 * 每日自动汇总热点新闻
 */

const config = require('./config.json');

// 获取新闻列表
async function fetchNews(categories = ['tech'], limit = 10) {
  const news = [];
  
  for (const category of categories) {
    try {
      const response = await fetch(
        `https://news-api.example.com/v1/news?category=${category}&limit=${limit}`
      );
      const data = await response.json();
      
      if (data.articles) {
        news.push(...data.articles);
      }
    } catch (error) {
      console.error(`获取${category}新闻失败:`, error.message);
    }
  }
  
  // 按时间排序
  news.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  
  return news.slice(0, limit);
}

// AI 生成摘要
async function generateSummary(newsList) {
  const prompt = `
请为以下新闻生成简短摘要（每条 50 字以内）：

${newsList.map((n, i) => `${i+1}. ${n.title}`).join('\n')}

要求：
1. 每条新闻一句话概括
2. 突出关键信息
3. 语言简洁
`;

  // 调用 AI 生成摘要
  const response = await callAI(prompt);
  return response.content;
}

// 格式化新闻
function formatNews(newsList, summary) {
  let text = '📰 每日新闻摘要\n\n';
  text += `📅 ${new Date().toLocaleDateString('zh-CN')}\n\n`;
  
  newsList.forEach((news, index) => {
    text += `${index + 1}. ${news.title}\n`;
    text += `   ${news.source} · ${timeAgo(news.publishedAt)}\n`;
    text += `   🔗 ${news.url}\n\n`;
  });
  
  if (summary) {
    text += '🤖 AI 摘要\n';
    text += summary;
  }
  
  return text;
}

// 时间格式化
function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = Math.floor((now - date) / 1000 / 60); // 分钟
  
  if (diff < 60) return `${diff}分钟前`;
  if (diff < 1440) return `${Math.floor(diff / 60)}小时前`;
  return `${Math.floor(diff / 1440)}天前`;
}

// 主函数
async function main() {
  const { categories, sendTime, maxNews } = config;
  
  try {
    const news = await fetchNews(categories, maxNews);
    const summary = await generateSummary(news);
    const report = formatNews(news, summary);
    
    await sendMessage(report);
    
    console.log('新闻摘要发送成功');
  } catch (error) {
    console.error('获取新闻失败:', error.message);
  }
}

// 导出
module.exports = { main, fetchNews, formatNews };

// 直接运行
if (require.main === module) {
  main();
}
```

---

## 配置说明

编辑 `~/.openclaw-deploy/skills/news-digest/config.json`:

```json
{
  "categories": ["tech", "finance", "world"],
  "sendTime": "08:30",
  "maxNews": 15
}
```

**可选分类：**
- `tech` - 科技
- `finance` - 财经
- `sports` - 体育
- `world` - 国际
- `local` - 国内

---

## 使用方法

### 手动查询
```
@助手 新闻
@助手 科技新闻
```

### 自动推送
每天指定时间自动发送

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
- ✅ 多分类新闻
- ✅ AI 摘要生成
- ✅ 定时推送

---

**📰 纵览天下事！**
