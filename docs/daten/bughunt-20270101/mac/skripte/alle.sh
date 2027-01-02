#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Aufruf im Ordner mit skripte/: NODE_PATH=<node_modules> bash skripte/alle.sh <checkout>
R=$(cd "$1" && pwd); mkdir -p belege; : > belege/befehle.txt
for id in G01 G02 G03 G04 G05 G06 G07 G08 G09; do
  node skripte/faelle.js $id "$R" > belege/$id.jsonl 2> belege/$id.stderr.txt; c=$?
  echo "cwd=$PWD | NODE_PATH=$NODE_PATH node skripte/faelle.js $id $R | exit=$c" | tee -a belege/befehle.txt
done
