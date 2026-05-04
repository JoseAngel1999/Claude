#!/bin/bash
# Resumen semanal de IA — ejecutado automaticamente cada domingo a las 10:00
# Cron: 0 10 * * 0 /home/user/Claude/run-weekly-ai-news.sh

set -euo pipefail

CLAUDE_BIN="/opt/node22/bin/claude"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROMPT_FILE="$SCRIPT_DIR/weekly-ai-news-prompt.md"
LOG_DIR="$SCRIPT_DIR/logs"
LOG_FILE="$LOG_DIR/weekly-ai-news-$(date +%Y-%m-%d).log"

mkdir -p "$LOG_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Iniciando resumen semanal de IA..." | tee -a "$LOG_FILE"

if [ ! -f "$CLAUDE_BIN" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Claude CLI no encontrado en $CLAUDE_BIN" | tee -a "$LOG_FILE"
  exit 1
fi

if [ ! -f "$PROMPT_FILE" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Prompt file no encontrado en $PROMPT_FILE" | tee -a "$LOG_FILE"
  exit 1
fi

"$CLAUDE_BIN" \
  --print \
  --dangerously-skip-permissions \
  "$(cat "$PROMPT_FILE")" \
  2>&1 | tee -a "$LOG_FILE"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Tarea completada." | tee -a "$LOG_FILE"
