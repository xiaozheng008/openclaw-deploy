#!/bin/bash

################################################################################
# OpenClaw 数据恢复脚本
# 从备份文件恢复数据
# 版本：v1.0.0
################################################################################

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 配置
BACKUP_DIR="${BACKUP_DIR:-$HOME/.openclaw-deploy/backups}"
DATA_DIR="${DATA_DIR:-$HOME/.openclaw-deploy}"

# 日志函数
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

echo ""
echo "========================================"
echo "  OpenClaw 数据恢复 v1.0.0"
echo "========================================"
echo ""

# 查找备份文件
if [[ -n "$1" ]]; then
    BACKUP_FILE="$1"
else
    # 显示备份列表
    log_info "可用备份："
    echo ""
    ls -lh "$BACKUP_DIR"/openclaw-backup-*.tar.gz 2>/dev/null | tail -n 10 || {
        log_error "未找到备份文件"
        exit 1
    }
    echo ""
    
    # 让用户选择
    read -p "输入备份文件名（或直接回车使用最新）：" -r BACKUP_FILENAME
    
    if [[ -z "$BACKUP_FILENAME" ]]; then
        # 使用最新备份
        BACKUP_FILE=$(ls -1t "$BACKUP_DIR"/openclaw-backup-*.tar.gz 2>/dev/null | head -n 1)
    else
        BACKUP_FILE="$BACKUP_DIR/$BACKUP_FILENAME"
    fi
fi

# 验证备份文件
if [[ ! -f "$BACKUP_FILE" ]]; then
    log_error "备份文件不存在：$BACKUP_FILE"
    exit 1
fi

log_info "备份文件：$BACKUP_FILE"
log_info "数据目录：$DATA_DIR"

# 确认恢复
echo ""
log_warning "恢复操作将覆盖现有数据！"
read -p "是否继续？(y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_info "恢复已取消"
    exit 0
fi

# 创建临时目录
TEMP_DIR=$(mktemp -d)
log_info "解压备份..."

# 解压备份
tar -xzf "$BACKUP_FILE" -C "$TEMP_DIR"

# 恢复数据
log_info "开始恢复..."

RESTORE_ITEMS=(
    "config/"
    "data/"
    "memory/"
    "preferences.md"
)

for item in "${RESTORE_ITEMS[@]}"; do
    ITEM_PATH="$TEMP_DIR/$item"
    TARGET_PATH="$DATA_DIR/$item"
    
    if [[ -e "$ITEM_PATH" ]]; then
        log_info "恢复：$item"
        
        # 备份现有数据
        if [[ -e "$TARGET_PATH" ]]; then
            BACKUP_CURRENT="$DATA_DIR/${item}.backup.$(date +%Y%m%d-%H%M%S)"
            mv "$TARGET_PATH" "$BACKUP_CURRENT"
            log_info "现有数据已备份：$BACKUP_CURRENT"
        fi
        
        # 恢复新数据
        cp -r "$ITEM_PATH" "$TARGET_PATH"
    else
        log_warning "跳过（备份中不存在）：$item"
    fi
done

# 清理临时文件
rm -rf "$TEMP_DIR"

echo ""
echo "========================================"
echo "  ✅ 恢复完成！"
echo "========================================"
echo ""
log_info "请重启 OpenClaw 服务使更改生效"
log_info "重启命令：~/.openclaw-deploy/scripts/stop.sh && ~/.openclaw-deploy/scripts/start.sh"
echo ""
