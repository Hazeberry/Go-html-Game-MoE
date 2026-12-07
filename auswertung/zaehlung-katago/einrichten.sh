#!/usr/bin/env bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# KataGo, Netz und Lizenz für .github/workflows/zaehlung-katago.yml (docs/zaehlung-katago-vorabfestlegung.md §4, §6 Nr. 1,
# Nachtrag „Lizenz der Netze“). Bricht ab, wenn eine Prüfsumme nicht stimmt, das Netz nicht festgelegt oder kein
# kata1-Netz ohne zhizi ist oder die Lizenzseite die maßgeblichen Sätze nicht enthält. Der vollständige Lizenztext liegt
# danach neben der Netzdatei in $RUNNER_TEMP/netz (Hinweispflicht); die Gewichte verlassen den Runner nicht.
set -euo pipefail
: "${RUNNER_TEMP:?}" "${KATAGO_URL:?}" "${KATAGO_ZIP_SHA:?}" "${KATAGO_SHA:?}" "${LIZENZ_URL:?}"
if [ -z "${NETZ_DATEI:-}" ] || [ -z "${NETZ_URL:-}" ] || [ -z "${NETZ_SHA:-}" ]; then
  echo "::error::Netz nicht festgelegt (NETZ_DATEI, NETZ_URL, NETZ_SHA im Workflow)"; exit 1
fi
if ! [[ "$NETZ_DATEI" =~ ^kata1-b(18c384nbt|15c192)-.*\.bin\.gz$ ]] || [[ "$NETZ_DATEI" == *zhizi* ]] || [[ "$NETZ_URL" != */"$NETZ_DATEI" ]]; then
  echo "::error::Netz $NETZ_DATEI ist kein kata1-Netz b18c384nbt/b15c192 ohne zhizi oder passt nicht zur URL"; exit 1
fi
mkdir -p "$RUNNER_TEMP/katago" "$RUNNER_TEMP/netz"
curl -fsSL "$KATAGO_URL" -o "$RUNNER_TEMP/katago.zip"
echo "$KATAGO_ZIP_SHA  $RUNNER_TEMP/katago.zip" | sha256sum -c -
unzip -q -o "$RUNNER_TEMP/katago.zip" -d "$RUNNER_TEMP/katago"
echo "$KATAGO_SHA  $RUNNER_TEMP/katago/katago" | sha256sum -c -
(cd "$RUNNER_TEMP/katago" && ./katago --appimage-extract > /dev/null)
curl -fsSL "$LIZENZ_URL" -o "$RUNNER_TEMP/netz/KataGo-Neural-Network-License.html"
for satz in 'including all networks on the' 'Permission is hereby granted, free of charge, to any person obtaining a copy of the neural net files'; do
  grep -qF "$satz" "$RUNNER_TEMP/netz/KataGo-Neural-Network-License.html" || { echo "::error::Lizenzseite ohne „$satz“"; exit 1; }
done
curl -fsSL "$NETZ_URL" -o "$RUNNER_TEMP/netz/$NETZ_DATEI"
echo "$NETZ_SHA  $RUNNER_TEMP/netz/$NETZ_DATEI" | sha256sum -c -
"$RUNNER_TEMP/katago/squashfs-root/AppRun" version | head -n 1
