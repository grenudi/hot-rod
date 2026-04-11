# Publishing

## One-time setup

```bash
npm install -g @vscode/vsce ovsx
```

### VS Marketplace

1. Go to https://dev.azure.com → sign in with Microsoft account
2. **User Settings → Personal Access Tokens → New Token**
   - Organization: **All accessible organizations** ← easy to get wrong
   - Scopes: **Marketplace → Manage**
3. Create publisher: `vsce create-publisher your-name`
4. Update `"publisher"` in `package.json`

### Open VSX (VSCodium / Gitpod)

1. Sign in at https://open-vsx.org with GitHub
2. Create namespace: `ovsx create-namespace your-name -p YOUR_TOKEN`

---

## Publish

```bash
./scripts/build.sh          # compile + package

vsce publish                # VS Marketplace
ovsx publish -p YOUR_TOKEN  # Open VSX

# Version bumps
vsce publish patch           # 0.1.0 → 0.1.1
vsce publish minor           # 0.1.0 → 0.2.0
```

---

## GitHub Actions (auto on git tag)

Store secrets in repo **Settings → Secrets → Actions**:

| Secret | Value |
|--------|-------|
| `VSCE_TOKEN` | Azure DevOps PAT |
| `OVSX_TOKEN` | Open VSX token |

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The `.github/workflows/publish.yml` handles the rest.

---

## Common errors

| Error | Fix |
|-------|-----|
| 403 Forbidden | PAT created for specific org, not "All accessible organizations" |
| Publisher not found | Run `vsce create-publisher` first |
| Missing icon | Add `images/icon.png` (128×128 PNG) |
| Extension in "Verifying" | Normal — takes a few minutes |
