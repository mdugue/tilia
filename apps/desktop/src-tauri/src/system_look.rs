//! What the system looks like right now, for the UI to follow: the accent
//! colour, whether translucency is switched off, and the system generation
//! (corner radii and materials differ between them).

use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemLook {
    /// `#rrggbb`, or `None` where the system has no accent colour to read.
    accent: Option<String>,
    /// The user asked the system for opaque surfaces.
    reduce_transparency: bool,
    /// macOS major version (15, 26, …) or 10 / 11 on Windows.
    os_version: Option<u32>,
}

#[tauri::command]
pub fn system_look() -> SystemLook {
    SystemLook {
        accent: accent().map(|[red, green, blue]| format!("#{red:02x}{green:02x}{blue:02x}")),
        reduce_transparency: reduce_transparency(),
        os_version: os_version(),
    }
}

#[cfg(target_os = "macos")]
fn accent() -> Option<[u8; 3]> {
    use objc2_app_kit::{NSColor, NSColorSpace};

    // The accent is a dynamic colour; its components are only readable
    // once it is converted to a concrete colour space.
    let color =
        NSColor::controlAccentColor().colorUsingColorSpace(&NSColorSpace::sRGBColorSpace())?;
    let channel = |value: f64| (value.clamp(0.0, 1.0) * 255.0).round() as u8;
    Some([
        channel(color.redComponent()),
        channel(color.greenComponent()),
        channel(color.blueComponent()),
    ])
}

#[cfg(target_os = "macos")]
fn reduce_transparency() -> bool {
    objc2_app_kit::NSWorkspace::sharedWorkspace().accessibilityDisplayShouldReduceTransparency()
}

#[cfg(target_os = "macos")]
fn os_version() -> Option<u32> {
    let version = objc2_foundation::NSProcessInfo::processInfo().operatingSystemVersion();
    u32::try_from(version.majorVersion).ok()
}

#[cfg(windows)]
fn current_user_value(key: &str, name: &str) -> Option<u32> {
    use winreg::RegKey;
    use winreg::enums::HKEY_CURRENT_USER;

    RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(key)
        .ok()?
        .get_value(name)
        .ok()
}

#[cfg(windows)]
fn accent() -> Option<[u8; 3]> {
    // Stored as 0xAABBGGRR.
    let value = current_user_value("Software\\Microsoft\\Windows\\DWM", "AccentColor")?;
    let [red, green, blue, _alpha] = value.to_le_bytes();
    Some([red, green, blue])
}

#[cfg(windows)]
fn reduce_transparency() -> bool {
    current_user_value(
        "Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
        "EnableTransparency",
    ) == Some(0)
}

/// Windows 11 still reports itself as version 10; its builds start at 22000.
#[cfg(windows)]
const FIRST_WINDOWS_11_BUILD: u32 = 22_000;

#[cfg(windows)]
fn os_version() -> Option<u32> {
    use winreg::RegKey;
    use winreg::enums::HKEY_LOCAL_MACHINE;

    let build: String = RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey("SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion")
        .ok()?
        .get_value("CurrentBuildNumber")
        .ok()?;
    let build: u32 = build.parse().ok()?;
    Some(if build >= FIRST_WINDOWS_11_BUILD {
        11
    } else {
        10
    })
}

#[cfg(not(any(target_os = "macos", windows)))]
fn accent() -> Option<[u8; 3]> {
    None
}

#[cfg(not(any(target_os = "macos", windows)))]
fn reduce_transparency() -> bool {
    false
}

#[cfg(not(any(target_os = "macos", windows)))]
fn os_version() -> Option<u32> {
    None
}
