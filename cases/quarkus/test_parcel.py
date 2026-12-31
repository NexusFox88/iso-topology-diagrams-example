import io
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from parcel import wait_for_parcel


URL = "http://localhost:18349/parcels/QK-104"


def unavailable():
    return HTTPError(URL, 503, "Service Unavailable", {}, io.BytesIO())


@patch("parcel.time.sleep")
@patch("parcel.urlopen")
class ParcelTest(unittest.TestCase):
    def test_rollback_requires_the_original_code_after_a_503(self, request, sleep):
        error = unavailable()
        request.side_effect = [error, io.BytesIO(b"DESK-QK104-5"), io.BytesIO(b"DESK-QK104")]
        wait_for_parcel(URL, "DESK-QK104", during_reload=True)
        self.assertTrue(error.closed)
        self.assertEqual(request.call_count, 3)

    def test_persistent_503_fails(self, request, sleep):
        request.side_effect = [unavailable() for _ in range(15)]
        with self.assertRaisesRegex(AssertionError, "HTTP 503"):
            wait_for_parcel(URL, "DESK-QK104", during_reload=True)
        self.assertEqual(request.call_count, 15)

    def test_initial_503_is_not_retried(self, request, sleep):
        request.side_effect = unavailable()
        with self.assertRaises(HTTPError):
            wait_for_parcel(URL, "DESK-QK104")
        sleep.assert_not_called()

    def test_application_errors_are_not_retried(self, request, sleep):
        request.side_effect = HTTPError(URL, 500, "Server Error", {}, io.BytesIO())
        with self.assertRaises(HTTPError):
            wait_for_parcel(URL, "DESK-QK104-5", during_reload=True)
        sleep.assert_not_called()

    def test_stale_response_cannot_reset_the_deadline(self, request, sleep):
        request.return_value = io.BytesIO(b"DESK-QK104")
        with patch("parcel.time.monotonic", side_effect=[0, 1, 26]):
            with self.assertRaisesRegex(AssertionError, "DESK-QK104-5"):
                wait_for_parcel(URL, "DESK-QK104-5", during_reload=True)
        request.assert_called_once_with(URL, timeout=24)
