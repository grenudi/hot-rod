import * as os from 'os';

// ── Types ─────────────────────────────────────────────────────────────────────

export type CheckCmd     = 'check' | 'clippy';
export type LifetimeHint = 'always' | 'skip_trivial' | 'never';
export type ClosureHint  = 'always' | 'with_block'   | 'never';

export interface UserConfig {
  rayonThreads:    number;       // RAYON_NUM_THREADS
  mainThreads:     number;       // numThreads (0 = auto)
  primingThreads:  number;       // cachePriming.numThreads (0 = auto)
  lruCapacity:     number;       // lru.capacity
  targetDir:       string;       // CARGO_TARGET_DIR
  checkCmd:        CheckCmd;
  useBacon:        boolean;
  procMacro:       boolean;
  procMacroProcs:  number;       // parallel proc-macro-srv processes
  buildScripts:    boolean;
  lifetimeHints:   LifetimeHint;
  closureHints:    ClosureHint;
}

// ── Defaults ──────────────────────────────────────────────────────────────────

export function detectDefaults(): UserConfig {
  const cores  = os.cpus().length;
  const ramGB  = Math.round(os.totalmem() / 1024 ** 3);
  const isNix  = !!(process.env.NIX_PATH || process.env.NIXOS_CONFIG);
  const isMac  = process.platform === 'darwin';
  const isWin  = process.platform === 'win32';

  return {
    rayonThreads:   cores,
    mainThreads:    0,
    primingThreads: 0,
    lruCapacity:    ramGB >= 32 ? 512 : ramGB >= 16 ? 256 : ramGB >= 8 ? 128 : 64,
    targetDir:      (isNix || !isMac) && !isWin
                      ? '/tmp/rust-analyzer-target'
                      : `${os.homedir()}/.cache/rust-analyzer-target`,
    checkCmd:       'check',
    useBacon:       false,
    procMacro:      true,
    procMacroProcs: cores >= 16 ? 4 : cores >= 8 ? 2 : 1,
    buildScripts:   true,
    lifetimeHints:  'skip_trivial',
    closureHints:   'with_block',
  };
}

// ── Static settings ───────────────────────────────────────────────────────────
// Applied on every setup run, regardless of user choices.

export const STATIC: Record<string, unknown> = {
  // Inlay hints
  'rust-analyzer.inlayHints.parameterHints.enable':                  true,
  'rust-analyzer.inlayHints.typeHints.enable':                       true,
  'rust-analyzer.inlayHints.typeHints.hideNamedConstructor':         false,
  'rust-analyzer.inlayHints.chainingHints.enable':                   true,
  'rust-analyzer.inlayHints.maxLength':                              50,
  'rust-analyzer.inlayHints.discriminantHints.enable':               'fieldless',
  'rust-analyzer.inlayHints.expressionAdjustmentHints.enable':       'reborrow',
  'rust-analyzer.inlayHints.implicitDrops.enable':                   true,
  'rust-analyzer.inlayHints.rangeExclusiveHints.enable':             true,
  'rust-analyzer.inlayHints.bindingModeHints.enable':                true,

  // Code lens
  'rust-analyzer.lens.enable':                          true,
  'rust-analyzer.lens.run.enable':                      true,
  'rust-analyzer.lens.debug.enable':                    true,
  'rust-analyzer.lens.implementations.enable':          true,
  'rust-analyzer.lens.references.adt.enable':           true,
  'rust-analyzer.lens.references.enumVariant.enable':   true,
  'rust-analyzer.lens.references.method.enable':        true,
  'rust-analyzer.lens.references.trait.enable':         true,

  // Completions
  'rust-analyzer.completion.autoimport.enable':              true,
  'rust-analyzer.completion.autoself.enable':                true,
  'rust-analyzer.completion.postfix.enable':                 true,
  'rust-analyzer.completion.fullFunctionSignatures.enable':  true,

  // Hover
  'rust-analyzer.hover.documentation.enable':           true,
  'rust-analyzer.hover.documentation.keywords.enable':  true,
  'rust-analyzer.hover.actions.enable':                 true,
  'rust-analyzer.hover.actions.implementations.enable': true,
  'rust-analyzer.hover.actions.references.enable':      true,
  'rust-analyzer.hover.actions.run.enable':             true,
  'rust-analyzer.hover.actions.debug.enable':           true,
  'rust-analyzer.hover.actions.gotoTypeDef.enable':     true,

  // Semantic highlighting
  'editor.semanticHighlighting.enabled':                                    true,
  'rust-analyzer.semanticHighlighting.punctuation.enable':                  true,
  'rust-analyzer.semanticHighlighting.punctuation.specialization.enable':   true,
  'rust-analyzer.semanticHighlighting.operator.enable':                     true,
  'rust-analyzer.semanticHighlighting.operator.specialization.enable':      true,
  'rust-analyzer.semanticHighlighting.doc.comment.inject.enable':           true,

  // Cache + cargo
  'rust-analyzer.cachePriming.enable':   true,
  'rust-analyzer.cargo.autoreload':      true,
  'rust-analyzer.cargo.allTargets':      true,

  // Editor
  'editor.formatOnSave':  true,
  '[rust]': { 'editor.defaultFormatter': 'rust-lang.rust-analyzer' },

  // File exclusions — keep target/ out of search, watcher, and explorer
  'files.watcherExclude': { '**/target/**': true, '**/.git/objects/**': true },
  'files.exclude':        { '**/target': true },
  'search.exclude':       { '**/target': true, '**/Cargo.lock': false },
};

// ── Dynamic settings ──────────────────────────────────────────────────────────
// Built from UserConfig choices.
//
// IMPORTANT: RUSTFLAGS is intentionally NOT set here.
// Injecting RUSTFLAGS via rust-analyzer.cargo.extraEnv poisons RA's internal
// build script compilation and causes cascading false lint errors on every
// crate it touches. Use .cargo/config.toml per project instead (see README).

export function buildSettings(c: UserConfig): Record<string, unknown> {
  const s: Record<string, unknown> = {
    'rust-analyzer.numThreads':              c.mainThreads    || null,
    'rust-analyzer.cachePriming.numThreads': c.primingThreads,
    'rust-analyzer.lru.capacity':            c.lruCapacity,
    'rust-analyzer.server.extraEnv': {
      CARGO_TARGET_DIR:  c.targetDir,
      RAYON_NUM_THREADS: String(c.rayonThreads),
    },
    'rust-analyzer.procMacro.enable':            c.procMacro,
    'rust-analyzer.procMacro.attributes.enable': c.procMacro,
    'rust-analyzer.procMacro.server.extraEnv': {
      RAYON_NUM_THREADS: String(c.rayonThreads),
    },
    'rust-analyzer.cargo.buildScripts.enable':                   c.buildScripts,
    'rust-analyzer.inlayHints.lifetimeElisionHints.enable':      c.lifetimeHints,
    'rust-analyzer.inlayHints.closureReturnTypeHints.enable':    c.closureHints,
  };

  if (c.useBacon) {
    s['rust-analyzer.checkOnSave']           = false;
    s['rust-analyzer.diagnostics.enable']    = false;
    s['bacon-ls.updateOnSave']               = true;
    s['bacon-ls.updateOnSaveWaitMillis']     = 1000;
    s['bacon-ls.createBaconPreferencesFile'] = true;
    s['bacon-ls.runBaconInBackground']       = true;
  } else {
    s['rust-analyzer.checkOnSave']        = true;
    s['rust-analyzer.check.command']      = c.checkCmd;
    s['rust-analyzer.diagnostics.enable'] = true;
    s['bacon-ls.runBaconInBackground']    = false;
  }

  return s;
}

// Keys we own — cleared on reset
export const OWN_KEYS = [
  ...Object.keys(STATIC),
  'rust-analyzer.numThreads',
  'rust-analyzer.cachePriming.numThreads',
  'rust-analyzer.lru.capacity',
  'rust-analyzer.server.extraEnv',
  'rust-analyzer.procMacro.enable',
  'rust-analyzer.procMacro.attributes.enable',
  'rust-analyzer.procMacro.server.extraEnv',
  'rust-analyzer.cargo.buildScripts.enable',
  'rust-analyzer.inlayHints.lifetimeElisionHints.enable',
  'rust-analyzer.inlayHints.closureReturnTypeHints.enable',
  'rust-analyzer.checkOnSave',
  'rust-analyzer.check.command',
  'rust-analyzer.diagnostics.enable',
  'bacon-ls.updateOnSave',
  'bacon-ls.updateOnSaveWaitMillis',
  'bacon-ls.createBaconPreferencesFile',
  'bacon-ls.runBaconInBackground',
];

export const VERSION_KEY = 'rod.version';
export const CONFIG_KEY  = 'rod.config';
export const CURRENT_VER = 2;
