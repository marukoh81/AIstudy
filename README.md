# タスク管理アプリ

資料は[要件定義書](docs/要件定義書.md)から読めます。

## 準備（最初の1回）

必要なもの：Java 25、Docker Desktop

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

## 起動

Docker Desktopを起動してから、`backend`フォルダで実行します。

```sh
docker compose up -d --wait   # DBを起動
./gradlew bootRun             # サーバーを起動
```

`Started BackendApplication`と表示されれば、DBへの接続も成功しています。

## 停止

1. サーバーを動かしているターミナルで`Ctrl + C`を押します。
2. `backend`フォルダで`docker compose stop`を実行し、DBを止めます。

`docker compose down`でもデータは残りますが、**`-v`を付けるとDBのデータがすべて消えます。**

## DBの中を見る

`backend`フォルダで実行します。`\dt`で表の一覧、`\q`で終了です。

```sh
docker compose exec db psql -U taskmanagement -d taskmanagement
```

## テスト

DBを起動した状態で、`backend`フォルダで実行します。

```sh
./gradlew test
```
