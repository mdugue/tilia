//! Playback copies: converts a video the webview (or another engine) cannot
//! play into an H.264/AAC MP4. The original is never touched; the webview
//! sends its bytes, gets the converted bytes back and stores them itself.
//!
//! macOS uses the system tool `/usr/bin/avconvert` (hardware HEVC decoding
//! and H.264 encoding); elsewhere `ffmpeg` is used if it is on `PATH`.
//! Nothing is bundled: without a converter the command answers
//! `unavailable`. Arguments never pass through a shell, and every file the
//! converter sees is created here, inside the app cache directory, from
//! validated name parts.

use std::collections::HashMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Duration;

use tauri::Manager;

/// Error strings the webview understands.
pub const UNAVAILABLE: &str = "unavailable";
pub const CANCELLED: &str = "cancelled";

const AVCONVERT: &str = "/usr/bin/avconvert";
/// H.264 + AAC, at most 1920×1080 (smaller sources keep their size).
const AVCONVERT_PRESET: &str = "Preset1920x1080";
const WORK_DIRECTORY: &str = "playback";
const JOB_HEADER: &str = "x-urahn-job";
const EXTENSION_HEADER: &str = "x-urahn-extension";
const POLL_INTERVAL: Duration = Duration::from_millis(100);
const MAX_JOB_LENGTH: usize = 64;
const MAX_EXTENSION_LENGTH: usize = 8;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Converter {
    AvConvert(PathBuf),
    Ffmpeg(PathBuf),
}

#[derive(Default)]
pub struct Job {
    cancel: AtomicBool,
    /// Whole percent, 0..=100.
    progress: AtomicU8,
}

#[derive(Default)]
pub struct PlaybackState {
    jobs: Mutex<HashMap<String, Arc<Job>>>,
}

/// Job ids become file names: letters, digits and dashes only.
pub fn is_valid_job(job: &str) -> bool {
    !job.is_empty()
        && job.len() <= MAX_JOB_LENGTH
        && job.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
}

/// Extensions become file-name suffixes: lower-case letters and digits only.
pub fn is_valid_extension(extension: &str) -> bool {
    !extension.is_empty()
        && extension.len() <= MAX_EXTENSION_LENGTH
        && extension
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
}

fn find_on_path(name: &str) -> Option<PathBuf> {
    let file_name = if cfg!(windows) {
        format!("{name}.exe")
    } else {
        name.to_owned()
    };
    std::env::split_paths(&std::env::var_os("PATH")?)
        .map(|directory| directory.join(&file_name))
        .find(|candidate| candidate.is_file())
}

/// The converter of this machine, if there is one.
pub fn find_converter() -> Option<Converter> {
    if cfg!(target_os = "macos") && Path::new(AVCONVERT).is_file() {
        return Some(Converter::AvConvert(PathBuf::from(AVCONVERT)));
    }
    find_on_path("ffmpeg").map(Converter::Ffmpeg)
}

fn command_for(converter: &Converter, input: &Path, output: &Path) -> Command {
    match converter {
        Converter::AvConvert(program) => {
            let mut command = Command::new(program);
            command
                .arg("--source")
                .arg(input)
                .arg("--output")
                .arg(output)
                .args(["--preset", AVCONVERT_PRESET, "--replace", "--progress"]);
            command
        }
        Converter::Ffmpeg(program) => {
            let mut command = Command::new(program);
            command
                .args(["-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-i"])
                .arg(input)
                .args([
                    "-map", "0:v:0", "-map", "0:a:0?",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
                    "-pix_fmt", "yuv420p",
                    // Even numbers only: H.264 in 4:2:0 refuses an odd width.
                    "-vf", "scale='trunc(min(1920,iw)/2)*2':-2",
                    "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart",
                ])
                .arg(output);
            command
        }
    }
}

/// Reads `avconvert progress:  42.50% complete` style lines.
pub fn parse_progress(line: &str) -> Option<u8> {
    let (before, _) = line.split_once('%')?;
    let number = before.rsplit(|c: char| c.is_whitespace()).next()?;
    let percent = number.parse::<f32>().ok()?;
    if (0.0..=100.0).contains(&percent) {
        // Truncation is intended: 99.9 % is not done yet.
        Some(percent as u8)
    } else {
        None
    }
}

fn watch_progress(mut stdout: impl Read + Send + 'static, job: Arc<Job>) {
    std::thread::spawn(move || {
        let mut line = Vec::new();
        let mut byte = [0_u8; 1];
        while matches!(stdout.read(&mut byte), Ok(1)) {
            if byte[0] == b'\r' || byte[0] == b'\n' {
                if let Some(percent) = parse_progress(&String::from_utf8_lossy(&line)) {
                    job.progress.store(percent, Ordering::Relaxed);
                }
                line.clear();
            } else {
                line.push(byte[0]);
            }
        }
    });
}

/// Reads what the converter complains about while it runs: a pipe nobody
/// empties fills up, and the converter would wait for it forever.
fn collect_complaints(mut stderr: impl Read + Send + 'static) -> JoinHandle<String> {
    std::thread::spawn(move || {
        let mut bytes = Vec::new();
        let _ = stderr.read_to_end(&mut bytes);
        String::from_utf8_lossy(&bytes).trim().to_owned()
    })
}

/// Runs the converter until it finishes or the job is cancelled.
pub fn convert(
    converter: &Converter,
    input: &Path,
    output: &Path,
    job: &Arc<Job>,
) -> Result<(), String> {
    let mut child = command_for(converter, input, output)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("could not start the converter: {error}"))?;
    if let Some(stdout) = child.stdout.take() {
        watch_progress(stdout, Arc::clone(job));
    }
    let complaints = child.stderr.take().map(collect_complaints);
    let status = loop {
        if job.cancel.load(Ordering::Relaxed) {
            let _ = child.kill();
            let _ = child.wait();
            return Err(CANCELLED.to_owned());
        }
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) => std::thread::sleep(POLL_INTERVAL),
            Err(error) => return Err(error.to_string()),
        }
    };
    if status.success() && output.is_file() {
        job.progress.store(100, Ordering::Relaxed);
        return Ok(());
    }
    let message = complaints
        .and_then(|reader| reader.join().ok())
        .unwrap_or_default();
    Err(format!("the converter failed ({status}): {message}"))
}

/// Writes the input, converts it and returns the MP4; leaves no files behind.
pub fn convert_bytes(
    directory: &Path,
    job_id: &str,
    extension: &str,
    bytes: &[u8],
    job: &Arc<Job>,
) -> Result<Vec<u8>, String> {
    if !is_valid_job(job_id) || !is_valid_extension(extension) {
        return Err("invalid playback request".to_owned());
    }
    let converter = find_converter().ok_or_else(|| UNAVAILABLE.to_owned())?;
    std::fs::create_dir_all(directory).map_err(|error| error.to_string())?;
    let input = directory.join(format!("{job_id}.{extension}"));
    let output = directory.join(format!("{job_id}.playback.mp4"));
    let result = std::fs::write(&input, bytes)
        .map_err(|error| error.to_string())
        .and_then(|()| convert(&converter, &input, &output, job))
        .and_then(|()| std::fs::read(&output).map_err(|error| error.to_string()));
    let _ = std::fs::remove_file(&input);
    let _ = std::fs::remove_file(&output);
    result
}

fn header<'a>(request: &'a tauri::ipc::Request<'_>, name: &str) -> Result<&'a str, String> {
    request
        .headers()
        .get(name)
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| format!("missing header: {name}"))
}

/// Converts the video in the request body (raw bytes) to an H.264/AAC MP4.
/// Headers: `x-urahn-job` (id for progress and cancel), `x-urahn-extension`.
#[tauri::command]
pub async fn playback_convert(
    app: tauri::AppHandle,
    state: tauri::State<'_, PlaybackState>,
    request: tauri::ipc::Request<'_>,
) -> Result<tauri::ipc::Response, String> {
    let job_id = header(&request, JOB_HEADER)?.to_owned();
    let extension = header(&request, EXTENSION_HEADER)?.to_owned();
    let tauri::ipc::InvokeBody::Raw(body) = request.body() else {
        return Err("expected the video bytes as raw body".to_owned());
    };
    let bytes = body.clone();
    let directory = app
        .path()
        .app_cache_dir()
        .map_err(|error| error.to_string())?
        .join(WORK_DIRECTORY);
    let job = Arc::new(Job::default());
    state
        .jobs
        .lock()
        .map_err(|error| error.to_string())?
        .insert(job_id.clone(), Arc::clone(&job));
    let worker_job = Arc::clone(&job);
    let worker_id = job_id.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        convert_bytes(&directory, &worker_id, &extension, &bytes, &worker_job)
    })
    .await
    .map_err(|error| error.to_string());
    if let Ok(mut jobs) = state.jobs.lock() {
        jobs.remove(&job_id);
    }
    result?.map(tauri::ipc::Response::new)
}

/// Whole percent (0..=100) of a running job; 0 for unknown jobs.
#[tauri::command]
pub fn playback_progress(state: tauri::State<'_, PlaybackState>, job: String) -> u8 {
    state
        .jobs
        .lock()
        .ok()
        .and_then(|jobs| jobs.get(&job).map(|entry| entry.progress.load(Ordering::Relaxed)))
        .unwrap_or(0)
}

/// Stops a running job; its `playback_convert` call answers `cancelled`.
#[tauri::command]
pub fn playback_cancel(state: tauri::State<'_, PlaybackState>, job: String) {
    if let Ok(jobs) = state.jobs.lock() {
        if let Some(entry) = jobs.get(&job) {
            entry.cancel.store(true, Ordering::Relaxed);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const HEVC_SAMPLE: &[u8] = include_bytes!("../fixtures/hevc-sample.mov");

    fn contains(haystack: &[u8], needle: &[u8]) -> bool {
        haystack.windows(needle.len()).any(|window| window == needle)
    }

    #[test]
    fn accepts_only_safe_name_parts() {
        assert!(is_valid_job("3f2a-91bc"));
        assert!(!is_valid_job(""));
        assert!(!is_valid_job("../etc"));
        assert!(!is_valid_job("a b"));
        assert!(!is_valid_job(&"x".repeat(65)));
        assert!(is_valid_extension("mov"));
        assert!(is_valid_extension("3gp"));
        assert!(!is_valid_extension("MOV"));
        assert!(!is_valid_extension("mov/.."));
        assert!(!is_valid_extension(""));
        assert!(!is_valid_extension("toolongext"));
    }

    #[test]
    fn rejects_unsafe_requests_before_touching_the_disk() {
        let directory = tempfile::tempdir().unwrap();
        let work = directory.path().join("work");
        let job = Arc::new(Job::default());
        let result = convert_bytes(&work, "../escape", "mov", b"x", &job);
        assert_eq!(result.unwrap_err(), "invalid playback request");
        let result = convert_bytes(&work, "job", "sh;rm", b"x", &job);
        assert_eq!(result.unwrap_err(), "invalid playback request");
        assert!(!work.exists());
    }

    #[test]
    fn reads_avconvert_progress_lines() {
        assert_eq!(parse_progress("avconvert progress:  42.50% complete"), Some(42));
        assert_eq!(parse_progress("avconvert progress:  100.00% complete"), Some(100));
        assert_eq!(parse_progress("avconvert progress:  0.00% complete"), Some(0));
        assert_eq!(parse_progress("no number here"), None);
        assert_eq!(parse_progress("progress: abc% complete"), None);
        assert_eq!(parse_progress("progress: 250% complete"), None);
    }

    #[test]
    fn builds_commands_without_a_shell() {
        let input = Path::new("/tmp/in put;rm -rf.mov");
        let output = Path::new("/tmp/out.mp4");
        let command = command_for(&Converter::Ffmpeg(PathBuf::from("ffmpeg")), input, output);
        let args: Vec<_> = command.get_args().collect();
        // The odd path is one argument, never interpreted.
        assert!(args.contains(&input.as_os_str()));
        assert_eq!(args.last().copied(), Some(output.as_os_str()));
        let command = command_for(
            &Converter::AvConvert(PathBuf::from(AVCONVERT)),
            input,
            output,
        );
        assert_eq!(command.get_program(), AVCONVERT);
        assert!(command.get_args().any(|arg| arg == AVCONVERT_PRESET));
    }

    /// Runs the real converter where one exists (always on macOS).
    #[test]
    fn converts_hevc_to_h264_and_cleans_up() {
        if find_converter().is_none() {
            eprintln!("no converter on this machine; skipped");
            return;
        }
        assert!(contains(HEVC_SAMPLE, b"hvc1"));
        let directory = tempfile::tempdir().unwrap();
        let job = Arc::new(Job::default());
        let converted =
            convert_bytes(directory.path(), "test-job", "mov", HEVC_SAMPLE, &job).unwrap();
        assert!(contains(&converted, b"ftyp"));
        assert!(contains(&converted, b"avc1"));
        assert!(!contains(&converted, b"hvc1"));
        assert_eq!(job.progress.load(Ordering::Relaxed), 100);
        assert_eq!(std::fs::read_dir(directory.path()).unwrap().count(), 0);
    }

    #[test]
    fn a_cancelled_job_stops_and_cleans_up() {
        if find_converter().is_none() {
            return;
        }
        let directory = tempfile::tempdir().unwrap();
        let job = Arc::new(Job::default());
        job.cancel.store(true, Ordering::Relaxed);
        let result = convert_bytes(directory.path(), "cancelled", "mov", HEVC_SAMPLE, &job);
        assert_eq!(result.unwrap_err(), CANCELLED);
        assert_eq!(std::fs::read_dir(directory.path()).unwrap().count(), 0);
    }

    #[test]
    fn reports_a_file_the_converter_cannot_read() {
        if find_converter().is_none() {
            return;
        }
        let directory = tempfile::tempdir().unwrap();
        let job = Arc::new(Job::default());
        let result = convert_bytes(directory.path(), "broken", "mov", b"not a movie", &job);
        let message = result.unwrap_err();
        assert_ne!(message, UNAVAILABLE);
        assert_ne!(message, CANCELLED);
        assert_eq!(std::fs::read_dir(directory.path()).unwrap().count(), 0);
    }
}
