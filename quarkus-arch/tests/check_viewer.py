"""Optional UI acceptance test using local Playwright browser binaries."""

from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    for engine in [pw.chromium, pw.webkit, pw.firefox]:
        browser = engine.launch()
        for w, h in [(1360, 820), (390, 844)]:
            page = browser.new_page(viewport={"width": w, "height": h})
            page.set_default_timeout(4000)
            err = []
            page.on("pageerror", lambda e: err.append(str(e)))
            page.on(
                "console",
                lambda e: err.append(e.text[:140]) if e.type == "error" else None,
            )
            page.route("http**", lambda route: route.abort())
            for sample, count in [("demo", 7), ("changed", 8)]:
                path = ROOT / sample
                page.goto((path / "index.html").as_uri())
                page.evaluate("document.fonts.ready")
                assert not err, err
                assert page.locator("#iso [data-part-id]").count() == count
                assert page.locator("#top [data-connector]").count() == count - 1
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                page.locator("#inspect button").click()
                assert page.locator("#inspect h2").text_content() == "H2"
                assert page.locator(".route button").all_text_contents() == [
                    "ParcelApi",
                    "Dispatch",
                    "ParcelStore",
                    "H2",
                ]
                page.locator("#inspect .item").first.click()
                message = page.locator("#info").text_content()
                assert message == "ParcelStore queries H2 · DataSource", message
                for v in ["top", "iso"]:
                    page.locator("[data-view=" + v + "]").click()
                    assert (
                        page.locator("#" + v).is_visible()
                        and page.locator("#info").text_content() == message
                    )
                    assert page.locator("#" + v + " path.hot").count() == 1
                    with page.expect_download() as dl:
                        page.locator("#svg").click()
                    assert (
                        dl.value.path().read_bytes()
                        == (path / (v + ".svg")).read_bytes()
                    )
                with page.expect_download() as dl:
                    page.locator("#edit").click()
                assert (
                    dl.value.path().read_bytes()
                    == (path / "architecture.isotopo.json").read_bytes()
                )
                page.locator("#search").fill("no-match")
                assert page.locator("#empty").is_visible()
                page.locator("#search").fill("Tracking")
                page.locator("#search").press("Enter")
                assert page.locator("#inspect h2").text_content() == "Tracking"
                assert page.locator("#inspect .item").count() == count - 6
                if w == 390:
                    page.locator("#zoom").click()
                    assert page.evaluate(
                        'document.querySelector("#stage").scrollWidth>document.querySelector("#stage").clientWidth'
                    )
                page.keyboard.press("Escape")
                assert (
                    page.locator("#list .item:visible").count() == count and not err
                ), err
                print(engine.name, w, sample, "pass", flush=True)
            page.close()
        browser.close()
