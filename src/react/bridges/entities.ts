import type { TextIndex } from "../../collection/scope";

/** Copy entity annotations into detached renderer records, preserving caller order and multiplicity. */
export function rendererEntities(index: TextIndex, ids: readonly string[]) {
  return ids.map((id) => {
    const entity = index.data.entities.find((entry) => entry.id === id)!;
    return { ...entity.attributes, id: entity.id, name: entity.name };
  });
}
