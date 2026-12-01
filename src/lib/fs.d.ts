// File System Access API (Chrome/Edge): metodi che lib.dom di TypeScript non dichiara ancora.
interface FileSystemHandle {
  queryPermission(d?: { mode?: "read" | "readwrite" }): Promise<PermissionState>
  requestPermission(d?: { mode?: "read" | "readwrite" }): Promise<PermissionState>
}
interface Window {
  showDirectoryPicker(o?: { id?: string; mode?: "read" | "readwrite" }): Promise<FileSystemDirectoryHandle>
}
