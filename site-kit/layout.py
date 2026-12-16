"""Check the published pages with Chrome. No screenshots or persistent profiles."""
import asyncio
import json
from pathlib import Path

from playwright.async_api import async_playwright

WIDTHS = [360, 390, 768, 1024, 1440]
PAGES = json.loads(Path(__file__).with_suffix(".json").read_text(encoding="utf8"))
MEASURE = """async () => {
    await document.fonts.ready;
    const errors = [];
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const visible = selector => Array.from(document.querySelectorAll(selector))
        .filter(e => e.offsetWidth && e.innerText.trim());
    if (!Array.from(document.fonts).some(f => f.family.includes("Inter") && f.status === "loaded"))
        errors.push("Inter not loaded");
    if (root.scrollWidth > innerWidth + 1) errors.push("page width " + root.scrollWidth);
    if (style.getPropertyValue("--kd-title").trim() !== (innerWidth <= 720 ? "28px" : "40px"))
        errors.push("type scale missing");
    const nav = "header nav a,.site-nav > ul > li > a,.yan nav:first-child a,.tabs button,.seg button,.nav a";
    for (const e of visible(nav + ",h1,[role=tab]")) {
        if (e.clientWidth > 10 && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4))
            errors.push("clipped: " + e.innerText.trim().slice(0,32));
    }
    return {errors, sizes:[visible("h1")[0], visible(nav)[0]].map(e => {
        if (!e) return null;
        const font = getComputedStyle(e);
        if (!font.fontFamily.includes("Inter")) errors.push("unexpected font " + font.fontFamily);
        return parseFloat(font.fontSize);
    })};
}"""


async def inspect(browser, url, expected):
    page = await browser.new_page(service_workers="block", reduced_motion="reduce")
    try:
        response = await page.goto(url, wait_until="domcontentloaded", timeout=30000)
        if not response or not response.ok or page.url.split("/")[2] != url.split("/")[2]:
            raise RuntimeError("unexpected response or host")
        await page.wait_for_timeout(1200)
        issues = []
        for width in WIDTHS:
            await page.set_viewport_size({"width": width, "height": 890})
            await page.wait_for_timeout(250)
            result = await page.evaluate(MEASURE)
            errors = result["errors"]
            if width in (390, 1440):
                target = expected[:2] if width == 1440 else expected[2:]
                for name, actual, value in zip(("title", "navigation"), result["sizes"], target):
                    if value is not None and actual != value:
                        errors.append(f"{name}: {actual}, expected {value}")
            if errors:
                issues.append(f"{width}px: {', '.join(errors)}")
        return issues
    finally:
        await page.close()


async def main():
    if not PAGES:
        raise ValueError("No pages to test")
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome")
        slots = asyncio.Semaphore(3)

        async def check(url, expected):
            async with slots:
                for attempt in range(2):
                    try:
                        issues = await inspect(browser, url, expected)
                        break
                    except Exception as error:
                        if attempt:
                            issues = [str(error).splitlines()[0]]
                        else:
                            await asyncio.sleep(3)
                if issues:
                    print(url, "; ".join(issues), flush=True)
                return bool(issues)

        failed = sum(await asyncio.gather(*(check(*item) for item in PAGES.items())))
        await browser.close()
        print(f"{len(PAGES)} pages, {len(WIDTHS)} widths, {failed} failing pages")
        if failed:
            raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
