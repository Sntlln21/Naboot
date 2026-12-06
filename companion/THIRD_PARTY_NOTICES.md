# Fluent System Icons

The app uses official Microsoft Fluent UI System Icons from @fluentui/svg-icons 1.1.345.

Source: https://github.com/microsoft/fluentui-system-icons
Commit: 73ec879377b1f412f33aca4a128aa967e6c238f0
License: MIT (included at dist/licenses/fluent-system-icons.txt).

SVG paths are unchanged. Icons inherit the interface color and use regular/filled states.

## Platform logos

Android head and Windows 11 brand marks are from Simple Icons (CC0). The Android asset uses the current head shape, and Windows 11 uses the four equal panes. Their CC0 license texts are included in dist/licenses/.

Source metadata: {
  "android": {
    "source": "https://github.com/simple-icons/simple-icons/blob/c8a98c7099c33a8ef8461dd97263235f348e7077/icons/android.svg",
    "revision": "c8a98c7099c33a8ef8461dd97263235f348e7077",
    "license": "CC0-1.0",
    "description": "Android current head mark with antennae and cutout eyes; no robot body.",
    "viewBox": "0 0 24 24",
    "paths": [
      "M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z"
    ],
    "file": "/workspace/work/platform-logos/android.svg"
  },
  "windows11": {
    "source": "https://github.com/simple-icons/simple-icons/blob/11.0.0/icons/windows11.svg",
    "revision": "11.0.0",
    "license": "CC0-1.0",
    "description": "Windows 11 flat four equal square panes; no perspective skew.",
    "viewBox": "0 0 24 24",
    "paths": [
      "M0,0H11.377V11.372H0ZM12.623,0H24V11.372H12.623ZM0,12.623H11.377V24H0Zm12.623,0H24V24H12.623"
    ],
    "file": "/workspace/work/platform-logos/windows11.svg"
  }
}

## Xiaomi Pad 5 product image

`dist/assets/device/xiaomi-pad-5.png` is the unchanged transparent product render from Xiaomi’s official product page, showing the Cosmic Gray device from the front and back.

- Product page: https://www.mi.com/global/product/xiaomi-pad-5/
- Image: https://i01.appmifile.com/v1/MI_18455B3E4DA706226CF7535A58E875F0267/pms_1666851200.21013304.png
- Source dimensions: 1600 × 1600 PNG (RGBA)
- SHA-256: 3af3a8a3d71ce4a0600809a95fe30e0d19a22315aebf9b8ab2ba590d12bc71e8

Xiaomi promotional imagery. Copyright belongs to its respective owner; no open-content license is stated. The icon licenses above do not apply to this image.

### Windows boot-screen illustration

`dist/assets/device/xiaomi-pad-5-windows-boot.png` is an edited illustration based on the Xiaomi product render above. Its front display was changed with image generation to a black screen with the blue Windows boot logo. This is a UI illustration, not an official Xiaomi/Windows boot photograph. The original source asset is retained separately.

- Dimensions: 1254 × 1254 transparent PNG
- SHA-256: 7c6ef57962d5357a72a47d3eb481f46b2cc45766f30a4878d71e25fe75237330

Xiaomi and Windows branding belongs to its respective owners.

### White Windows logo variant

`dist/assets/device/xiaomi-pad-5-windows-boot-white.png` is the app’s current edited illustration. It derives from the boot-screen illustration above, with the Windows logo changed from blue to white through image generation. The original source and earlier variant are retained separately.

- Dimensions: 1254 × 1254 transparent PNG
- SHA-256: 53c5daffe15f302b83896c58966140f9b9c3a3a45f4d3a2b92899684652b0524

The same Xiaomi and Windows branding notice applies.

## Bundled Android tools and nabu patch payload (1.0.4)

`busybox` and `woa-magiskboot` are unmodified ARM64 binaries extracted from the official Magisk v31.1 release APK, SHA-256 `89cefac0a318afa39fb3880c45c87b036c05bc1ebf02a7a715b7f8d7c26ac6e7`. They are used as standalone tools and do not install Magisk or change the device's root manager.

Release and corresponding source: https://github.com/topjohnwu/Magisk/releases/tag/v31.1 and https://github.com/topjohnwu/Magisk/tree/v31.1 (including its pinned component/submodule sources and build instructions). Magisk is GPL-3.0; see `licenses/Magisk-GPL-3.0.txt`. BusyBox is GPL-2.0; see `licenses/BusyBox-GPL-2.0.txt`. Corresponding component source and notices are provided by the pinned Magisk build at https://github.com/topjohnwu/Magisk/tree/v31.1/native/external. These component licenses do not replace other contributors' existing file licenses.

`nabu.fd` is the same nabu kernel-patcher firmware previously downloaded by this app from https://github.com/erdilS/Port-Windows-11-Xiaomi-Pad-5/releases/tag/Files, pinned to SHA-256 `26e816ace28a8964fc1dd6f43a908b55d3bc9179931b0d4b2196962372cdeac1`. It is used only after the existing kernel-patcher confirmation and boot-backup checks. It is not substituted for an imported primary or fallback Android-format boot image.

`DefenderRemover.exe` comes from the existing upstream deployment URL https://github.com/n00b69/woasetup/releases/tag/Installers. Existing Windows deployment files retain their upstream notices. All bundled payload names, source URLs, sizes, and SHA-256 checksums are recorded in `assets/payload-manifest.json` in the Android source. Optional framework installers and Atlas/ReviOS packages continue to download on demand.


## Bundled Windows Essentials and optional nabu images (1.0.5)

The additional inputs are listed with source URL, byte size, SHA-256 and any upstream release digest in `assets/essentials-manifest.json`. Framework redistributables are the exact files used by the original WOA Helper workflow from <https://github.com/n00b69/woasetup/releases/tag/Installers>. Atlas/ReviOS packages come from <https://github.com/n00b69/modified-playbooks/releases>; AME Wizard is from <https://download.ameliorated.io/AME%20Beta.zip> (redirects to the publisher's amelabs.net download). Their existing publisher notices, installer agreements, and licenses remain applicable; this project grants no replacement license for those components. These files are copied to Windows after confirmation and are not executed on Android.

The optional Android-format UEFI images are the unmodified standard and No Secure Boot `nabu-uefi-v4-fixed` files from <https://github.com/erdilS/Port-Windows-11-Xiaomi-Pad-5/releases/tag/2501.27>. The existing raw kernel-patcher `nabu.fd` and the original patch stubs remain separate. Firmware is imported only into an explicitly selected private image slot and still passes the app's boot backup/write guards if the user later confirms a boot.

The original 1.8.7.2 deployment assets and original Windows `install.bat` remain byte-identical to the user-supplied archive. `Install-Essentials.cmd` is this project's small Windows entry point for that unchanged script and its OpenGL package.
