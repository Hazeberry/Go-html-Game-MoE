#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Bash 4 oder neuer, sonst Abbruch mit Grund (auswertung/bash-fassung.sh).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../bash-fassung.sh"
# Die Arme der netzTopSchutz-Messung (docs/netz-top-schutz-vorabfestlegung.md §3). Aufbau wie arme.sh:
# ARM_KI nennt, was der Arm gegenüber dem Default ändert. D ist der Default (netzTopSchutz 0), TS schützt
# die Netz-Favoriten beim Nachrücken (netzTopSchutz 1).
# ACHTUNG: D heißt „Default“. Gemessen wurde auf dcaac2e mit Default 0 (Lauf 1, Nachtrag 3). Seit Nachtrag 4 ist der
# Default 1; mit dieser Datei wären D und TS dann gleich. Ein neuer Lauf braucht eine eigene Festlegung.
ARM_REIHE=(D TS)
declare -A ARM_KI=(
  [D]=""
  [TS]="netzTopSchutz=1"
)
