import test from 'node:test';
import assert from 'node:assert/strict';
import { createMailer } from '../src/mail.js';

test('sends through Gmail when the app password is set', async () => {
  const sent = [];
  const transport = { sendMail: async (m) => { sent.push(m); } };
  const mailer = createMailer({ GMAIL_ADDRESS: 'shop@gmail.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' }, { transport, log: {} });
  const res = await mailer.send({ to: 'a@x.com, b@x.com', subject: 'Hi', text: 't', html: 'h', attachments: [{ filename: 'a.ics', content: Buffer.from('ICS').toString('base64') }] });
  assert.equal(res.ok, true);
  assert.equal(sent.length, 1);
  assert.match(sent[0].from, /<shop@gmail\.com>$/);
  assert.deepEqual(sent[0].to, ['a@x.com', 'b@x.com']);
  assert.equal(sent[0].attachments[0].content.toString(), 'ICS');
});

test('a Gmail failure is logged, not thrown', async () => {
  const errors = [];
  const transport = { sendMail: async () => { throw new Error('auth'); } };
  const mailer = createMailer({ GMAIL_ADDRESS: 's@gmail.com', GMAIL_APP_PASSWORD: 'x' }, { transport, log: { error: (m) => errors.push(m) } });
  assert.deepEqual(await mailer.send({ to: 'a@x.com', subject: 's', text: 't' }), { ok: false });
  assert.match(errors[0], /Gmail send failed: auth/);
});

test('without credentials, email is only logged', async () => {
  const lines = [];
  const mailer = createMailer({}, { log: { info: (m) => lines.push(m) } });
  assert.deepEqual(await mailer.send({ to: 'a@x.com', subject: 's', text: 't' }), { skipped: true });
  assert.equal(lines.length, 2);
  assert.match(lines[0], /NOT CONFIGURED/);
});

test('supplier codes show to the owner only', async () => {
  const { selectionText } = await import('../src/mail.js');
  const lead = { finish: 'fg-sky-blue', option: 'resurface_tile', tile: 'tsg-gg-82348-b18', tile2: 'ts-atlantico' };
  assert.equal(selectionText(lead), 'Sky Blue with Aqua Blend 1x2 tile (upgrade) (second choice tile: Atlantico)');
  assert.match(selectionText(lead, true), /Aqua Blend 1x2 tile \[GG-82348-B18\] \(upgrade\)/);
});
