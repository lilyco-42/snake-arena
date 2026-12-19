#!/usr/bin/env bash
# Review one contender with an independent agent: reads docs/RUBRIC.md and the
# implementation dir, runs its tests/build, writes review/REVIEW.md + review.json.
# Usage: run_review.sh <reviewer-agent> <id> [timeout]
set -uo pipefail
export TMPDIR="$HOME/.buildtmp/tmp"
mkdir -p "$TMPDIR"

AGENT="${1:?reviewer agent}"; ID="${2:?id}"; TIMEOUT="${3:-1800}"
ROOT="$HOME/code/snake-arena"
WORK="$ROOT/work/$ID"
MODEL="deepseek-v4.1-flash"
OC_MODEL="opencode-go/$MODEL"
OC_KEY="oc_sk_27b7f3725fd6_BMxO3bV0v4AlpyPlT6OF_NYAlgI4rn31"
ENTRY_TOKEN="${ENTRY_TOKEN:-$(cat "$HOME/.buildtmp/relay-entry-token" 2>/dev/null)}"

[ -d "$WORK" ] || { echo "no such work dir: $WORK" >&2; exit 1; }
mkdir -p "$WORK/review" "$ROOT/logs"
export PATH="$HOME/.local/npm-global/bin:$PATH"

PROMPT=$(
  cat "$ROOT/agents/reviewer.md.prompt"
  printf '\n实现目录：%s\n任务规格：%s/TASK.md\n评分标准：%s/docs/RUBRIC.md\n' "$WORK" "$WORK" "$ROOT"
)

START=$(date +%s)
printf 'agent=%s\nid=%s\nkind=review\nmodel=%s\nstarted=%s\n' "$AGENT" "$ID" "$MODEL" "$START" > "$ROOT/logs/rev-$ID.meta"

cd "$WORK" || exit 1
case "$AGENT" in
  opencode)
    mkdir -p "$WORK/.opencode/agent"
    printf -- '---\ndescription: snake reviewer\nmode: primary\npermission:\n  edit: allow\n  bash: allow\n---\n%s\n' "$PROMPT" > "$WORK/.opencode/agent/snake-reviewer.md"
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      opencode run -m "$OC_MODEL" --agent snake-reviewer --auto --title "rev-$ID" "开始评审，先读 RUBRIC 和 TASK。" ;;
  agy)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env AGY_LLM_GATEWAY_URL=http://127.0.0.1:8099 AGY_LLM_GATEWAY_PROXY_URL=http://127.0.0.1:8099 \
        AGY_LLM_GATEWAY_API_KEY="$ENTRY_TOKEN" \
      agy -p "$PROMPT" --dangerously-skip-permissions ;;
  *) echo "unsupported reviewer agent $AGENT" >&2; exit 2 ;;
esac > "$ROOT/logs/rev-$ID.out" 2>&1
CODE=$?
END=$(date +%s)
printf 'exit=%s\nended=%s\nduration_s=%s\n' "$CODE" "$END" "$((END - START))" >> "$ROOT/logs/rev-$ID.meta"
