// Meta Conversions API. Each server event carries the same event_id as the
// browser Pixel event so Meta deduplicates them.
import crypto from 'node:crypto';

const sha = (v) => (v ? crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex') : undefined);

export function normalizePhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  return d.length === 10 ? '1' + d : d;
}

export function buildUserData({ email, phone, name, zip, ip, ua, fbp, fbc, externalId }) {
  const [first, ...rest] = String(name || '').trim().split(/\s+/);
  const ud = {
    em: email ? [sha(email)] : undefined,
    ph: phone ? [sha(normalizePhone(phone))] : undefined,
    fn: first ? [sha(first)] : undefined,
    ln: rest.length ? [sha(rest.join(' '))] : undefined,
    zp: zip ? [sha(String(zip).slice(0, 5))] : undefined,
    st: [sha('fl')],
    country: [sha('us')],
    external_id: externalId ? [sha(externalId)] : undefined,
    client_ip_address: ip || undefined,
    client_user_agent: ua || undefined,
    fbp: fbp || undefined,
    fbc: fbc || undefined,
  };
  return Object.fromEntries(Object.entries(ud).filter(([, v]) => v !== undefined));
}

export function createMeta(env = process.env, { fetchImpl = fetch, log = console } = {}) {
  const pixelId = env.META_PIXEL_ID;
  const token = env.META_CAPI_TOKEN;
  const version = env.META_API_VERSION || 'v21.0';
  const sent = [];
  return {
    enabled: Boolean(pixelId && token),
    sent, // kept for tests and debugging
    async send({ eventName, eventId, sourceUrl, user, customData }) {
      const event = {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: sourceUrl,
        user_data: buildUserData(user || {}),
        custom_data: customData || {},
      };
      sent.push(event);
      if (!pixelId || !token) return { skipped: true };
      const body = { data: [event] };
      if (env.META_TEST_EVENT_CODE) body.test_event_code = env.META_TEST_EVENT_CODE;
      try {
        const res = await fetchImpl(`https://graph.facebook.com/${version}/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) log.warn?.(`Meta CAPI ${eventName} failed: ${res.status} ${await res.text()}`);
        return { ok: res.ok };
      } catch (err) {
        log.warn?.(`Meta CAPI ${eventName} error: ${err.message}`);
        return { ok: false };
      }
    },
  };
}

// fbc from a stored click id when the _fbc cookie is missing.
export const fbcFromClick = (fbclid, ts) => (fbclid ? `fb.1.${ts || Date.now()}.${fbclid}` : undefined);
