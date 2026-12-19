#!/usr/bin/env bash
# One contender = (agent tool, persona/focus). Runs headlessly with the same model
# deepseek-v4.1-flash via the opencode-go provider where the tool supports it.
# Usage: run_one.sh <agent> <id> <title> <focus> [timeout]
set -uo pipefail
export TMPDIR="$HOME/.buildtmp/tmp"
mkdir -p "$TMPDIR"

AGENT="${1:?agent}"; ID="${2:?id}"; TITLE="${3:-}"; FOCUS="${4:-}"; TIMEOUT="${5:-1800}"
ROOT="$HOME/code/snake-arena"
WORK="$ROOT/work/$ID"
MODEL="deepseek-v4.1-flash"
OC_MODEL="opencode-go/$MODEL"
OC_KEY="oc_sk_27b7f3725fd6_BMxO3bV0v4AlpyPlT6OF_NYAlgI4rn31"
OC_ANTHROPIC="https://opencode.ai/zen/go"
OC_OPENAI="https://opencode.ai/zen/go/v1"
ENTRY_TOKEN="${ENTRY_TOKEN:-$(cat "$HOME/.buildtmp/relay-entry-token" 2>/dev/null)}"

mkdir -p "$WORK" "$ROOT/logs"
export PATH="$HOME/.local/npm-global/bin:$PATH"
cp "$ROOT/docs/TASK.md" "$WORK/TASK.md"

PROMPT=$(
  cat "$ROOT/agents/builder.md.prompt"
  printf '\n## 你的身份\n你是 %s。\n' "$TITLE"
  [ -n "$FOCUS" ] && printf '\n## 本次侧重点\n%s\n' "$FOCUS"
  printf '\n工作目录（只允许在这里写）：%s\n任务规格：%s/TASK.md\n' "$WORK" "$WORK"
)

START=$(date +%s)
printf 'agent=%s\nid=%s\ntitle=%s\nmodel=%s\nstarted=%s\n' "$AGENT" "$ID" "$TITLE" "$MODEL" "$START" > "$ROOT/logs/$ID.meta"

cd "$WORK" || exit 1
case "$AGENT" in
  opencode)
    mkdir -p "$WORK/.opencode/agent"
    printf -- '---\ndescription: snake builder\nmode: primary\npermission:\n  edit: allow\n  bash: allow\n---\n%s\n' "$PROMPT" > "$WORK/.opencode/agent/snake-builder.md"
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      opencode run -m "$OC_MODEL" --agent snake-builder --auto --title "$ID" "开始工作，先读 TASK.md。" ;;
  claude)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env ANTHROPIC_BASE_URL="$OC_ANTHROPIC" ANTHROPIC_AUTH_TOKEN="$OC_KEY" ANTHROPIC_API_KEY="$OC_KEY" \
      claude --dangerously-skip-permissions -p "$PROMPT" --model "deepseek-v4.1-flash[1m]" ;;
  codex)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env OPENAI_API_KEY="$OC_KEY" \
      codex exec --skip-git-repo-check -C "$WORK" \
        -c "model=\"$MODEL\"" -c 'model_provider="ocgo"' \
        -c 'model_providers.ocgo.name="ocgo"' -c "model_providers.ocgo.base_url=\"$OC_OPENAI\"" \
        -c 'model_providers.ocgo.wire_api="responses"' -c 'model_providers.ocgo.env_key="OPENAI_API_KEY"' \
        -c "model_providers.ocgo.http_headers={\"x-opencode-session\"=\"$ID\"}" \
        --dangerously-bypass-approvals-and-sandbox "$PROMPT" ;;
  lyco)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env OPENAI_API_KEY="$OC_KEY" \
      lyco exec --skip-git-repo-check -C "$WORK" \
        -c "model=\"$MODEL\"" -c 'model_provider="ocgo"' \
        -c 'model_providers.ocgo.name="ocgo"' -c "model_providers.ocgo.base_url=\"$OC_OPENAI\"" \
        -c 'model_providers.ocgo.wire_api="responses"' -c 'model_providers.ocgo.env_key="OPENAI_API_KEY"' \
        -c "model_providers.ocgo.http_headers={\"x-opencode-session\"=\"$ID\"}" \
        -c 'sandbox_mode="danger-full-access"' -c 'approval_policy="never"' \
        "$PROMPT" ;;
  zerostack)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env OPENCODE_API_KEY="$OC_KEY" \
      zerostack -p --provider opencode-go --model "$MODEL" "$PROMPT" < /dev/null ;;
  pi)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      pi -p --provider opencode-go --model "$MODEL" --api-key "$OC_KEY" "$PROMPT" < /dev/null ;;
  copilot)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env COPILOT_PROVIDER_TYPE=openai COPILOT_PROVIDER_BASE_URL=http://127.0.0.1:8099/v1 \
        COPILOT_PROVIDER_API_KEY="$ENTRY_TOKEN" COPILOT_PROVIDER_WIRE_API=completions \
        COPILOT_PROVIDER_MODEL_ID="$MODEL" COPILOT_MODEL="$MODEL" \
      copilot --prompt "$PROMPT" --allow-all-tools ;;
  minimax)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env MINIMAX_API_KEY="$ENTRY_TOKEN" \
      minimax -u http://127.0.0.1:8099/v1 -m "$MODEL" -p "$PROMPT" ;;
  hermes)
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env OPENAI_API_KEY="$ENTRY_TOKEN" OPENAI_BASE_URL=http://127.0.0.1:8099/v1 PYTHONPATH="$HOME/.buildtmp/hermes/hermes-agent" \
      "$HOME/.buildtmp/hermes/venv314/bin/python" -c "from hermes_cli.main import main; main()" \
      -z "$PROMPT" --provider openai -m "$MODEL" --yolo ;;
  agy)
    # agy speaks Google-native /v1beta; the local relay translates it to OpenAI
    # chat completions against zen/go (relay/google-compat.ts). Relay must be up.
    timeout --signal=TERM --kill-after=60 "$TIMEOUT" \
      env AGY_LLM_GATEWAY_URL=http://127.0.0.1:8099 AGY_LLM_GATEWAY_PROXY_URL=http://127.0.0.1:8099 \
        AGY_LLM_GATEWAY_API_KEY="$ENTRY_TOKEN" \
      agy -p "$PROMPT" --dangerously-skip-permissions ;;
  *) echo "unknown agent $AGENT" >&2; exit 2 ;;
esac > "$ROOT/logs/$ID.out" 2>&1
CODE=$?
END=$(date +%s)

printf 'exit=%s\nended=%s\nduration_s=%s\n' "$CODE" "$END" "$((END - START))" >> "$ROOT/logs/$ID.meta"
printf '{"id":"%s","agent":"%s","title":%s,"exit":%d,"start":%d,"end":%d,"duration_s":%d,"ts":"%s"}\n' \
  "$ID" "$AGENT" "$(printf '%s' "$TITLE" | sed 's/"/\\"/g; s/^/"/; s/$/"/')" "$CODE" "$START" "$END" "$((END - START))" \
  "$(date -Iseconds)" >> "$ROOT/logs/state.jsonl"
