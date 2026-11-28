# Auto push and release workflow

Configure tag-driven GitHub Release automation and push the pending README refinement.

## Specs

- S1: "fai il push dei commit e nuova release sempre in automatico con github actions"
- S2: "Configura una GitHub Action che esegua automaticamente il push dei commit e crei una nuova release."
- S3: "Esamina prima i workflow, le istruzioni del progetto e il processo di release esistente."
- S4: "Usa le convenzioni e gli strumenti già presenti nel repository."
- S5: "Definisci gli eventi che avviano il workflow in base al processo esistente."
- S6: "Configura i permessi necessari per il push e la creazione della release."
- S7: "Evita che i commit automatici riavviino il workflow all’infinito."
- S8: "Non inventare credenziali o segreti."
- S9: "Se il processo esistente non chiarisce come creare commit o versioni, segnala le decisioni necessarie."
- S10: "Verifica la sintassi e il comportamento del workflow con gli strumenti disponibili."
- S11: "Riporta i file modificati, le verifiche eseguite e le eventuali impostazioni necessarie su GitHub."
- S12: Decisione dell'utente: "Push di un tag vX.Y.Z" e "Commit e push ora".

## Tasks

- T1 — S2-S9,S12 — Add tag-driven release workflow with least privilege and loop prevention — commit: pending
- T2 — S4,S11 — Document the tag/release procedure in the publishing guide — commit: pending
- T3 — S1,S12 — Commit and push the pending README refinement to origin/main — commit: 556f0be
- T4 — S10 — Validate workflow syntax, trigger logic and release command behavior locally — commit: pending
- T5 — S11 — Report modified files, checks and required GitHub settings — commit: n/a

## Log

- L1: "fai il push dei commit e nuoav release smepre in automatico con fgithub acriont"
- L2: "Configura una GitHub Action che esegua automaticamente il push dei commit e crei una nuova release."
- L3: Decisione dell'utente: "Push di un tag vX.Y.Z"; "Commit e push ora".
