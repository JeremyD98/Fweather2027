# The alert server

Free on Cloudflare. It checks every 15 minutes and sends her phone an alert for rain within the hour, a southerly within about two, or a new BOM warning for Sydney. It also puts warnings and fire danger in the app.

**It isn't an emergency service.** Feeds can be late or down. Keep Apple's or the BOM app's alerts on too.

## Set it up in the browser, about 10 minutes

1. Make a free account at dash.cloudflare.com.
2. Go to **Storage & Databases > KV** and create a namespace called `fweather`.
3. Go to **Workers & Pages**, create a Worker from the Hello World option, name it `fweather`, and deploy it.
4. Click **Edit code**, delete what's there, paste in all of `worker.js`, and deploy.
5. In the Worker's **Settings**:
   - **Bindings:** add a KV namespace. Variable name `STORE`, namespace `fweather`.
   - **Variables:** add `ALLOWED_ORIGIN`, set to `https://YOURNAME.github.io`. No slash on the end, no `/fweather`.
   - **Trigger events:** add a cron trigger, `*/15 * * * *`.
6. Open the Worker's address. You should see `"ok":true`, `"store":true` and your github.io address.
7. Put the Worker's address in `server` in the app's `config.js`, and upload that file.
8. On her phone, open Fweather **from the Home Screen**, scroll to Alerts, and tap **Turn on alerts**.

Cloudflare moves its menus around, so names may differ slightly.

## Good to know

- Alerts follow the place on screen when she turned them on. To change it, turn them off, switch place, and turn them on again.
- Between 10pm and 6:30am only severe weather, cyclone and tsunami warnings come through.
- Some BOM titles only say "(NSW)". The alert then says to check whether Sydney is in it.
- Open-Meteo limits each internet address, and Cloudflare's are shared. When it's busy the server uses MET Norway instead, which gives rain amounts but no rain chance or gusts, so those alerts are rougher.
- It stores the phone's push address and the place, nothing else. Ten phones at most.
- If alerts stop, look at the Worker's **Logs**: failed feeds and pushes are written there.
