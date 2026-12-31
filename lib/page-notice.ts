/** A short, self-closing message at the foot of the window; bb gives plugins only an error toast. */

const NOTICE_ID = "super-agent-page-notice";
const NOTICE_MS = 1800;
const NOTICE_STYLE =
  "position:fixed;left:50%;bottom:7rem;transform:translateX(-50%);z-index:100;pointer-events:none;" +
  "padding:0.375rem 0.75rem;border-radius:0.5rem;font-size:0.8125rem;" +
  "background:var(--foreground);color:var(--background)";

function showPageNotice(root: Document, message: string): void {
  root.getElementById(NOTICE_ID)?.remove();
  const notice = root.createElement("div");
  notice.id = NOTICE_ID;
  notice.setAttribute("role", "status");
  notice.style.cssText = NOTICE_STYLE;
  notice.textContent = message;
  root.body.append(notice);
  setTimeout(() => notice.remove(), NOTICE_MS);
}

export { showPageNotice };
