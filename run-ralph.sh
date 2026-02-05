#!/bin/bash
# Ralph-style autonomous execution for Claude Code
# Run from WSL: ./run-ralph.sh

set -e

PROJECT_DIR="/home/david/gptadvisor-local/SAN/gptadvisor-aisearch-quicker-filter"
cd "$PROJECT_DIR"

echo "==================================="
echo "  Ralph Autonomous Execution"
echo "==================================="
echo ""
echo "Project: $PROJECT_DIR"
echo "Plan: .ralph/fix_plan.md"
echo ""

# Safety: commit current state
echo "Creating backup commit..."
git add -A 2>/dev/null || true
git commit -m "pre-ralph backup $(date +%Y%m%d-%H%M%S)" 2>/dev/null || echo "Nothing to commit"

echo ""
echo "Starting Claude Code in autonomous mode..."
echo "This may take 1-2 hours. Do not interrupt."
echo ""

# Run Claude Code with full permissions
claude --dangerously-skip-permissions \
  -p "Lee .ralph/PROMPT.md y ejecuta TODAS las tareas en .ralph/fix_plan.md secuencialmente. Marca cada tarea completada. No pares hasta que EXIT_SIGNAL: true" \
  --max-turns 200

echo ""
echo "==================================="
echo "  Ralph execution completed"
echo "==================================="
