"""Check the parcel response while Quarkus applies a Java edit."""

import time
from urllib.error import HTTPError
from urllib.request import urlopen


def wait_for_parcel(endpoint, expected, *, during_reload=False):
    deadline = time.monotonic() + 25
    last = "no response"
    for attempt in range(15):
        if attempt:
            time.sleep(0.6)
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        try:
            with urlopen(endpoint, timeout=remaining) as response:
                last = response.read().decode()
        except HTTPError as error:
            error.close()
            # The first GET can reach the worker pool while it is restarting.
            if not during_reload or error.code != 503:
                raise
            last = "HTTP 503 during reload"
            print(f"{last} (attempt {attempt + 1})")
            continue
        if last.endswith(expected):
            print(last)
            return
    raise AssertionError(f"Expected parcel ending in {expected!r}, last observation: {last}")
