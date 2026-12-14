import { draft, latest } from "../src/db/store";
import { validate } from "../src/lib/model";
for (const id of ["upb", "simulation"]) {
  validate(draft(id).data);
  validate(latest(id)?.payload);
  console.log(id, "OK");
}
