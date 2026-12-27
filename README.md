# 女子バレーリーグ日報

女子バレーボールの8チームと選手たちを、ファンとして毎日追いかけるページです。リーグ全体の結果に加えて、「汐見ウェーブス」は監督の判断や選手の日記まで詳しく追えます。
毎朝6時17分（日本時間）に、Cloudflare の Worker が GitHub Actions を起動します。Actions が1日分（特性の目覚め、監督の決断、試合、記事）を計算して Cloudflare R2 に保存し、Cloudflare Pages のページを更新します。

## 日報(紙面)

- 「日報」は、1日1枚のスポーツ新聞の形です。`src/paper.js` が4試合から一番のニュースを選び、見出しと記事を組みます。`src/clubs.js` は、チームごとの記事と監督の談話を作ります。どちらもAIは使わず、結果にも影響しません。
- 画面は `site/paper.js` と `site/paper.css` です。写真は、観戦用の記録から `watch.html?photo=点の番号,接触の番号` がその場で描きます。

## 役割と能力

- 新しい選手は、能力の配分と身長が決まっているだけで、役割(ポジション)を持ちません。5つの能力の合計は、全員同じ300です。
- 役割は監督が決めます。獲得するときと1周（7試合）の終わりに、能力・身長・監督の好み・チームに足りない役割から選びます。転向した選手は、慣れるまで(8試合ほど)力が下がります。
- 総合力(役割で使う能力に重みを付けた平均)は、監督の判断のためだけに使います。使う能力が少ない役割ほど高く出て、役割どうしでは比べられないので、画面には数字を出しません。
- ここの決まりは `src/roles.js` にまとまっています。

## 特性
- 能力が上がるのは、特性に目覚めたときだけです。全8チームの全選手（けが人・控えも）が、毎日5%の確率で目覚めます。上がる能力は役割に関係なくランダムで、大きさは +1〜30 です（割合は `src/tokusei.js` の `TABLE`）。
- 持てるのは4つまで。5つ目からは、一番低い特性より高いときだけ入れ替わります。同じ能力を重ねて持てます。
- 数は能力の値に足して保存し、内訳を選手の `bg` に持ちます。能力に上限はありません。移籍しても特性は残ります。
- シリーズが進んでも、新しい選手の強さは変わりません。特定のチームだけが強くなり続けないように、力の差が大きい交換は相手が断り、年俸枠は相手の年俸の平均に合わせ、ほかのチームも1周ごとに補強します。

## シリーズ
- 8チームの総当たりを4周する28試合で、1シリーズです。1日1節で、そのあと総括の日を1日はさみます（合わせて29日）。昇格と降格はありません。何周するかは `engine/club.js` の `LAPS` です。
- 1周（7試合）の終わりに、賞金、補強、転向、監督への信頼が動きます。監督の交代、次の方針、特別試合は、シリーズの終わりだけです。
- 数え方は2つあります。`G.season` は何シリーズ目か、`C.lap(G)` は初めから数えて何周目かです。「1周に1回」の決まりには `C.lap(G)` を使います。
- 優勝は、残り試合を全部勝っても勝ち数で並べなくなった日に決まります（`src/league.js` の `clinch`）。
- 7試合で1期だったころのデータは、`src/series.js` が直します。

## 調子
- 全8チームの全選手が、調子の波を持ちます。型は5つで、振れ幅は 大波±12・長い波±10・標準±8・小刻み±6・安定±5 です。個性とは関係なく決まります（`src/choushi.js` の `TYPE`）。
- 型・周期・始まりの位置は、選手の番号（`pid`）とゲームの種（`W.seed`）から計算します。保存しないので、`TYPE` や計算を変えると、全員の波が変わります。
- 波の値は、その日の試合の間だけ5つの能力すべてに足します。記録する能力は変えません。監督は、調子の半分を力に足して先発を選びます（セッターは除く）。
- 言葉は、+7以上が絶好調、+3以上が好調、-3以下が不調、-7以下が絶不調です（`site/app.js` の `lv` も同じ境目）。その日の値を、選手の記録（`log`）の最後に残します。

## 本番と開発
| | ブランチ | ページ | 表示する版 |
|---|---|---|---|
| 本番 | `master` | https://bervolia.pages.dev/ | 最新のリリース（例: `v0.1.0`） |
| 開発 | `develop` | https://develop.bervolia.pages.dev/ | 次に出す予定の版（例: `v0.2.0-dev`） |

どちらも毎朝1日進みます。データは別々で、分けた時点までは同じです。それぞれのブランチのプログラムで動くので、開発の変更はリリースするまで本番に入りません。

### リリースする
1. 作業ブランチを `develop` から切り、`develop` 宛ての PR で取り込む。新しい機能の PR には `enhancement` のラベルを付ける
2. 開発のページで確かめる
3. `develop` から `master` への PR を作る。「PRの確認」に、リリースする版が出る
4. **Create a merge commit** でマージする。本番のページが新しくなり、タグと GitHub の Release が自動で付く（`develop` は消さない）

版はタグ（`vX.Y.Z`）だけで持ち、`tools/version.py` が決めます。前のリリースのあとに取り込んだ PR に `enhancement` が1つでもあれば2つ目の数字を、なければ3つ目の数字を上げます。リリース PR の本文に `バージョン: v1.0.0` と1行書けば、その版になります。

## Cloudflareの設定（1回だけ）
トークンの値は、下の設定画面にだけ入れます。ファイルやチャットには書きません。

1. **Cloudflare の API トークンを作る。** 対象は使うアカウントだけ、権限は Account の「Cloudflare Pages: Edit」「Workers Scripts: Edit」「Workers R2 Storage: Edit」
2. **GitHub に登録する。** Settings → Secrets and variables → Actions
   | 種類 | 名前 | 値 |
   |---|---|---|
   | Secret | `CLOUDFLARE_API_TOKEN` | 1 のトークン |
   | Variable か Secret | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare のアカウント ID |
   | Variable（任意） | `CLOUDFLARE_PAGES_PROJECT` | Pages のプロジェクト名。省略すると `bervolia` |
3. **Actions で「Workerをデプロイ」と「日報を更新」を動かす。** Pages のプロジェクトと R2 のバケット `bervolia-state` は自動で作られ、アドレスは「日報を更新」の Summary に出る
4. **GitHub のトークンを作る。** Settings → Developer settings → Fine-grained tokens。対象に `bervolia` を入れ、権限は「Actions: Read and write」だけにする。今は andarigo の Worker と同じトークンを使っている
5. **Worker に登録する。** Cloudflare の Workers & Pages → `bervolia-scheduler` → Settings → Variables and Secrets で、種類を Secret、名前を `GITHUB_TOKEN` にして 4 の値を入れる

### トークンを作り直す
期限まで30日を切ると、Issue で知らせが来ます。GitHub の Fine-grained tokens で Regenerate token を押し、新しい値を上の 5 と同じ場所と、andarigo の Worker の両方に入れ直してから、Issue を閉じます。

### 更新が止まったとき
Actions に朝の「日報を更新」がなければ、Cloudflare の Worker の Observability でログを見ます。
- `HTTP 401`: GitHub のトークンが切れている
- `HTTP 403`・`404`: トークンの権限か対象のリポジトリが違う

直すまでは、Actions から「日報を更新」を手で動かせます。飛んだ日は、次の実行でまとめて追いつきます（1回に最大14日）。

## データの保存先
R2 のバケット `bervolia-state` の `master/`（本番）と `develop/`（開発）に、それぞれ `latest.tar.gz`（最新）と `snapshots/`（1日ごとの控え）を置きます。中身は `data/` と `site/data/` で、Git には入れません。

前の日に戻すときは、Cloudflare の R2 の画面で、戻したい控えをダウンロードし、名前を `latest.tar.gz` にして上書きします。`latest.tar.gz` がなくなったときは、最初からやり直さないように、更新は止まります。

### 観戦の記録
試合の全プレーを `replays/日付.tar` に1日1回だけ置き、控えには入れません。4試合で約60KBです。ページに載せるのは直近365日分（`src/daily.js` の `KEEP`）で、古い記録も R2 には残ります。

## 1日の流れ
| 日 | 内容 |
|---|---|
| 1〜28日目 | 特性の目覚め → 出来事への対応 → 移籍とスカウト → 伝授 → 練習（疲れを抜く） → 先発決め → 試合 → 記事 |
| 7・14・21日目の終わり | 賞金、補強、転向、監督への信頼 |
| 29日目 | 特性の目覚め、シリーズの総括、伝説チームとの特別試合、監督の評価、次のシリーズの方針 |

## ファイル
| 場所 | 役割 |
|---|---|
| `engine/` | 試合、移籍、出来事の計算 |
| `src/manager.js` | 監督の判断。AI監督にするときはここを替える |
| `src/tokusei.js` | 特性。目覚める確率、大きさの割合、入れ替え |
| `src/series.js` | 7試合で1期だったころのデータを直す |
| `src/choushi.js` | 調子の波。型、周期、監督が調子をどれだけ見るか |
| `src/writer.js` | 記事、監督の言葉、選手の日記。AI記事にするときはここを替える |
| `src/day.js` | 1日を進める |
| `src/league.js` | ほかの3試合の計算、全チームの成績、移籍とけが、リーグの記事 |
| `src/replay.js` | 試合の全プレーを観戦用に記録する |
| `src/daily.js` | 日付の管理と保存 |
| `src/people.js` | 新しい選手の名前と出身国、外国人枠(1チーム2人まで) |
| `src/names.js` | 名前の置き換え。前のひらがなの名前で保存されたデータを、今の名前に直す |
| `src/game.js` | 難しさの調整（ランクごとの強さ、年俸枠） |
| `cloudflare/` | 毎朝の起動をする Worker、R2 とのやり取り、ページを送る処理 |
| `tools/version.py` | 版を決める |
| `.github/workflows/claude.yml` | Issue・PR のコメントから Claude に作業を頼む。動かせるのはリポジトリの持ち主だけで、Cloudflare の認証は渡さない |
| `.claude/` | Claude が従う開発ルール。このリポジトリだけの決まりは `CLAUDE.md` |
| `site/` | 表示するページ。`site/data/` は自動で作られる |
| `site/guide.js` | 手引きのページ。数字は測った結果を書き込んだもので、自動では変わらない。試合や特性の計算を変えたら測り直して直す |
| `site/art/`・`site/art.js` | 選手の絵と背景（`bg0`〜`bg7` は8チームの分、`bg8`〜`bg11` は予備の夜桜・藤・牡丹・すすき）。選手名で結び付け、絵のない選手は影の形で出す |
| `tools/art.py` | 選手の絵を縮めて `site/art/` に取り込む。絵を足すときに `python3 tools/art.py <絵のフォルダー>` で使う（Pillow が要る） |
| `site/watch.html` | 試合の観戦（`watch.js` が再生、`motion.js` が選手の動き） |
| `data/state.json` | 世界の状態（R2 から取得する） |

## コメントから Claude に頼む
Issue・PR のコメントに `@claude` と書くと、GitHub Actions の中で Claude が作業します（`.github/workflows/claude.yml`）。

1. **頼む。** Issue に目的と作業の内容を書き、Label（`enhancement`・`fix` など）を1つ以上付けて、コメントで `@claude この Issue を進めて` と頼む。Claude は調査結果と方針をコメントして止まる（コードはまだ変えない）
2. **承認する。** 方針でよければ `@claude 承認。進めて` とコメントする。Claude が PR を作り、レビューと対応、CI の確認まで進めて、結果をまとめてコメントする
3. **マージする。** まとめを読み、問題がなければ人がマージする（Claude はマージしない）

- **PR ができたあとの直し**は、その PR に `@claude` を付けてコメントで頼みます。前の依頼が終わってから、頼みたいことを1回のコメントにまとめます（依頼は1つずつ順に動き、途中で次を頼むと止まることがあります）。
- **動かせるのはリポジトリの持ち主だけ**です。ほかの人のコメントでは動きません。`@claude` の前後には半角の空白を入れます。

### Claude が動かないとき
Actions の「Claude」の実行（https://github.com/ot-nemoto/bervolia/actions/workflows/claude.yml ）で、コメントを書いた時刻の実行を見ます。Claude 自身のコメントでも灰色（Skipped）の実行が増えるので、赤・黄・緑の実行を先に見ます。

赤（失敗）のとき、`Check the mention` が失敗していれば `@claude` の前後の空白を、`was updated after the trigger` と出ていれば依頼の重なりを直して、もう一度コメントします。どちらでもなければ、Claude 用のトークンの期限切れを疑い、作り直します。
1. Claude Code の入ったターミナルで `claude setup-token` を実行し、新しいトークンを表示する
2. Settings → Secrets and variables → Actions で、Secret `CLAUDE_CODE_OAUTH_TOKEN` を新しい値に更新する（値はファイルやチャットに書かない）

## 手元で試す
```bash
npm test
```
```bash
npm run daily
```
`node test/long.js a b` で、保存せずに1年分を試せます。
