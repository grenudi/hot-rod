import { execSync } from 'child_process';

// ── Types ─────────────────────────────────────────────────────────────────────

export type Platform = 'nixos' | 'arch' | 'ubuntu' | 'fedora' | 'macos' | 'windows' | 'linux' | 'unknown';

export interface Dep { name: string; found: boolean; version?: string; }

export interface DepsReport {
  rustc:   Dep;
  cargo:   Dep;
  rustfmt: Dep;
  bacon:   Dep;
  baconLs: Dep;
}

// ── Platform ──────────────────────────────────────────────────────────────────

export function platform(): Platform {
  if (process.platform === 'darwin') return 'macos';
  if (process.platform === 'win32')  return 'windows';
  try {
    if (process.env.NIX_PATH || process.env.NIXOS_CONFIG) return 'nixos';
    const r = execSync('cat /etc/os-release 2>/dev/null', { encoding: 'utf8' });
    if (r.includes('ID=nixos'))  return 'nixos';
    if (r.includes('ID=arch') || r.includes('ID_LIKE=arch')) return 'arch';
    if (r.includes('ID=fedora') || r.includes('ID=rhel'))    return 'fedora';
    if (r.includes('ID=ubuntu') || r.includes('ID_LIKE=debian')) return 'ubuntu';
    return 'linux';
  } catch { return 'unknown'; }
}

// ── Probing ───────────────────────────────────────────────────────────────────

function probe(bin: string): Dep {
  try {
    const version = execSync(`${bin} --version 2>/dev/null`, { encoding: 'utf8', timeout: 4000 })
      .trim().split('\n')[0];
    return { name: bin, found: true, version };
  } catch {
    return { name: bin, found: false };
  }
}

export function checkDeps(): DepsReport {
  return {
    rustc:   probe('rustc'),
    cargo:   probe('cargo'),
    rustfmt: probe('rustfmt'),
    bacon:   probe('bacon'),
    baconLs: probe('bacon-ls'),
  };
}

// ── Install hints ─────────────────────────────────────────────────────────────

// Returns a short install command for a dep on a given platform.
// Longer instructions are in the README — hints here just unblock the user fast.
export function hint(dep: keyof DepsReport, p: Platform): string {
  const map: Record<keyof DepsReport, Partial<Record<Platform | 'default', string>>> = {
    rustc: {
      nixos:   'nix profile install nixpkgs#rustup  # or add rustup to your flake devShell',
      arch:    'sudo pacman -S rustup && rustup default stable',
      ubuntu:  'curl --proto =\'=https\' --tlsv1.2 -sSf https://sh.rustup.rs | sh',
      fedora:  'curl --proto =\'=https\' --tlsv1.2 -sSf https://sh.rustup.rs | sh',
      macos:   'curl --proto =\'=https\' --tlsv1.2 -sSf https://sh.rustup.rs | sh',
      windows: 'Download rustup-init.exe from https://rustup.rs',
      default: 'https://rustup.rs',
    },
    cargo: {
      default: 'Installed alongside rustc via rustup',
    },
    rustfmt: {
      nixos:   'add rustfmt to your flake devShell packages',
      default: 'rustup component add rustfmt',
    },
    bacon: {
      nixos:   'nix profile install nixpkgs#bacon  # or add to flake devShell',
      arch:    'cargo install --locked bacon  or  paru -S bacon',
      macos:   'cargo install --locked bacon  or  brew install bacon',
      default: 'cargo install --locked bacon',
    },
    baconLs: {
      nixos:   'nix profile install nixpkgs#bacon-ls  # or add to flake devShell',
      default: 'cargo install --locked bacon-ls',
    },
  };
  const m = map[dep];
  return m[p] ?? m['default'] ?? `install ${dep}`;
}

// README anchor per platform — used in dep badges to deep-link to install docs
export function readmeAnchor(p: Platform): string {
  const anchors: Record<Platform, string> = {
    nixos:   '#nixos',
    arch:    '#arch-linux',
    ubuntu:  '#ubuntu--debian',
    fedora:  '#fedora--rhel',
    macos:   '#macos',
    windows: '#windows',
    linux:   '#linux',
    unknown: '#installing-dependencies',
  };
  return anchors[p];
}
