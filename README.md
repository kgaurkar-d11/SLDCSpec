## OpenSpec Fork: intent-driven, interface-first workflow

This repository is a fork of upstream OpenSpec. It focuses on **zero-config**, **digestible planning checkpoints**, and **future-proof designs** (interfaces/contracts/extension points) so swapping components (like a database) is easier later.

### What this fork adds

- **Natural language start**: describe what you want (no slash commands required).
- **Auto-discovery**: scans your project, proposes an architecture map, and saves it.
- **Understands before planning**: builds + confirms a “how it works today” model from the code, then asks key questions upfront.
- **Review checkpoints**: pauses after each stage so you can approve/correct before moving on.
- **Interfaces & extension points**: design/tasks emphasize contracts so swapping components stays easy.

### Quickstart (use this fork in your project)

**Prereqs:** Node.js **20.19.0+** and `pnpm` (`npm i -g pnpm`).

Clone this repository locally (not counted as a command below), then:

1) **Remove any existing global OpenSpec install (upstream or older fork build):**

```bash
npm uninstall -g @fission-ai/openspec || true; pnpm unlink --global @fission-ai/openspec || true
```

2) **Install deps, build, and link this fork globally:**

```bash
cd /path/to/this-repo && pnpm install && pnpm run build && pnpm link --global
```

3) **Integrate into your project (regenerates agent instructions):**

```bash
cd /path/to/your-project && openspec init --force
```

### Update this fork later

```bash
cd /path/to/this-repo && git pull && pnpm install && pnpm run build && pnpm link --global && cd /path/to/your-project && openspec update
```

### Switch back to upstream OpenSpec

```bash
pnpm unlink --global @fission-ai/openspec || true; npm install -g @fission-ai/openspec@latest
```

### Upstream OpenSpec

For the default OpenSpec README and documentation, see the upstream project: `https://github.com/Fission-AI/OpenSpec`.
