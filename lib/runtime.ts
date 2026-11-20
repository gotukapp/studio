/** True on Cursor Apps hosting or any production Node build. */
export function isPublishedRuntime() {
  return (
    Boolean(process.env.CURSOR_APP_ID?.trim()) ||
    process.env.NODE_ENV === "production"
  );
}
