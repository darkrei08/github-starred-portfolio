# Refresh starred workflow remediation
Feature tracking for the failed native-list scheduler run and the requested publish, refresh, and verification cycle.
Scope: resolve the pertinent GitHub issues, publish the verified workflow fix, refresh starred repositories and categorizations, and prove scheduler behavior.

## Specs

1. **S1**: "Risolvi tutte le issue del repository `github-starred-portfolio`."
2. **S2**: "Ripeti la pubblicazione e tutti i test necessari."
3. **S3**: "Esegui il refresh dei repo stellati e delle categorizzazioni."
4. **S4**: "Verifica quindi se lo scheduler funziona correttamente."
5. **S5**: "Controlla risultati persistiti, log, errori e stato finale."

## Tasks

- T1 (S1, S2): complete the empty-membership and failure-observability contracts; route: implement, test, publish; commit: pending
- T2 (S3): refresh the authenticated starred snapshot and deterministic categorizations; route: workflow-equivalent refresh; commit: pending
- T3 (S4, S5): verify manual and scheduled workflow behavior, persisted outputs, logs, and final issue state; route: runtime verification; commit: pending

## Log

- L1: "Procedi alla risoluzione di tutti le issue e rifai oubblicazione e test e refesch dei repo stellati e categorizzaizoni per capire s epoi funzionera los cheduler"
- L2: The failed run passed snapshot refresh, repository checks, and dry-run planning, then failed during native-list apply because GraphQL received `listIds: null`; the local fix already emits the documented empty-array form and preserves the sync exit status.
