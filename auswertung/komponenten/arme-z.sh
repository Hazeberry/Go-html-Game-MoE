#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Bash 4 oder neuer, sonst Abbruch mit Grund (auswertung/bash-fassung.sh).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../bash-fassung.sh"
# Die Arme der netzZugKontext-Messung (docs/netz-zugkontext-messung-vorabfestlegung.md §4). Aufbau wie
# arme.sh: ARM_KI nennt, was der Arm gegenüber dem Default ändert. D ist der Default (netzZugKontext 1),
# Z0 das alte Verhalten der Netzeingabe nach einem Gegnerpass.
ARM_REIHE=(D Z0)
declare -A ARM_KI=(
  [D]=""
  [Z0]="netzZugKontext=0"
)
