# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Setzt GNUGO_PFAD. GNUGO hat Vorrang, sonst /usr/games/gnugo, sonst gnugo im PATH.
# Fehlt alles, bleibt der Ubuntu-Pfad stehen.
if [ -n "${GNUGO:-}" ]; then
  GNUGO_PFAD=$GNUGO
elif [ -x /usr/games/gnugo ]; then
  GNUGO_PFAD=/usr/games/gnugo
elif command -v gnugo >/dev/null 2>&1; then
  GNUGO_PFAD=$(command -v gnugo)
else
  GNUGO_PFAD=/usr/games/gnugo
fi
