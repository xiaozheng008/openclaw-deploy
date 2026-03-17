#!/bin/bash

################################################################################
# OpenClaw 数据备份脚本
# 自动备份配置、数据、日志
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
MAX_BACKUPS=10  # 保留最近 10 个备份

# 日志函数
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 生成备份文件名
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="$BACKUP_DIR/openclaw-backup-$TIMESTAMP.tar.gz"

echo ""
echo "========================================"
echo "  OpenClaw 数据备份 v1.0.0"
echo "========================================"
echo ""

log_info "开始备份..."
log_info "数据目录：$DATA_DIR"
log_info "备份文件：$BACKUP_FILE"

# 备份内容
BACKUP_ITEMS=(
    "config/"          # 配置文件
    "data/"            # 用户数据
    "memory/"          # 记忆文件
    "preferences.md"   # 偏好配置
)

# 创建备份
TEMP_DIR=$(mktemp -d)

for item in "${BACKUP_ITEMS[@]}"; do
    ITEM_PATH="$DATA_DIR/$item"
    if [[ -e "$ITEM_PATH" ]]; then
        log_info "备份：$item"
        cp -r "$ITEM_PATH" "$TEMP_DIR/"
    else
        log_warning "跳过（不存在）：$item"
    fi
done

# 压缩备份
if [[ -n "$(ls -A $TEMP_DIR 2>/dev/null)" ]]; then
    tar -czf "$BACKUP_FILE" -C "$TEMP_DIR" .
    BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    log_success "备份完成：$BACKUP_FILE ($BACKUP_SIZE)"
else
    log_error "没有可备份的内容"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# 清理临时文件
rm -rf "$TEMP_DIR"

# 清理旧备份（保留最近的 MAX_BACKUPS 个）
log_info "清理旧备份（保留最近 $MAX_BACKUPS 个）..."
BACKUP_COUNT=$(ls -1 "$BACKUP_DIR"/openclaw-backup-*.tar.gz 2>/dev/null | wc -l)

if [[ $BACKUP_COUNT -gt $MAX_BACKUPS ]]; then
    DELETE_COUNT=$((BACKUP_COUNT - MAX_BACKUPS))
    ls -1t "$BACKUP_DIR"/openclaw-backup-*.tar.gz | tail -n "$DELETE_COUNT" | xargs rm -f
    log_info "已删除 $DELETE_COUNT 个旧备份"
fi

# 显示备份列表
echo ""
echo "========================================"
echo "  当前备份列表"
echo "========================================"
ls -lh "$BACKUP_DIR"/openclaw-backup-*.tar.gz 2>/dev/null | tail -n "$MAX_BACKUPS" || echo "无备份"

echo ""
echo "========================================"
echo "  ✅ 备份完成！"
echo "========================================"
echo ""
log_info "备份位置：$BACKUP_FILE"
log_info "保留策略：最近 $MAX_BACKUPS 个备份"
echo ""
