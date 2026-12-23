//! SQLite access for the webview: one `rusqlite` connection per open project.
//!
//! `tauri-plugin-sql` is deliberately not used (docs/adr/006-tauri-storage.md):
//! its sqlx pool cannot guarantee an atomic multi-statement batch. Here every
//! call locks the project's single connection, and `batch` is one real
//! transaction that rolls back when any statement fails.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::Duration;

use rusqlite::types::{Value, ValueRef};
use rusqlite::{Connection, OpenFlags, params_from_iter};
use serde::{Deserialize, Serialize};
use serde_json::Value as JsonValue;

pub const DATABASE_FILE_NAME: &str = "tree.sqlite";
pub const PROJECT_FOLDER_SUFFIX: &str = ".urahn";
/// Below the system's temporary folder: copies made by `db_open_copy`.
const COPY_DIRECTORY: &str = "urahn-copies";
static COPY_COUNTER: AtomicU64 = AtomicU64::new(0);
const BUSY_TIMEOUT: Duration = Duration::from_secs(5);

#[derive(Debug, Deserialize)]
pub struct Statement {
    pub sql: String,
    #[serde(default)]
    pub params: Vec<JsonValue>,
}

#[derive(Debug, PartialEq, Serialize)]
pub struct QueryResult {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<JsonValue>>,
}

fn message(error: impl std::fmt::Display) -> String {
    error.to_string()
}

/// Port values are `string | number | null`; anything else is a caller bug.
fn to_sql_value(value: &JsonValue) -> Result<Value, String> {
    match value {
        JsonValue::Null => Ok(Value::Null),
        JsonValue::String(text) => Ok(Value::Text(text.clone())),
        JsonValue::Number(number) => number
            .as_i64()
            .map(Value::Integer)
            .or_else(|| number.as_f64().map(Value::Real))
            .ok_or_else(|| format!("unsupported numeric parameter: {number}")),
        other => Err(format!("unsupported parameter type: {other}")),
    }
}

fn to_sql_values(params: &[JsonValue]) -> Result<Vec<Value>, String> {
    params.iter().map(to_sql_value).collect()
}

fn from_sql_value(value: ValueRef<'_>) -> Result<JsonValue, String> {
    match value {
        ValueRef::Null => Ok(JsonValue::Null),
        ValueRef::Integer(integer) => Ok(JsonValue::from(integer)),
        ValueRef::Real(real) => Ok(JsonValue::from(real)),
        ValueRef::Text(text) => Ok(JsonValue::from(String::from_utf8_lossy(text).into_owned())),
        ValueRef::Blob(_) => Err("BLOB columns are not supported by the storage port".into()),
    }
}

/// Runs one statement; rows come back as arrays in column order.
pub fn run_query(conn: &Connection, statement: &Statement) -> Result<QueryResult, String> {
    let mut prepared = conn.prepare(&statement.sql).map_err(message)?;
    let columns: Vec<String> = prepared
        .column_names()
        .into_iter()
        .map(str::to_owned)
        .collect();
    let values = to_sql_values(&statement.params)?;
    let mut cursor = prepared.query(params_from_iter(values)).map_err(message)?;
    let mut rows = Vec::new();
    while let Some(row) = cursor.next().map_err(message)? {
        let mut cells = Vec::with_capacity(columns.len());
        for index in 0..columns.len() {
            cells.push(from_sql_value(row.get_ref(index).map_err(message)?)?);
        }
        rows.push(cells);
    }
    Ok(QueryResult { columns, rows })
}

/// Runs all statements in one transaction; any failure rolls everything back.
pub fn run_batch(conn: &mut Connection, statements: &[Statement]) -> Result<(), String> {
    // Dropping `transaction` without `commit` issues a ROLLBACK.
    let transaction = conn.transaction().map_err(message)?;
    for (index, statement) in statements.iter().enumerate() {
        let describe = |error: String| format!("batch statement {index} failed: {error}");
        let values = to_sql_values(&statement.params).map_err(describe)?;
        let mut prepared = transaction
            .prepare(&statement.sql)
            .map_err(|error| describe(message(error)))?;
        let mut cursor = prepared
            .query(params_from_iter(values))
            .map_err(|error| describe(message(error)))?;
        while cursor
            .next()
            .map_err(|error| describe(message(error)))?
            .is_some()
        {}
    }
    transaction.commit().map_err(message)
}

/// Opens (or creates) a database file with the settings the port relies on.
pub fn open_connection(path: &Path, create: bool) -> Result<Connection, String> {
    let mut flags = OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_NO_MUTEX;
    if create {
        flags |= OpenFlags::SQLITE_OPEN_CREATE;
    }
    let conn = Connection::open_with_flags(path, flags).map_err(message)?;
    conn.busy_timeout(BUSY_TIMEOUT).map_err(message)?;
    // A rollback journal keeps `tree.sqlite` self-contained (no -wal sidecar),
    // so the file can be copied or exported whenever no write is running.
    conn.query_row("PRAGMA journal_mode = DELETE", [], |_| Ok(()))
        .map_err(message)?;
    conn.execute_batch("PRAGMA foreign_keys = ON")
        .map_err(message)?;
    Ok(conn)
}

/// Reads the database file; the caller holds the connection lock meanwhile.
pub fn export_bytes(conn: &Connection) -> Result<Vec<u8>, String> {
    let path = conn
        .path()
        .filter(|path| !path.is_empty())
        .ok_or("database has no file")?;
    std::fs::read(path).map_err(message)
}

/// A `<Name>.urahn` folder name, the suffix not standing alone.
pub fn is_project_folder_name(folder: &Path) -> bool {
    folder
        .file_name()
        .and_then(|name| name.to_str())
        .is_some_and(|name| {
            // As the page reads it: `Meier.URAHN` is a project folder too.
            name.len() > PROJECT_FOLDER_SUFFIX.len()
                && name.to_ascii_lowercase().ends_with(PROJECT_FOLDER_SUFFIX)
        })
}

/// A `<Name>.urahn` folder that holds a tree.
pub fn is_project_folder(folder: &Path) -> bool {
    is_project_folder_name(folder) && folder.join(DATABASE_FILE_NAME).is_file()
}

/// Only `<something>.urahn/tree.sqlite` may be opened from the webview.
pub fn validate_database_path(path: &str) -> Result<PathBuf, String> {
    let candidate = PathBuf::from(path);
    let is_database_file = candidate
        .file_name()
        .is_some_and(|name| name == DATABASE_FILE_NAME);
    let is_in_project = candidate.parent().is_some_and(is_project_folder_name);
    if candidate.is_absolute() && is_database_file && is_in_project {
        Ok(candidate)
    } else {
        Err(format!("not an Urahn project database: {path}"))
    }
}

type SharedConnection = Arc<Mutex<Connection>>;

/// Open connections, keyed by absolute database path.
#[derive(Default)]
pub struct DbState(Mutex<HashMap<String, SharedConnection>>);

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    // A panic while holding the lock leaves no partial transaction behind
    // (rusqlite rolls back on drop), so a poisoned lock is safe to reuse.
    mutex.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

impl DbState {
    fn get(&self, path: &str) -> Result<SharedConnection, String> {
        lock(&self.0)
            .get(path)
            .cloned()
            .ok_or_else(|| format!("database is not open: {path}"))
    }
}

#[tauri::command(async)]
pub fn db_open(state: tauri::State<'_, DbState>, path: String, create: bool) -> Result<(), String> {
    let file = validate_database_path(&path)?;
    let mut connections = lock(&state.0);
    if connections.contains_key(&path) {
        return Ok(());
    }
    let conn = open_connection(&file, create)?;
    connections.insert(path, Arc::new(Mutex::new(conn)));
    Ok(())
}

#[tauri::command(async)]
pub fn db_query(
    state: tauri::State<'_, DbState>,
    path: String,
    statement: Statement,
) -> Result<QueryResult, String> {
    let conn = state.get(&path)?;
    run_query(&lock(&conn), &statement)
}

#[tauri::command(async)]
pub fn db_batch(
    state: tauri::State<'_, DbState>,
    path: String,
    statements: Vec<Statement>,
) -> Result<(), String> {
    let conn = state.get(&path)?;
    run_batch(&mut lock(&conn), &statements)
}

#[tauri::command(async)]
pub fn db_export(
    state: tauri::State<'_, DbState>,
    path: String,
) -> Result<tauri::ipc::Response, String> {
    let conn = state.get(&path)?;
    let bytes = export_bytes(&lock(&conn))?;
    Ok(tauri::ipc::Response::new(bytes))
}

/// Writes database bytes to a project folder of its own below `parent` and
/// opens it: a copy that belongs to no project. Returns the database path.
pub fn create_copy(parent: &Path, bytes: &[u8]) -> Result<(PathBuf, Connection), String> {
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(message)?
        .as_nanos();
    let count = COPY_COUNTER.fetch_add(1, Ordering::Relaxed);
    let folder = parent.join(format!(
        "{}-{stamp}-{count}{PROJECT_FOLDER_SUFFIX}",
        std::process::id()
    ));
    std::fs::create_dir_all(&folder).map_err(message)?;
    let path = folder.join(DATABASE_FILE_NAME);
    let opened = std::fs::write(&path, bytes)
        .map_err(message)
        .and_then(|()| open_connection(&path, false));
    match opened {
        Ok(conn) => Ok((path, conn)),
        Err(error) => {
            // A half-made copy holds the whole tree; it goes at once.
            let _ = std::fs::remove_dir_all(&folder);
            Err(error)
        }
    }
}

/// Removes the folder `create_copy` made for a copy, and nothing else.
pub fn remove_copy(parent: &Path, path: &Path) -> Result<(), String> {
    let Some(folder) = path.parent() else {
        return Ok(());
    };
    if folder.parent() != Some(parent) || !is_project_folder_name(folder) {
        return Err(format!("not a database copy: {}", path.display()));
    }
    std::fs::remove_dir_all(folder).map_err(message)
}

fn copies_folder() -> PathBuf {
    std::env::temp_dir().join(COPY_DIRECTORY)
}

/// Removes the copies an earlier run left behind (a crash, a forced quit,
/// a folder another program held). Only one Urahn runs at a time
/// (single-instance plugin), so at start every copy there is stale.
pub fn remove_stale_copies() {
    let _ = std::fs::remove_dir_all(copies_folder());
}

/// Opens the database bytes in the request body as a copy that belongs to
/// no project (`UrahnPlatform.openDatabaseCopy`); returns the path that the
/// other commands take. `db_close_copy` closes and removes it.
#[tauri::command(async)]
pub fn db_open_copy(
    state: tauri::State<'_, DbState>,
    request: tauri::ipc::Request<'_>,
) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(body) = request.body() else {
        return Err("expected the database bytes as raw body".to_owned());
    };
    let (path, conn) = create_copy(&copies_folder(), body)?;
    let key = path.to_string_lossy().into_owned();
    lock(&state.0).insert(key.clone(), Arc::new(Mutex::new(conn)));
    Ok(key)
}

#[tauri::command(async)]
pub fn db_close_copy(state: tauri::State<'_, DbState>, path: String) -> Result<(), String> {
    // The connection has to be gone before its file can be removed on Windows.
    drop(lock(&state.0).remove(&path));
    remove_copy(&copies_folder(), Path::new(&path))
}

#[tauri::command(async)]
pub fn db_close(state: tauri::State<'_, DbState>, path: String) -> Result<(), String> {
    let removed = lock(&state.0).remove(&path);
    // Dropping the last reference closes the connection; a call still running
    // on another thread keeps it alive until it finishes.
    drop(removed);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn statement(sql: &str, params: JsonValue) -> Statement {
        Statement {
            sql: sql.to_owned(),
            params: params.as_array().cloned().unwrap_or_default(),
        }
    }

    fn temp_database() -> (tempfile::TempDir, Connection) {
        let dir = tempfile::tempdir().expect("temp dir");
        let project = dir.path().join("Test.urahn");
        std::fs::create_dir(&project).expect("project dir");
        let conn =
            open_connection(&project.join(DATABASE_FILE_NAME), true).expect("open database");
        (dir, conn)
    }

    fn count(conn: &Connection, table: &str) -> JsonValue {
        let sql = format!("SELECT count(*) FROM {table}");
        run_query(conn, &statement(&sql, json!([]))).expect("count")
            .rows[0][0]
            .clone()
    }

    #[test]
    fn failing_batch_commits_nothing_and_keeps_the_connection_usable() {
        let (_dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement("CREATE TABLE person (id TEXT PRIMARY KEY, name TEXT)", json!([])),
                statement("INSERT INTO person VALUES (?, ?)", json!(["p0", "Seed"])),
            ],
        )
        .expect("setup batch");

        let error = run_batch(
            &mut conn,
            &[
                statement("INSERT INTO person VALUES (?, ?)", json!(["p1", "Ada"])),
                statement("CREATE TABLE created_in_failed_batch (id TEXT)", json!([])),
                statement("UPDATE person SET name = ? WHERE id = ?", json!(["Changed", "p0"])),
                // Primary-key conflict: the whole batch must be undone.
                statement("INSERT INTO person VALUES (?, ?)", json!(["p0", "Duplicate"])),
                statement("INSERT INTO person VALUES (?, ?)", json!(["p2", "Never"])),
            ],
        )
        .expect_err("batch must fail");
        assert!(error.contains("batch statement 3 failed"), "{error}");

        assert!(conn.is_autocommit(), "no transaction may stay open");
        let rows = run_query(&conn, &statement("SELECT id, name FROM person", json!([])))
            .expect("query after failure")
            .rows;
        assert_eq!(rows, vec![vec![json!("p0"), json!("Seed")]]);
        let tables = run_query(
            &conn,
            &statement(
                "SELECT count(*) FROM sqlite_master WHERE name = ?",
                json!(["created_in_failed_batch"]),
            ),
        )
        .expect("schema query");
        assert_eq!(tables.rows[0][0], json!(0));

        // A second connection (fresh read of the file) sees the same state.
        let other = open_connection(Path::new(conn.path().expect("path")), false).expect("reopen");
        assert_eq!(count(&other, "person"), json!(1));

        // The original connection accepts the next batch.
        run_batch(
            &mut conn,
            &[statement("INSERT INTO person VALUES (?, ?)", json!(["p3", "After"]))],
        )
        .expect("batch after failure");
        assert_eq!(count(&conn, "person"), json!(2));
    }

    #[test]
    fn batch_with_wrong_parameter_count_rolls_back() {
        let (_dir, mut conn) = temp_database();
        run_batch(&mut conn, &[statement("CREATE TABLE t (a, b)", json!([]))]).expect("setup");
        run_batch(
            &mut conn,
            &[
                statement("INSERT INTO t VALUES (?, ?)", json!([1, 2])),
                statement("INSERT INTO t VALUES (?, ?)", json!([3])),
            ],
        )
        .expect_err("parameter count mismatch must fail");
        assert!(conn.is_autocommit());
        assert_eq!(count(&conn, "t"), json!(0));
    }

    #[test]
    fn bind_parameters_land_in_their_own_statement() {
        let (_dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement("CREATE TABLE a (id TEXT, n INTEGER, note TEXT)", json!([])),
                statement("CREATE TABLE b (id TEXT, ratio REAL)", json!([])),
                statement("INSERT INTO a VALUES (?, ?, ?)", json!(["a1", 1, null])),
                statement("INSERT INTO b VALUES (?, ?)", json!(["b1", 0.5])),
                statement("INSERT INTO a VALUES (?2, ?3, ?1)", json!(["note", "a2", 2])),
                statement("UPDATE a SET n = n + ? WHERE id = ?", json!([40, "a1"])),
            ],
        )
        .expect("batch");

        let a = run_query(
            &conn,
            &statement("SELECT id, n, note, typeof(n) FROM a ORDER BY id", json!([])),
        )
        .expect("select a");
        assert_eq!(a.columns, ["id", "n", "note", "typeof(n)"]);
        assert_eq!(
            a.rows,
            vec![
                vec![json!("a1"), json!(41), json!(null), json!("integer")],
                vec![json!("a2"), json!(2), json!("note"), json!("integer")],
            ]
        );
        let b = run_query(
            &conn,
            &statement("SELECT id, ratio FROM b WHERE ratio < ?", json!([1])),
        )
        .expect("select b");
        assert_eq!(b.rows, vec![vec![json!("b1"), json!(0.5)]]);
    }

    #[test]
    fn query_keeps_duplicate_column_names_and_returns_rows_from_writes() {
        let (_dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement("CREATE TABLE a (id TEXT)", json!([])),
                statement("CREATE TABLE b (id TEXT)", json!([])),
                statement("INSERT INTO a VALUES ('x')", json!([])),
                statement("INSERT INTO b VALUES ('y')", json!([])),
            ],
        )
        .expect("setup");
        let joined = run_query(&conn, &statement("SELECT a.id, b.id FROM a, b", json!([])))
            .expect("join");
        assert_eq!(joined.columns, ["id", "id"]);
        assert_eq!(joined.rows, vec![vec![json!("x"), json!("y")]]);

        let write = run_query(&conn, &statement("INSERT INTO a VALUES (?)", json!(["z"])))
            .expect("write through query");
        assert!(write.columns.is_empty() && write.rows.is_empty());
        let returning = run_query(
            &conn,
            &statement("INSERT INTO a VALUES (?) RETURNING id", json!(["w"])),
        )
        .expect("returning");
        assert_eq!(returning.rows, vec![vec![json!("w")]]);
        assert_eq!(count(&conn, "a"), json!(3));
    }

    #[test]
    fn rejects_non_port_parameter_types() {
        let (_dir, conn) = temp_database();
        let error = run_query(&conn, &statement("SELECT ?", json!([true]))).expect_err("bool");
        assert!(error.contains("unsupported parameter type"), "{error}");
    }

    #[test]
    fn fts5_is_available() {
        let (_dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement(
                    "CREATE VIRTUAL TABLE search_index USING fts5(entity_id UNINDEXED, body, \
                     tokenize = 'unicode61 remove_diacritics 2', prefix = '2 3')",
                    json!([]),
                ),
                statement("INSERT INTO search_index VALUES (?, ?)", json!(["p1", "Jürgen Müller"])),
            ],
        )
        .expect("fts5 batch");
        let hits = run_query(
            &conn,
            &statement(
                "SELECT entity_id FROM search_index WHERE search_index MATCH ?",
                json!(["mul*"]),
            ),
        )
        .expect("fts5 query");
        assert_eq!(hits.rows, vec![vec![json!("p1")]]);
    }

    #[test]
    fn a_copy_lives_in_a_folder_of_its_own_and_goes_with_it() {
        let (dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement("CREATE TABLE t (v TEXT)", json!([])),
                statement("INSERT INTO t VALUES (?)", json!(["copied"])),
            ],
        )
        .expect("setup");
        let bytes = export_bytes(&conn).expect("export");
        let parent = dir.path().join("copies");
        let (path, copy) = create_copy(&parent, &bytes).expect("copy");
        let rows = run_query(&copy, &statement("SELECT v FROM t", json!([]))).expect("read");
        assert_eq!(rows.rows, vec![vec![json!("copied")]]);
        drop(copy);
        assert!(
            remove_copy(
                &parent,
                &dir.path().join("Other.urahn").join(DATABASE_FILE_NAME)
            )
            .is_err()
        );
        remove_copy(&parent, &path).expect("remove");
        assert!(!path.exists());
    }

    #[test]
    fn export_returns_the_complete_database_file() {
        let (dir, mut conn) = temp_database();
        run_batch(
            &mut conn,
            &[
                statement("CREATE TABLE t (v TEXT)", json!([])),
                statement("INSERT INTO t VALUES (?)", json!(["exported"])),
            ],
        )
        .expect("setup");
        let bytes = export_bytes(&conn).expect("export");
        assert!(bytes.starts_with(b"SQLite format 3\0"));

        let copy_dir = dir.path().join("Copy.urahn");
        std::fs::create_dir(&copy_dir).expect("copy dir");
        let copy_path = copy_dir.join(DATABASE_FILE_NAME);
        std::fs::write(&copy_path, bytes).expect("write copy");
        let copy = open_connection(&copy_path, false).expect("open copy");
        let rows = run_query(&copy, &statement("SELECT v FROM t", json!([]))).expect("read copy");
        assert_eq!(rows.rows, vec![vec![json!("exported")]]);
    }

    #[test]
    fn open_without_create_fails_for_a_missing_file() {
        let dir = tempfile::tempdir().expect("temp dir");
        let missing = dir.path().join("Missing.urahn").join(DATABASE_FILE_NAME);
        assert!(open_connection(&missing, false).is_err());
    }

    #[test]
    fn only_project_databases_pass_validation() {
        let root = if cfg!(windows) { "C:\\data" } else { "/data" };
        let sep = std::path::MAIN_SEPARATOR;
        let valid = format!("{root}{sep}Family.urahn{sep}tree.sqlite");
        assert!(validate_database_path(&valid).is_ok());
        // `project_allow` lets such a folder in, so it has to open too.
        let shouted = format!("{root}{sep}Family.URAHN{sep}tree.sqlite");
        assert!(validate_database_path(&shouted).is_ok());
        for invalid in [
            format!("{root}{sep}Family.urahn{sep}other.sqlite"),
            format!("{root}{sep}Family{sep}tree.sqlite"),
            format!("Family.urahn{sep}tree.sqlite"),
        ] {
            assert!(validate_database_path(&invalid).is_err(), "{invalid}");
        }
    }
}
