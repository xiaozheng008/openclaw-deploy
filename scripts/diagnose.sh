#!/bin/bash

################################################################################
# OpenClaw 环境诊断脚本
# 用于收集系统信息，帮助技术支持诊断问题
# 版本：v1.0.0
################################################################################

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "========================================"
echo "  OpenClaw 环境诊断工具 v1.0.0"
echo "========================================"
echo ""

# 输出报告文件
REPORT_FILE="openclaw-diagnose-$(date +%Y%m%d-%H%M%S).json"

# 收集信息
echo "正在收集系统信息..."

# 系统信息
OS_INFO=$(uname -a 2>/dev/null || echo "Unknown")
OS_TYPE=$(uname -s 2>/dev/null || echo "Unknown")

# Node.js 信息
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    NPM_VERSION=$(npm --version)
else
    NODE_VERSION="Not Installed"
    NPM_VERSION="Not Installed"
fi

# 内存信息
if command -v free &> /dev/null; then
    MEMORY_INFO=$(free -h | grep Mem)
elif command -v sysctl &> /dev/null; then
    MEMORY_INFO=$(sysctl -n hw.memsize 2>/dev/null || echo "Unknown")
else
    MEMORY_INFO="Unknown"
fi

# 磁盘空间
if command -v df &> /dev/null; then
    DISK_INFO=$(df -h ~ | tail -1)
else
    DISK_INFO="Unknown"
fi

# 网络连通性
check_network() {
    local url=$1
    if command -v curl &> /dev/null; then
        if curl -s --connect-timeout 5 "$url" > /dev/null; then
            echo "✅ $url"
        else
            echo "❌ $url"
        fi
    elif command -v wget &> /dev/null; then
        if wget -q --timeout=5 --spider "$url"; then
            echo "✅ $url"
        else
            echo "❌ $url"
        fi
    else
        echo "⚠️ 无法测试 (无 curl/wget)"
    fi
}

# OpenClaw 状态
if pgrep -f "node gateway.js" > /dev/null 2>&1; then
    OPENCLAW_STATUS="Running"
    OPENCLAW_PID=$(pgrep -f "node gateway.js")
else
    OPENCLAW_STATUS="Stopped"
    OPENCLAW_PID="N/A"
fi

# 生成 JSON 报告
cat > "$REPORT_FILE" << EOF
{
  "generatedAt": "$(date -Iseconds)",
  "system": {
    "osInfo": "$OS_INFO",
    "osType": "$OS_TYPE",
    "memory": "$MEMORY_INFO",
    "disk": "$DISK_INFO"
  },
  "nodejs": {
    "version": "$NODE_VERSION",
    "npmVersion": "$NPM_VERSION"
  },
  "network": {
    "nodejsOrg": "$(check_network https://nodejs.org)",
    "npmjsOrg": "$(check_network https://www.npmjs.com)",
    "openclawApi": "$(check_network https://api.openclaw.ai)"
  },
  "openclaw": {
    "status": "$OPENCLAW_STATUS",
    "pid": "$OPENCLAW_PID",
    "installDir": "$HOME/.openclaw-deploy"
  },
  "errors": []
}
EOF

echo ""
echo "========================================"
echo "  诊断报告"
echo "========================================"
echo ""
echo -e "${BLUE}操作系统:${NC} $OS_TYPE"
echo -e "${BLUE}Node.js:${NC} $NODE_VERSION"
echo -e "${BLUE}npm:${NC} $NPM_VERSION"
echo -e "${BLUE}内存:${NC} $MEMORY_INFO"
echo -e "${BLUE}磁盘:${NC} $DISK_INFO"
echo -e "${BLUE}OpenClaw 状态:${NC} $OPENCLAW_STATUS"
echo ""
echo "========================================"
echo "  网络连通性测试"
echo "========================================"
check_network https://nodejs.org
check_network https://www.npmjs.com
check_network https://api.openclaw.ai
echo ""
echo "========================================"
echo "  ✅ 诊断完成！"
echo "========================================"
echo ""
echo "📄 报告文件：$REPORT_FILE"
echo ""
echo "💡 如需技术支持，请发送此文件给客服"
echo ""
