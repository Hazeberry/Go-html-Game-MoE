#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Bash 4 oder neuer, sonst Abbruch mit Grund (auswertung/bash-fassung.sh).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../bash-fassung.sh"
# Die Arme von Stufe 2 der Musteranker-Messung (docs/muster-anker-pass-vorabfestlegung.md, Nachtrag „Festlegung
# von Stufe 2“). Aufbau wie arme.sh: ARM_KI nennt, was der Arm gegenüber dem Default ändert. D ist der Default
# (musterAnkerPass 0), A1 setzt den Distanzschlüssel nach einem echten Gegnerpass auf l:keiner.
ARM_REIHE=(D A1)
declare -A ARM_KI=(
  [D]=""
  [A1]="musterAnkerPass=1"
)
