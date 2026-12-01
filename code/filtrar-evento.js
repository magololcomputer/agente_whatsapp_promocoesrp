const b = $json.body || $json || {};
const m = b.message || {};

if (b.EventType !== 'messages') return [];
if (m.fromMe === true || m.wasSentByApi === true) return [];
if (m.isGroup === true) return [];
if (!String(m.text || m.content || '').trim()) return [];

return [{ json: $json }];
