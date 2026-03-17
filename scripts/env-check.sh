#!/bin/bash

################################################################################
# OpenClaw 环境检测脚本
# 自动检测并安装所需环境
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

echo ""
echo "========================================"
echo "  OpenClaw 环境检测 v1.0.0"
echo "========================================"
echo ""

# 检测操作系统
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="linux"
        if command -v apt &> /dev/null; then
            PM="apt"
        elif command -v yum &> /dev/null; then
            PM="yum"
        elif command -v dnf &> /dev/null; then
            PM="dnf"
        else
            PM="unknown"
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        if command -v brew &> /dev/null; then
            PM="brew"
        else
            PM="brew_missing"
        fi
    else
        log_error "不支持的操作系统：$OSTYPE"
        exit 1
    fi
    log_success "操作系统：$OS ($PM)"
}

# 检测 Node.js
check_nodejs() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1 | tr -d 'v')
        
        if [[ $NODE_MAJOR -ge 18 ]]; then
            log_success "Node.js: $NODE_VERSION ✅"
            return 0
        else
            log_warning "Node.js 版本过低 ($NODE_VERSION)，需要 18+"
            return 1
        fi
    else
        log_error "Node.js 未安装 ❌"
        return 1
    fi
}

# 检测 npm
check_npm() {
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        log_success "npm: $NPM_VERSION ✅"
        return 0
    else
        log_error "npm 未安装 ❌"
        return 1
    fi
}

# 检测 git
check_git() {
    if command -v git &> /dev/null; then
        GIT_VERSION=$(git --version)
        log_success "git: $GIT_VERSION ✅"
        return 0
    else
        log_warning "git 未安装 ⚠️"
        return 1
    fi
}

# 检测磁盘空间
check_disk() {
    FREE_SPACE=$(df -h ~ | awk 'NR==2 {print $4}')
    log_success "可用磁盘空间：$FREE_SPACE ✅"
}

# 检测内存
check_memory() {
    if command -v free &> /dev/null; then
        TOTAL_MEM=$(free -h | awk 'NR==2 {print $2}')
        log_success "总内存：$TOTAL_MEM ✅"
    elif command -v sysctl &> /dev/null; then
        TOTAL_MEM=$(sysctl -n hw.memsize 2>/dev/null | awk '{printf "%.1fG\n", $1/1024/1024/1024}')
        log_success "总内存：$TOTAL_MEM ✅"
    fi
}

# 检测网络
check_network() {
    log_info "检测网络连通性..."
    
    local failed=0
    
    if command -v curl &> /dev/null; then
        if curl -s --connect-timeout 5 https://www.baidu.com > /dev/null; then
            log_success "百度连通性 ✅"
        else
            log_warning "百度连通性 ❌"
            failed=1
        fi
        
        if curl -s --connect-timeout 5 https://api.openclaw.ai > /dev/null; then
            log_success "OpenClaw API 连通性 ✅"
        else
            log_warning "OpenClaw API 连通性 ❌ (可选)"
        fi
    fi
    
    return $failed
}

# 检测端口占用
check_port() {
    PORT=${1:-8082}
    if command -v lsof &> /dev/null; then
        if lsof -i :$PORT > /dev/null 2>&1; then
            log_warning "端口 $PORT 被占用 ⚠️"
            return 1
        else
            log_success "端口 $PORT 可用 ✅"
            return 0
        fi
    fi
    return 0
}

# 安装 Node.js
install_nodejs() {
    log_info "开始安装 Node.js..."
    
    case $PM in
        apt)
            curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
            sudo apt-get install -y nodejs
            ;;
        yum|dnf)
            curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo -E bash -
            sudo yum install -y nodejs
            ;;
        brew)
            brew install node
            ;;
        brew_missing)
            log_error "请先安装 Homebrew: /bin/bash -c \"$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
            exit 1
            ;;
        *)
            log_error "请手动安装 Node.js: https://nodejs.org/"
            exit 1
            ;;
    esac
    
    log_success "Node.js 安装完成"
}

# 安装 git
install_git() {
    log_info "开始安装 git..."
    
    case $PM in
        apt)
            sudo apt-get install -y git
            ;;
        yum|dnf)
            sudo yum install -y git
            ;;
        brew)
            brew install git
            ;;
    esac
    
    log_success "git 安装完成"
}

# 生成环境报告
generate_report() {
    echo ""
    echo "========================================"
    echo "  环境检测报告"
    echo "========================================"
    echo ""
    echo "生成时间：$(date)"
    echo "操作系统：$OS"
    echo "Node.js: $(node --version 2>/dev/null || echo '未安装')"
    echo "npm: $(npm --version 2>/dev/null || echo '未安装')"
    echo "git: $(git --version 2>/dev/null || echo '未安装')"
    echo ""
}

# 主函数
main() {
    detect_os
    
    echo ""
    echo "----------------------------------------"
    echo "  基础环境检测"
    echo "----------------------------------------"
    
    NODEJS_OK=0
    check_nodejs || NODEJS_OK=1
    
    check_npm
    check_git || GIT_OK=1
    check_disk
    check_memory
    
    echo ""
    echo "----------------------------------------"
    echo "  网络检测"
    echo "----------------------------------------"
    check_network || true
    
    echo ""
    echo "----------------------------------------"
    echo "  端口检测"
    echo "----------------------------------------"
    check_port 8082 || true
    
    # 生成报告
    generate_report
    
    # 判断是否需要安装
    if [[ $NODEJS_OK -eq 1 ]]; then
        echo "----------------------------------------"
        echo "  需要安装 Node.js"
        echo "----------------------------------------"
        read -p "是否自动安装 Node.js？(y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            install_nodejs
            check_nodejs
        fi
    fi
    
    if [[ ${GIT_OK:-0} -eq 1 ]]; then
        echo "----------------------------------------"
        echo "  需要安装 git"
        echo "----------------------------------------"
        read -p "是否自动安装 git？(y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            install_git
            check_git
        fi
    fi
    
    echo ""
    echo "========================================"
    if [[ $NODEJS_OK -eq 0 ]]; then
        echo -e "  ${GREEN}✅ 环境检测完成，可以安装 OpenClaw！${NC}"
    else
        echo -e "  ${YELLOW}⚠️  环境检测完成，但存在未解决的问题${NC}"
    fi
    echo "========================================"
    echo ""
}

# 运行主函数
main "$@"
