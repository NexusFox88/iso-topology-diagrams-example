"""Exercise the released extension in a disposable parcel example."""
from pathlib import Path
import subprocess
import time
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright


url = "http://localhost:18349"
endpoint = "/parcels/QK-104"
assert Path("check-digit.patch").is_file()


def parcel(expected):
    for _ in range(15):
        with urlopen(url + endpoint, timeout=25) as response:
            text = response.read().decode()
        if text.endswith(expected):
            print(text)
            return
        time.sleep(0.6)
    raise AssertionError(text)


def model():
    return root.evaluate(
        """e => ({pos: e.current.pos, selection: e.current.selection,
                  objects: e.current.objects, view: e.current.projection})"""
    )


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(locale="en-US", viewport={"width": 1360, "height": 900})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    parcel("DESK-QK104")
    page.goto(url + "/q/dev-ui/")
    page.get_by_text("Component map", exact=True).first.click()
    root = page.locator("qwc-isotopo-map")
    summary = root.locator("output")
    original = "7 components · 6 relationships"
    expect(summary).to_contain_text(original, timeout=20000)
    root.locator("#start").select_option(label="H2")
    expect(root.locator("#list button")).to_have_count(3)
    for bean in ("ParcelStore", "Dispatch", "ParcelApi"):
        expect(root.locator("#list")).to_contain_text(bean)
    root.locator("#iso").click()
    expect(root.locator("#iso")).to_have_attribute("aria-pressed", "true")
    # Let the Dev UI finish its initial resource requests before changing Java sources.
    page.wait_for_load_state("networkidle", timeout=15000)
    before = model()
    subprocess.run(["git", "apply", "check-digit.patch"], check=True)
    try:
        parcel("DESK-QK104-5")
        expect(summary).to_contain_text("8 components · 7 relationships", timeout=25000)
        after = model()
        assert after["view"] == "iso"
        assert before["selection"] and after["selection"] == before["selection"]
        assert set(before["objects"]) < set(after["objects"])
        assert all(after["pos"][k] == v for k, v in before["pos"].items())
        expect(root.locator("#start option:checked")).to_have_text("H2")
        expect(root.locator("#start")).to_contain_text("CheckDigit")
        page.wait_for_load_state("networkidle", timeout=15000)
        page.screenshot(path="after.png")
    finally:
        subprocess.run(["git", "apply", "-R", "check-digit.patch"], check=True)
        parcel("DESK-QK104")
    expect(summary).to_contain_text(original, timeout=25000)
    assert model()["selection"] == before["selection"]
    assert set(model()["objects"]) == set(before["objects"])
    assert not errors, errors
    browser.close()
