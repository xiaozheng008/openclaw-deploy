# 官方技能示例 - 天气日报

> 每日自动推送天气信息

---

## 技能信息

```json
{
  "name": "weather-daily",
  "displayName": "天气日报",
  "version": "1.0.0",
  "description": "每日定时推送当地天气信息",
  "author": "OpenClaw Team",
  "category": "生活服务",
  "tags": ["天气", "定时", "推送"],
  "permissions": ["http_request", "schedule"],
  "config": {
    "city": {
      "type": "string",
      "required": true,
      "description": "城市名称",
      "default": "北京"
    },
    "sendTime": {
      "type": "string",
      "required": true,
      "description": "发送时间（HH:MM）",
      "default": "08:00"
    }
  }
}
```

---

## 主脚本

```javascript
/**
 * 天气日报技能
 * 每日定时推送天气信息
 */

const config = require('./config.json');

// 获取天气数据
async function getWeather(city) {
  const response = await fetch(
    `https://wttr.in/${city}?format=j1`
  );
  const data = await response.json();
  
  const current = data.current_condition[0];
  const forecast = data.weather[0];
  
  return {
    temp: current.temp_C,
    feelsLike: current.FeelsLikeC,
    condition: current.weatherDesc[0].value,
    humidity: current.humidity,
    windSpeed: current.windspeedKmph,
    maxTemp: forecast.maxtempC,
    minTemp: forecast.mintempC
  };
}

// 生成天气报告
function formatWeather(data, city) {
  return `
🌤️ ${city} 天气日报

📊 当前天气
• 温度：${data.temp}°C（体感 ${data.feelsLike}°C）
• 天气：${data.condition}
• 湿度：${data.humidity}%
• 风速：${data.windSpeed} km/h

📈 今日预报
• 最高温度：${data.maxTemp}°C
• 最低温度：${data.minTemp}°C

💡 温馨提示
${getAdvice(data)}
  `.trim();
}

// 获取穿衣建议
function getAdvice(data) {
  if (data.temp < 5) {
    return '天气寒冷，注意保暖，穿厚外套哦！🧥';
  } else if (data.temp < 15) {
    return '天气较凉，建议穿外套或毛衣。🧥';
  } else if (data.temp < 25) {
    return '天气舒适，穿长袖或短袖都可以。👕';
  } else {
    return '天气炎热，注意防暑降温，多喝水！🍦';
  }
}

// 主函数
async function main() {
  const city = config.city || '北京';
  
  try {
    const weather = await getWeather(city);
    const report = formatWeather(weather, city);
    
    // 发送给用户
    await sendMessage(report);
    
    console.log('天气日报发送成功');
  } catch (error) {
    console.error('获取天气失败:', error.message);
  }
}

// 导出
module.exports = { main, getWeather, formatWeather };

// 直接运行
if (require.main === module) {
  main();
}
```

---

## 安装方法

```bash
# 从技能市场安装
openclaw skill install weather-daily

# 或手动安装
cd ~/.openclaw-deploy/skills
git clone https://github.com/openclaw/skill-weather-daily.git
```

---

## 配置说明

编辑 `~/.openclaw-deploy/skills/weather-daily/config.json`:

```json
{
  "city": "上海",
  "sendTime": "07:30"
}
```

---

## 使用方法

### 手动查询
```
@助手 天气
```

### 自动推送
每天指定时间自动发送到聊天

---

## 依赖

```json
{
  "dependencies": {}
}
```

无外部依赖，使用内置 fetch API

---

## 更新日志

### v1.0.0 (2026-03-17)
- ✅ 初始版本
- ✅ 天气查询
- ✅ 定时推送
- ✅ 穿衣建议

---

**🌤️ 每天都是好天气！**
