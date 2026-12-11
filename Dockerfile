FROM node:22-alpine

WORKDIR /app

COPY package.json server.json glama.json smithery.yaml README.md LICENSE ./
COPY src ./src

# Verify zero-dependency MCP server health at build time
RUN node src/index.js --self-test

ENTRYPOINT ["node", "src/index.js"]
