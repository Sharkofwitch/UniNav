import { demo } from "../../scripts/demo";
import upb from "../../data/upb.json";
import { validate } from "./model";
import { indexPlaces } from "./search";

// Hosted previews only expose the two checked-in datasets. Never open a
// writable database or substitute fictional data for a missing real campus.
export function previewSnapshot(simulation: boolean) {
  const data = simulation ? demo() : validate(upb);
  for (const level of data.levels) delete level.plan;
  return {
    data,
    revision: simulation ? 2 : 1,
    index: indexPlaces(data.places),
    preview: true,
  };
}
