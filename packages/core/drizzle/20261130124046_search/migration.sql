CREATE VIRTUAL TABLE `search_index` USING fts5(
  `kind` UNINDEXED,
  `entity_id` UNINDEXED,
  `title`,
  `body`,
  tokenize = "unicode61 remove_diacritics 2",
  prefix = '2 3'
);
