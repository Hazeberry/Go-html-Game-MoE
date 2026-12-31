<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Passprobe der Mechanismusdiagnose

Explorative Probe vom 31.12.2026. Die Passregel bleibt unverändert. 500 Simulationen, Seed 1, Referenzdefaults sonst unverändert.

`pass.json` enthält die beiden Endspielstellungen der Skalierungsdiagnose und die rekonstruierbaren Handpartien. Fehlende Partien und fehlende Züge stehen unter `fehlend`. Die beiden Samsung-A20S-Partien mit 398 und 422 Zügen liegen in diesem Bestand nicht als reproduzierbare Partiedatei vor und fehlen deshalb in dieser Probe. Die vorhandenen Handpartien tragen keine Geräteangabe. Aus ihnen wird keine Gerätezuordnung ergänzt. `evaluateBoardNachZug` ist die Bewertung nach dem Steinzug. `punktgewinn` ist die Differenz zu `evaluateBoardVorher`.

Wiederholen: `node auswertung/mcts-mechanismus/pass.js --aus ORDNER`.
