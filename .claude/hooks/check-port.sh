#!/bin/bash
# Claude Codeが、決まったポート以外でサーバーを起動しようとしたら止める（終了コード2で中止になる）
command=$(jq -r '.tool_input.command // ""')

deny() {
  echo "中止：$1 別のポートでは起動せず、.claude/skills/start-servers/scripts/start.sh を使ってください。ポートの競合も、このスクリプトが解消します。" >&2
  exit 2
}

# 値の指定のうち、決まったポートでないものがあるか。引数：指定の形、決まったポート
other_port() {
  grep -oE -- "$1[0-9]+" <<<"$command" | grep -oE '[0-9]+$' | grep -qvx "$2"
}

if grep -qE '(^|[^[:alnum:]_-])(vite|npm (run )?(dev|start))([^[:alnum:]_-]|$)' <<<"$command"; then
  other_port '--port[= ]+' 5173 && deny "フロントエンドは5173番で起動します。"
  grep -qE -- '--(no-strictPort|strictPort[= ]+false)' <<<"$command" && deny "strictPortは解除できません。"
fi

if grep -qE '(bootRun|java .*-jar)' <<<"$command"; then
  other_port '(server\.port|SERVER_PORT)[= ]+' 8080 && deny "バックエンドは8080番で起動します。"
fi

exit 0
