//! Files the system asks Urahn to open: a double-click in Finder or
//! Explorer, "Open with", a file dropped on the app icon. They are kept
//! here until the page takes them (`opened_take`), because the first ones
//! arrive before the page listens.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_fs::FsExt;

use crate::db;

/// What `bundle.fileAssociations` in `tauri.conf.json` hands the app.
const FILE_EXTENSIONS: [&str; 3] = ["urahn", "ged", "gdz"];

/// Tells the page that there is something to take.
const OPENED_EVENT: &str = "opened-paths";

#[derive(Default)]
pub struct OpenedState(Mutex<Vec<String>>);

/// A family file or `.urahn` file. A project folder is let in later, by
/// `project_allow`, like one picked in a dialog.
fn is_family_file(path: &Path) -> bool {
    path.is_file()
        && path
            .extension()
            .and_then(|extension| extension.to_str())
            .is_some_and(|extension| {
                FILE_EXTENSIONS.contains(&extension.to_ascii_lowercase().as_str())
            })
}

fn is_project_folder(path: &Path) -> bool {
    path.is_dir() && path.join(db::DATABASE_FILE_NAME).is_file()
}

/// Keeps what can be opened, lets its files into the fs scope and tells
/// the page. Anything else on the command line (a flag, a stray word) is
/// passed over.
pub fn accept(app: &AppHandle, paths: impl IntoIterator<Item = PathBuf>) {
    let mut found = Vec::new();
    for path in paths {
        let Ok(path) = std::fs::canonicalize(&path) else {
            continue;
        };
        if is_family_file(&path) {
            if app.fs_scope().allow_file(&path).is_err() {
                continue;
            }
        } else if !is_project_folder(&path) {
            continue;
        }
        found.push(path.to_string_lossy().into_owned());
    }
    if found.is_empty() {
        return;
    }
    if let Ok(mut pending) = app.state::<OpenedState>().0.lock() {
        pending.extend(found);
    }
    let _ = app.emit(OPENED_EVENT, ());
}

/// Hands the page what arrived so far, once.
#[tauri::command]
pub fn opened_take(state: tauri::State<'_, OpenedState>) -> Vec<String> {
    state
        .0
        .lock()
        .map(|mut pending| std::mem::take(&mut *pending))
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn family_files_by_their_extension() {
        let dir = tempfile::tempdir().unwrap();
        let ged = dir.path().join("Familie.GED");
        let other = dir.path().join("Bild.jpg");
        std::fs::write(&ged, "0 HEAD").unwrap();
        std::fs::write(&other, "").unwrap();
        assert!(is_family_file(&ged));
        assert!(!is_family_file(&other));
        assert!(!is_family_file(dir.path()));
    }

    #[test]
    fn project_folders_hold_a_tree() {
        let dir = tempfile::tempdir().unwrap();
        let project = dir.path().join("Familie.urahn");
        std::fs::create_dir(&project).unwrap();
        assert!(!is_project_folder(&project));
        std::fs::write(project.join(db::DATABASE_FILE_NAME), "").unwrap();
        assert!(is_project_folder(&project));
    }
}
