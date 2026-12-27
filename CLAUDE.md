# タスク管理アプリ

要件と設計は[docs/要件定義書.md](docs/要件定義書.md)、起動方法は[README.md](README.md)を参照する。

## 開発の進め方（必ず守る）

ファイルを変える作業は、1行の修正や資料の変更も含めて、すべて次の順で進める。調査や質問への回答だけなら不要。

1. **イシューを用意する。** `gh issue list`で合うものを探し、なければ作る。ファイルを変える前に行う。
2. **ブランチを作る。** 最新の`origin/main`から、1つのイシューにつき1つ作る。
3. **コミットしてプッシュする。** ユーザーに頼まれたときに行う。
4. **プルリクエスト（PR）を作る。** ユーザーに頼まれたときに行う。本文に`Closes #イシュー番号`を書く。
5. **マージする。** ユーザーに頼まれたときだけ行う。`pr-rules`のチェックが成功していることを先に確認し、必ず`--delete-branch`を付けて、GitHubと手元の両方のブランチを削除する。

```sh
gh issue create --title "タイトル" --label enhancement --body "目的、やること、完了条件、関連する要件"
git fetch origin
git switch -c feature/12-task-api --no-track origin/main
git push -u origin HEAD
gh pr create --base main --title "タイトル" --body "Closes #12 と、変更内容、確認したこと"
gh pr checks 番号
gh pr merge 番号 --merge --delete-branch
```

### ブランチ名

`種類/イシュー番号-内容`とする。内容は英小文字、数字、ハイフンだけで書く。

| 種類 | 使う作業 | イシューのラベル |
| --- | --- | --- |
| `feature` | 機能の追加や変更 | `enhancement` |
| `fix` | 不具合の修正 | `bug` |
| `docs` | 資料だけの変更 | `documentation` |
| `chore` | 設定や運用など、上のどれでもない作業 | `chore` |

### 禁止すること

- `main`で直接コミットする、`main`へ直接プッシュする
- マージ済みのブランチを使い回す
- `--no-verify`、`core.hooksPath`の変更、強制プッシュなどで、ルールの確認を避ける
- `main`のルールセットや`pr-rules`のチェックを、解除したり緩めたりする（ルールの変更自体を頼まれた場合は、イシューを作って進める）

ルールに合わない作業を頼まれたときは、始める前にそのことを伝え、ルールに沿った進め方を示す。

### 仕組み

- 手元：`.githooks/`のGitフック。`git config core.hooksPath`の結果が`.githooks`でなければ、`git config core.hooksPath .githooks`を実行する。
- GitHub：`.github/workflows/pr-rules.yml`のチェックと、`main`のルールセット。

ブランチ名の形式を変えるときは、`.githooks/`の2つのファイル、`pr-rules.yml`、この資料、READMEをそろえて直す。

## サーバーの起動（必ず守る）

サーバーを起動・再起動するときは、必ず`start-servers`スキルを使う。`./gradlew bootRun`や`npm run dev`は直接実行しない。

- バックエンドは8080番、フロントエンドは5173番で必ず起動する。一時的な確認でも、別のポートは使わない。
- ポートが使われていたら、使っているものを止めて、同じポートで起動する。DBの5432番だけは止めずに、ユーザーに確認する。

手順と詳しい決まりは[スキル](.claude/skills/start-servers/SKILL.md)に書く。別のポートを指定した起動は、`.claude/hooks/check-port.sh`が実行前に止める。このフックを避けたり、外したりしない。

## 品質チェック

品質の確認やレビューを頼まれたときと、コードを変えてPRを作る前は、`quality-check`スキルを使う。確認する観点と報告のしかたは[スキル](.claude/skills/quality-check/SKILL.md)に書く。
