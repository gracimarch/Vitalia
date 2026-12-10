#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────
# Vitalia — Concurrent Local Servers (Main, Legacy & Storybook)
# ─────────────────────────────────────────────────────────

set -e

MAIN_DIR="$(cd "$(dirname "$0")" && pwd)"
LEGACY_DIR="$(cd "$MAIN_DIR/.." && pwd)/Vitalia-legacy"
MAIN_PORT=3000
LEGACY_PORT=8080
STORYBOOK_PORT=6006

# Terminal colors
BOLD="\033[1m"
GREEN="\033[32m"
CYAN="\033[36m"
YELLOW="\033[33m"
RESET="\033[0m"

echo -e "\n${BOLD}${CYAN}╔═══════════════════════════════════════════════════════╗${RESET}"
echo -e "${BOLD}${CYAN}║     Vitalia Dual Server Environment (Main + Legacy)   ║${RESET}"
echo -e "${BOLD}${CYAN}╚═══════════════════════════════════════════════════════╝${RESET}\n"

# 1. Ensure git worktree for legacy exists
if [ ! -d "$LEGACY_DIR" ]; then
    echo -e "${YELLOW}⚙️  Legacy directory not found at $LEGACY_DIR.${RESET}"
    echo -e "   Creating git worktree from branch 'legacy'..."
    git -C "$MAIN_DIR" worktree add "$LEGACY_DIR" legacy
    echo -e "${GREEN}✔ Worktree created successfully.${RESET}\n"
fi

# 2. Free up ports if already in use
echo -e "🧹 Releasing ports $MAIN_PORT, $LEGACY_PORT and $STORYBOOK_PORT if occupied..."
lsof -ti tcp:$MAIN_PORT | xargs kill -9 2>/dev/null || true
lsof -ti tcp:$LEGACY_PORT | xargs kill -9 2>/dev/null || true
lsof -ti tcp:$STORYBOOK_PORT | xargs kill -9 2>/dev/null || true

# 3. Clean shutdown handler
cleanup() {
    echo -e "\n${YELLOW}🛑 Stopping all servers...${RESET}"
    if [ -n "$LEGACY_PID" ]; then
        kill "$LEGACY_PID" 2>/dev/null || true
    fi
    if [ -n "$STORYBOOK_PID" ]; then
        kill "$STORYBOOK_PID" 2>/dev/null || true
    fi
    lsof -ti tcp:$MAIN_PORT | xargs kill -9 2>/dev/null || true
    lsof -ti tcp:$LEGACY_PORT | xargs kill -9 2>/dev/null || true
    lsof -ti tcp:$STORYBOOK_PORT | xargs kill -9 2>/dev/null || true
    echo -e "${GREEN}✔ All servers stopped cleanly.${RESET}\n"
    exit 0
}

trap cleanup INT TERM EXIT

# 4. Start Legacy Server in background
echo -e "🏛️  Starting Legacy Server (HTML/CSS) on port $LEGACY_PORT..."
(cd "$LEGACY_DIR" && python3 server.py "$LEGACY_PORT") &
LEGACY_PID=$!

# 5. Start Storybook in background
echo -e "📚 Starting Storybook on port $STORYBOOK_PORT..."
(cd "$MAIN_DIR" && npx storybook dev -p "$STORYBOOK_PORT" --quiet) &
STORYBOOK_PID=$!

sleep 1

# 6. Optionally open browser
if [[ "$*" == *"--open"* ]] || [[ "$*" == *"-o"* ]]; then
    (sleep 2 && open "http://localhost:$MAIN_PORT" && open "http://localhost:$LEGACY_PORT" && open "http://localhost:$STORYBOOK_PORT") &
fi

# 7. Start Main Server (Next.js) in foreground
echo -e "${BOLD}${GREEN}✔ Legacy Server:${RESET}  http://localhost:$LEGACY_PORT"
echo -e "${BOLD}${CYAN}✔ Main Next.js:${RESET}   http://localhost:$MAIN_PORT"
echo -e "${BOLD}${YELLOW}✔ Storybook:${RESET}      http://localhost:$STORYBOOK_PORT"
echo -e "${YELLOW}👉 Press Ctrl+C at any time to stop all servers.${RESET}\n"

if command -v pnpm &> /dev/null; then
    pnpm dev -p "$MAIN_PORT"
else
    npx next dev -p "$MAIN_PORT"
fi

