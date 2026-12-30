# Contributing to NABOOT

## Choose a starting point

- **Test a screen.** Follow the [prototype instructions](web-prototype/README.md). Open a [new issue](https://github.com/Sntlln21/Naboot/issues/new/choose) with the sample setup, screen size, steps and expected result. Mark whether you used the browser simulation or a physical device.
- **Propose a UI change.** Work in `web-prototype/`. Include before and after screenshots at phone and tablet widths. Keep the bottom navigation unchanged unless the proposed change specifically addresses it.
- **Change Android behavior.** See the [app build instructions](README.md#build-the-android-apk). The companion WebView and the prototype have separate sources. A working simulation does not establish hardware support.

## Submit a pull request

Use `main` for reviewed releases and `develop` for integration. Fork the repository if you don't have write access. When forking, include the develop branch or fetch it from upstream.

```sh
git clone https://github.com/YOUR-USERNAME/Naboot.git
cd Naboot
git remote add upstream https://github.com/Sntlln21/Naboot.git
git fetch upstream develop
git switch -c ui/boot-picker upstream/develop
```

Use a focused branch such as `ui/boot-picker`, `fix/storage-label` or `feature/device-info`. Replace the example branch and paths below to match your work.

```sh
node --test web-prototype/test.mjs
git add web-prototype/worker/layout.css
git diff --cached
git commit -m "Improve boot picker spacing"
git push -u origin ui/boot-picker
```

Open a pull request with **Sntlln21/Naboot → develop** as its base. Include what changed, why, how you tested it and any remaining limitations. Ask a teammate to review. Maintainers can then open a release pull request from `develop` to `main`.

## Review checklist

- Check the relevant sample configurations and test keyboard focus, touch controls, label wrapping and dark mode.
- For boot or storage changes, check the selected installation, backup prompts and unavailable states. Keep hardware operations out of the browser prototype.
- Remove personal data, device identifiers and tokens from screenshots and logs. Keep signing keys, APKs, deployment credentials and private testing links out of commits and public issues.
- Follow the [project license](LICENSE) and retain [third-party credits](companion/THIRD_PARTY_NOTICES.md).

## Workspace testing

Updates under `web-prototype/` on `main` trigger [Build NABOOT preview](https://github.com/Sntlln21/Naboot/actions/workflows/preview.yml). The job runs the tests and publishes both HTML pages together as `bundle.json` on the generated `preview-build` branch. Do not edit that branch by hand. A failed build leaves the previous bundle in place.

After the run succeeds, reopen or refresh the existing workspace preview. It checks for a newer build on requests, with a 60-second cache. Check `/preview/status.json` on the same host for the GitHub revision in use. If GitHub is unavailable the site can serve its last cached copy or its bundled fallback.

Review every change before merging. The generated UI runs in the workspace browser. Keep deployment configuration, workspace-specific frame styles and APK routes in Sites. The local build omits the workspace style layer. Share the testing URL through the team’s private channel.

To undo a regression, revert the relevant UI change on `main` through a pull request. To retry without changing code, run the workflow manually on `main`.
