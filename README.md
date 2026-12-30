# Naboot

Naboot is an Android companion for managing an existing Windows on ARM installation on the Xiaomi Pad 5 (nabu). Version 1.5.1 includes Live and Manual device readings, OS-colored storage bars, and updated launcher, widget, Wi‑Fi, and UEFI artwork.

## Contribute

For UI work, start with the [v61 web prototype](web-prototype/). Run `node web-prototype/serve.mjs` and open [the local preview](http://127.0.0.1:4361/preview/). No APK or device is required. See [CONTRIBUTING.md](CONTRIBUTING.md) for testing, branches and pull requests.

## Project layout

| Directory | Contents |
| --- | --- |
| [web-prototype](web-prototype/) | Browser simulation for UI/UX testing, maintained separately from the Android app |
| [companion](companion/) | HTML, CSS, JavaScript, and localization for the app WebView |
| [android/res](android/res/) | Android launcher and Quick Settings icon resources |
| [android/native-reference](android/native-reference/) | Available Java helper sources for reviewing native behavior |
| [widget](widget/) | Widget layout template, logo, and Android widget renderer |
| [tools](tools/) | APK rebuild script |
| [download](download/) | Source for the private APK download page |

## Update an installed copy

See the [migration guide](MIGRATION.md) for the supported update path, APK checksum, and signing requirements.

## Build the Android APK

The rebuild uses the native host, device artwork, and other bundled assets from an existing WOA Helper `1.5.0-nabu` APK (version code 52, package `chat.woahelper.nabu`). It also accepts a Naboot `1.5.1-nabu` APK (version code 53) for rebuilding. The Java helpers are partial sources for reference. The script carries forward the input APK’s compiled native host.

Prerequisites are Python 3.10 or later, Java, Apktool 3.0.3, Android SDK Build Tools 35.0.0 or later, and Node.js 18 or later. Install Playwright and its Chromium build with `npm install` and `npx playwright install chromium`. Set `CHROMIUM_PATH` if you use a system Chromium binary. Allow about 2 GB of free working space.

```sh
python3 tools/rebuild.py \
  --base /path/to/woa-helper-nabu-1.5.0-device-test.apk \
  --apktool /path/to/apktool.jar \
  --build-tools /path/to/android-sdk/build-tools/35.0.0 \
  --output /path/to/naboot-1.5.1-unsigned.apk
```

Supply `--keystore /path/to/your-keystore.p12` and use a signed output filename to build an installable APK. The signer prompts for credentials or reads `NABOOT_KEYSTORE_PASSWORD` and `NABOOT_KEY_PASSWORD` from the environment. Android requires the same signing certificate to install an update over an existing copy. Keep keystores and credentials private.

## Host the download page

Place `download/index.html` and the signed `naboot-1.5.1-device-test.apk` in the same directory on a private host. The download button resolves relative to the page so it works at the site root or under a path. The page displays the SHA-256 checksum of the original signed test build.

## License and credits

Naboot is derived from [WOA Helper](https://github.com/n00b69/woa-helper). The [original license](LICENSE) permits reuse and modification with credit and prohibits sales. The [third-party notices](companion/THIRD_PARTY_NOTICES.md) identify components and artwork that carry separate terms. APKs belong under [Releases](https://github.com/Sntlln21/Naboot/releases).
