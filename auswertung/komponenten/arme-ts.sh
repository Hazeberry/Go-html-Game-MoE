#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Die Arme der netzTopSchutz-Messung (docs/netz-top-schutz-vorabfestlegung.md §3). Aufbau wie arme.sh:
# ARM_KI nennt, was der Arm gegenüber dem Default ändert. D ist der Default (netzTopSchutz 0), TS schützt
# die Netz-Favoriten beim Nachrücken (netzTopSchutz 1).
ARM_REIHE=(D TS)
declare -A ARM_KI=(
  [D]=""
  [TS]="netzTopSchutz=1"
)
