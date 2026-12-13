import unittest
from feedback_tools import get_feedback, summarize_feedback


class FeedbackTests(unittest.TestCase):
    def test_counts_and_evidence(self):
        result = summarize_feedback()
        self.assertEqual(result["total"], 8)
        self.assertEqual(sum(row["count"] for row in result["themes"]), 8)
        self.assertEqual(result["themes"][0]["theme"], "navigation")
        self.assertEqual(result["themes"][0]["evidence_ids"], ["UX-01", "UX-02", "UX-06"])

    def test_read_and_limit(self):
        result = get_feedback("forms", 1)
        self.assertEqual(result["total"], 2)
        self.assertEqual(len(result["items"]), 1)
        self.assertEqual(get_feedback("unknown")["items"], [])
        with self.assertRaises(ValueError):
            get_feedback("forms", 0)


if __name__ == "__main__":
    unittest.main()
