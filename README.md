# Filesize Hover Explorer

See file sizes instantly by hovering over files in VS Code's Explorer. No more right-clicking or checking properties - just hover and know.

## Features

- Shows file sizes in Explorer tooltips. Sizes under 1 KiB are shown in bytes. Larger files show a binary unit (KiB, MiB, GiB, and so on) alongside the byte count.
- Refreshes sizes on workspace file changes in directories the extension has been asked to decorate.
- Works automatically - no configuration needed
- Lightweight, with no runtime dependencies

![Filesize Hover Explorer in Action](./images/showcase.gif)

## Installation

### Marketplace

Go to the extension [homepage](https://marketplace.visualstudio.com/items?itemName=cyberBabushkin.filesize-hover-explorer) and install the extension. Alternatively, in VS Code, open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`), type `Install Extensions` and hit Enter. In the search field, type `Filesize Hover Explorer`. Install the extension.

### Manual Installation

Download the latest `.vsix` from the [Releases page](https://github.com/cyberBabushkin/vscode-filesize-hover-explorer/releases). In VS Code, open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`), type `Install from VSIX`, and select the downloaded file.

Or build it yourself:

```shell
npm install -g @vscode/vsce
git clone https://github.com/cyberBabushkin/vscode-filesize-hover-explorer
cd vscode-filesize-hover-explorer
npm ci
vsce package
```

It will generate the VSIX file in the source directory. The installation is the same as above.

## Known Issues

No known issues! Yet. But you can be the first! Report any issue on Github or create a pull request for changes.

## Support

⭐ Star | 🐛 Report Issues | EVM: `cyberbabushkin.eth`
