"""Local MCP server with synthetic feedback and optional read-only Figma API access."""
from mcp.server.fastmcp import FastMCP
from feedback_tools import summarize_feedback, get_feedback
from figma_review import create_review

mcp = FastMCP("Product Feedback Demo")


@mcp.tool()
def list_feedback_themes() -> dict:
    """Count pre-labeled themes and return IDs of supporting synthetic feedback."""
    return summarize_feedback()


@mcp.tool()
def read_theme_feedback(theme: str, limit: int = 5) -> dict:
    """Read synthetic feedback for a theme; use evidence IDs in proposed improvements."""
    return get_feedback(theme, limit)


@mcp.tool()
def review_design_comments(file_key: str | None = None) -> dict:
    """Group unresolved design comments and draft review tasks with source IDs.
    Omit file_key for synthetic demo; real files require local configuration.
    Results require human review. No writes to Figma.
    """
    return create_review(file_key)


if __name__ == "__main__":
    mcp.run(transport="stdio")
