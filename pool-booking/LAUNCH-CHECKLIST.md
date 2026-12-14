# Launch checklist

Finish every item before the domain goes live or ads run.

## Must do before launch
- [ ] **Meta Conversions API token.** Events Manager > Data sources > pixel 1024975880050403 > Settings > Conversions API > Generate access token. Paste it into Render: revive-pool-booking > Environment > META_CAPI_TOKEN > Save changes. Never paste it in chat, email or text.
- [ ] **Gmail app password (lead and confirmation emails).** Sign in to reviveservices23@gmail.com > Google Account > Security > turn on 2-Step Verification > search "App passwords" > create one named Website. Paste the 16 characters into Render as GMAIL_APP_PASSWORD on the web service and on the reminder job. Without it, no emails are sent.
- [ ] **Photo disk.** Comes from the blueprint. After the update deploys, confirm Render > revive-pool-booking > Disks shows a 1 GB disk at /var/data.
- [ ] **Test on the onrender.com address.** Submit an estimate request and reserve a start date. Confirm the email arrives and the photos show on the admin page.
- [ ] **Domain.** Render > Settings > Custom Domains: add reviveservicesflorida.com and www.reviveservicesflorida.com. At GoDaddy DNS, set the `@` A record and the `www` CNAME to the values Render shows. Remove any parking or forwarding. Leave MX and TXT records alone.
- [ ] **Meta Test events.** Open the live site and submit a test request. Confirm PageView, ViewContent and Lead appear.

## Soon after launch
- [ ] Verify the domain in Meta: Business settings > Brand safety > Domains.
- [ ] Add an owner photo and a short quote to the resurfacing special.
- [ ] Reply to Jayson's Google review.
- [ ] Text the review link to every customer after the job: https://g.page/r/CfX5vq9PESu5EBE/review
- [ ] Set ad campaigns to optimize for Lead (service pages) or Schedule (resurfacing special).
