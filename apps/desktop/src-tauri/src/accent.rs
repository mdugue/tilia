//! The accent colour the user chose in the system settings.

/// `#rrggbb`, or `None` where the system has no accent colour to read.
#[tauri::command]
pub fn system_accent() -> Option<String> {
    read().map(|[red, green, blue]| format!("#{red:02x}{green:02x}{blue:02x}"))
}

#[cfg(target_os = "macos")]
fn read() -> Option<[u8; 3]> {
    use objc2_app_kit::{NSColor, NSColorSpace};

    // The accent is a dynamic colour; its components are only readable
    // once it is converted to a concrete colour space.
    let color = NSColor::controlAccentColor()
        .colorUsingColorSpace(&NSColorSpace::sRGBColorSpace())?;
    let channel = |value: f64| (value.clamp(0.0, 1.0) * 255.0).round() as u8;
    Some([
        channel(color.redComponent()),
        channel(color.greenComponent()),
        channel(color.blueComponent()),
    ])
}

#[cfg(windows)]
fn read() -> Option<[u8; 3]> {
    use winreg::RegKey;
    use winreg::enums::HKEY_CURRENT_USER;

    // Stored as 0xAABBGGRR.
    let value: u32 = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey("Software\\Microsoft\\Windows\\DWM")
        .ok()?
        .get_value("AccentColor")
        .ok()?;
    let [red, green, blue, _alpha] = value.to_le_bytes();
    Some([red, green, blue])
}

#[cfg(not(any(target_os = "macos", windows)))]
fn read() -> Option<[u8; 3]> {
    None
}
