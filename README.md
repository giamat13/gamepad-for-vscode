# Gamepad for VS Code

Use an Xbox (XInput) gamepad for Git, running your code and quick messages to [Claude Code](https://claude.com/claude-code). It adds to the keyboard, it does not replace it.

**Windows only.** No dependencies and no drivers: a small PowerShell helper reads the gamepad. PlayStation and Switch controllers need a tool that exposes them as XInput (Steam Input, DS4Windows).

## Default buttons

| Button | Action |
|---|---|
| A | Stage all changes |
| X | Commit. Press again to accept the message |
| Y (hold) | Push |
| B | Pull |
| LB | Start debugging / continue |
| RB | Stop debugging |
| RT | Voice typing (Windows `Win+H`) |
| LT + A / B / X / Y | Send Claude Code: yes / no / fix the error / continue (in Hebrew by default) |

Buttons act only while the VS Code window is focused. The status bar shows whether a gamepad is connected.

## Customize

Edit `gamepad.buttons` in your settings. For example:

```json
"gamepad.buttons": {
  "LT+X": "say:Fix the error",
  "START": "workbench.action.showCommands",
  "BACK": "workbench.action.terminal.toggleTerminal"
}
```

Values: any VS Code command id, `say:<message>`, `hold:<command>`, `run`, `commit`, `talk`, or `""` to disable a button. Analog sticks are not read yet.

## Notes

- `say:` focuses Claude Code, types the message as keystrokes and presses Enter. It does not answer permission dialogs.
- Voice typing supports only the languages Windows voice typing supports.

## Install from source

```sh
npm test
npx @vscode/vsce package
code --install-extension gamepad-for-vscode-0.1.0.vsix
```

## License

[MIT](LICENSE)
