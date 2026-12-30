# NABOOT web prototype

This folder starts from the version 61 workspace preview for Xiaomi Pad 5 (Nabu). Readings, storage, backups and boot actions are simulated. The prototype can run without an Android device, an APK or a Sites account.

## Run from the repository root

Use Node.js 22 or 24. No packages need to be installed for this folder.

```sh
node web-prototype/serve.mjs
```

Open [Device](http://127.0.0.1:4361/preview/) or the [widget](http://127.0.0.1:4361/widget-preview/). Press Ctrl+C to stop the local server. After edits, restart it or run `node web-prototype/build.mjs` in another terminal and refresh the page.

| Sample | What to check |
| --- | --- |
| [Android only](http://127.0.0.1:4361/preview/?setup=single#boot) | Missing systems are gray and cannot Quickboot. |
| [All five systems](http://127.0.0.1:4361/preview/?setup=mix-windows.linux.googlebook.hakios#boot) | Select Linux and check its version and status. HakiOS offers diagnostics. |
| [Two Windows profiles](http://127.0.0.1:4361/preview/?setup=two-windows#boot) | Main and Lab show distinct targets in the backup check. |
| [Partial scan](http://127.0.0.1:4361/preview/?setup=partial#storage) | Unverified volumes are unavailable. |
| [Device vitals](http://127.0.0.1:4361/preview/?setup=triple#home) | Switch between Live and Manual, then use Read now. |

## Change and test

- Edit `worker/layout.css` for the device layout, OS picker and responsive styles.
- Use `worker/multiboot.js` for interactions, `worker/multiboot-model.js` for sample data and `worker/boot-recovery.js` for recovery checks.
- The dashboard uses `worker/hardware-dashboard.js` and its stylesheet. The base page is `worker/preview.html`.
- Run `node --test web-prototype/test.mjs` to rebuild both pages, parse their scripts and check the sample model.

The build writes self-contained HTML under `web-prototype/dist/`. Edit source files only. The public prototype omits the workspace deployment configuration, APK hosting and upload handlers. After a successful build, changes under this folder on `main` update the existing workspace preview. The workspace applies its own frame styles. The [Android companion](../companion/) is built separately.

See [contribution guidelines](../CONTRIBUTING.md) and [third-party notices](../companion/THIRD_PARTY_NOTICES.md).
