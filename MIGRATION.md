# Migrate to Naboot 1.5.1

This guide covers the Android companion app update on the Xiaomi Pad 5 (nabu).

| Property | Naboot 1.5.1 |
| --- | --- |
| Android package | `chat.woahelper.nabu` |
| Android version name | `1.5.1-nabu` |
| Android version code | `53` |
| Minimum Android version | Android 8.0 (API 26) |
| Signed test APK | `naboot-1.5.1-device-test.apk` |

## Upgrade the installed app

1. Confirm the installed app uses package `chat.woahelper.nabu` and has a lower version code. The WOA Helper `1.5.0-nabu` test build uses version code `52`.
2. Save any app configuration exports and keep a copy of your current Android boot image backup before updating.
3. Obtain the signed APK through the release or your private download. Compare its SHA-256 against the value below before installing. [Naboot 1.5.1 release](https://github.com/Sntlln21/Naboot/releases/tag/v1.5.1)
4. Open the APK in Android and choose **Update**. Keep the current app installed during the update so Android can retain its app data. Android requires the installed app and the new APK to have the same signing certificate.
5. Open **Naboot** and check the Device tab, storage access, and backup status. Review the Quick Settings and widget Quickboot confirmation preferences before using those shortcuts.

SHA-256 of the original signed test APK

```text
5c25b9dad5b6ba57591797511f0c1e2539c0bbbe35e0960d5dfbf106a6f66b5a
```

## If Android refuses the update

- **Signing certificate mismatch** · Keep the installed app and obtain a build signed with the same key. Uninstalling removes app-local data.
- **Different package name** · Android stores app data separately for each package. Use a build for the original package if you need an in-place update.
- **Version downgrade** · Choose a build with a higher version code than the installed app.

## Rebuild or sign your own copy

The rebuild uses `1.5.0-nabu` or `1.5.1-nabu` as its base for the native Android host and bundled files. Sign with the existing installation’s key if you need update compatibility. The checksum above applies to the original signed test APK. See the [rebuild instructions](README.md#build-the-android-apk).
