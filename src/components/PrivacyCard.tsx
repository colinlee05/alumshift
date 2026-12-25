import { BRAND } from '../config';
import { Callout } from './ui';

export function PrivacyCard() {
  return (
    <div className="card privacy" id="privacy">
      <h2>Your inbox never leaves this device</h2>
      <ul className="check-list">
        <li>
          <b>We never connect to your school account.</b> Schools block third-party inbox apps from reading student email, and we
          don't want that access anyway. You export your own mail with tools you already trust.
        </li>
        <li>
          <b>The file is read only in your browser.</b> Only the sender, subject, and date of each email are read. Message bodies are
          skipped. Nothing is uploaded, and no copy of your mail is kept.
        </li>
        <li>
          <b>What's saved:</b> your school choice, graduation term, and the list of accounts found (names, counts, and dates, not subjects).
          It stays in this browser's storage until you click <i>Clear everything</i>.
        </li>
        <li>
          <b>No analytics, no trackers, no cookies, no account.</b>
        </li>
      </ul>
      <details>
        <summary>How to check this yourself</summary>
        <ol>
          <li>Load this page, then turn on <b>airplane mode</b> or turn off Wi-Fi. The scan still works, which shows it doesn't need a server.</li>
          <li>
            Open your browser's developer tools (<b>Network</b> tab) and run a scan. No requests appear while the scan runs.
          </li>
          <li>
            The published site sends a Content-Security-Policy with <code>connect-src 'none'</code>, so the browser itself refuses any
            fetch, XHR, WebSocket, or beacon from this page, even if someone tried to add one.
          </li>
        </ol>
      </details>
      <Callout tone="ok">{BRAND.name} links you to each service's own settings page. You change your email there, signed in as yourself.</Callout>
    </div>
  );
}
