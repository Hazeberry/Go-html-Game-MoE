# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Die Arm-Dateien nutzen assoziative Arrays (declare -A). Die gibt es erst ab
# Bash 4. macOS liefert unter /bin/bash die Fassung 3.2. Der Abbruch nennt die
# Abhängigkeit, statt später an declare oder einer unbound variable zu scheitern.
if [ -z "${BASH_VERSINFO+x}" ] || [ "${BASH_VERSINFO[0]}" -lt 4 ]; then
  echo "Bash 4 oder neuer nötig, gefunden: ${BASH_VERSION:-keine Bash}. Unter macOS Homebrew-Bash vor /bin/bash in PATH legen." >&2
  exit 2
fi
