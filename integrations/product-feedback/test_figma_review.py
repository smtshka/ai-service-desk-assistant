import json
import unittest
from unittest.mock import patch, MagicMock
from urllib.error import HTTPError
from urllib.request import Request
from figma_review import NoRedirect, create_review, read_comments


class FigmaReviewTests(unittest.TestCase):
    def test_fixture_groups_and_preserves_evidence(self):
        result = create_review()
        self.assertEqual(result["source"], "synthetic")
        self.assertEqual(result["total"], 6)
        drafts = result["backlog_drafts"]
        self.assertEqual(drafts[0]["evidence_ids"], ["demo-01", "demo-02"])
        self.assertTrue(all(d["status"] == "needs_human_review" for d in drafts))
        self.assertNotIn("demo-07", json.dumps(result))

    @patch.dict("os.environ", {"FIGMA_FILE_KEY": "DemoKey", "FIGMA_TOKEN": "fixture-token"})
    @patch("figma_review.urlopen")
    def test_read_only_api_adapter(self, mock_open):
        response = MagicMock()
        response.headers.get_content_type.return_value = "application/json"
        response.read.return_value = b'{"comments":[{"id":"c1","message":"contrast"}]}'
        mock_open.return_value.__enter__.return_value = response
        result = create_review("DemoKey")
        request = mock_open.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        self.assertEqual(request.full_url, "https://api.figma.com/v1/files/DemoKey/comments")
        self.assertEqual(result["source"], "figma")
        self.assertEqual(result["backlog_drafts"][0]["evidence_ids"], ["c1"])
        self.assertNotIn("fixture-token", json.dumps(result))


    @patch.dict("os.environ", {"FIGMA_FILE_KEY": "DemoKey", "FIGMA_TOKEN": "fixture-token"})
    @patch("figma_review.urlopen")
    def test_rejects_malformed_api_responses(self, mock_open):
        response = MagicMock()
        response.headers.get_content_type.return_value = "application/json"
        mock_open.return_value.__enter__.return_value = response
        for body in (b'{}', b'{"comments": null}', b'{"comments": ["invalid"]}',
                     b'[]', b'not-json', b'\xff'):
            with self.subTest(body=body):
                response.read.return_value = body
                with self.assertRaisesRegex(RuntimeError, "^Некорректный ответ Figma API$"):
                    create_review("DemoKey")
        response.headers.get_content_type.return_value = "text/html"
        with self.assertRaisesRegex(RuntimeError, "^Некорректный ответ Figma API$"):
            create_review("DemoKey")

    def test_redirect_is_rejected(self):
        request = Request("https://api.figma.com/v1/files/DemoKey/comments")
        for code in (301, 302, 303, 307, 308):
            with self.subTest(code=code):
                with self.assertRaises(HTTPError) as error:
                    NoRedirect().redirect_request(request, None, code, "Redirect", {},
                                                  "https://example.invalid/")
                self.assertEqual(error.exception.code, code)

    @patch.dict("os.environ", {"FIGMA_FILE_KEY": "DemoKey"}, clear=True)
    @patch("figma_review.urlopen")
    def test_requires_explicit_file_and_token(self, mock_open):
        for key in ["OtherKey", "DemoKey", "../bad"]:
            with self.assertRaises(ValueError):
                read_comments(key)
        mock_open.assert_not_called()


if __name__ == "__main__":
    unittest.main()
