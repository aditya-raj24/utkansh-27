import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const migrations = new URL('../database/migrations/', import.meta.url);

// Local development and tests use an isolated database. A production database
// adapter can implement the same prepare/bind/first/all/run interface.
export async function createDatabase(filename = ':memory:') {
  const database = new DatabaseSync(filename);

  const files = (await readdir(migrations))
    .filter(name => name.endsWith('.sql'))
    .sort();

  for (const file of files) {
    database.exec(await readFile(new URL(file, migrations), 'utf8'));
  }

  return {
    prepare(query) {
      const statement = database.prepare(query);
      let params = [];

      return {
        bind(...values) {
          params = values;
          return this;
        },
        async first() {
          return statement.get(...params) ?? null;
        },
        async all() {
          return { results: statement.all(...params) };
        },
        async run() {
          return statement.run(...params);
        },
      };
    },
    close() {
      database.close();
    },
  };
}
