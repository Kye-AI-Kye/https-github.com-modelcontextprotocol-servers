# Python Project Template with MCP

Python project template with MCP integration.

## Features

- Python 3.10+
- MCP Python SDK
- FastAPI for web services
- Poetry for dependency management
- Pytest for testing
- Black & isort for formatting
- Mypy for type checking
- Pre-commit hooks

## Quick Start

```bash
# Install dependencies
poetry install

# Activate virtual environment
poetry shell

# Run the application
python -m src.main
```

## Project Structure

```
python-project/
├── src/
│   ├── __init__.py
│   ├── main.py          # Entry point
│   ├── mcp/
│   │   └── client.py    # MCP client
│   └── api/
│       └── routes.py    # API routes
├── tests/
│   └── test_main.py
├── pyproject.toml       # Dependencies
└── README.md
```

## MCP Usage

```python
from src.mcp.client import MCPClient

async def main():
    client = MCPClient()
    await client.connect()

    # Use MCP
    files = await client.list_files(".")

    await client.disconnect()
```

## Development

```bash
# Run tests
poetry run pytest

# Format code
poetry run black src/
poetry run isort src/

# Type check
poetry run mypy src/

# Lint
poetry run flake8 src/
```

## API Server

Start FastAPI server:

```bash
poetry run uvicorn src.api.main:app --reload
```

Visit http://localhost:8000/docs for API documentation.

## Docker

```bash
docker build -t python-mcp .
docker run -p 8000:8000 python-mcp
```
