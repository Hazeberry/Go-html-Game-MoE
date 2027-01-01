# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Setzt GNUGO_PFAD. GNUGO hat Vorrang, sonst /usr/games/gnugo, sonst gnugo im PATH.
# command -v allein reicht nicht: Bash nennt auch eine nicht ausführbare Datei.
# Fehlt alles, bleibt der Ubuntu-Pfad stehen.
gnugo_im_pfad() {
  local gefunden
  gefunden=$(command -v gnugo 2>/dev/null) || return 1
  [ -n "$gefunden" ] && [ -x "$gefunden" ] || return 1
  printf %s "$gefunden"
}
if [ -n "${GNUGO:-}" ]; then
  GNUGO_PFAD=$GNUGO
elif [ -x /usr/games/gnugo ]; then
  GNUGO_PFAD=/usr/games/gnugo
elif GNUGO_PFAD=$(gnugo_im_pfad); then
  :
else
  GNUGO_PFAD=/usr/games/gnugo
fi
