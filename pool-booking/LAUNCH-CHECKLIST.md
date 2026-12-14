# Launch checklist

Finish every item before the domain goes live or ads run.

## Must do before launch
- [ ] **Meta Conversions API token.** Events Manager > Data sources > pixel 1024975880050403 > Settings > Conversions API > Generate access token. Paste it into Render: revive-pool-booking > Environment > META_CAPI_TOKEN > Save changes. Never paste it in chat, email or text.
- [ ] **Resend (lead and confirmation emails).** Create an account at resend.com, verify reviveservicesflorida.com, and create an API key. In Render, set RESEND_API_KEY, MAIL_FROM (for example, Revive Services <leads@reviveservicesflorida.com>) and REPLY_TO (reviveservices23@gmail.com). Set them on both the web service and the reminder job. Without Resend, no lead emails are sent.
- [ ] **Cloudflare R2 (customer photos).** Create a bucket and an API token. In Render, set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET. Without R2, uploaded photos are erased on every deploy.
- [ ] **Test on the onrender.com address.** Submit an estimate request and reserve a start date. Confirm the email arrives and the photos show on the admin page.
- [ ] **Domain.** Render > Settings > Custom Domains: add reviveservicesflorida.com and www.reviveservicesflorida.com. At GoDaddy DNS, set the `@` A record and the `www` CNAME to the values Render shows. Remove any parking or forwarding. Leave MX and TXT records alone.
- [ ] **Meta Test events.** Open the live site and submit a test request. Confirm PageView, ViewContent and Lead appear.

## Soon after launch
- [ ] Verify the domain in Meta: Business settings > Brand safety > Domains.
- [ ] Add an owner photo and a short quote to the resurfacing special.
- [ ] Reply to Jayson's Google review.
- [ ] Text the review link to every customer after the job: https://g.page/r/CfX5vq9PESu5EBE/review
- [ ] Set ad campaigns to optimize for Lead (service pages) or Schedule (resurfacing special).
