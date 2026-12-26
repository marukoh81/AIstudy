# タスク管理アプリ

資料は[要件定義書](docs/要件定義書.md)から読めます。

## 準備（最初の1回）

必要なもの：Java 25、Node.js 26、Docker Desktop

1. Java 25を使えるようにします（macOSでHomebrewを使う場合）。

   ```sh
   brew install openjdk@25
   echo 'export JAVA_HOME="$(brew --prefix openjdk@25)/libexec/openjdk.jdk/Contents/Home"' >> ~/.zshrc
   ```

   ターミナルを開き直すと反映されます。

2. DBの設定ファイルを作り、`.env`の中の`POSTGRES_PASSWORD`を書き換えます。`.env`がすでにある場合は不要です。

   ```sh
   cd backend
   cp -n .env.example .env
   ```

   `.env`はGitHubに登録しません。パスワードはDBを最初に起動したときに決まり、後から`.env`だけを変えると接続できなくなります。

3. Node.js 26を入れ、画面側のライブラリを取得します。

   ```sh
   brew install node@26
   cd frontend
   npm ci
   ```

4. 開発に参加する場合は、ルールを確認するGitフックを有効にします。リポジトリのフォルダで実行します。

   ```sh
   git config core.hooksPath .githooks
   ```

## 起動

### まとめて起動する（macOS）

リポジトリのフォルダで実行します。DB、サーバー、画面が裏側で起動します。Docker Desktopが止まっていれば、それも起動します。

```sh
.claude/skills/start-servers/scripts/start.sh
```

サーバーは8080番、画面は5173番のポートで必ず起動します。**ほかのアプリがこのポートを使っている場合は、そのアプリを止めます。** 止めたものは画面に表示されます。

### 1つずつ起動する

Docker Desktopを起動してから、`backend`フォルダで実行します。

```sh
docker compose up -d --wait   # DBを起動
./gradlew bootRun             # サーバーを起動
```

`Started BackendApplication`と表示されれば、DBへの接続も成功しています。

続けて、別のターミナルを開き、`frontend`フォルダで画面を起動します。

```sh
npm run dev
```

ブラウザで http://localhost:5173 を開きます。画面からAPIへの通信は、サーバー（8080番）へ中継されます。

## 停止

1. 画面とサーバーを動かしているターミナルで、それぞれ`Ctrl + C`を押します。
   まとめて起動した場合は、代わりに次のコマンドで止めます。

   ```sh
   kill $(lsof -t -iTCP:8080 -iTCP:5173 -sTCP:LISTEN)
   ```

2. `backend`フォルダで`docker compose stop`を実行し、DBを止めます。

`docker compose down`でもデータは残りますが、**`-v`を付けるとDBのデータがすべて消えます。**

## DBの中を見る

`backend`フォルダで実行します。`\dt`で表の一覧、`\q`で終了です。

```sh
docker compose exec db psql -U taskmanagement -d taskmanagement
```

## テストデータを入れる

`backend`フォルダで実行します。確認用のタスクが8件入ります。タスクが1件でもあるときは、何も登録しません。先にサーバーを1回起動し、表を作っておく必要があります。

```sh
docker compose exec -T db psql -U taskmanagement -d taskmanagement < dev/test-data.sql
```

## API

サーバーを起動した状態で使います。結果はJSONで返ります。

| 呼び出し先 | 内容 |
| --- | --- |
| `GET /api/lists` | 3つのリストと、それぞれのタスクを並び順どおりに返す |
| `GET /api/tasks` | 条件に合うタスクを返す。条件は`keyword`（タイトルの文字）、`priority`（高・中・低）、`listId`（リスト番号）で、どれも省略できる |

```sh
curl http://localhost:8080/api/lists
curl -G http://localhost:8080/api/tasks --data-urlencode "keyword=書く" --data-urlencode "priority=高"
```

## テスト

DBを起動した状態で、`backend`フォルダで実行します。

```sh
./gradlew test
```

画面側は、`frontend`フォルダで実行します。

```sh
npm test        # 自動テスト（DBとサーバーの起動は不要）
npm run lint    # コードの検査
npm run build   # 型の確認とビルド
```

## 開発の進め方

すべての変更は、イシュー、ブランチ、プルリクエスト（PR）の順に進めます。`main`へ直接プッシュすることはできません。

1. GitHubでイシューを作ります。
2. 最新の`main`から、`種類/イシュー番号-内容`という名前のブランチを作ります。種類は`feature`（機能）、`fix`（修正）、`docs`（資料）、`chore`（設定など）の4つです。

   ```sh
   git fetch origin
   git switch -c feature/12-task-api --no-track origin/main
   ```

3. 変更をコミットしてプッシュし、`main`へのPRを作ります。本文に`Closes #12`のようにイシュー番号を書きます。
4. 自動チェック（`pr-rules`）が成功したらマージします。イシューは自動で閉じ、GitHub上のブランチも自動で削除されます。次のコマンドでマージすると、手元のブランチも一緒に削除されます。

   ```sh
   gh pr merge 番号 --merge --delete-branch
   ```

詳しいルールは[CLAUDE.md](CLAUDE.md)にあります。
