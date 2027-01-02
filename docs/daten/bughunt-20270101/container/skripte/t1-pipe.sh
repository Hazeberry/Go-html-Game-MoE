#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# T-1: Wie viele Byte der Ausgabe von "--punkte" kommen an? Einmal in eine Datei, dreimal über eine Shell-Pipe,
# deren Leser eine Sekunde wartet, dreimal über eine mit sofortigem Leser. Aufruf: bash t1-pipe.sh <checkout>
cd "$1" || exit 1; T=$(mktemp); trap 'rm -f "$T"' EXIT
echo "$(node -v), $(uname -sm), Commit $(git rev-parse --short=8 HEAD)"
node tests/punkte-bewertung.js --punkte index.html > "$T"; rc=$?; echo "Datei: $(wc -c < "$T") Byte, Exit $rc"
for i in 1 2 3; do echo "Pipe, Leser wartet 1 s: $(set -o pipefail; node tests/punkte-bewertung.js --punkte index.html | { sleep 1; wc -c; }; echo "Byte, Exit $?")" | paste -sd" "; done
for i in 1 2 3; do echo "Pipe, Leser sofort: $(set -o pipefail; node tests/punkte-bewertung.js --punkte index.html | wc -c; echo "Byte, Exit $?")" | paste -sd" "; done
