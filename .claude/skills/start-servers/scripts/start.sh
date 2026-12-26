#!/bin/bash
# DB、バックエンド（8080番）、フロントエンド（5173番）を、必ず決まったポートで起動する。
# ポートを使っているものがあれば、止めてから起動する。
#
# 使い方：start.sh [backend|frontend]（省略すると両方）
set -u

BACKEND_PORT=8080
FRONTEND_PORT=5173
ROOT=$(cd "$(dirname "$0")/../../../.." && pwd)
BACKEND_LOG=${ROOT}/backend/build/server.log
FRONTEND_LOG=${ROOT}/frontend/dev-server.log # frontend/.gitignoreの*.logで、Gitの対象外

target=${1:-all}
case "${target}" in
  all | backend | frontend) ;;
  *) echo "使い方：$0 [backend|frontend]" >&2; exit 1 ;;
esac

fail() {
  echo "エラー：$1" >&2
  if [ -n "${2:-}" ] && [ -f "$2" ]; then
    echo "--- $2 の末尾 ---" >&2
    tail -30 "$2" >&2
  fi
  exit 1
}

# 指定したポートで待ち受けているプロセスの番号。Docker本体は除く（止めるとDBも止まるため）
listeners() {
  local pid
  for pid in $(lsof -tnP -iTCP:"$1" -sTCP:LISTEN 2>/dev/null); do
    case "$(ps -o comm= -p "${pid}")" in
      *[Dd]ocker*) ;;
      *) echo "${pid}" ;;
    esac
  done
}

# ポートを空ける
free_port() {
  local port=$1 pid name id i
  # コンテナが使っている場合は、そのコンテナだけを止める
  for id in $(docker ps -q --filter "publish=${port}" 2>/dev/null); do
    name=$(docker inspect -f '{{.Name}}' "${id}")
    echo "${port}番を使っているコンテナを停止：${name#/}"
    docker stop "${id}" >/dev/null || fail "コンテナ ${name#/} を停止できません。"
  done

  for pid in $(listeners "${port}"); do
    echo "${port}番を使っているプロセスを停止：${pid} $(ps -o command= -p "${pid}" | cut -c1-120)"
    kill "${pid}" 2>/dev/null
    for i in $(seq 20); do
      kill -0 "${pid}" 2>/dev/null || break
      sleep 0.5
    done
    if kill -0 "${pid}" 2>/dev/null; then
      echo "10秒待っても終了しないため、強制終了：${pid}"
      kill -9 "${pid}" 2>/dev/null
      sleep 0.5
    fi
  done

  if lsof -tnP -iTCP:"${port}" -sTCP:LISTEN >/dev/null 2>&1; then
    lsof -nP -iTCP:"${port}" -sTCP:LISTEN >&2
    fail "${port}番を空けられません。"
  fi
}

# 応答を待つ。引数：URL、起動したプロセスの番号、記録のファイル
wait_for() {
  local i
  for i in $(seq 120); do
    curl -sf -m 5 -o /dev/null "$1" && return
    kill -0 "$2" 2>/dev/null || fail "起動に失敗しました。" "$3"
    sleep 1
  done
  fail "$1 が応答しません。" "$3"
}

start_db() {
  local i
  if ! docker info >/dev/null 2>&1; then
    echo "Docker Desktopを起動"
    open -a Docker || fail "Docker Desktopを起動できません。"
    for i in $(seq 90); do
      docker info >/dev/null 2>&1 && break
      sleep 1
    done
  fi
  # 5432番の競合は、ほかのDBのデータを守るため、止めずに知らせる
  (cd "${ROOT}/backend" && docker compose --progress quiet up -d --wait) >/dev/null ||
    fail "DBを起動できません。5432番を使っているものがあれば、止めてよいかユーザーに確認してください。"
  echo "DB：127.0.0.1:5432"
}

start_backend() {
  if ! "${JAVA_HOME:-/nonexistent}/bin/java" -version >/dev/null 2>&1; then
    JAVA_HOME=$(brew --prefix openjdk@25 2>/dev/null)/libexec/openjdk.jdk/Contents/Home
    [ -x "${JAVA_HOME}/bin/java" ] || fail "Java 25が見つかりません。READMEの「準備」を確認してください。"
    export JAVA_HOME
  fi
  free_port ${BACKEND_PORT}
  mkdir -p "$(dirname "${BACKEND_LOG}")"
  cd "${ROOT}/backend" || exit 1
  # 環境変数でポートが変わるのを防ぐ
  env -u SERVER_PORT nohup ./gradlew bootRun --console=plain >"${BACKEND_LOG}" 2>&1 </dev/null &
  wait_for "http://127.0.0.1:${BACKEND_PORT}/api/lists" $! "${BACKEND_LOG}"
  echo "バックエンド：http://localhost:${BACKEND_PORT} （記録：${BACKEND_LOG}）"
}

start_frontend() {
  cd "${ROOT}/frontend" || exit 1
  [ -d node_modules ] || npm ci || fail "画面側のライブラリを取得できません。"
  free_port ${FRONTEND_PORT}
  nohup npm run dev >"${FRONTEND_LOG}" 2>&1 </dev/null &
  wait_for "http://127.0.0.1:${FRONTEND_PORT}/" $! "${FRONTEND_LOG}"
  echo "フロントエンド：http://localhost:${FRONTEND_PORT} （記録：${FRONTEND_LOG}）"
  if curl -sf -m 5 -o /dev/null "http://127.0.0.1:${FRONTEND_PORT}/api/lists"; then
    echo "画面からAPIへの通信：成功"
  elif [ "${target}" = all ]; then
    fail "画面からAPIへ通信できません。" "${FRONTEND_LOG}"
  else
    echo "注意：バックエンドが動いていないため、画面にタスクは表示されません。"
  fi
}

if [ "${target}" != frontend ]; then
  start_db
  start_backend
fi
if [ "${target}" != backend ]; then
  start_frontend
fi
