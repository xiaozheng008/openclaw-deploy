#!/usr/bin/env node

/**
 * OpenClaw 配置验证工具
 * 验证配置文件是否正确
 * 版本：v1.0.0
 */

const fs = require('fs');
const path = require('path');

// 颜色定义
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(type, message) {
    const color = colors[type] || colors.reset;
    console.log(`${color}[${type.toUpperCase()}]${colors.reset} ${message}`);
}

// 查找配置文件
function findConfigFile() {
    const possiblePaths = [
        path.join(process.cwd(), 'config.json'),
        path.join(process.env.HOME, '.openclaw-deploy', 'config', 'config.json'),
        path.join(__dirname, '../config/config.json')
    ];
    
    for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
            return p;
        }
    }
    
    return null;
}

// 加载配置
function loadConfig(configPath) {
    try {
        const content = fs.readFileSync(configPath, 'utf8');
        return JSON.parse(content);
    } catch (error) {
        log('red', `加载配置失败：${error.message}`);
        return null;
    }
}

// 验证模型配置
function validateModels(config) {
    const errors = [];
    const warnings = [];
    
    if (!config.models) {
        errors.push('缺少 models 配置');
        return { errors, warnings };
    }
    
    // 检查默认模型
    if (!config.models.default) {
        warnings.push('未设置默认模型，将使用 qwen3.5-plus');
    }
    
    // 检查 DashScope
    if (config.models.dashscope) {
        if (!config.models.dashscope.apiKey) {
            warnings.push('DashScope API Key 未配置');
        } else if (!config.models.dashscope.apiKey.startsWith('sk-')) {
            warnings.push('DashScope API Key 格式可能不正确');
        }
    }
    
    // 检查 OpenAI
    if (config.models.openai) {
        if (!config.models.openai.apiKey) {
            warnings.push('OpenAI API Key 未配置（如不使用可忽略）');
        }
    }
    
    return { errors, warnings };
}

// 验证渠道配置
function validateChannels(config) {
    const errors = [];
    const warnings = [];
    
    if (!config.channels) {
        warnings.push('未配置任何消息渠道');
        return { errors, warnings };
    }
    
    // 检查 QQ
    if (config.channels.qqbot && config.channels.qqbot.enabled) {
        if (!config.channels.qqbot.token) {
            errors.push('QQ 机器人已启用但未配置 token');
        }
    }
    
    // 检查飞书
    if (config.channels.feishu && config.channels.feishu.enabled) {
        if (!config.channels.feishu.appId || !config.channels.feishu.appSecret) {
            errors.push('飞书已启用但未配置 appId 或 appSecret');
        }
    }
    
    // 检查钉钉
    if (config.channels.dingtalk && config.channels.dingtalk.enabled) {
        if (!config.channels.dingtalk.webhookUrl && 
            (!config.channels.dingtalk.appKey || !config.channels.dingtalk.appSecret)) {
            errors.push('钉钉已启用但未配置 webhookUrl 或企业应用信息');
        }
    }
    
    // 检查企业微信
    if (config.channels.wecom && config.channels.wecom.enabled) {
        if (!config.channels.wecom.corpId || !config.channels.wecom.corpSecret) {
            errors.push('企业微信已启用但未配置 corpId 或 corpSecret');
        }
    }
    
    // 检查 Telegram
    if (config.channels.telegram && config.channels.telegram.enabled) {
        if (!config.channels.telegram.token) {
            errors.push('Telegram 已启用但未配置 token');
        } else if (!config.channels.telegram.token.includes(':')) {
            warnings.push('Telegram token 格式可能不正确');
        }
    }
    
    // 检查 WhatsApp
    if (config.channels.whatsapp && config.channels.whatsapp.enabled) {
        if (!config.channels.whatsapp.token || !config.channels.whatsapp.phoneNumberId) {
            errors.push('WhatsApp 已启用但未配置 token 或 phoneNumberId');
        }
    }
    
    return { errors, warnings };
}

// 验证安全配置
function validateSecurity(config) {
    const errors = [];
    const warnings = [];
    
    if (!config.security) {
        warnings.push('未配置安全设置，将使用默认值');
        return { errors, warnings };
    }
    
    // 检查白名单
    if (!config.security.allowlist || config.security.allowlist.length === 0) {
        warnings.push('未设置用户白名单，任何人都可以访问（生产环境不建议）');
    }
    
    // 检查执行策略
    const validPolicies = ['allowlist', 'sandbox', 'full'];
    if (config.security.execPolicy && !validPolicies.includes(config.security.execPolicy)) {
        errors.push(`无效的执行策略：${config.security.execPolicy}，可选值：${validPolicies.join(', ')}`);
    }
    
    return { errors, warnings };
}

// 验证会员配置
function validateMembership(config) {
    const errors = [];
    const warnings = [];
    
    if (config.membership && config.membership.enabled) {
        if (!config.membership.licenseKey) {
            errors.push('会员验证已启用但未配置 licenseKey');
        }
        if (!config.membership.apiEndpoint) {
            warnings.push('未配置会员验证 API 地址，将使用默认地址');
        }
    }
    
    return { errors, warnings };
}

// 主验证函数
function validateConfig() {
    console.log('');
    console.log('========================================');
    console.log('  OpenClaw 配置验证工具 v1.0.0');
    console.log('========================================');
    console.log('');
    
    // 查找配置文件
    const configPath = findConfigFile();
    
    if (!configPath) {
        log('red', '未找到配置文件');
        console.log('');
        console.log('请创建配置文件：');
        console.log('  ~/.openclaw-deploy/config/config.json');
        console.log('');
        return false;
    }
    
    log('green', `找到配置文件：${configPath}`);
    
    // 加载配置
    const config = loadConfig(configPath);
    
    if (!config) {
        return false;
    }
    
    console.log('');
    console.log('----------------------------------------');
    console.log('  验证配置项');
    console.log('----------------------------------------');
    
    let allErrors = [];
    let allWarnings = [];
    
    // 验证各模块
    const modelsResult = validateModels(config);
    allErrors.push(...modelsResult.errors);
    allWarnings.push(...modelsResult.warnings);
    
    const channelsResult = validateChannels(config);
    allErrors.push(...channelsResult.errors);
    allWarnings.push(...channelsResult.warnings);
    
    const securityResult = validateSecurity(config);
    allErrors.push(...securityResult.errors);
    allWarnings.push(...securityResult.warnings);
    
    const membershipResult = validateMembership(config);
    allErrors.push(...membershipResult.errors);
    allWarnings.push(...membershipResult.warnings);
    
    // 输出结果
    console.log('');
    
    if (allErrors.length > 0) {
        log('red', `发现 ${allErrors.length} 个错误:`);
        allErrors.forEach(e => console.log(`  ❌ ${e}`));
    }
    
    if (allWarnings.length > 0) {
        log('yellow', `发现 ${allWarnings.length} 个警告:`);
        allWarnings.forEach(w => console.log(`  ⚠️  ${w}`));
    }
    
    console.log('');
    console.log('========================================');
    
    if (allErrors.length === 0) {
        log('green', '✅ 配置验证通过！');
        console.log('========================================');
        console.log('');
        return true;
    } else {
        log('red', '❌ 配置验证失败，请修复错误后重试');
        console.log('========================================');
        console.log('');
        return false;
    }
}

// 运行
const success = validateConfig();
process.exit(success ? 0 : 1);
