#!/bin/bash
# Resumen semanal de IA — ejecutado automaticamente cada domingo a las 10:00
# Cron: 0 10 * * 0 /home/user/Claude/run-weekly-ai-news.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROMPT_FILE="$SCRIPT_DIR/weekly-ai-news-prompt.md"
LOG_FILE="$SCRIPT_DIR/logs/weekly-ai-news-$(date +%Y-%m-%d).log"

mkdir -p "$SCRIPT_DIR/logs"

echo "[$(date)] Iniciando resumen semanal de IA..." | tee -a "$LOG_FILE"

TODAY="$(date '+%d de %B de %Y')"
FULL_PROMPT="Hoy es domingo ${TODAY}.

$(cat "$PROMPT_FILE")"

claude \
  --print \
  --dangerously-skip-permissions \
  "$FULL_PROMPT" \
  >> "$LOG_FILE" 2>&1

echo "[$(date)] Tarea completada." | tee -a "$LOG_FILE"
