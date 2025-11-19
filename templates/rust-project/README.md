# Rust Project Template with MCP

High-performance Rust application with MCP integration.

## Features

- Rust 1.70+
- Tokio async runtime
- MCP Rust bindings
- Axum web framework
- SQLx for database
- Serde for serialization
- Cargo workspace
- Comprehensive testing

## Quick Start

```bash
# Build
cargo build

# Run
cargo run

# Test
cargo test
```

## Project Structure

```
rust-project/
├── src/
│   ├── main.rs          # Entry point
│   ├── mcp/
│   │   └── client.rs    # MCP client
│   ├── api/
│   │   └── routes.rs    # API routes
│   └── lib.rs
├── tests/
│   └── integration_test.rs
├── Cargo.toml
└── README.md
```

## MCP Usage

```rust
use crate::mcp::client::MCPClient;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = MCPClient::new()?;
    client.connect().await?;

    // Use MCP
    let files = client.list_files(".").await?;

    client.disconnect().await?;
    Ok(())
}
```

## Development

```bash
# Run with watch
cargo watch -x run

# Format
cargo fmt

# Lint
cargo clippy

# Benchmark
cargo bench
```

## Release Build

```bash
cargo build --release
./target/release/rust-mcp-project
```

## Docker

```bash
docker build -t rust-mcp .
docker run rust-mcp
```

## Performance

This template is optimized for:
- Low latency (< 1ms)
- High throughput (> 100k req/s)
- Minimal memory footprint
- Zero-copy operations
