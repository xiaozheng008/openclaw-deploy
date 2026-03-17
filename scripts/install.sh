#!/bin/bash

################################################################################
# OpenClaw 一键安装脚本 (Linux/macOS)
# 版本：v1.0.0
# 最后更新：2026-03-17
################################################################################

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 检测操作系统
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="linux"
        if command -v apt &> /dev/null; then
            PACKAGE_MANAGER="apt"
        elif command -v yum &> /dev/null; then
            PACKAGE_MANAGER="yum"
        elif command -v dnf &> /dev/null; then
            PACKAGE_MANAGER="dnf"
        else
            PACKAGE_MANAGER="unknown"
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        if command -v brew &> /dev/null; then
            PACKAGE_MANAGER="brew"
        else
            PACKAGE_MANAGER="brew_missing"
        fi
    else
        log_error "不支持的操作系统：$OSTYPE"
        exit 1
    fi
    log_info "检测到操作系统：$OS ($PACKAGE_MANAGER)"
}

# 检测是否以 root 运行
check_root() {
    if [[ $EUID -eq 0 ]]; then
        log_warning "检测到以 root 身份运行，建议普通用户 + sudo"
    fi
}

# 检测 Node.js
check_nodejs() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        log_success "Node.js 已安装：$NODE_VERSION"
        
        # 检查版本是否 >= 18
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1 | tr -d 'v')
        if [[ $NODE_MAJOR -lt 18 ]]; then
            log_warning "Node.js 版本过低 ($NODE_VERSION)，建议升级到 18+"
            read -p "是否自动升级？(y/n) " -n 1 -r
            echo
            if [[ $REPLY =~ ^[Yy]$ ]]; then
                upgrade_nodejs
            fi
        fi
        return 0
    else
        log_warning "Node.js 未安装"
        return 1
    fi
}

# 安装 Node.js
install_nodejs() {
    log_info "开始安装 Node.js..."
    
    case $PACKAGE_MANAGER in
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
            log_error "macOS 需要先安装 Homebrew: /bin/bash -c \"$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
            exit 1
            ;;
        *)
            log_error "未知的包管理器，请手动安装 Node.js: https://nodejs.org/"
            exit 1
            ;;
    esac
    
    log_success "Node.js 安装完成"
}

# 升级 Node.js
upgrade_nodejs() {
    log_info "升级 Node.js..."
    install_nodejs
}

# 检测 npm
check_npm() {
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        log_success "npm 已安装：$NPM_VERSION"
        return 0
    else
        log_error "npm 未找到"
        return 1
    fi
}

# 创建安装目录
create_directories() {
    log_info "创建安装目录..."
    INSTALL_DIR="${INSTALL_DIR:-$HOME/.openclaw-deploy}"
    mkdir -p "$INSTALL_DIR"/{scripts,config,data,logs}
    log_success "安装目录：$INSTALL_DIR"
}

# 下载 OpenClaw
download_openclaw() {
    log_info "下载 OpenClaw..."
    
    # 从 Gitee 下载（国内更快）
    GIT_REPO="${GIT_REPO:-https://gitee.com/openclaw/openclaw.git}"
    
    if command -v git &> /dev/null; then
        git clone "$GIT_REPO" "$INSTALL_DIR/openclaw"
    else
        log_warning "git 未安装，尝试使用 wget 下载..."
        if command -v wget &> /dev/null; then
            wget -q https://github.com/openclaw/openclaw/archive/refs/heads/main.zip -O /tmp/openclaw.zip
            unzip -q /tmp/openclaw.zip -d "$INSTALL_DIR"
            mv "$INSTALL_DIR/openclaw-main" "$INSTALL_DIR/openclaw"
        else
            log_error "git 和 wget 都未找到，请手动安装 git"
            exit 1
        fi
    fi
    
    log_success "OpenClaw 下载完成"
}

# 安装依赖
install_dependencies() {
    log_info "安装 npm 依赖..."
    cd "$INSTALL_DIR/openclaw"
    npm install --production
    log_success "依赖安装完成"
}

# 生成配置文件
generate_config() {
    log_info "生成配置文件..."
    
    CONFIG_FILE="$INSTALL_DIR/config/config.json"
    
    cat > "$CONFIG_FILE" << EOF
{
  "models": {
    "default": "dashscope-coding/qwen3.5-plus",
    "dashscope": {
      "apiKey": "",
      "models": ["qwen3.5-plus", "qwen-max"]
    }
  },
  "channels": {
    "qqbot": {
      "token": "",
      "enabled": false
    }
  },
  "security": {
    "allowlist": [],
    "execPolicy": "allowlist"
  },
  "membership": {
    "enabled": false,
    "licenseKey": "",
    "apiEndpoint": "https://api.openclaw.ai/verify"
  }
}
EOF
    
    log_success "配置文件已生成：$CONFIG_FILE"
    log_warning "请编辑配置文件填写 API Key"
}

# 创建系统服务
create_service() {
    log_info "创建系统服务..."
    
    if [[ "$OS" == "linux" ]]; then
        # systemd
        SERVICE_FILE="/etc/systemd/system/openclaw.service"
        sudo cat > "$SERVICE_FILE" << EOF
[Unit]
Description=OpenClaw Gateway
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$INSTALL_DIR/openclaw
ExecStart=/usr/bin/node gateway.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF
        
        sudo systemctl daemon-reload
        sudo systemctl enable openclaw
        log_success "systemd 服务已创建"
        
    elif [[ "$OS" == "macos" ]]; then
        # launchd
        SERVICE_FILE="$HOME/Library/LaunchAgents/com.openclaw.gateway.plist"
        mkdir -p "$(dirname "$SERVICE_FILE")"
        
        cat > "$SERVICE_FILE" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>com.openclaw.gateway</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/node</string>
        <string>$INSTALL_DIR/openclaw/gateway.js</string>
    </array>
    <key>RunAtLoad</key><true/>
    <key>KeepAlive</key><true/>
    <key>WorkingDirectory</key><string>$INSTALL_DIR/openclaw</string>
</dict>
</plist>
EOF
        
        launchctl load "$SERVICE_FILE"
        log_success "launchd 服务已创建"
    fi
}

# 生成管理脚本
generate_scripts() {
    log_info "生成管理脚本..."
    
    # start.sh
    cat > "$INSTALL_DIR/scripts/start.sh" << 'EOF'
#!/bin/bash
cd ~/.openclaw-deploy/openclaw
node gateway.js
EOF
    chmod +x "$INSTALL_DIR/scripts/start.sh"
    
    # stop.sh
    cat > "$INSTALL_DIR/scripts/stop.sh" << 'EOF'
#!/bin/bash
pkill -f "node gateway.js"
echo "OpenClaw 已停止"
EOF
    chmod +x "$INSTALL_DIR/scripts/stop.sh"
    
    # status.sh
    cat > "$INSTALL_DIR/scripts/status.sh" << 'EOF'
#!/bin/bash
if pgrep -f "node gateway.js" > /dev/null; then
    echo "✅ OpenClaw 运行中"
    pgrep -f "node gateway.js"
else
    echo "❌ OpenClaw 未运行"
fi
EOF
    chmod +x "$INSTALL_DIR/scripts/status.sh"
    
    log_success "管理脚本已生成"
}

# 主函数
main() {
    echo ""
    echo "========================================"
    echo "  OpenClaw 一键安装脚本 v1.0.0"
    echo "========================================"
    echo ""
    
    detect_os
    check_root
    
    # 检测 Node.js，没有就安装
    if ! check_nodejs; then
        read -p "是否自动安装 Node.js？(y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            install_nodejs
        else
            log_error "Node.js 是必需的，安装终止"
            exit 1
        fi
    fi
    
    check_npm
    create_directories
    download_openclaw
    install_dependencies
    generate_config
    create_service
    generate_scripts
    
    echo ""
    echo "========================================"
    echo "  ✅ 安装完成！"
    echo "========================================"
    echo ""
    echo "📋 下一步："
    echo "1. 编辑配置：nano ~/.openclaw-deploy/config/config.json"
    echo "2. 启动服务：~/.openclaw-deploy/scripts/start.sh"
    echo "3. 查看状态：~/.openclaw-deploy/scripts/status.sh"
    echo ""
    echo "📚 文档：https://docs.openclaw.ai"
    echo ""
}

# 运行主函数
main "$@"
