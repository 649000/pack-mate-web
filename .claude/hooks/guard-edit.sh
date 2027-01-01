#!/usr/bin/env bash
# PreToolUse guard for Edit/Write/MultiEdit.
# Blocks edits to generated output, dependencies, secrets, and already-applied
# database migrations. Exit code 2 sends the message back to Claude.

file_path=$(jq -r '.tool_input.file_path // empty')
[ -z "$file_path" ] && exit 0

project_dir="${CLAUDE_PROJECT_DIR:-$(pwd)}"
rel_path="${file_path#"$project_dir"/}"

block() {
  echo "Blocked: $1" >&2
  exit 2
}

case "$rel_path" in
  out/*|coverage/*|.next/*|node_modules/*|test-results/*|playwright-report/*)
    block "$rel_path is generated or vendored. Change the source instead."
    ;;
  .env|.env.*)
    block "$rel_path holds environment config. Edit .env.example instead."
    ;;
  supabase/migrations/*)
    # Applied migrations are immutable. New migrations are allowed.
    if [ -e "$project_dir/$rel_path" ]; then
      block "$rel_path is an existing migration. Add a new migration file instead."
    fi
    ;;
esac

exit 0
