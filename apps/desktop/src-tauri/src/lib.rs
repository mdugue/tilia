mod db;
mod opened;
mod packaged;
mod playback;
mod question;
mod system_look;
mod takeover;

use std::path::PathBuf;

use tauri::Manager;
use tauri_plugin_fs::FsExt;

/// How long the webview gets to show the window itself.
const REVEAL_FALLBACK: std::time::Duration = std::time::Duration::from_millis(1500);

/// Grants the webview file-system access to one project folder.
///
/// Folders picked in a dialog are only in the fs scope until the app quits,
/// and a save dialog grants just the single path, not its contents. So the
/// webview asks by path: with `create` the `*.urahn` directory is created,
/// otherwise it must already contain `tree.sqlite`. Nothing else is accepted.
#[tauri::command]
fn project_allow(app: tauri::AppHandle, path: String, create: bool) -> Result<(), String> {
    let folder = PathBuf::from(&path);
    if !folder.is_absolute() || !db::is_project_folder_name(&folder) {
        return Err(format!("not an Urahn project folder: {path}"));
    }
    if create {
        std::fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    } else if !db::is_project_folder(&folder) {
        return Err(format!("no Urahn project found in: {path}"));
    }
    app.fs_scope()
        .allow_directory(&folder, true)
        .map_err(|error| error.to_string())
}

/// Ends the app. The menu's Quit calls this once the page has agreed, so
/// unsaved changes are asked about first.
#[tauri::command]
fn app_quit(app: tauri::AppHandle) {
    app.exit(0);
}

/// Starts the app anew after an update was put in its place. The page has
/// asked about unsaved changes before, as for Quit.
#[tauri::command]
fn app_restart(app: tauri::AppHandle) {
    app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // Must be the first plugin: a second start hands over to this window
    // before anything else is set up.
    // A file double-clicked while Urahn runs (Windows, Linux) arrives here
    // as an argument of the second start.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
        let cwd = PathBuf::from(cwd);
        opened::accept(app, args.into_iter().skip(1).map(|arg| cwd.join(arg)));
    }));
    // Looks for a newer version among the published releases and installs it
    // (docs/RELEASING.md); the page decides when (src/native/update.ts).
    // The Microsoft Store updates what it installed (`packaged.rs`).
    #[cfg(desktop)]
    let builder = if packaged::is_packaged() {
        builder
    } else {
        builder.plugin(tauri_plugin_updater::Builder::new().build())
    };
    builder
        // Before the window-state plugin, which reads a file it fetches.
        .plugin(takeover::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        // Size and position are restored here; the webview shows the window
        // itself after its first paint, so there is no white flash.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::all()
                        & !tauri_plugin_window_state::StateFlags::VISIBLE,
                )
                .build(),
        )
        // Reveal the (initially hidden) window once the page has loaded, so it
        // never appears as an empty frame.
        .on_page_load(|webview, payload| {
            if payload.event() == tauri::webview::PageLoadEvent::Finished {
                let _ = webview.window().show();
                let _ = webview.window().set_focus();
            }
        })
        .setup(|app| {
            db::remove_stale_copies();
            // A file that started the app (Windows, Linux); macOS sends
            // `RunEvent::Opened` instead.
            opened::accept(app.handle(), std::env::args_os().skip(1).map(PathBuf::from));
            // Safety net: if the page never finishes loading, show the
            // window anyway instead of leaving an invisible app.
            if let Some(window) = app.get_webview_window("main") {
                #[cfg(windows)]
                let _ = window.set_decorations(false);
                std::thread::spawn(move || {
                    std::thread::sleep(REVEAL_FALLBACK);
                    if !window.is_visible().unwrap_or(true) {
                        let _ = window.show();
                    }
                });
            }
            Ok(())
        })
        .manage(db::DbState::default())
        .manage(playback::PlaybackState::default())
        .manage(opened::OpenedState::default())
        .invoke_handler(tauri::generate_handler![
            db::db_open,
            db::db_query,
            db::db_batch,
            db::db_export,
            db::db_close,
            db::db_open_copy,
            db::db_close_copy,
            project_allow,
            app_quit,
            app_restart,
            opened::opened_take,
            packaged::app_packaged,
            question::ask_question,
            system_look::system_look,
            playback::playback_convert,
            playback::playback_progress,
            playback::playback_cancel
        ])
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|_app, _event| {
            // macOS hands over files (also the one that started the app)
            // as an event, not as arguments.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = _event {
                opened::accept(
                    _app,
                    urls.into_iter().filter_map(|url| url.to_file_path().ok()),
                );
            }
        });
}
