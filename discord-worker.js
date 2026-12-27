// VoxalMC Discord alerts. Paste into a Cloudflare Worker and add a Secret named DISCORD_WEBHOOK.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST' };
const clean = (v, n = 200) => String(v ?? '').replace(/[`\r]/g, '').slice(0, n);

export default {
  async fetch(request, env) {
    const reply = (status, text) => new Response(text, { status, headers: CORS });
    if (request.method !== 'POST') return reply(200, 'VoxalMC alerts are running.');
    if (!env.DISCORD_WEBHOOK) return reply(500, 'Add the DISCORD_WEBHOOK secret.');
    let d;
    try { d = JSON.parse((await request.text()).slice(0, 4000)); } catch { return reply(400, 'Bad request'); }
    let title, lines;
    if (d.type === 'payment') {
      title = 'Payment claimed: CHECK YOUR APP before giving items';
      lines = [`Order: ${clean(d.order, 30)}`, `Player: ${clean(d.player, 20)} (${clean(d.edition, 10)})`, `Items: ${clean(d.items, 600)}`,
        `Amount: ${clean(d.amount, 20)}`, `Transaction ID: ${clean(d.reference, 20)}`, `Email: ${clean(d.email, 100)}`];
    } else if (d.type === 'support') {
      title = 'New support message';
      lines = [`From: ${clean(d.name, 60)} (${clean(d.email, 100)})`, `Subject: ${clean(d.subject, 100)}`, clean(d.body, 1500)];
    } else return reply(400, 'Unknown type');
    const sent = await fetch(env.DISCORD_WEBHOOK, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [{ title, description: lines.join('\n'), color: 0x22d3ee }], allowed_mentions: { parse: [] } }),
    });
    return sent.ok ? reply(200, 'sent') : reply(502, 'Discord refused the message');
  },
};
