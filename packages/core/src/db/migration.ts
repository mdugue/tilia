/** One step of the schema; a database remembers it by its id. */
export interface Migration {
  id: string;
  statements: string[];
}
