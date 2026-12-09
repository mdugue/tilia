//! Files the system asks Urahn to open: a double-click in Finder or
//! Explorer, "Open with", a file dropped on the app icon. They are kept
//! here until the page takes them (`opened_take`), because the first ones
//! arrive before the page listens.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_fs::FsExt;

use crate::db;

/// Tells the page that there is something to take.
const OPENED_EVENT: &str = "opened-paths";

/// A path to open, and whether it is a project folder or a file.
#[derive(Clone, serde::Serialize)]
pub struct Opened {
    path: String,
    folder: bool,
}

#[derive(Default)]
pub struct OpenedState(Mutex<Vec<Opened>>);

/// The extensions of `bundle.fileAssociations` in `tauri.conf.json`: what
/// the system hands the app.
fn associated_extensions(app: &AppHandle) -> Vec<String> {
    app.config()
        .bundle
        .file_associations
        .iter()
        .flatten()
        .flat_map(|association| association.ext.iter().map(ToString::to_string))
        .collect()
}

/// A family file or `.urahn` file. A project folder is let in later, by
/// `project_allow`, like one picked in a dialog.
fn is_family_file(path: &Path, extensions: &[String]) -> bool {
    path.is_file()
        && path
            .extension()
            .and_then(|extension| extension.to_str())
            .is_some_and(|extension| {
                extensions
                    .iter()
                    .any(|known| known.eq_ignore_ascii_case(extension))
            })
}

/// Keeps what can be opened, lets its files into the fs scope and tells
/// the page. Anything else on the command line (a flag, a stray word) is
/// passed over.
pub fn accept(app: &AppHandle, paths: impl IntoIterator<Item = PathBuf>) {
    let extensions = associated_extensions(app);
    let mut found = Vec::new();
    for path in paths {
        // Not `canonicalize`: on Windows it gives `\\?\C:\…`, which the
        // page would not recognise as the same project folder.
        let Ok(path) = std::path::absolute(&path) else {
            continue;
        };
        let folder = db::is_project_folder(&path);
        if !folder
            && !(is_family_file(&path, &extensions) && app.fs_scope().allow_file(&path).is_ok())
        {
            continue;
        }
        found.push(Opened {
            path: path.to_string_lossy().into_owned(),
            folder,
        });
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
pub fn opened_take(state: tauri::State<'_, OpenedState>) -> Vec<Opened> {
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
        let extensions = ["urahn".to_string(), "ged".to_string()];
        assert!(is_family_file(&ged, &extensions));
        assert!(!is_family_file(&other, &extensions));
        assert!(!is_family_file(dir.path(), &extensions));
    }

    #[test]
    fn project_folders_hold_a_tree() {
        let dir = tempfile::tempdir().unwrap();
        let project = dir.path().join("Familie.urahn");
        let plain = dir.path().join("Familie");
        for folder in [&project, &plain] {
            std::fs::create_dir(folder).unwrap();
            std::fs::write(folder.join(db::DATABASE_FILE_NAME), "").unwrap();
        }
        assert!(db::is_project_folder(&project));
        assert!(!db::is_project_folder(&plain));
        std::fs::remove_file(project.join(db::DATABASE_FILE_NAME)).unwrap();
        assert!(!db::is_project_folder(&project));
    }
}
