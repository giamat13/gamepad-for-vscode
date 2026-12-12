const vscode = require('vscode');
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');
const { createReader } = require('./buttons');

const HOLD_MS = 800;

exports.activate = (context) => {
  if (process.platform !== 'win32') {
    vscode.window.showWarningMessage('Gamepad for VS Code works on Windows only.');
    return;
  }
  const output = vscode.window.createOutputChannel('Gamepad');
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  status.text = '$(game) ...';
  status.show();

  const helper = spawn('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'pad.ps1'),
  ], { windowsHide: true });
  const stopped = () => { status.text = '$(game) stopped'; };
  helper.on('error', (e) => { output.appendLine(e.message); stopped(); });
  helper.on('exit', stopped);
  helper.stderr.on('data', (d) => output.append(String(d)));
  helper.stdin.on('error', (e) => output.appendLine(e.message));

  const send = (line) => helper.stdin.write(line + '\n');
  const exec = (command) => vscode.commands.executeCommand(command);
  const inCommitEditor = () =>
    vscode.window.activeTextEditor?.document.fileName.endsWith('COMMIT_EDITMSG');
  const focusClaude = async () => {
    await exec('claude-vscode.focus');
    await new Promise((r) => setTimeout(r, 250)); // let the input take focus before typing
  };

  async function run(action) {
    if (action.startsWith('say:')) {
      await focusClaude();
      if (!vscode.window.state.focused) return; // never type into another app
      send('say ' + Buffer.from(action.slice(4), 'utf8').toString('base64'));
    } else if (action === 'talk') {
      if (!inCommitEditor()) await focusClaude().catch(() => {}); // no Claude: dictate where the cursor is
      if (vscode.window.state.focused) send('talk');
    } else if (action === 'run') {
      await exec(vscode.debug.activeDebugSession ? 'workbench.action.debug.continue' : 'workbench.action.debug.start');
    } else if (action === 'commit') {
      await exec(inCommitEditor() ? 'git.commitMessageAccept' : 'git.commit');
    } else {
      await exec(action);
    }
  }
  const safeRun = (action) => run(action).catch((e) => vscode.window.showErrorMessage(`Gamepad: ${e.message}`));

  const read = createReader();
  const timers = new Map(); // key -> long press timer
  const cancel = (key) => { clearTimeout(timers.get(key)); timers.delete(key); };

  readline.createInterface({ input: helper.stdout }).on('line', (line) => {
    const { connected, lt, pressed, released } = read(line);
    status.text = !connected ? '$(game) no gamepad' : lt ? '$(game) Claude' : '$(game) Git';
    released.forEach(cancel);
    if (!vscode.window.state.focused) return;
    const map = vscode.workspace.getConfiguration('gamepad').get('buttons');
    for (const key of pressed) {
      const action = map[key];
      if (!action) continue;
      if (!action.startsWith('hold:')) safeRun(action);
      else timers.set(key, setTimeout(() => safeRun(action.slice(5)), HOLD_MS));
    }
  });

  context.subscriptions.push(
    output,
    status,
    vscode.window.onDidChangeWindowState((s) => { if (!s.focused) [...timers.keys()].forEach(cancel); }),
    { dispose: () => { [...timers.keys()].forEach(cancel); helper.kill(); } },
  );
};
