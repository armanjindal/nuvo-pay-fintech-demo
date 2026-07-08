---
name: data-visualization
description: "NuvoPay's standards for presenting analysis findings — dashboards, charts, and graphs. Triggers on: charts, graphs, dashboards, 'visualize', 'plot', 'build the dashboard', data presentation, incident analysis."
version: 2.0.0
---

# How we present analysis findings

A dashboard is for the people making the decision — Finance, Risk, Support leads —
not for the analyst who built it. Optimize for a sixty-second read by a busy,
non-technical audience.

## 1. One file, works anywhere

The deliverable is a **single HTML file** that opens in any browser, straight from
disk, with **no internet connection and nothing downloaded** — no external chart
libraries, scripts, or fonts. Build the charts from **plain HTML and CSS**: a bar is
a `div` whose width (or height) is proportional to its value. No SVG, no canvas, no
graphics code. If a chart seems to need more than that, the chart is too
complicated — simplify it.

## 2. The answer goes on top

Start with **3–4 big numbers** that answer the questions asked — dollars at risk,
customers affected, is it still happening. Someone who reads only the first screen
should already know the answer.

## 3. Every chart makes one point

- One chart per question, **3–4 charts total**.
- Write the takeaway as the chart's caption: *"Duplicates spiked Sunday evening and
  haven't stopped"* — not *"Duplicates over time."*
- Comparing things? Horizontal bars. Showing change over time? Vertical columns,
  one per time bucket. Those two cover everything; anything fancier needs a reason.

## 4. Keep the charts honest and readable

- Bar charts start at zero. No 3D. No two different scales on one chart.
- Put the numbers right on the chart — don't make readers decode colors or squint
  at axes. Never use color as the only way to tell things apart.
- Money is stored in cents; always display it as dollars, formatted for humans
  ($4,413 — not 441337).

## 5. Static and simple

No animation, no interactivity, no tooltips. This file is opened once, read in a
minute, and forwarded to someone's boss. Big text, clear labels, generous spacing.
