# 官方技能示例 - 定时提醒

> 重要事项不再忘记

---

## 技能信息

```json
{
  "name": "reminder",
  "displayName": "定时提醒",
  "version": "1.0.0",
  "description": "设置定时提醒，重要事项不再忘记",
  "author": "OpenClaw Team",
  "category": "效率工具",
  "tags": ["提醒", "定时", "待办"],
  "permissions": ["schedule", "send_message"],
  "config": {
    "defaultReminderTime": {
      "type": "string",
      "required": false,
      "description": "默认提醒时间",
      "default": "09:00"
    }
  }
}
```

---

## 主脚本

```javascript
/**
 * 定时提醒技能
 * 设置一次性或周期性提醒
 */

const fs = require('fs');
const path = require('path');

const REMINDERS_FILE = path.join(__dirname, 'reminders.json');

// 加载提醒列表
function loadReminders() {
  try {
    if (fs.existsSync(REMINDERS_FILE)) {
      return JSON.parse(fs.readFileSync(REMINDERS_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('加载提醒失败:', error.message);
  }
  return [];
}

// 保存提醒列表
function saveReminders(reminders) {
  fs.writeFileSync(REMINDERS_FILE, JSON.stringify(reminders, null, 2), 'utf8');
}

// 创建提醒
function createReminder(text, time, repeat = 'once') {
  const reminder = {
    id: Date.now().toString(),
    text,
    time,
    repeat, // once, daily, weekly, monthly
    createdAt: new Date().toISOString(),
    active: true
  };
  
  const reminders = loadReminders();
  reminders.push(reminder);
  saveReminders(reminders);
  
  return reminder;
}

// 删除提醒
function deleteReminder(id) {
  const reminders = loadReminders();
  const filtered = reminders.filter(r => r.id !== id);
  saveReminders(filtered);
  return filtered.length < reminders.length;
}

// 列出提醒
function listReminders() {
  return loadReminders();
}

// 格式化提醒
function formatReminder(r) {
  const repeatText = {
    'once': '仅一次',
    'daily': '每天',
    'weekly': '每周',
    'monthly': '每月'
  }[r.repeat] || r.repeat;
  
  return `⏰ ${r.text}\n   ${r.time} · ${repeatText}`;
}

// 检查并发送提醒
function checkReminders() {
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const currentDay = now.getDay(); // 0-6
  const currentDate = now.getDate();
  
  const reminders = loadReminders();
  const toSend = [];
  
  for (const r of reminders) {
    if (!r.active || r.time !== currentTime) continue;
    
    let shouldSend = false;
    
    switch (r.repeat) {
      case 'once':
        shouldSend = true;
        r.active = false; // 一次性提醒后禁用
        break;
      case 'daily':
        shouldSend = true;
        break;
      case 'weekly':
        shouldSend = currentDay === 1; // 周一
        break;
      case 'monthly':
        shouldSend = currentDate === 1; // 每月 1 号
        break;
    }
    
    if (shouldSend) {
      toSend.push(r);
    }
  }
  
  // 保存更新
  saveReminders(reminders);
  
  return toSend;
}

// 主函数
async function main(command, args) {
  if (!command) {
    // 检查提醒
    const reminders = checkReminders();
    for (const r of reminders) {
      await sendMessage(`⏰ 提醒时间到！\n\n${r.text}`);
    }
    return;
  }
  
  switch (command) {
    case 'create':
      const [time, ...textParts] = args.split(' ');
      const text = textParts.join(' ');
      const reminder = createReminder(text, time);
      await sendMessage(`✅ 提醒已创建\n\n${formatReminder(reminder)}`);
      break;
      
    case 'list':
      const list = listReminders();
      if (list.length === 0) {
        await sendMessage('📋 暂无提醒');
      } else {
        const text = '📋 我的提醒\n\n' + list.map(formatReminder).join('\n\n');
        await sendMessage(text);
      }
      break;
      
    case 'delete':
      const deleted = deleteReminder(args);
      await sendMessage(deleted ? '✅ 提醒已删除' : '❌ 未找到该提醒');
      break;
      
    default:
      await sendMessage(`
⏰ 定时提醒技能

用法:
• 提醒 09:00 开会 - 创建提醒
• 提醒列表 - 查看所有提醒
• 提醒删除 <ID> - 删除提醒

示例:
@助手 提醒 14:30 下午会议
@助手 提醒列表
      `.trim());
  }
}

// 导出
module.exports = { main, createReminder, deleteReminder, listReminders };

// 直接运行
if (require.main === module) {
  const command = process.argv[2];
  const args = process.argv.slice(3).join(' ');
  main(command, args);
}
```

---

## 使用方法

### 创建提醒
```
@助手 提醒 14:30 下午会议
```

### 查看提醒
```
@助手 提醒列表
```

### 删除提醒
```
@助手 提醒删除 1234567890
```

---

## 配置说明

编辑 `~/.openclaw-deploy/skills/reminder/config.json`:

```json
{
  "defaultReminderTime": "09:00"
}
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
- ✅ 创建/删除/列表
- ✅ 周期性提醒
- ✅ 自动触发

---

**⏰ 重要事项不再忘记！**
