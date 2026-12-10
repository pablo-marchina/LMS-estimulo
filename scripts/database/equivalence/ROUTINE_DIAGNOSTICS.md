# Routine equivalence diagnostic

The canonical aggregate baseline remains unchanged. A mismatch in the routines digest must not be resolved by replacing that digest without evidence. The existing diagnostic now includes per-routine fingerprints (identity, metadata, configuration and source hashes). No routine bodies or table data are emitted.

Compare two snapshots of the same schema and PostgreSQL major version. The expected snapshot must come from an independently authorized, trustworthy reference corresponding to the recorded baseline; a current production database may have drifted and is not automatically that reference.

For an authorized read-only local PostgreSQL service configured in your private libpq service file:

```sh
PGSERVICE=authorized_reference PGOPTIONS='-c default_transaction_read_only=on' \
  psql -X -qAt -v ON_ERROR_STOP=1 -f scripts/database/equivalence/diagnostic.sql > reference-routines.json
PGSERVICE=local_replay PGOPTIONS='-c default_transaction_read_only=on' \
  psql -X -qAt -v ON_ERROR_STOP=1 -f scripts/database/equivalence/diagnostic.sql > replay-routines.json
node scripts/database/equivalence/compare-routines.mjs reference-routines.json replay-routines.json
node --test scripts/database/equivalence/compare-routines.test.mjs
```

Do not commit either diagnostic snapshot or connection details. Share only the approved, minimized difference report. The comparison isolates the changed fields; it does not prove semantic equivalence or authorize a migration. Re-run the unchanged canonical replay and baseline gate after any reviewed repair.
