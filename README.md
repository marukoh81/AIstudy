# タスク管理アプリ

タスクをカードとしてリストに並べ、何が未着手で、何が進行中で、何が終わったかをひと目で把握するためのWebアプリです。スクールの課題として制作しています。

利用者は1人で、自分のPCの中だけで動かします。インターネットには公開せず、ログイン機能もありません。

## 目次

- [機能と進み具合](#機能と進み具合)
- [構成](#構成)
- [使っている技術](#使っている技術)
- [資料](#資料)
- [フォルダ構成](#フォルダ構成)
- [準備（最初の1回）](#準備最初の1回)
- [起動](#起動)／[停止](#停止)
- [DBの中を見る](#dbの中を見る)／[テストデータを入れる](#テストデータを入れる)
- [バックアップと復元](#バックアップと復元)
- [API](#api)
- [テスト](#テスト)
- [開発の進め方](#開発の進め方)

## 機能と進み具合

2026年12月27日の時点では、画面でタスクの一覧を見ること、登録すること、内容と状態を変更すること、削除すること、ドラッグ&ドロップやボタンで移動・並べ替えすることができます。検索はAPIからできます。

| 番号 | 機能 | 状況 |
| --- | --- | --- |
| F-01 | 「未着手」「進行中」「完了」の3つのリストに、タスクと件数を表示する | 完成 |
| F-02〜F-04 | タスクを追加・編集・削除する | 完成 |
| F-05、F-06 | ドラッグ&ドロップや編集画面の「状態」で、タスクを移動・並べ替えする | 完成 |
| F-07 | 期限切れを赤、当日を黄色で強調する | 完成 |
| F-08 | 変更をDBへ自動で保存する | 完成 |
| F-09 | ボタンで優先度順・期限順に並べ替える | 完成 |
| F-10 | タイトルの文字、優先度、リストで検索する（APIのみ） | 完成 |

各機能の完了条件は[機能要件](docs/機能要件.md)に、残りの作業は[イシューの一覧](https://github.com/marukoh81/AIstudy/issues)にあります。

画面の動きだけなら、見本の[mock/index.html](mock/index.html)をブラウザで開いても試せます。サーバーは不要で、開き直すと最初の状態に戻ります。

## 構成

次の3つを同じPCの中で動かします。どれも、ほかの端末からは接続できません。

```mermaid
flowchart LR
    B[ブラウザ] -->|画面を開く| V[フロントエンド：Vite<br>5173番]
    V -->|/api への通信を中継| S[バックエンド：Spring Boot<br>8080番]
    S -->|SQL| D[(DB：PostgreSQL<br>5432番、Dockerで起動)]
```

## 使っている技術

2026年12月27日の時点で、実際に使っているバージョンです。

| 分類 | 技術 | バージョン | 用途 |
| --- | --- | --- | --- |
| フロントエンド | React | 19.3.1 | 画面を部品に分けて作る |
| | TypeScript | 7.1.2 | 画面側の言語 |
| | Vite | 8.4.6 | 開発用サーバーとビルド |
| | Tailwind CSS | 4.3.5 | 見た目を整える |
| | dnd-kit（@dnd-kit/core） | 6.3.1 | ドラッグ&ドロップ |
| | Node.js | 26.15.1 | npmとViteを動かす |
| | npm | 11.21.3 | 画面側のパッケージ管理 |
| バックエンド | Java（OpenJDK） | 25.0.5.1 | サーバー側の言語 |
| | Spring Boot | 4.2.1 | APIを作るフレームワーク |
| | Spring Data JPA | 4.2.1 | DBの読み書き |
| | Flyway | 12.11.0 | 表の作成と変更 |
| | Gradle | 9.9.4 | ライブラリの取得、テスト、ビルド |
| DB | PostgreSQL | 18.7 | タスクの保存 |
| | Docker Compose | 5.7.1 | DBの起動 |
| テストと検査 | Vitest | 5.1.2 | 画面側の自動テスト |
| | Testing Library（React用） | 16.3.3 | 画面の部品のテスト |
| | jsdom | 31.3.0 | テスト用のブラウザ環境 |
| | Oxlint | 1.99.0 | 画面側のコードの検査 |
| | oxlint-tsgolint | 7.1.2000 | Oxlintで、型を使った検査をする |
| | Checkstyle | 14.5.0 | サーバー側のコードの書き方の検査 |
| | SpotBugs | 4.10.5 | サーバー側の、不具合になりやすい処理の検査 |
| | JUnit | 6.1.3 | サーバー側の自動テスト |
| 開発ツール | Git | 2.54.0 | バージョン管理 |

選んだ理由と、バージョンの決まり方は[技術スタック](docs/技術スタック.md)にあります。

## 資料

最初に要件定義書を読むと、全体がわかります。

| 資料 | 書いてあること |
| --- | --- |
| [要件定義書](docs/要件定義書.md) | 目的、対象範囲、ユースケース、非機能要件、運用、受入基準 |
| [機能要件](docs/機能要件.md) | 10の機能と完了条件、操作の流れ |
| [画面設計](docs/画面設計.md) | 画面遷移、画面の配置と動き、メッセージ |
| [データベース設計](docs/データベース設計.md) | 入力項目、ER図 |
| [技術スタック](docs/技術スタック.md) | 使う技術と版、選んだ理由 |
| [テスト計画書](docs/テスト計画書.md) | テストの環境、手順、合格の基準、結果の記録 |
| [CLAUDE.md](CLAUDE.md) | 開発の詳しいルール |

## フォルダ構成

```text
.
├── backend/                  サーバー（Spring Boot）
│   ├── src/main/java/        APIとDBの読み書き
│   ├── src/main/resources/   設定と、表を作るSQL（db/migration/）
│   ├── src/test/java/        自動テスト
│   ├── config/               コードの検査の設定
│   ├── dev/                  テストデータ
│   └── compose.yaml          DBを動かすDockerの設定
├── frontend/                 画面（React）
│   └── src/
│       ├── api/              APIとの通信
│       ├── components/       画面の部品
│       └── utils/            期限の判定など
├── docs/                     要件と設計の資料
├── mock/                     動きを確かめるための画面の見本
├── .claude/                  Claude Codeの設定と、起動・品質チェックのスキル
├── .githooks/                開発ルールを確かめるGitフック
└── .github/                  イシューとPRのひな形、自動チェック
```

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

## バックアップと復元

バックアップは、週1回と、プログラムを変更する前に行います。どちらも、画面とサーバーを止め、DBは動かしたまま、`backend`フォルダで実行します。

```sh
kill $(lsof -t -iTCP:8080 -iTCP:5173 -sTCP:LISTEN)   # 画面とサーバーを止める（動いていないときは不要）
docker compose up -d --wait                          # DBが止まっていれば起動する
```

### バックアップを取る

すべての表を1つのファイルに書き出し、ホームフォルダの`taskmanagement-backup`に、日時の付いた名前で保存します。

```sh
mkdir -p ~/taskmanagement-backup
file=~/taskmanagement-backup/$(date +%Y%m%d-%H%M%S).dump
docker compose exec -T db pg_dump -U taskmanagement -d taskmanagement -Fc > "$file" && echo "成功：$file"
```

「成功」とファイル名が表示されれば完了です。表示されなかったときのファイルは、途中までしか書かれていないため使えません。

ファイルには自分のタスクが入るため、GitHubには登録しません。リポジトリの中に置いた場合も、名前が`.dump`で終わるファイルはGitの対象外になります。

### 復元する

**今のタスクは消え、バックアップを取ったときの内容に置き換わります。** 今の内容も残したいときは、先にバックアップを取ります。

1. 保存したファイルの一覧を見ます。

   ```sh
   ls ~/taskmanagement-backup
   ```

2. 使うファイルの名前を指定して、復元します。

   ```sh
   file=~/taskmanagement-backup/20261227-190000.dump
   docker compose exec -T db pg_restore -U taskmanagement -d taskmanagement --clean --if-exists --single-transaction < "$file" && echo "成功"
   ```

   「成功」と表示されれば完了です。途中で失敗したときは、何も変わらず、復元する前の内容が残ります。

3. [起動](#起動)の手順でアプリを開き、タスクの内容と並び順を確かめます。

## API

サーバーを起動した状態で使います。結果はJSONで返ります。

| 呼び出し先 | 内容 |
| --- | --- |
| `GET /api/lists` | 3つのリストと、それぞれのタスクを並び順どおりに返す |
| `GET /api/tasks` | 条件に合うタスクを返す。条件は`keyword`（タイトルの文字）、`priority`（高・中・低）、`listId`（リスト番号）で、どれも省略できる。値が誤っているときは、エラー（400）を返す |
| `POST /api/tasks` | タスクをリストの末尾に登録し、登録した内容を返す（201）。送るJSONの項目は、`listId`（リスト番号）、`title`、`priority`（高・中・低）が必須で、`description`と`dueDate`（`2026-12-31`の形。西暦1年から9999年まで）は省略できる。`title`の前後の空白は除く。値が誤っているときは、登録せずにエラー（400）を返す |
| `PUT /api/tasks/{id}` | タスクの全項目を置き換え、更新した内容を返す。送る項目は登録と同じで、省略した`description`と`dueDate`は空になる。`listId`を変えると、そのリストの末尾へ移る。値が誤っているときは400、タスクがないときは404を返す |
| `PUT /api/tasks/{id}/position` | タスクを、`listId`のリストにある`beforeId`のタスクの前へ移し、移したタスクを返す。`beforeId`が`null`なら末尾へ移す。エラーは更新と同じ |
| `DELETE /api/tasks/{id}` | タスクをDBから完全に削除する（204）。元には戻せない。タスクがないときは404を返す |
| `POST /api/lists/{id}/sort` | リストを1回だけ並べ替え、並べ替えたリストを返す。`key`は`PRIORITY`（優先度順）か`DUE_DATE`（期限順）。値が誤っているときは400、リストがないときは404を返す |

```sh
curl http://localhost:8080/api/lists
curl -G http://localhost:8080/api/tasks --data-urlencode "keyword=書く" --data-urlencode "priority=高"
curl http://localhost:8080/api/tasks -H "Content-Type: application/json" -d '{"listId": 1, "title": "本を読む", "priority": "中"}'
```

## テスト

DBを起動した状態で、`backend`フォルダで実行します。

```sh
./gradlew check   # コードの検査と自動テスト
./gradlew test    # 自動テストだけ
```

コードの検査では、Checkstyle、SpotBugs、コンパイラの警告を調べ、問題が1つでもあれば失敗します。結果は`backend/build/reports/`にHTMLでも出ます。検査だけなら、DBを起動せずに次のコマンドで行えます。

```sh
./gradlew checkstyleMain checkstyleTest spotbugsMain
```

画面側は、`frontend`フォルダで実行します。

```sh
npm test        # 自動テスト（DBとサーバーの起動は不要）
npm run lint    # コードの検査（警告だけでも失敗する）
npm run build   # 型の確認とビルド
```

検査ツールでは見つからない問題や、資料との食い違いを確かめる観点は、[品質チェックのスキル](.claude/skills/quality-check/SKILL.md)にまとめています。Claude Codeに「品質チェックして」と頼むと、この観点で確認します。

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
