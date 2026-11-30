export type {
  TimeField,
  TimeValue,
  ItemTimes,
  ContentPart,
  TextAnnotations,
  ContentBlock,
  CollectionItem,
  CollectionRelation,
  TextCollection,
  TextTarget,
  Citation,
  ScopeSpec,
  ScopeFilter,
} from "./collection/model";
export {
  TIME_LABELS,
  TIME_FIELDS,
  validTimestamp,
  point,
  timeStart,
  formatTimeValue,
} from "./collection/model";
export { validateCollection } from "./collection/validate";
export { createTextIndex, targetKey } from "./collection/scope";
export type { TextIndex, ResolvedTarget } from "./collection/scope";
export {
  collectionFromChat,
  collectionFromNews,
  collectionFromNarrative,
  collectionFromArticles,
  collectionFromDataset,
} from "./adapters/collection";

export type { NewsSource } from "./adapters/collection";
