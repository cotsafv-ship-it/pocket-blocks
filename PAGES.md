# Hosting Pocket Blocks on GitHub Pages

The [Publish Pocket Blocks workflow](https://github.com/cotsafv-ship-it/pocket-blocks/actions/workflows/pages.yml) builds the editor on pushes to `main`, including merged pull requests. Branches under review stay separate. A manual run on `main` can republish the current version without changing a file.

## One-time setup

1. Open [Settings → Pages](https://github.com/cotsafv-ship-it/pocket-blocks/settings/pages). Under **Build and deployment**, choose **GitHub Actions** as the source. Skip the suggested templates. Private repositories require a [plan with Pages support](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages). The published editor will be public on this personal account.
2. Open the workflow above, choose **Run workflow**, select `main` and run it. The default is Windows Server 2025. If the hosted runner queue stalls, select Ubuntu 24.04 for a manual run. Future pushes trigger it automatically.
3. Check that **deploy** and **verify** succeeded. Open the URL in the deployment summary and bookmark it. The default project URL is [cotsafv-ship-it.github.io/pocket-blocks/](https://cotsafv-ship-it.github.io/pocket-blocks/).

If Pages is off, the workflow reports a warning and skips publication. You can still open the run, download the single **PocketBlocks.html** artifact and open it directly. The separate Pocket Blocks checks workflow continues to provide the complete offline bundle and firmware examples.

## What runs online

The editor, examples, simulator and C++ sketch export work in the browser. Projects stay in browser storage. Use Export in the old editor and Import on the new site to transfer a project between origins. For building firmware or uploading over USB, follow [XIAO.md](XIAO.md) and open the local helper URL.

## Maintenance

The workflow runs `npm run build`, copies the self-contained HTML to `index.html` and keeps the attribution file. It runs the Chrome suite over HTTP at `/pocket-blocks/` before publishing. The inline bundle avoids root-relative Vite asset paths. Keep helper files, firmware and source files out of the Pages artifact. Only the deployment job has Pages write access.

## Verify the published version

Open [revision.txt](https://cotsafv-ship-it.github.io/pocket-blocks/revision.txt) to see the deployed commit. Each successful deployment starts a fresh Chrome session on the public URL. The verify job checks the revision embedded in the HTML, runs the game, presses ArrowLeft and records the resulting movement. Look for the coordinates in the run summary and the live-editor.png screenshot in the artifacts. A newer push supersedes an older pending build.
