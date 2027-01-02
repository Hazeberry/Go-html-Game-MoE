#!/bin/bash
# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# T-1, vorher und nachher: die beiden neuen Tests gegen die alte und die neue Ausgabe der Kindprozesse, dazu ein Bytevergleich.
# Der alte Checkout bekommt drei Hilfsdateien in tests/, deshalb dafür einen eigenen Worktree nehmen.
# Aufruf: bash pruefe-t1.sh <alter Checkout> <neuer Checkout> <Läufe je Stand> <node> [<node> …]
ALT=$1; NEU=$2; N=$3; shift 3; A=$(mktemp); B=$(mktemp); trap 'rm -f "$A" "$B"' EXIT
# Neue Tests, aber die Ausgabe des Kindprozesses steht wie vor der Korrektur
zeile=$(grep -n '^if (TEILE\[process.argv\[2\]\])' "$NEU/tests/punkte-bewertung.js" | cut -d: -f1)
{ head -n $((zeile - 1)) "$NEU/tests/punkte-bewertung.js"; grep '^if (TEILE\[process.argv\[2\]\])' "$ALT/tests/punkte-bewertung.js"; tail -n +$((zeile + 1)) "$NEU/tests/punkte-bewertung.js"; } > "$ALT/tests/punkte-neuer-test.js"
echo "module.exports = {...require('./rahmen'), gibAusUndEnde: text => { process.stdout.write(text); process.exit(0); }};" > "$ALT/tests/rahmen-alte-bauart.js"
sed "s/^const RAHMEN = .*/const RAHMEN = path.join(TESTS, 'rahmen-alte-bauart.js');/" "$NEU/tests/testlauf.js" > "$ALT/tests/testlauf-neuer-test.js"
eins() { (cd "$1" && TEST_FILTER="$3" "$4" "$2" | grep -E '^  [✓✗]|erwartet' | sed -E 's/^ +//; s/ \([0-9]+ Prüfungen, [0-9]+ ms\)//' | paste -sd' ' -); }
mehrfach() { for ((i = 0; i < N; i += 2)); do eins "$@" & eins "$@" & wait; done | sort | uniq -c; }   # zwei Läufe gleichzeitig
echo "alt $(git -C "$ALT" rev-parse HEAD)"; echo "neu $(git -C "$NEU" rev-parse HEAD), Testdateien: $(cd "$NEU/tests" && cat rahmen.js punkte-bewertung.js netz-top-schutz.js testlauf.js | sha256sum | cut -c1-16)"
for node in "$@"; do
  echo; echo "=== $("$node" -v), $(uname -sm)"
  echo "T-T1-1, alte Ausgabe:"; mehrfach "$ALT" tests/punkte-neuer-test.js 'Kindprozess: Die Ausgabe' "$node"
  echo "T-T1-1, neue Ausgabe:"; mehrfach "$NEU" tests/punkte-bewertung.js 'Kindprozess: Die Ausgabe' "$node"
  echo "T-T1-2, alte Ausgabe:"; mehrfach "$ALT" tests/testlauf-neuer-test.js 'gibAusUndEnde' "$node"
  echo "T-T1-2, neue Ausgabe:"; mehrfach "$NEU" tests/testlauf.js 'gibAusUndEnde' "$node"
  echo "Ausgabe in eine Datei, alt gegen neu:"
  for aufruf in 'punkte-bewertung.js --strecken index.html' 'punkte-bewertung.js --punkte index.html' 'punkte-bewertung.js --staende index.html' 'netz-top-schutz.js --kind index.html 0 1' 'netz-top-schutz.js --kind index.html 1 1' 'netz-top-schutz.js --kind index.html 0 0'; do
    (cd "$ALT" && "$node" tests/$aufruf > "$A"; echo "$?" > "$A.exit") & (cd "$NEU" && "$node" tests/$aufruf > "$B"; echo "$?" > "$B.exit") & wait
    cmp -s "$A" "$B" && g=bytegleich || g=VERSCHIEDEN
    echo "  $aufruf: $g, $(wc -c < "$B" | tr -d ' ') Byte, Exit $(cat "$A.exit") und $(cat "$B.exit"), SHA-256 $(sha256sum < "$B" | cut -c1-16)"; rm -f "$A.exit" "$B.exit"
  done
done
