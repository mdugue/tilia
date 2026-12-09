//! Whether Urahn runs from an MSIX package, which is how the Microsoft
//! Store installs it. The Store updates such an app itself, so it must not
//! replace itself with an installer from the published releases.

/// True for an app the Store (or any MSIX package) installed.
#[cfg(windows)]
pub fn is_packaged() -> bool {
    /// ERROR_INSUFFICIENT_BUFFER: there is a package name, the buffer was
    /// just too small. Without a package the answer is
    /// APPMODEL_ERROR_NO_PACKAGE (15700).
    const ERROR_INSUFFICIENT_BUFFER: i32 = 122;
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn GetCurrentPackageFullName(length: *mut u32, name: *mut u16) -> i32;
    }
    let mut length = 0_u32;
    // SAFETY: with a length of 0 the function writes no name, only the
    // length it would need.
    let result = unsafe { GetCurrentPackageFullName(&mut length, std::ptr::null_mut()) };
    result == ERROR_INSUFFICIENT_BUFFER
}

#[cfg(not(windows))]
pub fn is_packaged() -> bool {
    false
}

/// Tells the page whether to offer updates of its own.
#[tauri::command]
pub fn app_packaged() -> bool {
    is_packaged()
}
