#!/usr/bin/env bash
# PostToolUse hook for Edit/Write/MultiEdit.
# Formats the edited file with Prettier, then lints TypeScript/JavaScript with
# ESLint. Lint errors exit with code 2 so Claude sees them and can fix them.

file_path=$(jq -r '.tool_input.file_path // empty')
[ -z "$file_path" ] && exit 0
[ -f "$file_path" ] || exit 0

project_dir="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$project_dir" || exit 0

rel_path="${file_path#"$project_dir"/}"

case "$rel_path" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.css|*.json)
    ;;
  *)
    exit 0
    ;;
esac

npx --no-install prettier --write --log-level warn "$rel_path" >/dev/null 2>&1

case "$rel_path" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs)
    lint_output=$(npx --no-install eslint "$rel_path" 2>&1)
    if [ $? -ne 0 ]; then
      echo "ESLint reported problems in $rel_path:" >&2
      echo "$lint_output" >&2
      exit 2
    fi
    ;;
esac

exit 0
