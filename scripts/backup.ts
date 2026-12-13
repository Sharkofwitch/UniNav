import { sql } from "../src/db/store";
void sql
  .backup(`${process.env.UNINAV_DIR || "storage"}/backup-${Date.now()}.sqlite`)
  .then(console.log);
