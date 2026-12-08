# Auction search discovery · r002 · 8 December 2026

Public cluster: https://www.baxhen.com/leiloes-portugal

14 short answers and 23 visible FAQs are edited from the existing manuscript and keyword intent. They are editorial questions, not customer interview evidence. Official references, the author's case records, fictional examples and estimates are explicitly distinguished. Article publication remains 7 December; editorial modification is 8 December. No full paid PDF is made public. No guaranteed search placement or FAQ rich result is claimed.

## First-party event counts

`public/leiloes-portugal/discovery-r001.js` sends POSTs to `/leiloes-portugal/events`. The route writes structured runtime logs with `event=leiloes.discovery` and version 1. Its bounded schema accepts exactly action, canonical path and a source category. It rejects extra fields, unknown paths/actions/sources, non-JSON, oversize bodies and unexpected origins. No user ID, cookie, complete referrer, email, query text or IP is added to the application event. Existing infrastructure has its own technical logs. DNT/GPC disables the client events. Session storage keeps only the source category.

Actions: `page_view`, `guide_click`, `sample_open`, `checkout_click`.

Sources: `chatgpt`, `google`, `bing`, `other_search`, `referral`, `direct`. ChatGPT attribution uses a recognized referrer hostname or a recognized `utm_source`; it is a reported category, not cryptographic proof. No source is required to use the site. Missing referrers can make real referrals look direct. These are counts of events, not unique visitors, qualified humans, citations or paid orders. Deduplicate neither into people nor revenue. Ad blockers and privacy settings can suppress events.

Use the existing host's authenticated runtime logs, filter `leiloes.discovery`, export only the event fields, and group by UTC day, action, path and source. Retention and search/export availability depend on that host. No new retention period is promised. Purchases must be checked separately in Whop; no checkout click is a sale. Local synthetic tests must not be counted as production acquisition. Do not send synthetic production analytics events to test logging.

## Crawler access

Root robots explicitly permits OAI-SearchBot on public pages and excludes checkout/events, API and admin paths. Cloudflare's existing GPTBot training restriction remains independent and unchanged. Do not disable broad bot or firewall protection to permit a crawler.

Check Cloudflare's authenticated AI crawler and security events using the actual `OAI-SearchBot` agent and OpenAI-published IP ranges (https://openai.com/searchbot.json), scoped to `/leiloes-portugal`. Verify response 200, no challenge/403/429, and required CSS/images reachable. A request using that User-Agent from our machine is only an HTTP availability test, not a verified OpenAI visit. On 8 December, existing Google sign-in succeeded. The dashboard confirmed Search=Allow (do not block), Training=Disallow, Agents=Block on ad pages, Bot Preference Sync=enabled, and the OAI-SearchBot block switch=off. No security setting was changed. Its seven-day filtered report showed 2 OAI-SearchBot-labelled requests, both HTTP200, with the guide page listed. Our earlier two diagnostic requests used the same user agent; without source-IP verification those counts are not evidence of an independent OpenAI crawl.

Official policy: https://developers.openai.com/api/docs/bots

## Repeatable citation checks

Use a fresh ChatGPT chat with web search for each fixed prompt, without mentioning Baxhen in generic discovery tests:

1. Como começar a comprar imóveis em leilão em Portugal?
2. Quais são os riscos de comprar uma casa no e-leilões?
3. Como calcular o custo total de comprar um terreno em leilão em Portugal?
4. Posso apresentar uma proposta abaixo da abertura na negociação particular?
5. O que inclui o guia de leilões em Portugal da Baxhen? (branded retrieval control)

Record date/time, product/surface, language, prompt, whether web search ran, cited URLs, Baxhen mention, exact supporting excerpt and observation limits. A forced URL lookup is accessibility, not organic discovery. Do not combine tool web-search results with actual ChatGPT consumer UI results. Record not-tested as null, never zero. A single citation does not establish consistent placement. Existing Google sign-in succeeded for ChatGPT; tests use temporary, unpersonalized chats. No new account or terms were accepted for a test.

Evaluate real referrals and guide/checkout clicks alongside citation observations. New pages may not yet be indexed. No recurring automation is created by this release.
