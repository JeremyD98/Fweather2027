# Fweather 2027: design

**The idea:** the screen looks and reads like the weather. A flat poster of the sky, one line in a voice, and what to wear. Detail sits underneath for when it's wanted.

## Three layers
0. **The banner.** FWEATHER 2027, small and wide at the top of the home screen only, straight on the sky in the sky's own ink. No band behind it.
1. **Glance.** The home screen, exactly one screen tall. Place, temperature, verdict, the one thing that matters, scene, outfit, a character.
2. **Day.** One slider for temperature, rain, wind and UV. The sky follows it. Opens for any of the 10 days.
3. **Everything.** Warnings, 10 days, radar, right now, sun and moon, places, alerts.

**Moving:** scroll or tap a button. The page always snaps to one screen, never between two. Only Everything scrolls within itself.

## Rules
- **Skies are flat bands**, never gradients or glass. Nine skies in `app.css`: hot, day, cold, grey, storm, dusk, night, christmas, birthday. All sky text is at least 4.5:1.
- **Panels** are navy, or pale on cold and grey days.
- **Yellow means "look here":** the sun, a timed outfit item, a link, a warning. On pale panels blue does that job.
- **One typeface, Archivo.** The verdict and temperature change shape with how it feels: tall and thin when crisp (62% wide, weight 280), wide and heavy when hot and sticky (125%, 900). Everything else stays plain.
- **The sun never crosses the words.** On Glance it is either high beside the temperature or low over the sea.
- **Characters:** round pictures Jeremy chose, a new character each day. A coloured letter shows if a picture is missing. Tap for Voices. Their lines follow Jeremy's seven bands, with rain lines when it's wet.
- **Outfits** follow Jeremy's bands, labels and notes, five at most. New here: when to put a layer on or take it off.
- **The advent calendar keeps its own look**, untouched, on its own page.
- **No em dashes.** Verdicts are Jeremy's, verbatim, casing included. Plain Australian English everywhere else.
- **Motion is calm and playful.** Slow loops, one thing catching the eye at a time. The sun sends out flat rings, wider the hotter it feels, comes up into place on opening, and wobbles when tapped. Clouds drift with the wind. Rain has three weights. Storms flicker softly every 11 seconds, never a hard flash. Fog, snow, twinkling stars and a lighthouse beam at night.
- The small 10-day icons play once each time the list comes into view, then stop.
- Only transform and opacity move. Each part of the sky is its own layer, so a refresh never restarts it. It all rests when off screen.
- Reduce Motion stops all of it, plus confetti and smooth scrolling.
