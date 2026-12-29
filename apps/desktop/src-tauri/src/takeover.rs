//! Up to version 0.6.0 the app's identifier was `fyi.manuel.urahn`. The
//! system files settings under the identifier, so the first start under
//! `app.urahn` fetches them: which projects lie outside the library, the
//! position of the window, and what the page remembers (language, look, the
//! choice to send no error reports).
//!
//! It copies and leaves the old files where they are, so going back to an
//! older version still works. What the new identifier already has is never
//! replaced, which also makes this a one-time matter. A failure costs the
//! settings and must not keep the app from starting.

use std::io;
use std::path::{Path, PathBuf};
use std::time::Duration;

use tauri::Manager;
use tauri::plugin::TauriPlugin;

const FORMER_IDENTIFIER: &str = "fyi.manuel.urahn";

/// In the config folder: the projects outside the library
/// (`src/platform/projects.ts`) and the state of the window-state plugin.
const CONFIG_FILES: [&str; 2] = ["projects.json", tauri_plugin_window_state::DEFAULT_FILENAME];

/// After an update the old app starts the new one and only then ends. Its web
/// view may still be writing, so wait until the files have been quiet for a
/// moment, but never for long.
const QUIET: Duration = Duration::from_secs(1);
const POLL: Duration = Duration::from_millis(200);
const MAX_POLLS: u32 = 20;

/// Must be registered after the single-instance plugin (a second start ends
/// there and copies nothing) and before the window-state plugin, which reads
/// its file on setup. The web view opens its storage after all plugins.
pub fn init<R: tauri::Runtime>() -> TauriPlugin<R> {
    tauri::plugin::Builder::new("takeover")
        .setup(|app, _api| {
            let identifier = &app.config().identifier;
            if let Ok(config) = app.path().config_dir() {
                take_config(&config.join(FORMER_IDENTIFIER), &config.join(identifier));
            }
            if let Some(base) = web_storage_base(app) {
                let _ = take_folder(
                    &web_storage(&base.join(FORMER_IDENTIFIER)),
                    &web_storage(&base.join(identifier)),
                );
            }
            Ok(())
        })
        .build()
}

/// The folder that holds one folder per identifier with the web view's data.
fn web_storage_base<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Option<PathBuf> {
    if cfg!(target_os = "macos") {
        // WKWebView's default store of an app outside the sandbox.
        app.path().home_dir().ok().map(|home| home.join("Library/WebKit"))
    } else {
        app.path().local_data_dir().ok()
    }
}

/// The part of the web view's data that holds `localStorage`. On the Mac the
/// folders in it are named after a salt stored beside them, so it moves whole.
fn web_storage(folder: &Path) -> PathBuf {
    if cfg!(target_os = "macos") {
        folder.join("WebsiteData")
    } else if cfg!(windows) {
        folder.join("EBWebView").join("Default").join("Local Storage")
    } else {
        folder.join("localstorage")
    }
}

fn take_config(from: &Path, to: &Path) {
    for name in CONFIG_FILES {
        let (source, target) = (from.join(name), to.join(name));
        if source.is_file() && !target.exists() {
            let _ = std::fs::create_dir_all(to).and_then(|()| std::fs::copy(&source, &target));
        }
    }
}

/// Copies beside the target first and renames then, so a copy that broke off
/// is never taken for a whole one.
fn take_folder(from: &Path, to: &Path) -> io::Result<()> {
    if !from.is_dir() || to.exists() {
        return Ok(());
    }
    wait_until_quiet(from);
    let partial = to.with_extension("partial");
    if partial.exists() {
        std::fs::remove_dir_all(&partial)?;
    }
    copy_folder(from, &partial)
        .and_then(|()| std::fs::rename(&partial, to))
        .inspect_err(|_| {
            let _ = std::fs::remove_dir_all(&partial);
        })
}

fn copy_folder(from: &Path, to: &Path) -> io::Result<()> {
    std::fs::create_dir_all(to)?;
    for entry in std::fs::read_dir(from)? {
        let entry = entry?;
        let kind = entry.file_type()?;
        let target = to.join(entry.file_name());
        if kind.is_dir() {
            copy_folder(&entry.path(), &target)?;
        } else if kind.is_file() {
            std::fs::copy(entry.path(), &target)?;
        }
    }
    Ok(())
}

fn wait_until_quiet(folder: &Path) {
    for _ in 0..MAX_POLLS {
        if !written_lately(folder) {
            return;
        }
        std::thread::sleep(POLL);
    }
}

fn written_lately(folder: &Path) -> bool {
    let Ok(entries) = std::fs::read_dir(folder) else {
        return false;
    };
    entries.flatten().any(|entry| {
        let lately = entry
            .metadata()
            .and_then(|metadata| metadata.modified())
            .is_ok_and(|time| time.elapsed().is_ok_and(|age| age < QUIET));
        lately || (entry.path().is_dir() && written_lately(&entry.path()))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write(path: &Path, text: &str) {
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(path, text).unwrap();
    }

    fn read(path: &Path) -> String {
        std::fs::read_to_string(path).unwrap()
    }

    #[test]
    fn takes_the_project_list_and_the_window() {
        let base = tempfile::tempdir().unwrap();
        let (from, to) = (base.path().join("old"), base.path().join("new"));
        write(&from.join("projects.json"), "projects");
        write(&from.join(".window-state.json"), "window");
        take_config(&from, &to);
        assert_eq!(read(&to.join("projects.json")), "projects");
        assert_eq!(read(&to.join(".window-state.json")), "window");
        assert_eq!(read(&from.join("projects.json")), "projects");
    }

    #[test]
    fn keeps_what_is_already_there() {
        let base = tempfile::tempdir().unwrap();
        let (from, to) = (base.path().join("old"), base.path().join("new"));
        write(&from.join("projects.json"), "old");
        write(&to.join("projects.json"), "new");
        take_config(&from, &to);
        assert_eq!(read(&to.join("projects.json")), "new");

        write(&from.join("storage/data"), "old");
        write(&to.join("storage/data"), "new");
        take_folder(&from.join("storage"), &to.join("storage")).unwrap();
        assert_eq!(read(&to.join("storage/data")), "new");
    }

    #[test]
    fn takes_a_whole_folder_and_clears_a_broken_copy() {
        let base = tempfile::tempdir().unwrap();
        let (from, to) = (base.path().join("old/data"), base.path().join("new/data"));
        write(&from.join("salt"), "salt");
        write(&from.join("a/b/localstorage.sqlite3"), "settings");
        write(&base.path().join("new/data.partial/left"), "broken");
        take_folder(&from, &to).unwrap();
        assert_eq!(read(&to.join("salt")), "salt");
        assert_eq!(read(&to.join("a/b/localstorage.sqlite3")), "settings");
        assert!(!to.join("left").exists());
        assert!(!base.path().join("new/data.partial").exists());
        assert!(from.join("salt").exists());
    }

    #[test]
    fn does_nothing_on_a_first_installation() {
        let base = tempfile::tempdir().unwrap();
        let (from, to) = (base.path().join("old"), base.path().join("new"));
        take_config(&from, &to);
        take_folder(&from, &to).unwrap();
        assert!(!to.exists());
    }
}
