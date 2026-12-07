//! A question before something consequential, asked the way the system does.
//!
//! The dialog plugin cannot mark a button as destructive, and with labels of
//! our own macOS no longer knows which button Escape belongs to. So macOS
//! gets an `NSAlert` built here; elsewhere the plugin's dialog is enough.

use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
pub struct Question {
    title: String,
    description: Option<String>,
    confirm_label: String,
    cancel_label: String,
    /// The confirming button removes or discards something.
    destructive: bool,
}

/// Shows the question as a sheet on the window; `true` when the user agrees.
#[cfg(target_os = "macos")]
#[tauri::command]
pub async fn ask_question(
    window: tauri::WebviewWindow,
    question: Question,
) -> Result<bool, String> {
    let (answer, answered) = std::sync::mpsc::channel::<bool>();
    let target = window.clone();
    window
        .run_on_main_thread(move || {
            let Ok(ns_window) = target.ns_window() else {
                let _ = answer.send(false);
                return;
            };
            // Safety: the pointer is the window's live `NSWindow`, and this
            // closure runs on the main thread.
            unsafe {
                mac::show(ns_window, &question, move |agreed| {
                    let _ = answer.send(agreed);
                })
            };
        })
        .map_err(|error| error.to_string())?;
    tauri::async_runtime::spawn_blocking(move || answered.recv().unwrap_or(false))
        .await
        .map_err(|error| error.to_string())
}

/// Other systems ask through the dialog plugin; the command only exists so
/// the handler list is the same everywhere.
#[cfg(not(target_os = "macos"))]
#[tauri::command]
pub async fn ask_question(question: Question) -> Result<bool, String> {
    Err(format!(
        "no native question on this system: {}",
        question.title
    ))
}

#[cfg(target_os = "macos")]
mod mac {
    use std::cell::Cell;
    use std::ffi::c_void;

    use block2::RcBlock;
    use objc2::MainThreadMarker;
    use objc2_app_kit::{
        NSAlert, NSAlertFirstButtonReturn, NSAlertStyle, NSModalResponse, NSWindow,
    };
    use objc2_foundation::NSString;

    use super::Question;

    const ESCAPE: &str = "\u{1b}";

    /// # Safety
    /// `ns_window` must point to a live `NSWindow`; call on the main thread.
    pub unsafe fn show(
        ns_window: *mut c_void,
        question: &Question,
        done: impl FnOnce(bool) + 'static,
    ) {
        let Some(main_thread) = MainThreadMarker::new() else {
            done(false);
            return;
        };
        let alert = NSAlert::new(main_thread);
        alert.setMessageText(&NSString::from_str(&question.title));
        if let Some(description) = &question.description {
            alert.setInformativeText(&NSString::from_str(description));
        }
        // "Critical" puts the caution sign on the app icon.
        alert.setAlertStyle(if question.destructive {
            NSAlertStyle::Critical
        } else {
            NSAlertStyle::Informational
        });

        let confirm = alert.addButtonWithTitle(&NSString::from_str(&question.confirm_label));
        if question.destructive {
            // Red, and no longer the answer to Return: deleting takes a
            // deliberate press.
            confirm.setHasDestructiveAction(true);
            confirm.setKeyEquivalent(&NSString::from_str(""));
        }
        let cancel = alert.addButtonWithTitle(&NSString::from_str(&question.cancel_label));
        // AppKit only gives Escape to a button literally titled "Cancel".
        cancel.setKeyEquivalent(&NSString::from_str(ESCAPE));

        let done = Cell::new(Some(done));
        let finished = RcBlock::new(move |response: NSModalResponse| {
            if let Some(done) = done.take() {
                done(response == NSAlertFirstButtonReturn);
            }
        });
        // Safety: guaranteed by the caller.
        let window = unsafe { &*ns_window.cast::<NSWindow>() };
        alert.beginSheetModalForWindow_completionHandler(window, Some(&finished));
    }
}
