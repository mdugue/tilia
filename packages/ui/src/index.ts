export { LOCALE_NAMES, LOCALES } from "./i18n";
export type { Locale } from "./i18n";
export { startErrorReports } from "./lib/error-reports";
export type { ErrorReportOptions } from "./lib/error-reports";
export { App } from "./shell/app";
export {
  getShellState,
  RECORD_MENU,
  runShellCommand,
  shellAccelerator,
  shellCommandLabel,
  SHELL_VIEWS,
  shellLabel,
  shellText,
  shellViewLabel,
  subscribeShell,
} from "./shell/shell-api";
export type { NativeText, ShellCommand, ShellState } from "./shell/shell-api";
export type { CommandId } from "./keys/catalog";
export { setNativeBridge } from "./shell/native-bridge";
export { canLeavePage } from "./state/router";
export type {
  NativeBridge,
  NativeConfirmOptions,
  NativeMenuEntry,
  NativeNotice,
} from "./shell/native-bridge";
