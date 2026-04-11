{
  description = "Rust development environment";

  inputs = {
    nixpkgs.url      = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url  = "github:numtide/flake-utils";
    rust-overlay.url = "github:oxalica/rust-overlay";
    rust-overlay.inputs.nixpkgs.follows = "nixpkgs";
  };

  outputs = { nixpkgs, flake-utils, rust-overlay, ... }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; overlays = [ (import rust-overlay) ]; };

        rust = pkgs.rust-bin.stable.latest.default.override {
          extensions = [ "rust-src" "rust-analyzer" "clippy" "rustfmt" ];
        };
      in {
        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            rust
            mold            # fast linker
            bacon           # background checker
            bacon-ls        # LSP bridge for bacon
            cargo-nextest   # faster test runner
            cargo-audit     # security audit
            cargo-expand    # macro expansion
            pkg-config
            openssl.dev
          ];

          shellHook = ''
            export CARGO_TARGET_DIR="/tmp/cargo-$(basename $PWD)"
            export RUST_SRC_PATH="${rust}/lib/rustlib/src/rust/library"
            export RAYON_NUM_THREADS="$(nproc)"
            echo "🦀 Rust devshell ($(rustc --version))"
          '';
        };
      });
}
