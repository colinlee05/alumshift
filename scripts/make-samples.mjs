// Generates synthetic test data. All addresses/content are fake.
import { writeFileSync, mkdirSync } from 'node:fs';
import { zipSync, strToU8 } from 'fflate';

mkdirSync('samples', { recursive: true });

// [expected service id, from, subject]
export const MBOX_CASES = [
  ['spotify', 'Spotify <no-reply@spotify.com>', 'Welcome to Spotify Premium Student'],
  ['amazon', 'Amazon.com <auto-confirm@amazon.com>', 'Your Amazon.com order #112-000 has shipped'],
  ['apple', 'Apple <no_reply@email.apple.com>', 'Your receipt from Apple.'],
  ['github', 'GitHub <noreply@github.com>', '[GitHub] Please verify your email address.'],
  ['notion', 'Notion Team <team@mail.notion.so>', 'Welcome to Notion!'],
  ['canva', 'Canva <hello@engage.canva.com>', 'Verify your email for Canva for Education'],
  ['linkedin', 'LinkedIn <security-noreply@linkedin.com>', 'Here’s your verification code 123456'],
  ['handshake', 'Handshake <noreply@mail.joinhandshake.com>', 'Welcome to Handshake, Alex'],
  ['venmo', 'Venmo <venmo@venmo.com>', 'You paid Jordan $12.00'],
  ['cashapp', 'Cash App <cash@square.cash.app>', 'Confirm your email for Cash App'],
  ['paypal', '"service@paypal.com" <service@paypal.com>', 'Receipt for your payment to Example Store'],
  ['chase', 'Chase <no.reply.alerts@chase.com>', 'Your account alert'],
  ['chegg', 'Chegg <support@chegg.com>', 'Your Chegg Study subscription receipt'],
  ['quizlet', 'Quizlet <team@quizlet.com>', 'Confirm your email address'],
  ['adobe', 'Adobe <message@adobe.com>', 'Welcome to Adobe Creative Cloud'],
  ['mathworks', 'MathWorks <service@mathworks.com>', 'Verify your MathWorks Account'],
  ['microsoft', 'Microsoft account team <account-security-noreply@accountprotection.microsoft.com>', 'Microsoft account security code'],
  ['discord', 'Discord <noreply@discord.com>', 'Verify Email Address for Discord'],
  ['instagram', 'Instagram <security@mail.instagram.com>', '123456 is your Instagram code'],
  ['uber', 'Uber Receipts <noreply@uber.com>', 'Your Thursday evening trip with Uber'],
  ['doordash', 'DoorDash <no-reply@doordash.com>', 'Order Confirmation for Alex from Raising Cane’s'],
  ['netflix', 'Netflix <info@mailer.netflix.com>', 'Your Netflix membership'],
  ['zoom', 'Zoom <no-reply@zoom.us>', 'Please activate your Zoom account'],
  ['steam', 'Steam <noreply@steampowered.com>', 'Thank you for your Steam purchase!'],
  ['southwest', 'Southwest Airlines <southwestairlines@ifly.southwest.com>', 'Your trip is booked: confirmation ABC123'],
  ['unidays', 'UNiDAYS <hello@myunidays.com>', 'Welcome to UNiDAYS — you’re verified'],
  ['ticketmaster', 'Ticketmaster <customer_support@email.ticketmaster.com>', 'You Got Tickets To LSU vs. Alabama'],
  ['grammarly', 'Grammarly <info@grammarly.com>', 'Reset your password'],
];
// encoded subject (RFC 2047, UTF-8 base64) -> duolingo
const ENCODED = ['duolingo', 'Duolingo <hello@duolingo.com>', '=?UTF-8?B?V2VsY29tZSB0byBEdW9saW5nbyDwn6aJ?='];
// Q-encoded sender name -> discounts / sheerid
const QENC = ['sheerid', '=?utf-8?Q?SheerID_Verification?= <verify@sheerid.com>', '=?utf-8?Q?You=E2=80=99re_verified_as_a_student?='];

const NOISE = [
  ['Prof. Smith <jsmith@lsu.edu>', 'Re: Homework 4 extension'],
  ['LSU Registrar <registrar@lsu.edu>', 'Welcome to the Spring semester'], // .edu, ignored even with cue
  ['Mom <mom.example@gmail.com>', 'Welcome home dinner Sunday'], // freemail, ignored
  ['Some Newsletter <news@randomnewsletter.example>', 'This week in tech'], // no cue, ignored
];
const UNKNOWN = [
  ['Fooapp <hello@fooapp.io>', 'Welcome to Fooapp, let’s get started'],
  ['Fooapp <billing@fooapp.io>', 'Your Fooapp receipt'],
  ['Pixel Plant Co <accounts@notify.pixelplant.example>', 'Please confirm your email'],
];

const dayMs = 86400000;
let t = Date.UTC(2023, 7, 20, 15, 0, 0);
const lines = [];
function msg(from, subject, body = 'Hello,\n\nThis is a synthetic test message.\n') {
  t += 3 * dayMs + 3600_000;
  const d = new Date(t);
  const asctime = d.toUTCString().replace(/^(\w+), (\d+) (\w+) (\d+) (\S+) GMT$/, '$1 $3 $2 $5 $4');
  lines.push(`From 1700000000000000000@xxx ${asctime}`);
  lines.push(`X-GM-THRID: 1700000000000000000`);
  lines.push(`X-Gmail-Labels: Inbox`);
  lines.push(`Received: from mail.example (mail.example [192.0.2.1])\n\tby mx.example with ESMTPS id abc;\n\t${d.toUTCString()}`);
  lines.push(`From: ${from}`);
  lines.push(`To: alex.student@lsu.edu`);
  lines.push(`Subject: ${subject}`);
  lines.push(`Date: ${d.toUTCString().replace('GMT', '+0000')}`);
  lines.push(`MIME-Version: 1.0`);
  lines.push(`Content-Type: text/plain; charset="UTF-8"`);
  lines.push('');
  lines.push(body);
  lines.push('');
}
for (const [, from, subject] of MBOX_CASES) msg(from, subject);
msg(ENCODED[1], ENCODED[2]);
msg(QENC[1], QENC[2]);
for (const [from, subject] of NOISE) msg(from, subject);
for (const [from, subject] of UNKNOWN) msg(from, subject);
// A body containing an escaped From line and a long folded subject
msg('Spotify <no-reply@spotify.com>', 'Your Spotify Premium Student\n renewal reminder', 'Hi\n\n>From the team at Spotify: re-verify soon.\n\nThanks\n');
// Gmail Takeout mboxes use LF; also write a CRLF variant
const mbox = lines.join('\n');
writeFileSync('samples/test-inbox.mbox', mbox);
writeFileSync('samples/test-inbox-crlf.mbox', mbox.replace(/\n/g, '\r\n'));
// Takeout-style zip containing the mbox
writeFileSync('samples/takeout-sample.zip', zipSync({ 'Takeout/Mail/All mail Including Spam and Trash.mbox': strToU8(mbox) }));
// Apple Mail style .mbox package (folder containing a file named "mbox")
mkdirSync('samples/Inbox.mbox', { recursive: true });
writeFileSync('samples/Inbox.mbox/mbox', mbox);
writeFileSync('samples/Inbox.mbox/Info.plist', '<?xml version="1.0"?><plist version="1.0"><dict/></plist>');

// Tiny OLM (Outlook for Mac archive): a zip of per-message XML files.
export const OLM_CASES = [
  ['spotify', 'no-reply@spotify.com', 'Spotify', 'Your Spotify receipt', '2024-02-01T10:00:00'],
  ['github', 'noreply@github.com', 'GitHub', '[GitHub] A new SSH key was added', '2024-03-05T09:30:00'],
  ['venmo', 'venmo@venmo.com', 'Venmo', 'Welcome to Venmo &amp; thanks for joining', '2024-04-10T18:45:00'],
  ['canva', 'hello@engage.canva.com', 'Canva', 'Verify your email', '2024-05-01T12:00:00'],
  ['handshake', 'noreply@mail.joinhandshake.com', 'Handshake', 'New jobs for you', '2024-06-01T12:00:00'],
];
const xml = (addr, name, subject, time, wrap = true) => {
  const inner = `<OPFMessageCopySentTime OPFTypeName="DateTime">${time}</OPFMessageCopySentTime><OPFMessageCopyReceivedTime OPFTypeName="DateTime">${time}</OPFMessageCopyReceivedTime><OPFMessageCopySubject OPFTypeName="String">${subject}</OPFMessageCopySubject><OPFMessageCopyFromAddresses OPFTypeName="EmailAddressList"><emailAddress OPFContactEmailAddressAddress="${addr}" OPFContactEmailAddressName="${name}" OPFContactEmailAddressType="0"/></OPFMessageCopyFromAddresses><OPFMessageCopyToAddresses OPFTypeName="EmailAddressList"><emailAddress OPFContactEmailAddressAddress="alex.student@lsu.edu" OPFContactEmailAddressName="Alex" OPFContactEmailAddressType="0"/></OPFMessageCopyToAddresses><OPFMessageCopyBody OPFTypeName="String">&lt;p&gt;From the team&lt;/p&gt;</OPFMessageCopyBody>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<emails>${wrap ? `<email>${inner}</email>` : inner}</emails>`;
};
const olmFiles = {
  'Categories.xml': strToU8('<?xml version="1.0"?><categories/>'),
};
OLM_CASES.forEach(([, addr, name, subject, time], i) => {
  const folder = i < 3 ? 'Accounts/alex.student@lsu.edu/com.microsoft.__Messages/Inbox' : 'Local/com.microsoft.__Messages/Archive';
  olmFiles[`${folder}/message_${String(i + 1).padStart(5, '0')}.xml`] = strToU8(xml(addr, name, subject, time, i !== 4));
});
writeFileSync('samples/test-archive.olm', zipSync(olmFiles));

writeFileSync(
  'samples/expected.json',
  JSON.stringify(
    {
      mbox: [...new Set([...MBOX_CASES.map((c) => c[0]), ENCODED[0], QENC[0]])],
      mboxUnknown: ['fooapp.io', 'pixelplant.example'],
      olm: OLM_CASES.map((c) => c[0]),
    },
    null,
    1,
  ),
);
console.log('samples written');
