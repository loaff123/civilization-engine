# Civilization Engine · Four histories

[Open Civilization Engine · 在线体验](https://loaff123.github.io/civilization-engine/)

**English** · Choose a household tile. Four histories share the same city until month 24. Change the loan rate to 1% to erase its difference from baseline. Restore 3%, then press **Inspect first difference**. At month 44 inspect the first different posting and the paired balance-sheet legs. Select a metric and a month on any chart. The household, firm, bank and government filters reveal the underlying journal. A colored tile represents a household. Underlining means no lease. A number of cents represents an integer amount. Use Space to play or pause, arrow keys to step and R to reset when outside controls. Reset cancels the current worker.

Live mode uses 20 households for 60 post-branch months and the very same accounting code as the offline experiment. The separate report covers 500 households and twenty post-branch years. These are synthetic experiments. The observed firm collapse is an important model limitation. See [results and failure analysis](REPORT.md), [assumptions and background](MODEL.md) and [rights](NOTICE.txt).

## Build and run

Linux CPU, Node 24.24.0 and Python 3.12.16, no packages to install. Run from this repository. Start with the quick checks, build, then open dist/civilization-engine/index.html. dist/Civilization-Preview.zip contains a self-contained static build. For a project-path test, use the last command and open http://127.0.0.1:8080/civilization-engine/ . Stop with Ctrl+C.

```bash
node tests/check.mjs
python3 build.py
bash tests/reproduce.sh
node trace.mjs 541 rate 97
node trace.mjs 550 productivity 264 H0
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

The quick test writes experiments/small.json with four journals, balances, histories and a shared prefix. The full command regenerates 40 branch shards, 60-month checkpoints, all H0 monthly events, aggregates, independent margin checks, digests and static build. The trace command takes seed 541–550, policy base/rate/housing/productivity, absolute month 25–264 and an optional actor. It writes experiments/trace.json with a reconstructed journal and surrounding states. Resume intact shards with `node run.mjs --resume && python3 summarize.py && node tests/collapse.mjs && sha256sum -c deps/expected.sha256` after the quick test. Rerun from scratch when verifying independently.

Optional `bash tests/reproduce.sh --browser` adds the Qt fixture in tests/qt.sh. It uses system PyQt5 with QtDesigner, QtTest and Slicer 5.12.4's Qt WebEngine 5.15.2 designer widget on software Chromium 83 at 1310×1024 and 390×844. Requires local loopback, no internet.

```mermaid
flowchart TD
  S[Shared history] --> F[Month 24 snapshot]
  F --> A[Four policy branches]
  K[Keyed shocks] --> A
  A --> J[Transaction journal]
  J --> B[Participant balances]
  J --> V[Independent reconciliation]
  B --> V
  V --> R[Verified monthly series]
  R --> T[Selected household]
  T --> J
```

## 中文

点选家庭格子，四条时间线共享前 24 个月。将贷款月利率调到 1%，对照基线，再恢复 3%，点击“查看最早分歧”。默认案例在第 44 月出现第一笔不同分录。选择指标和月份，用部门或家庭筛选原始交易。下划线代表无租约，货币单位为分。空格暂停，方向键单步，R 重置。网页实时重算 20 户的 60 个月分叉。报告另列 500 户、20 年、10 组配对种子的完整实验。部分情景企业全部退出，模型设定和局限见报告，不能据此外推现实政策。

使用 Node 24.24.0 和 Python 3.12.16 标准库。下列命令依次为快速验证、静态构建、完整验证和指定月份重算。打开 dist/civilization-engine/index.html 即可体验，浏览器夹具依赖与分片续跑命令见上文。

```bash
node tests/check.mjs
python3 build.py
bash tests/reproduce.sh
node trace.mjs 541 rate 97
```
