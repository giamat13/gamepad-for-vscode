const vscode = require('vscode');
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');
const { createReader, parseKeys } = require('./buttons');

const HOLD_MS = 800;
const REPEAT_DELAY_MS = 350; // a pushed stick repeats its action
const REPEAT_MS = 120;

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

  // never send keystrokes into another app
  const press = (combo) => {
    const codes = parseKeys(combo);
    if (vscode.window.state.focused) send('key ' + codes.join(' '));
  };
  const type = (text) => {
    if (vscode.window.state.focused) send('type ' + Buffer.from(text, 'utf8').toString('base64'));
  };
  const runScript = (command) => {
    const scope = vscode.workspace.workspaceFolders ? vscode.TaskScope.Workspace : vscode.TaskScope.Global;
    const task = new vscode.Task(
      { type: 'gamepad', command }, scope, command, 'gamepad', new vscode.ShellExecution(command), [],
    );
    return vscode.tasks.executeTask(task);
  };

  async function run(action) {
    if (Array.isArray(action)) {
      for (const step of action) await run(step);
    } else if (action.startsWith('say:')) {
      await focusClaude();
      type(action.slice(4));
      press('enter');
    } else if (action.startsWith('type:')) {
      type(action.slice(5));
    } else if (action.startsWith('key:')) {
      press(action.slice(4));
    } else if (action.startsWith('script:')) {
      await runScript(action.slice(7));
    } else if (action === 'talk') {
      if (!inCommitEditor()) await focusClaude().catch(() => {}); // no Claude: dictate where the cursor is
      press('win+h');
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
  const timers = new Map(); // key -> long press or repeat timer
  const cancel = (key) => { clearTimeout(timers.get(key)); timers.delete(key); };

  readline.createInterface({ input: helper.stdout }).on('line', (line) => {
    const config = vscode.workspace.getConfiguration('gamepad');
    const { connected, layer, pressed, released, tapped } = read(line, config.get('modifiers'));
    status.text = !connected ? '$(game) no gamepad' : `$(game) ${layer}`;
    released.forEach(cancel);
    if (!vscode.window.state.focused) return;
    const map = config.get('buttons');
    // "hold:" on the first step makes the whole action a long press
    const parse = (value) => {
      const [first = '', ...rest] = [value || ''].flat();
      const hold = first.startsWith('hold:');
      const steps = [hold ? first.slice(5) : first, ...rest].filter(Boolean);
      return { hold, steps };
    };
    for (const key of tapped) {
      const { hold, steps } = parse(map[key]);
      if (!hold && steps.length) safeRun(steps); // a modifier cannot be long pressed
    }
    for (const key of pressed) {
      const { hold, steps } = parse(map[key]);
      if (!steps.length) continue;
      if (hold) {
        timers.set(key, setTimeout(() => safeRun(steps), HOLD_MS));
        continue;
      }
      safeRun(steps);
      // text and scripts must not repeat
      if (!/(^|\+)(LS|RS)_/.test(key) || steps.some((s) => /^(say|type|script):/.test(s))) continue;
      const repeat = () => { safeRun(steps); timers.set(key, setTimeout(repeat, REPEAT_MS)); };
      timers.set(key, setTimeout(repeat, REPEAT_DELAY_MS));
    }
  });

  context.subscriptions.push(
    output,
    status,
    vscode.window.onDidChangeWindowState((s) => { if (!s.focused) [...timers.keys()].forEach(cancel); }),
    { dispose: () => { [...timers.keys()].forEach(cancel); helper.kill(); } },
  );
};
