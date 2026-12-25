import { useState } from 'react';
import type { Provider } from '../types';
import { Callout, Ext, Steps } from './ui';

type Method = 'applemail' | 'olm' | 'thunderbird' | 'takeout' | 'transfer';

const MS: { id: Method; label: string }[] = [
  { id: 'applemail', label: 'Mac · Apple Mail' },
  { id: 'olm', label: 'Mac · Outlook' },
  { id: 'thunderbird', label: 'Windows · Thunderbird' },
];
const G: { id: Method; label: string }[] = [
  { id: 'takeout', label: 'Google Takeout' },
  { id: 'transfer', label: 'Takeout blocked?' },
];

export function ExportSteps({ provider, schoolDomain }: { provider: Provider; schoolDomain: string }) {
  const [p, setP] = useState<Provider>(provider);
  const tabs = p === 'microsoft' ? MS : G;
  const [m, setM] = useState<Method>(tabs[0].id);
  const method = tabs.some((t) => t.id === m) ? m : tabs[0].id;
  const addr = `you@${schoolDomain}`;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Step 1 · Export your school inbox</h2>
        <div className="seg" role="tablist" aria-label="Email provider">
          <button role="tab" aria-selected={p === 'microsoft'} onClick={() => setP('microsoft')}>Outlook / Microsoft</button>
          <button role="tab" aria-selected={p === 'google'} onClick={() => setP('google')}>Gmail / Google</button>
        </div>
      </div>
      <p className="muted">
        You make the export yourself with free tools from Apple, Microsoft, Google, or Mozilla. Then you give the file to this page.
        One big folder (Inbox or All Mail) is enough.
      </p>
      <div className="tabs" role="tablist" aria-label="Export method">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={method === t.id} className={method === t.id ? 'active' : ''} onClick={() => setM(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {method === 'applemail' && (
        <div className="tabpanel">
          <p><strong>Free, built into every Mac. Gives you an .mbox.</strong></p>
          <Steps
            items={[
              <>Open <b>Mail</b> and choose <b>Mail › Add Account</b>. Pick <b>Microsoft Exchange</b>, enter {addr}, then <b>Sign In</b>. Your school's normal Microsoft sign-in page (with 2-step code) opens.</>,
              <>Wait until the Inbox has finished downloading. The bottom of the sidebar stops showing activity. Large inboxes can take a while.</>,
              <>Click your school <b>Inbox</b> in the sidebar, then choose <b>Mailbox › Export Mailbox…</b></>,
              <>Pick a folder (Desktop is fine) and click <b>Choose</b>. Mail saves a package named <b>Inbox.mbox</b>.</>,
              <>In Step 2 below, choose that <b>Inbox.mbox</b> folder, or drag it onto the drop area. Repeat for Archive or other folders if you use them.</>,
            ]}
          />
          <p className="sources">
            Source: <Ext href="https://support.apple.com/guide/mail/import-or-export-mailboxes-mlhlp1030/mac">Apple: Import or export mailboxes</Ext> ·{' '}
            <Ext href="https://support.apple.com/guide/mail/add-email-accounts-mail35803/mac">Apple: Add email accounts</Ext>
          </p>
          <Callout tone="warn">
            If Microsoft says <b>“Need admin approval”</b> when you sign in, your school blocks Apple Mail. Try the Outlook option, or ask the IT help desk.
          </Callout>
        </div>
      )}

      {method === 'olm' && (
        <div className="tabpanel">
          <p><strong>Outlook for Mac (Legacy Outlook only). Gives you an .olm.</strong></p>
          <Steps
            items={[
              <>Open Outlook. If you see the <b>New Outlook</b> switch turned on, choose <b>Help › Revert to Legacy Outlook</b>. New Outlook can't export.</>,
              <>Choose <b>Tools › Export</b> (or <b>File › Export</b>).</>,
              <>Check <b>Mail</b> (you can uncheck contacts and calendar), then click <b>Continue</b>.</>,
              <>Save the <b>.olm</b> file to your Downloads folder and click <b>Finish</b> when it's done.</>,
              <>Choose that <b>.olm</b> file in Step 2 below.</>,
            ]}
          />
          <p className="sources">
            Source: <Ext href="https://support.microsoft.com/en-us/outlook/export-items-to-an-archive-file-in-outlook-for-mac">Microsoft: Export items to an archive file in Outlook for Mac</Ext> ·{' '}
            <Ext href="https://support.microsoft.com/en-us/outlook/how-to-revert-back-to-outlook-2016">Microsoft: Revert to Legacy Outlook</Ext>
          </p>
          <Callout tone="warn">Microsoft is retiring Legacy Outlook for Mac, so this option may disappear. Apple Mail works on any Mac.</Callout>
        </div>
      )}

      {method === 'thunderbird' && (
        <div className="tabpanel">
          <p><strong>Free on Windows, Mac, or Linux. Gives you an .mbox.</strong></p>
          <Steps
            items={[
              <>Install <Ext href="https://www.thunderbird.net/">Thunderbird</Ext> and add your account ({addr}). Thunderbird detects Microsoft 365 and opens the Microsoft sign-in page.</>,
              <>Install the free add-on <b>ImportExportTools NG</b>: <b>Tools › Add-ons and Themes</b>, then search for it.</>,
              <>Let the Inbox finish downloading. Then right-click <b>Inbox</b> and choose <b>ImportExportTools NG › Export folder</b> (mbox format).</>,
              <>Choose that <b>Inbox</b> file (it may have no extension) or the exported .mbox in Step 2 below.</>,
            ]}
          />
          <p className="sources">
            Source: <Ext href="https://github.com/thunderbird/import-export-tools-ng">ImportExportTools NG (official repo)</Ext> ·{' '}
            <Ext href="https://kb.wisc.edu/microsoft365/page.php?id=130643">UW–Madison KB: moving Microsoft 365 email with a mail client</Ext>
          </p>
          <Callout tone="warn">
            Some schools require admin approval before Thunderbird can sign in. Classic Outlook for Windows exports <b>.pst</b> files, which {''}
            this page can't read yet.
          </Callout>
        </div>
      )}

      {method === 'takeout' && (
        <div className="tabpanel">
          <p><strong>Google Takeout. Gives you an .mbox inside a .zip.</strong></p>
          <Steps
            items={[
              <>Go to <Ext href="https://takeout.google.com/">takeout.google.com</Ext> signed in as {addr}.</>,
              <>Click <b>Deselect all</b>, then check only <b>Mail</b>. Click <b>Next step</b>.</>,
              <>Keep <b>Send download link via email</b>, choose <b>.zip</b> (not .tgz), and click <b>Create export</b>.</>,
              <>When Google emails you, download the zip. Links expire in about a week.</>,
              <>Choose the <b>.zip</b> in Step 2 below. This page reads the .mbox inside, so you don't need to unzip it.</>,
            ]}
          />
          <p className="sources">
            Source: <Ext href="https://support.google.com/accounts/answer/3024190">Google: How to download your Google data</Ext>
          </p>
          <Callout tone="warn">Many schools turn off Takeout for student accounts. If you see “not available,” use the next tab.</Callout>
        </div>
      )}

      {method === 'transfer' && (
        <div className="tabpanel">
          <p><strong>If Takeout is blocked</strong></p>
          <Steps
            items={[
              <>
                Some schools turn on Google's <b>Transfer your content</b> tool for graduates. It copies school Gmail and Drive into a personal Google account. Try{' '}
                <Ext href="https://takeout.google.com/transfer">takeout.google.com/transfer</Ext> while signed in to your school account.
              </>,
              <>After the copy finishes, run Takeout from your <b>personal</b> account (previous tab) and scan that file.</>,
              <>If neither works, add the school account to Apple Mail or Thunderbird (see the Outlook / Microsoft steps) and export from there.</>,
            ]}
          />
          <p className="sources">
            Source: <Ext href="https://support.google.com/accounts/answer/6386856">Google: Copy content from your school account</Ext> ·{' '}
            <Ext href="https://knowledge.workspace.google.com/admin/billing/let-graduating-students-transfer-data">Google Workspace admin help</Ext>
          </p>
        </div>
      )}
    </div>
  );
}
