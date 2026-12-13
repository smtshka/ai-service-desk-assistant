import json
import unittest
from unittest.mock import patch, MagicMock
from figma_review import create_review, read_comments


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
        response.read.return_value = b'{"comments":[{"id":"c1","message":"contrast"}]}'
        mock_open.return_value.__enter__.return_value = response
        result = create_review("DemoKey")
        request = mock_open.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        self.assertEqual(request.full_url, "https://api.figma.com/v1/files/DemoKey/comments")
        self.assertEqual(result["source"], "figma")
        self.assertEqual(result["backlog_drafts"][0]["evidence_ids"], ["c1"])
        self.assertNotIn("fixture-token", json.dumps(result))

    @patch.dict("os.environ", {"FIGMA_FILE_KEY": "DemoKey"}, clear=True)
    @patch("figma_review.urlopen")
    def test_requires_explicit_file_and_token(self, mock_open):
        for key in ["OtherKey", "DemoKey", "../bad"]:
            with self.assertRaises(ValueError):
                read_comments(key)
        mock_open.assert_not_called()


if __name__ == "__main__":
    unittest.main()
