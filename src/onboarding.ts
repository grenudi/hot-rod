import * as vscode from 'vscode';
import * as os from 'os';
import { DepsReport, Platform, hint, readmeAnchor } from './deps';
import { UserConfig, detectDefaults } from './settings';

const REPO = 'https://github.com/yourusername/rust-on-drugs';

export function openPanel(
  ctx:        vscode.ExtensionContext,
  deps:       DepsReport,
  plat:       Platform,
  onApply:    (cfg: UserConfig) => Promise<void>,
): void {
  const panel = vscode.window.createWebviewPanel(
    'rodSetup', '🦀 Rust on Drugs — Setup',
    vscode.ViewColumn.One,
    { enableScripts: true, retainContextWhenHidden: true },
  );

  panel.webview.html = buildHtml(deps, plat);

  panel.webview.onDidReceiveMessage(async (msg: { cmd: string; cfg?: UserConfig }) => {
    if (msg.cmd === 'apply' && msg.cfg) { panel.dispose(); await onApply(msg.cfg); }
    if (msg.cmd === 'cancel')           { panel.dispose(); }
    if (msg.cmd === 'openLink')         { vscode.env.openExternal(vscode.Uri.parse(msg.cfg as unknown as string)); }
  }, undefined, ctx.subscriptions);
}

// ── HTML ──────────────────────────────────────────────────────────────────────

function buildHtml(deps: DepsReport, plat: Platform): string {
  const d   = detectDefaults();
  const cpu = os.cpus()[0]?.model ?? 'Unknown CPU';
  const ram = Math.round(os.totalmem() / 1024 ** 3);
  const cor = os.cpus().length;
  const anchor = readmeAnchor(plat);

  return /* html */`<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8">
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size);
  color: var(--vscode-foreground); background: var(--vscode-editor-background);
  padding: 28px 32px; max-width: 740px; margin: 0 auto; line-height: 1.55; }

/* header */
.hd { display:flex; align-items:center; gap:12px; padding-bottom:18px;
  border-bottom:1px solid var(--vscode-panel-border); margin-bottom:16px; }
.hd h1 { font-size:19px; font-weight:600; }
.hd small { display:block; font-size:11px; color:var(--vscode-descriptionForeground); margin-top:2px; }

/* sys badges */
.sys { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:18px; }
.badge { background:var(--vscode-badge-background); color:var(--vscode-badge-foreground);
  font-family:var(--vscode-editor-font-family); font-size:11px;
  padding:2px 8px; border-radius:3px; }

/* dep grid */
.deps { display:grid; grid-template-columns:repeat(auto-fill, minmax(200px,1fr));
  gap:8px; margin-bottom:20px; }
.dep { display:flex; flex-direction:column; gap:3px;
  padding:8px 10px; border-radius:4px; font-size:11px;
  border:1px solid; }
.dep.ok   { border-color:#2d6a4f; background:color-mix(in srgb,#2d6a4f 12%,transparent); }
.dep.miss { border-color:#9d2235; background:color-mix(in srgb,#9d2235 12%,transparent); }
.dep-name { font-weight:600; font-size:12px; display:flex; align-items:center; gap:5px; }
.dep-name .icon { font-size:13px; }
.dep-ver  { color:var(--vscode-descriptionForeground); font-family:var(--vscode-editor-font-family); }
.dep-link { margin-top:4px; }
.dep-link a { color:var(--vscode-textLink-foreground); font-size:10.5px; cursor:pointer; text-decoration:none; }
.dep-link a:hover { text-decoration:underline; }

/* form sections */
.sec { margin-bottom:22px; }
.sec-title { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.9px;
  color:var(--vscode-descriptionForeground); display:flex; align-items:center; gap:8px;
  margin-bottom:10px; }
.sec-title::after { content:''; flex:1; height:1px; background:var(--vscode-panel-border); }

.row { display:flex; align-items:flex-start; gap:12px; padding:8px 10px;
  border-radius:3px; margin-bottom:8px; }
.row:hover { background:var(--vscode-list-hoverBackground); }
.lbl { flex:1; }
.lbl-name { font-size:12.5px; font-weight:500; }
.lbl-desc { font-size:11px; color:var(--vscode-descriptionForeground); margin-top:2px; }
code { font-family:var(--vscode-editor-font-family); font-size:11px;
  background:var(--vscode-textBlockQuote-background); padding:0 3px; border-radius:2px; }
.ctrl { flex-shrink:0; display:flex; align-items:center; gap:6px; }
.hint { font-size:10.5px; color:var(--vscode-descriptionForeground); }

input[type=number], input[type=text], select {
  background:var(--vscode-input-background); color:var(--vscode-input-foreground);
  border:1px solid var(--vscode-input-border,transparent); border-radius:2px;
  padding:3px 7px; font-family:var(--vscode-editor-font-family); font-size:12px;
  height:24px; outline:none; }
input[type=number]:focus, input[type=text]:focus, select:focus { border-color:var(--vscode-focusBorder); }
input[type=number] { width:72px; }
input[type=text]   { width:260px; }
select             { width:145px; }

.toggle { position:relative; width:34px; height:18px; flex-shrink:0; }
.toggle input { opacity:0; width:0; height:0; }
.slider { position:absolute; inset:0; background:var(--vscode-input-background);
  border:1px solid var(--vscode-panel-border); border-radius:18px; cursor:pointer; transition:all .2s; }
.slider::before { content:''; position:absolute; width:12px; height:12px;
  left:2px; top:2px; background:var(--vscode-foreground); border-radius:50%;
  transition:transform .2s; opacity:.5; }
.toggle input:checked + .slider { background:var(--vscode-button-background); border-color:var(--vscode-button-background); }
.toggle input:checked + .slider::before { transform:translateX(16px); background:var(--vscode-button-foreground); opacity:1; }

.note { font-size:11px; padding:8px 11px; border-radius:3px; margin-bottom:14px;
  border-left:3px solid var(--vscode-editorInfo-foreground,#3794ff);
  background:color-mix(in srgb,var(--vscode-editorInfo-foreground,#3794ff) 8%,transparent); }

.foot { display:flex; justify-content:flex-end; gap:8px;
  padding-top:16px; border-top:1px solid var(--vscode-panel-border); }
button { padding:5px 14px; font-size:12px; font-family:var(--vscode-font-family);
  border:none; border-radius:2px; cursor:pointer; }
button:hover { opacity:.85; }
.btn-p { background:var(--vscode-button-background); color:var(--vscode-button-foreground); font-weight:600; }
.btn-s { background:var(--vscode-button-secondaryBackground); color:var(--vscode-button-secondaryForeground); }
</style></head><body>

<div class="hd">
  <span style="font-size:36px">🦀</span>
  <div><h1>Rust on Drugs — Setup</h1>
    <small>Detected your system. Confirm or tweak, then Apply.</small></div>
</div>

<div class="sys">
  <span class="badge">🖥 ${e(cpu)}</span>
  <span class="badge">⚡ ${cor} cores</span>
  <span class="badge">🧠 ${ram} GB RAM</span>
  <span class="badge">🐧 ${e(plat)}</span>
</div>

<div class="sec">
  <div class="sec-title">Dependencies</div>
  <div class="deps">
    ${depCard('rustc',   deps.rustc,   plat, anchor, false)}
    ${depCard('cargo',   deps.cargo,   plat, anchor, false)}
    ${depCard('rustfmt', deps.rustfmt, plat, anchor, false)}
    ${depCard('bacon',   deps.bacon,   plat, anchor, true)}
    ${depCard('baconLs', deps.baconLs, plat, anchor, true)}
  </div>
</div>

<div class="sec">
  <div class="sec-title">Performance</div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Rayon threads <code>RAYON_NUM_THREADS</code></div>
      <div class="lbl-desc">RA's analysis thread pool. ${cor} logical cores detected.</div>
    </div>
    <div class="ctrl">
      <input type="number" id="rayonThreads" min="1" max="${cor * 2}" value="${d.rayonThreads}">
      <span class="hint">/ ${cor}</span>
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Main loop threads <code>numThreads</code></div>
      <div class="lbl-desc">Request-handling workers. <code>0</code> = auto.</div>
    </div>
    <div class="ctrl">
      <input type="number" id="mainThreads" min="0" max="${cor}" value="${d.mainThreads}">
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Cache priming threads <code>cachePriming.numThreads</code></div>
      <div class="lbl-desc">Warms analysis caches on project open. <code>0</code> = auto.</div>
    </div>
    <div class="ctrl">
      <input type="number" id="primingThreads" min="0" max="${cor}" value="${d.primingThreads}">
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">LRU cache capacity</div>
      <div class="lbl-desc">In-memory analysis slots. Scaled to ${ram} GB RAM → ${d.lruCapacity}.</div>
    </div>
    <div class="ctrl">
      <input type="number" id="lruCapacity" min="32" max="2048" value="${d.lruCapacity}">
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Cargo target directory</div>
      <div class="lbl-desc">Where build artifacts go. <code>/tmp/…</code> avoids project tree pollution.</div>
    </div>
    <div class="ctrl">
      <input type="text" id="targetDir" value="${e(d.targetDir)}">
    </div>
  </div>
</div>

<div class="sec">
  <div class="sec-title">Background Checker</div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Use bacon + bacon-ls</div>
      <div class="lbl-desc">Replaces RA's built-in <code>check</code> with bacon in background.
        Lighter, faster feedback.${!deps.bacon.found || !deps.baconLs.found
          ? ' <strong>⚠ bacon/bacon-ls not found — see dep panel above.</strong>' : ''}</div>
    </div>
    <div class="ctrl">
      <label class="toggle">
        <input type="checkbox" id="useBacon"
          ${d.useBacon ? 'checked' : ''}
          ${!deps.bacon.found || !deps.baconLs.found ? 'disabled' : ''}>
        <span class="slider"></span>
      </label>
    </div>
  </div>

  <div class="row" id="checkCmdRow">
    <div class="lbl">
      <div class="lbl-name">Check command (when not using bacon)</div>
      <div class="lbl-desc"><code>check</code> = fast errors only. <code>clippy</code> = full lints.</div>
    </div>
    <div class="ctrl">
      <select id="checkCmd">
        <option value="check">check (fast)</option>
        <option value="clippy">clippy (thorough)</option>
      </select>
    </div>
  </div>
</div>

<div class="sec">
  <div class="sec-title">Features</div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Proc macros</div>
      <div class="lbl-desc">Required for <code>serde</code>, <code>tokio</code>, <code>sqlx</code>, etc.</div>
    </div>
    <div class="ctrl">
      <label class="toggle">
        <input type="checkbox" id="procMacro" ${d.procMacro ? 'checked' : ''}>
        <span class="slider"></span>
      </label>
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Proc macro server processes</div>
      <div class="lbl-desc">Parallel macro expansion workers. Auto-set to ${d.procMacroProcs}.</div>
    </div>
    <div class="ctrl">
      <input type="number" id="procMacroProcs" min="1" max="8" value="${d.procMacroProcs}">
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Build scripts <code>build.rs</code></div>
      <div class="lbl-desc">Needed by <code>bindgen</code>, <code>prost</code>, generated code.</div>
    </div>
    <div class="ctrl">
      <label class="toggle">
        <input type="checkbox" id="buildScripts" ${d.buildScripts ? 'checked' : ''}>
        <span class="slider"></span>
      </label>
    </div>
  </div>
</div>

<div class="sec">
  <div class="sec-title">Inlay Hints</div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Lifetime hints</div>
      <div class="lbl-desc"><code>skip_trivial</code> hides obvious ones.</div>
    </div>
    <div class="ctrl">
      <select id="lifetimeHints">
        <option value="never">never</option>
        <option value="skip_trivial" selected>skip trivial</option>
        <option value="always">always</option>
      </select>
    </div>
  </div>

  <div class="row">
    <div class="lbl">
      <div class="lbl-name">Closure return type hints</div>
      <div class="lbl-desc"><code>with_block</code> = multi-line closures only.</div>
    </div>
    <div class="ctrl">
      <select id="closureHints">
        <option value="never">never</option>
        <option value="with_block" selected>with block</option>
        <option value="always">always</option>
      </select>
    </div>
  </div>
</div>

<div class="note">
  ℹ Settings go to global <code>settings.json</code>.
  Per-project <code>.vscode/settings.json</code> overrides them.
  Re-run anytime: <strong>Cmd/Ctrl+Shift+P → Rust on Drugs: Reconfigure</strong>
</div>

<div class="foot">
  <button class="btn-s" onclick="cancel()">Skip</button>
  <button class="btn-p" onclick="apply()">Apply Settings</button>
</div>

<script>
const vscode = acquireVsCodeApi();

document.getElementById('useBacon').addEventListener('change', function() {
  document.getElementById('checkCmdRow').style.opacity = this.checked ? '0.4' : '1';
});

function gather() {
  const g = id => document.getElementById(id);
  return {
    rayonThreads:   +g('rayonThreads').value,
    mainThreads:    +g('mainThreads').value,
    primingThreads: +g('primingThreads').value,
    lruCapacity:    +g('lruCapacity').value,
    targetDir:       g('targetDir').value.trim(),
    checkCmd:        g('checkCmd').value,
    useBacon:        g('useBacon').checked,
    procMacro:       g('procMacro').checked,
    procMacroProcs: +g('procMacroProcs').value,
    buildScripts:    g('buildScripts').checked,
    lifetimeHints:   g('lifetimeHints').value,
    closureHints:    g('closureHints').value,
  };
}

function apply()  { vscode.postMessage({ cmd: 'apply', cfg: gather() }); }
function cancel() { vscode.postMessage({ cmd: 'cancel' }); }

function openLink(url) { vscode.postMessage({ cmd: 'openLink', cfg: url }); }
</script>
</body></html>`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function depCard(
  key:      keyof DepsReport,
  dep:      import('./deps').Dep,
  plat:     Platform,
  anchor:   string,
  optional: boolean,
): string {
  const label = { rustc: 'rustc', cargo: 'cargo', rustfmt: 'rustfmt', bacon: 'bacon', baconLs: 'bacon-ls' }[key];
  const icon  = dep.found ? '✓' : '✗';
  const cls   = dep.found ? 'ok' : 'miss';
  const installCmd = !dep.found ? hint(key, plat) : '';
  const readmeUrl  = `${REPO}/blob/main/README.md${anchor}`;

  return `<div class="dep ${cls}">
    <div class="dep-name"><span class="icon">${icon}</span>${label}${optional ? ' <em style="font-weight:400;font-size:10px">(optional)</em>' : ''}</div>
    ${dep.found
      ? `<div class="dep-ver">${e(dep.version ?? '')}</div>`
      : `<div class="dep-ver">not found</div>
         <div class="dep-link">
           <a onclick="openLink('${readmeUrl}')" title="${e(installCmd)}">→ how to install</a>
         </div>`
    }
  </div>`;
}

function e(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
