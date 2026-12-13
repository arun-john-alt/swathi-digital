"""How heavy the 3D page is for a phone: what it downloads, and how long until she is in 3D on a slow phone
(Fast 4G, processor slowed 4x). Also how long the page's own script spends per frame. Usage: base_url"""
import sys

from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip("/")
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p = ctx.new_page()
    cdp = ctx.new_cdp_session(p)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6 * 1024 * 1024 / 8 * 0.9, "uploadThroughput": 750 * 1024 / 8})
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    sizes = {}
    cdp.on("Network.responseReceived", lambda e: sizes.setdefault(e["requestId"], [e["response"]["url"], 0, e["response"]["headers"].get("content-encoding", e["response"]["headers"].get("Content-Encoding", "-"))]))
    cdp.on("Network.loadingFinished", lambda e: sizes.get(e["requestId"], ["", 0, ""]).__setitem__(1, e["encodedDataLength"]))
    p.goto(base + "/samples/swathi-3d/", wait_until="commit")
    t = p.evaluate("""() => new Promise((res) => { const out = {}; new PerformanceObserver((l) => { for (const e of l.getEntries()) out.lcp = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
        const iv = setInterval(() => { if (document.querySelector('.s3--on') && !out.on) out.on = Math.round(performance.now()); if (document.querySelector('.s3--3d')) { out.three = Math.round(performance.now()); clearInterval(iv); setTimeout(() => res(out), 1500); } }, 50); setTimeout(() => res(out), 60000); })""")
    print("slow phone: picture of her (LCP)", t.get("lcp"), "ms | page working", t.get("on"), "ms | she is in 3D", t.get("three"), "ms")
    # frames while scrolling, still at 4x slower: time between frames as the page sees it
    fr = p.evaluate("""() => new Promise((res) => { const ts = []; let last = performance.now(); const step = (n) => { ts.push(n - last); last = n; if (ts.length < 180) requestAnimationFrame(step); else res(ts); };
        let y = 0; const iv = setInterval(() => { y += 40; window.scrollTo(0, y); }, 16); setTimeout(() => clearInterval(iv), 4000); requestAnimationFrame(step); })""")
    fr = sorted(fr[5:])
    print("frames while scrolling (software drawing, 4x slower): middle", round(fr[len(fr) // 2], 1), "ms | slowest 5%", round(fr[int(len(fr) * 0.95)], 1), "ms")
    tl = p.evaluate("""() => { const nav = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0];
        return { html: Math.round(nav.responseEnd), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), fcp: fcp && Math.round(fcp.startTime),
          res: performance.getEntriesByType('resource').map((r) => [r.name.split('/').pop().slice(0, 34), Math.round(r.startTime), Math.round(r.responseEnd), r.initiatorType]).sort((a, b) => a[1] - b[1]) }; }""")
    print("html", tl["html"], "| first paint", tl["fcp"], "| DOM ready", tl["dcl"], "| load", tl["load"])
    for r in tl["res"]:
        print(f"  {r[1]:6} -> {r[2]:6}  {r[3]:8} {r[0]}")
    rows = sorted(sizes.values(), key=lambda r: -r[1])
    total = sum(r[1] for r in rows)
    print("downloaded:", round(total / 1024), "KB in", len(rows), "files")
    for url, n, enc in rows[:9]:
        print(f"  {n/1024:7.0f} KB  {enc:5}  {url.split('/')[-1][:50]}")
    b.close()
