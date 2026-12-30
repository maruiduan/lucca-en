# lucca-en — en.lucca.top

Five English speech-shadowing lessons (Jobs and four TED talks), easier to harder, roughly CET-4. Live site: https://en.lucca.top/

## Layout
- `site/` — editable source (unstamped)
- `scripts/stamp_static.py` — builds hashed `dist/`
- `scripts/upload_oss.py` — uploads `dist/` to OSS bucket `lucca-en` (Hong Kong)
- CI on `master` stamps and deploys

## Local
```bash
python3 scripts/stamp_static.py site dist
OSS_ACCESS_KEY_ID=… OSS_ACCESS_KEY_SECRET=… python3 scripts/upload_oss.py dist lucca-en
```

## Secrets
Repo secrets `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET` must be able to **write** `lucca-en` (oss-cn-hongkong). Until the RAM policy grants write, deploy will fail with AccessDenied — that is expected.

## Credits
See lesson pages; TED talks are CC BY-NC-ND; Jobs audio from archive.org (timing-aligned). Non-commercial site.

## 逻辑回归检查

提交前执行（Node.js 20+，无额外 npm 依赖；部署工作流也会在打包、上传前执行）。发往 `master` 的 pull request 由 `.github/workflows/pr-audit.yml` 跑同一套逻辑测试和 `upload_oss.py --check`。合并进 `master` 后仍由 `.github/workflows/deploy-oss.yml` 部署。

```bash
node --check site/assets/lesson.js
node --test tests/logic-regression.cjs
```

覆盖数字词听写判分、麦克风权限等待取消/去重、录音停止异步状态隔离、切换页面抑制旧录音播放，以及录音失败释放麦克风。测试直接加载生产函数，以模拟媒体接口运行，不使用真实麦克风。

## 浏览器回归与产物检查

需要 Node.js 20+（CI 使用 24.24.0）、Python 3.12。两个工作流都会检查源码与带哈希的构建产物。以下命令在仓库根目录运行，无需 OSS 凭据。

```bash
npm ci
npx playwright install --with-deps chromium
python3 scripts/upload_oss.py --check
python3 tests/upload_oss_test.py
python3 scripts/stamp_static.py site dist
python3 scripts/upload_oss.py --check-dist dist
npm run test:browser
SITE_ROOT=dist npm run test:browser
```

已有 Chrome 时可跳过浏览器安装，在运行测试前设置 `export CHROMIUM_PATH=/usr/bin/google-chrome`。默认使用 Playwright 配套的 Chromium 和 `site/`。脚本自行启动本地 HTTP 服务，拦截外部请求。

- `node tests/lesson-regression.cjs` 使用模拟播放器与麦克风，检查听写重判、录音和对比播放取消、异常进度恢复及五篇课程的全部步骤。
- `node tests/e2e-regression.cjs` 使用本站 MP3，检查首页导航、播放和循环、字幕、听写、进度和生词跨标签页读取、损坏数据恢复以及手机和桌面布局。
- `--check-dist` 检查页面、资源哈希、音频和本地引用。上传前会自动执行同样的检查。

## 字体子集

`site/assets/fonts/` 随站发布 Lucca Title（Noto Serif SC 400）和 Lucca English（Andika Regular 6.101，含音标）。两者均按 OFL 1.1 分发，版权和许可见同目录的 `licenses/`。常规盖戳和部署直接使用已提交的 WOFF2，无需下载或安装字体。

改动标题、演讲或词表后，可用以下命令重新生成。首次运行会把原包下载到站点外的缓存，校验 `scripts/fonts.lock.json` 中的 SHA-256。已有缓存时可离线运行。使用 `--check` 只比对生成结果，不修改站点。

```bash
python3 -m venv /tmp/lucca-en-font-tools
/tmp/lucca-en-font-tools/bin/python -m pip install -r scripts/requirements-fonts.txt
/tmp/lucca-en-font-tools/bin/python scripts/build_fonts.py /tmp/lucca-en-fonts
/tmp/lucca-en-font-tools/bin/python scripts/build_fonts.py /tmp/lucca-en-fonts --check
```
