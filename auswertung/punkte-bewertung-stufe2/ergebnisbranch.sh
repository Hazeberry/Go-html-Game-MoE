#!/usr/bin/env bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Letzter Schritt der beiden Messworkflows von Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md): Zusammenfassung, Ergebnisbranch, Exit-Code.
# STATUS ist der Exit-Code des Berichts: 0 gültig, 1 kein Urteil, 4 noch offen. PHASE ist vorpruefung oder hauptlauf.
set -euo pipefail
if [ -f ergebnisse/bericht.md ]; then cat ergebnisse/bericht.md >> "$GITHUB_STEP_SUMMARY"; fi
if [ "$STATUS" = 4 ]; then
  echo "::error::Noch nicht abgeschlossen. Belegte Ausfälle und abgelehnte Kalibrierungen mit „Re-run failed jobs“ fortsetzen."
  exit 1
fi
if [ "$STATUS" = 0 ] || [ "$STATUS" = 1 ]; then
  name="lauf${GITHUB_RUN_NUMBER}"
  if [ "$GITHUB_RUN_ATTEMPT" -gt 1 ]; then name="${name}-versuch${GITHUB_RUN_ATTEMPT}"; fi
  zweig="ergebnisse/punkte-bewertung-stufe2-${PHASE}-${name}"
  ziel="docs/daten/punkte-bewertung-stufe2/${PHASE}-${name}"
  if [ "$PHASE" = hauptlauf ]; then ziel="docs/daten/punkte-bewertung-stufe2/${name}"; fi
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  git checkout -q -b "$zweig"
  mkdir -p "$ziel"
  cp -r ergebnisse/. "$ziel/"
  git add "$ziel"
  git commit -q -m "Punkte zählen in der Suche, Stufe 2, ${PHASE}: Lauf ${GITHUB_RUN_NUMBER}, Versuch ${GITHUB_RUN_ATTEMPT}" \
                -m "Workflow-Lauf ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}/attempts/${GITHUB_RUN_ATTEMPT}"
  git push -q origin "$zweig"
  echo "Ergebnisse auf Branch \`$zweig\` unter \`$ziel\`" >> "$GITHUB_STEP_SUMMARY"
fi
if [ "$STATUS" != 0 ]; then echo "::error::Nicht gültig oder nicht bestanden (Bericht Exit $STATUS, Gründe in bericht.md)"; exit 1; fi
