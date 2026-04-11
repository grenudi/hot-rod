# 🦀 Rust on Drugs

VS Code extension pack that turns VS Code into a proper Rust IDE.  
Installs everything. Detects your machine. Configures everything on first launch.  
Only activates when a Rust project is detected — silent otherwise.

---

## What it does

1. Installs 7 extensions in one click
2. On first launch in a Rust project: opens a setup panel, detects your CPU/RAM/OS, pre-fills settings
3. Checks all dependencies before applying — shows green/red status badges, links to install docs
4. Applies ~40 rust-analyzer settings optimised for your machine
5. Never touches your config again until you ask

---

## Bundled extensions

| Extension | Purpose |
|-----------|---------|
| `rust-lang.rust-analyzer` | Core Rust LSP |
| `tamasfe.even-better-toml` | Cargo.toml syntax + validation |
| `serayuzgur.crates` | Inline crate version hints |
| `vadimcn.vscode-lldb` | Native debugger |
| `usernamehw.errorlens` | Inline errors on the same line |
| `mkhl.direnv` | Auto-loads Nix devShells |
| `MatteoBigoi.bacon-ls-vscode` | Feeds bacon diagnostics as LSP |

---

## Installing Dependencies

### Required on all systems

```bash
# Rust toolchain (required — nothing works without this)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup component add rustfmt clippy rust-src
```

---

### NixOS

**Recommended: per-project devShell** (the `flake.nix` in this repo is a ready-to-use template).

```bash
# Copy flake into your project
cp flake.nix /your/project/
cd /your/project && direnv allow
```

The devShell provides: `rustc`, `cargo`, `rustfmt`, `clippy`, `rust-analyzer`, `bacon`, `bacon-ls`, `mold`, and more.

For global installs without a devShell:

```bash
nix profile install nixpkgs#rustup
nix profile install nixpkgs#bacon
nix profile install nixpkgs#bacon-ls
```

**NixOS + rustup note:** make sure `~/.cargo/bin` is in your `sessionVariables.PATH` in your NixOS config or Home Manager profile so VS Code can find the binaries.

---

### Arch Linux

```bash
sudo pacman -S rustup mold lld
rustup default stable
rustup component add rustfmt clippy rust-src
cargo install --locked bacon bacon-ls
```

---

### Ubuntu / Debian

```bash
# Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env
rustup component add rustfmt clippy rust-src

# Fast linker (optional, see linker section below)
sudo apt install mold lld    # Ubuntu 22.04+

# Bacon
cargo install --locked bacon bacon-ls
```

---

### Fedora / RHEL

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env
sudo dnf install mold lld
cargo install --locked bacon bacon-ls
```

---

### macOS

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env
brew install llvm          # provides lld
cargo install --locked bacon bacon-ls
```

---

### Windows

```powershell
# Download rustup-init.exe from https://rustup.rs
rustup component add rustfmt clippy rust-src
winget install LLVM.LLVM   # provides lld
cargo install --locked bacon bacon-ls
```

---

## Fast Linker Setup (mold / lld)

**This extension does NOT set `RUSTFLAGS` globally.**  
Setting `RUSTFLAGS` in `rust-analyzer.cargo.extraEnv` poisons RA's internal build script compilation and causes cascading false lint errors on every crate it touches.

Set it per-project in `.cargo/config.toml` instead:

```toml
# .cargo/config.toml  (Linux with mold)
[target.x86_64-unknown-linux-gnu]
linker    = "clang"
rustflags = ["-C", "link-arg=-fuse-ld=mold"]

# .cargo/config.toml  (macOS with lld)
[target.aarch64-apple-darwin]
rustflags = ["-C", "link-arg=-fuse-ld=/opt/homebrew/opt/llvm/bin/ld64.lld"]
```

Or in your Nix `flake.nix` shellHook (only affects terminal builds, not RA):

```bash
shellHook = ''
  export RUSTFLAGS="-C link-arg=-fuse-ld=mold"
'';
```

---

## Commands

| Command | Description |
|---------|-------------|
| `Rust on Drugs: Reconfigure` | Re-open the setup panel |
| `Rust on Drugs: Check Dependencies` | Scan PATH, report missing |
| `Rust on Drugs: Show Status` | Print current config to Output |
| `Rust on Drugs: Reset All Settings` | Remove all applied settings |

---

## Activation

The extension only activates when:
- The workspace contains a `Cargo.toml`, or
- The active editor has a `.rs` file open

On non-Rust workspaces it shows a brief 4-second status bar notice and loads nothing.

---

## Build from source

```bash
git clone https://github.com/yourusername/rust-on-drugs
cd rust-on-drugs
./scripts/build.sh --install
```

---

## Project layout

```
src/
  extension.ts   entry point, wire-only
  rust.ts        Rust project detection
  deps.ts        dependency probing + install hints
  settings.ts    UserConfig, STATIC settings, buildSettings()
  onboarding.ts  setup webview
```

See [PUBLISHING.md](PUBLISHING.md) for how to publish to VS Marketplace and Open VSX.
