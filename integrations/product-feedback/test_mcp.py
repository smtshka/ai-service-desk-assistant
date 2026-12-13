import sys
import unittest
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


class MCPIntegrationTest(unittest.IsolatedAsyncioTestCase):
    async def test_list_and_call(self):
        server = StdioServerParameters(
            command=sys.executable,
            args=[str(Path(__file__).with_name("server.py").resolve())],
        )
        async with stdio_client(server) as (read, write):
            async with ClientSession(read, write) as session:
                await session.initialize()
                tools = await session.list_tools()
                self.assertEqual({tool.name for tool in tools.tools},
                                 {"list_feedback_themes", "read_theme_feedback", "review_design_comments"})
                summary = await session.call_tool("list_feedback_themes", {})
                self.assertFalse(summary.isError)
                details = await session.call_tool("read_theme_feedback", {"theme": "forms", "limit": 1})
                self.assertFalse(details.isError)
                self.assertIn("UX-04", str(details.content))
                review = await session.call_tool("review_design_comments", {})
                self.assertFalse(review.isError)
                self.assertIn("demo-01", str(review.content))
                self.assertIn("needs_human_review", str(review.content))


if __name__ == "__main__":
    unittest.main()
