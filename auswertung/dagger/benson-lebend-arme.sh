#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Bash 4 oder neuer, sonst Abbruch mit Grund (auswertung/bash-fassung.sh).
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../bash-fassung.sh"
# Die Arme der Messung zu bensonAliveExempt (docs/benson-lebend-treppe.md §2).
# Aufbau wie parameter-arme.sh; parameter-spielen.sh liest die Datei über
# ARME_DATEI ein.
ARM_REIHE=(A B)
declare -A ARM_KI=(
  [A]=""
  [B]="bensonAliveExempt=1"
)
