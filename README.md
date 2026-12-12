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

Every button, trigger and stick direction can be changed. Edit `gamepad.buttons` in your **user** settings (workspace settings are ignored on purpose). For example:

```json
"gamepad.buttons": {
  "LT+X": "say:Fix the error",
  "BACK": "workbench.action.terminal.toggleTerminal",
  "START": "script:npm test",
  "RS_UP": "key:pageup",
  "RS_DOWN": "key:pagedown",
  "LB+A": ["workbench.action.files.saveAll", "script:./deploy.ps1"]
},
"gamepad.modifiers": ["LT", "LB"]
```

Buttons: `A B X Y LB RB LT RT UP DOWN LEFT RIGHT START BACK LS RS LS_UP LS_DOWN LS_LEFT LS_RIGHT RS_UP RS_DOWN RS_LEFT RS_RIGHT`. The Xbox (Guide) button is not available.

| Action | Does |
|---|---|
| `some.command.id` | Runs a VS Code command |
| `script:<command>` | Runs a shell command or your own script as a task, in the workspace folder |
| `key:ctrl+shift+p` | Presses a keyboard shortcut |
| `type:<text>` | Types text where the cursor is |
| `say:<message>` | Sends a message to Claude Code |
| `run` / `commit` / `talk` | Start or continue debugging / commit / voice typing |
| `""` | Nothing |

Start an action with `hold:` to require a long press. A list runs its actions in order. A stick held in a direction repeats its action (not for text or scripts). `gamepad.modifiers` chooses which buttons open another layer while held.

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
