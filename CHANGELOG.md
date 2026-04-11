# Changelog

## [0.2.0] — current

### Fixed
- Removed `RUSTFLAGS` from `rust-analyzer.cargo.extraEnv` — this was injecting
  a mold linker flag into every internal RA build, causing cascading false lint
  errors on all proc-macro crates (proc-macro2, serde, anyhow, etc.)
- Extension now only activates in workspaces with a `Cargo.toml` or `.rs` file

### Changed
- Complete rewrite: 5 focused modules (extension, rust, deps, settings, onboarding)
- Dep status panel in setup UI: green/red cards with version + install links
- CURRENT_VER bumped to 2 — existing users with broken RUSTFLAGS settings get re-prompted

## [0.1.0] — initial

- First-run setup with system auto-detection
- Extension pack: rust-analyzer, even-better-toml, crates, vscode-lldb, errorlens, direnv, bacon-ls-vscode
- All inlay hints, code lens, semantic highlighting, hover actions
- Bacon + bacon-ls optional checker mode
- Per-platform install hints
- GitHub Actions publish workflow
