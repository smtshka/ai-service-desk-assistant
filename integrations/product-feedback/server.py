"""Local MCP server for product-feedback exploration (no external services)."""
from mcp.server.fastmcp import FastMCP
from feedback_tools import summarize_feedback, get_feedback

mcp = FastMCP("Product Feedback Demo")


@mcp.tool()
def list_feedback_themes() -> dict:
    """Count pre-labeled themes and return IDs of supporting synthetic feedback."""
    return summarize_feedback()


@mcp.tool()
def read_theme_feedback(theme: str, limit: int = 5) -> dict:
    """Read synthetic feedback for a theme; use evidence IDs in proposed improvements."""
    return get_feedback(theme, limit)


if __name__ == "__main__":
    mcp.run(transport="stdio")
