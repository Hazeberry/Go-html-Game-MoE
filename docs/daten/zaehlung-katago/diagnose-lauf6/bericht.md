# Diagnose der ungleichen Doppelläufe (KataGo, 41|312, Seed 2)

Vorabfestlegung: docs/zaehlung-katago-diagnose-vorabfestlegung.md. Gilt nur für diesen Fall, dieses Netz und den Pool der Actions-Runner zum Zeitpunkt des Laufs.
Commit 7e71b7715cc9152405617552ad6f81d20f310c1b.

**Gültig.**

**Befund B1.** Beobachteter Zusammenhang: Innerhalb jedes Jobs gleich, 2 verschiedene Zugfolgen insgesamt, und jede der 5 beobachteten Varianten spielte genau eine (Intel(R) Xeon(R) 6975P-C (AWS): 13 Jobs; AMD EPYC 9V74 80-Core Processor (Azure): 3 Jobs; AMD EPYC 9V45 96-Core Processor (Azure): 2 Jobs; INTEL(R) XEON(R) PLATINUM 8573C (Azure): 1 Job; AMD EPYC 7763 64-Core Processor (Azure): 5 Jobs). Das ist ein Zusammenhang in diesen Daten, kein Nachweis der Ursache; bei einer Variante mit nur einem Job ist „genau eine Zugfolge“ schwach belegt.

| Job | Cloud | Region | CPU | FMA | AVX2 | AVX-512 | glibc | beide Durchläufe gleich | Zugfolge D1 | Zugfolge D2 | erste 10 wie Lauf 3 (D1/D2) | 11. Halbzug (D1/D2) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | AWS | us-west-2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 2 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 3 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 4 | Azure | eastus2 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 5 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 6 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 7 | AWS | us-west-2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 8 | Azure | westus3 | AMD EPYC 9V45 96-Core Processor | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 9 | AWS | us-west-2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 10 | Azure | eastus3 | INTEL(R) XEON(R) PLATINUM 8573C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 11 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 12 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 13 | AWS | us-west-2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 14 | Azure | westus2 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 15 | Azure | eastus | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 16 | Azure | westus2 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 17 | Azure | eastus | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 18 | Azure | southcentralus | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 19 | Azure | centralus | AMD EPYC 9V45 96-Core Processor | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 20 | Azure | eastus | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 21 | AWS | us-west-2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 22 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |
| 23 | Azure | southcentralus | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | ja | Lauf 3, Durchlauf 2 | Lauf 3, Durchlauf 2 | ja / ja | PASS / PASS |
| 24 | AWS | us-east-1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | ja | Lauf 3, Durchlauf 1 | Lauf 3, Durchlauf 1 | ja / ja | L19 / L19 |

## Je Maschinenvariante

Gezählt werden die Zugfolgen beider Durchläufe aller Jobs der Variante.

| Variante (CPU, Merkmale, Cloud) | Jobs | verschiedene Zugfolgen | 11. Halbzug (nur Läufe mit gleichen ersten zehn) |
|---|---:|---:|---|
| Intel(R) Xeon(R) 6975P-C · fma=1,avx2=1,avx512f=1 · cloud=AWS | 13 | 1 | L19 ×26 |
| AMD EPYC 9V74 80-Core Processor · fma=1,avx2=1,avx512f=1 · cloud=Azure | 3 | 1 | PASS ×6 |
| AMD EPYC 9V45 96-Core Processor · fma=1,avx2=1,avx512f=1 · cloud=Azure | 2 | 1 | L19 ×4 |
| INTEL(R) XEON(R) PLATINUM 8573C · fma=1,avx2=1,avx512f=1 · cloud=Azure | 1 | 1 | L19 ×2 |
| AMD EPYC 7763 64-Core Processor · fma=1,avx2=1,avx512f=0 · cloud=Azure | 5 | 1 | PASS ×10 |

## Entscheidung am 11. Halbzug

Läufe mit denselben ersten zehn Halbzügen wie in Lauf 3: 48 von 48; 11. Halbzug dort: L19 ×32, PASS ×16. In Lauf 3 spielte Durchlauf 1 L19, Durchlauf 2 Pass.

Verschiedene Zugfolgen insgesamt:
- Lauf 3, Durchlauf 1: F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 L19 D1 PASS PASS
- Lauf 3, Durchlauf 2: F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 PASS PASS
