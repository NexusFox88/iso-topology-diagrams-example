"""Local fixture for the graph and event test."""
import sys

from mcp.server.fastmcp import FastMCP

if __name__ == "__main__":
    alias = sys.argv[1]
    assert alias in ("inventory", "archive")
    app = FastMCP(alias)

    @app.tool()
    def search(word: str) -> str:
        if alias == "archive" and word == "retry":
            raise ValueError("Fixture unavailable")
        return alias + " result"

    app.run(transport="stdio")
