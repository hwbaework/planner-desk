// Planner Desk - open a path in Explorer (Windows Script Host, JScript). ASCII only: WSH reads this file in the ANSI code page.
//  The app's "open" link calls plannerdesk-open:<encoded path>; Windows runs this file (registered by install.cmd).
//  - folder: open it in Explorer
//  - file: open its folder with the file selected (never runs the file, so other sites calling this address are harmless)
//  - missing or odd path: do nothing
var PRE = "plannerdesk-open:";
var a = WScript.Arguments.length ? String(WScript.Arguments(0)) : "";
if (a.toLowerCase().indexOf(PRE) !== 0) WScript.Quit();
var p;
try { p = decodeURIComponent(a.slice(PRE.length)); } catch (e) { WScript.Quit(); }
p = p.replace(/^\/+/, "").replace(/\/+$/, "");
// only \\server\... or C:\... ; ignore quotes and special characters
if (!/^(\\\\[^\\\/:*?"<>|]+\\|[A-Za-z]:\\)/.test(p) || /["<>|*?\r\n]/.test(p)) WScript.Quit();
var fso = new ActiveXObject("Scripting.FileSystemObject");
var sh = new ActiveXObject("Shell.Application");
// folder: ask the running Explorer to open it (Shell.Open) - starting a new explorer.exe takes seconds
if (fso.FolderExists(p)) sh.Open(p);
else if (fso.FileExists(p)) sh.ShellExecute("explorer.exe", '/select,"' + p + '"', "", "open", 1);
