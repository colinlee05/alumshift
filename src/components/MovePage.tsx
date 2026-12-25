import { getSchool } from '../lib/data';
import type { AppState } from '../lib/store';
import { Callout, Ext, Steps } from './ui';

export function MovePage({ state }: { state: AppState }) {
  const school = getSchool(state.schoolId);
  const short = school && school.kind === 'school' ? school.shortName : 'school';
  const google = school?.provider === 'google';
  return (
    <section>
      <h1>Move your files and email</h1>
      <p className="lead">Do this before your files cutoff. For many schools, that's graduation day.</p>

      {google ? (
        <div className="card">
          <h2>Google Drive and Gmail → your personal Google account</h2>
          <Steps
            items={[
              <>Sign in to your school account and open <Ext href="https://takeout.google.com/transfer">takeout.google.com/transfer</Ext>. If your school allows it, you can copy Drive and Gmail to a personal account in one step.</>,
              <>If that page isn't available, download Drive with <Ext href="https://takeout.google.com/">Google Takeout</Ext>. Then upload the files to your personal Drive.</>,
              <>Files that others shared with you aren't copied. Open “Shared with me” and save copies of anything you need.</>,
            ]}
          />
          <p className="sources">Source: <Ext href="https://support.google.com/accounts/answer/6386856">Google: Copy content from your school account</Ext></p>
        </div>
      ) : (
        <>
          <div className="card">
            <h2>OneDrive → Google Drive on a Mac</h2>
            <Steps
              items={[
                <>Install <Ext href="https://support.google.com/drive/answer/10838124">Google Drive for desktop</Ext> and sign in with your <b>personal</b> Google account. Check that you have enough free space (free accounts get 15 GB).</>,
                <>In Finder, open <b>OneDrive – {short === 'school' ? 'your school' : short === 'LSU' ? 'Louisiana State University' : short}</b> in the sidebar. Select everything, right-click, and choose <b>Always Keep on This Device</b>.</>,
                <>Wait until every file shows as downloaded (no cloud icon). Files that are still online-only won't copy.</>,
                <>Open <b>Google Drive › My Drive</b> in the Finder sidebar, make a folder like “{short} files”, and <b>copy</b> (don't move) your OneDrive folders into it.</>,
                <>Compare the two folders with <b>File › Get Info</b> (size and item count). Keep a second copy on an external drive if the files matter.</>,
                <>OneDrive “Shared” files that belong to other people aren't in your folder. Open them and download anything you need.</>,
              ]}
            />
            <p className="sources">
              Sources: <Ext href="https://support.microsoft.com/en-us/onedrive/fix-onedrive-files-on-demand-issues-on-macos-12-1-or-later">Microsoft: Files On-Demand on macOS</Ext> ·{' '}
              <Ext href="https://support.google.com/drive/answer/10838124">Google: Use Drive for desktop</Ext>
            </p>
            <Callout tone="warn">On macOS 12.1 and later, you can't turn off Files On-Demand. “Always Keep on This Device” is how you get real local copies.</Callout>
          </div>

          <div className="card">
            <h2>{short === 'school' ? 'School' : short} email → Gmail with Apple Mail</h2>
            <Steps
              items={[
                <>In Apple Mail, add both your school account (Microsoft Exchange) and your personal Gmail (<b>Mail › Add Account</b>).</>,
                <>In the Gmail account, make a mailbox (<b>Mailbox › New Mailbox</b>) named something like “{short} archive”.</>,
                <>Select school messages in batches of a few hundred and drag them into that Gmail mailbox. Smaller batches fail less often.</>,
                <>Or keep it offline: <b>Mailbox › Export Mailbox</b> saves an .mbox you can keep on your drive or import later (<b>File › Import Mailboxes</b>).</>,
                <>Watch Gmail's storage: the free 15 GB is shared with Drive and Photos.</>,
              ]}
            />
            <p className="sources">
              Sources: <Ext href="https://support.apple.com/guide/mail/import-or-export-mailboxes-mlhlp1030/mac">Apple: Import or export mailboxes</Ext> ·{' '}
              <Ext href="https://kb.wisc.edu/microsoft365/page.php?id=130643">UW–Madison KB (batching tip)</Ext>
            </p>
          </div>
        </>
      )}
      <Callout tone="ok" title="Last step">
        Add your personal email as the recovery or alternate address on the school accounts you keep as an alum, such as the alumni association, Handshake, and the registrar for transcripts.
      </Callout>
    </section>
  );
}
