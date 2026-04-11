import * as vscode from 'vscode';
import { isRustProject }                              from './rust';
import { checkDeps, platform, DepsReport, Platform } from './deps';
import { openPanel }                                  from './onboarding';
import {
  UserConfig, STATIC, buildSettings, OWN_KEYS,
  VERSION_KEY, CONFIG_KEY, CURRENT_VER,
} from './settings';

// ── Activate ──────────────────────────────────────────────────────────────────

export async function activate(ctx: vscode.ExtensionContext): Promise<void> {
  registerCommands(ctx);

  if (!await isRustProject()) {
    vscode.window.setStatusBarMessage('🦀 Rust on Drugs: no Rust project detected — dormant.', 4000);
    return;
  }

  const storedVer = ctx.globalState.get<number>(VERSION_KEY, 0);
  if (storedVer < CURRENT_VER) {
    // Delay so VS Code finishes loading before we open a panel
    setTimeout(() => setup(ctx), 1500);
  }
}

export function deactivate(): void {}

// ── Setup flow ────────────────────────────────────────────────────────────────

async function setup(ctx: vscode.ExtensionContext): Promise<void> {
  const deps = checkDeps();
  const plat = platform();

  if (!deps.rustc.found || !deps.cargo.found) {
    const pick = await vscode.window.showErrorMessage(
      '🦀 Rust on Drugs: Rust toolchain not found in PATH (rustc / cargo missing).',
      'How to install', 'Dismiss',
    );
    if (pick === 'How to install') openReadme(plat);
    return;
  }

  openPanel(ctx, deps, plat, async (cfg) => {
    // Warn if bacon chosen but not installed — fall back gracefully
    if (cfg.useBacon && (!deps.bacon.found || !deps.baconLs.found)) {
      const pick = await vscode.window.showWarningMessage(
        '🦀 bacon or bacon-ls not found. Disabling bacon mode.',
        'How to install', 'Continue anyway',
      );
      if (pick === 'How to install') { openReadme(plat); return; }
      cfg.useBacon = false;
    }

    await applySettings(cfg);
    await ctx.globalState.update(VERSION_KEY, CURRENT_VER);
    await ctx.globalState.update(CONFIG_KEY, cfg);

    const pick = await vscode.window.showInformationMessage(
      '🦀 Rust on Drugs: settings applied!', 'Reload now',
    );
    if (pick === 'Reload now') vscode.commands.executeCommand('workbench.action.reloadWindow');
  });
}

// ── Commands ──────────────────────────────────────────────────────────────────

function registerCommands(ctx: vscode.ExtensionContext): void {

  reg(ctx, 'rust-on-drugs.configure', async () => {
    if (!await isRustProject()) {
      vscode.window.showInformationMessage('🦀 No Rust project detected in this workspace.');
      return;
    }
    setup(ctx);
  });

  reg(ctx, 'rust-on-drugs.checkDeps', () => {
    const deps = checkDeps();
    const plat = platform();
    const miss  = (Object.entries(deps) as [keyof DepsReport, DepsReport[keyof DepsReport]][])
      .filter(([, d]) => !d.found)
      .map(([k]) => k);

    if (miss.length === 0) {
      vscode.window.showInformationMessage('🦀 All dependencies found!');
    } else {
      vscode.window.showWarningMessage(
        `🦀 Missing: ${miss.join(', ')}`,
        'View install guide',
      ).then(p => { if (p) openReadme(plat); });
    }
  });

  reg(ctx, 'rust-on-drugs.showStatus', () => {
    const cfg  = ctx.globalState.get<UserConfig>(CONFIG_KEY);
    const ver  = ctx.globalState.get<number>(VERSION_KEY, 0);
    const deps = checkDeps();
    const plat = platform();
    const ch   = vscode.window.createOutputChannel('Rust on Drugs');
    ch.clear();

    ch.appendLine('═══ Rust on Drugs ═══\n');
    ch.appendLine(`Settings version : ${ver}`);
    if (cfg) {
      ch.appendLine(`Rayon threads    : ${cfg.rayonThreads}`);
      ch.appendLine(`Main threads     : ${cfg.mainThreads || 'auto'}`);
      ch.appendLine(`Priming threads  : ${cfg.primingThreads || 'auto'}`);
      ch.appendLine(`LRU capacity     : ${cfg.lruCapacity}`);
      ch.appendLine(`Target dir       : ${cfg.targetDir}`);
      ch.appendLine(`Checker          : ${cfg.useBacon ? 'bacon-ls' : cfg.checkCmd}`);
      ch.appendLine(`Proc macros      : ${cfg.procMacro} (${cfg.procMacroProcs} servers)`);
      ch.appendLine(`Build scripts    : ${cfg.buildScripts}`);
      ch.appendLine(`Lifetime hints   : ${cfg.lifetimeHints}`);
      ch.appendLine(`Closure hints    : ${cfg.closureHints}`);
    }

    ch.appendLine('\n─── Dependencies ───');
    for (const [name, dep] of Object.entries(deps)) {
      ch.appendLine(`${name.padEnd(10)}: ${dep.found ? dep.version : 'NOT FOUND'}`);
    }
    ch.appendLine(`\nPlatform : ${plat}`);
    ch.appendLine('\nLinker note: do NOT set RUSTFLAGS in RA env — use .cargo/config.toml per project.');
    ch.show();
  });

  reg(ctx, 'rust-on-drugs.reset', async () => {
    const pick = await vscode.window.showWarningMessage(
      '🦀 Reset all Rust on Drugs settings?', 'Reset', 'Cancel',
    );
    if (pick !== 'Reset') return;
    await resetSettings();
    await ctx.globalState.update(VERSION_KEY, 0);
    vscode.window.showInformationMessage('🦀 Settings reset. Run Reconfigure to set up again.');
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function reg(ctx: vscode.ExtensionContext, id: string, fn: () => void | Promise<void>): void {
  ctx.subscriptions.push(vscode.commands.registerCommand(id, fn));
}

async function applySettings(cfg: UserConfig): Promise<void> {
  const c   = vscode.workspace.getConfiguration();
  const all = { ...STATIC, ...buildSettings(cfg) };
  for (const [k, v] of Object.entries(all)) {
    try { await c.update(k, v, vscode.ConfigurationTarget.Global); }
    catch (err) { console.warn(`[rod] failed to set "${k}":`, err); }
  }
}

async function resetSettings(): Promise<void> {
  const c = vscode.workspace.getConfiguration();
  for (const k of OWN_KEYS) {
    try { await c.update(k, undefined, vscode.ConfigurationTarget.Global); }
    catch { /* ignore */ }
  }
}

function openReadme(plat: Platform): void {
  const anchor = `https://github.com/yourusername/rust-on-drugs/blob/main/README.md`;
  vscode.env.openExternal(vscode.Uri.parse(anchor));
}
