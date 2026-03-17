#!/bin/bash

################################################################################
# OpenClaw 一键启动脚本
# 自动检查环境 + 启动服务 + 打开管理界面
# 版本：v1.0.0
################################################################################

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 日志函数
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$INSTALL_DIR/openclaw.pid"
LOG_FILE="$INSTALL_DIR/logs/openclaw.log"

echo ""
echo "========================================"
echo "  OpenClaw 一键启动 v1.0.0"
echo "========================================"
echo ""

# 检查 Node.js
check_nodejs() {
    if ! command -v node &> /dev/null; then
        log_error "Node.js 未安装"
        exit 1
    fi
    
    NODE_VERSION=$(node --version)
    log_success "Node.js: $NODE_VERSION"
}

# 检查配置
check_config() {
    CONFIG_FILE="$INSTALL_DIR/config/config.json"
    
    if [[ ! -f "$CONFIG_FILE" ]]; then
        log_warning "配置文件不存在，使用默认配置"
        mkdir -p "$INSTALL_DIR/config"
        cp "$INSTALL_DIR/config/config.template.json" "$CONFIG_FILE" 2>/dev/null || true
    else
        log_success "配置文件：$CONFIG_FILE"
    fi
}

# 检查是否已在运行
check_running() {
    if [[ -f "$PID_FILE" ]]; then
        PID=$(cat "$PID_FILE")
        if ps -p $PID > /dev/null 2>&1; then
            log_warning "OpenClaw 已在运行 (PID: $PID)"
            return 0
        else
            log_warning "发现残留 PID 文件，清理中..."
            rm -f "$PID_FILE"
        fi
    fi
    return 1
}

# 启动服务
start_service() {
    log_info "启动 OpenClaw 服务..."
    
    # 确保日志目录存在
    mkdir -p "$INSTALL_DIR/logs"
    
    # 启动主服务
    cd "$INSTALL_DIR/openclaw"
    nohup node gateway.js > "$LOG_FILE" 2>&1 &
    GATEWAY_PID=$!
    
    echo $GATEWAY_PID > "$PID_FILE"
    log_success "OpenClaw 网关已启动 (PID: $GATEWAY_PID)"
    
    # 启动管理后台 API
    cd "$INSTALL_DIR"
    nohup node src/admin-api.js > "$INSTALL_DIR/logs/admin-api.log" 2>&1 &
    ADMIN_PID=$!
    
    echo $ADMIN_PID >> "$PID_FILE"
    log_success "管理后台 API 已启动 (PID: $ADMIN_PID)"
    
    sleep 2
}

# 打开管理界面
open_admin() {
    ADMIN_URL="http://localhost:8082/admin"
    
    log_info "管理界面地址：$ADMIN_URL"
    
    # 尝试自动打开浏览器
    if command -v xdg-open &> /dev/null; then
        # Linux
        xdg-open "$ADMIN_URL" 2>/dev/null || true
    elif command -v open &> /dev/null; then
        # macOS
        open "$ADMIN_URL" 2>/dev/null || true
    elif command -v start &> /dev/null; then
        # Windows (通过 WSL)
        start "$ADMIN_URL" 2>/dev/null || true
    fi
    
    echo ""
    echo "========================================"
    echo "  ✅ OpenClaw 启动完成！"
    echo "========================================"
    echo ""
    echo "📊 管理界面：$ADMIN_URL"
    echo "📝 日志文件：$LOG_FILE"
    echo "🛑 停止服务：$SCRIPT_DIR/stop.sh"
    echo "📈 查看状态：$SCRIPT_DIR/status.sh"
    echo ""
}

# 主流程
main() {
    check_nodejs
    check_config
    
    if check_running; then
        echo ""
        echo "服务已在运行，是否重启？(y/n)"
        read -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 0
        fi
        "$SCRIPT_DIR/stop.sh"
    fi
    
    start_service
    open_admin
}

# 运行
main "$@"
