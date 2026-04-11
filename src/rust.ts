import * as vscode from 'vscode';

/** True if workspace contains a Cargo.toml or the active editor is a .rs file */
export async function isRustProject(): Promise<boolean> {
  const activeFile = vscode.window.activeTextEditor?.document.fileName ?? '';
  if (activeFile.endsWith('.rs')) return true;

  const found = await vscode.workspace.findFiles('**/Cargo.toml', '**/node_modules/**', 1);
  return found.length > 0;
}
