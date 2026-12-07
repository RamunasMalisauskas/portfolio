<?php

declare(strict_types=1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Session-Id");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$factsPath = dirname(__DIR__) . "/agent/facts.json";
$facts = is_file($factsPath)
    ? json_decode((string) file_get_contents($factsPath), true)
    : null;

$tools = [
    [
        "name" => "get_contact",
        "description" => "Return the public email address and profile links.",
        "inputSchema" => ["type" => "object", "properties" => new stdClass()],
    ],
    [
        "name" => "list_work",
        "description" => "List selected portfolio projects.",
        "inputSchema" => ["type" => "object", "properties" => new stdClass()],
    ],
    [
        "name" => "get_page",
        "description" => "Summarise one public page on this site.",
        "inputSchema" => [
            "type" => "object",
            "properties" => [
                "page" => [
                    "type" => "string",
                    "enum" => ["home", "about", "contact", "terms"],
                    "description" => "Which page to summarise.",
                ],
            ],
            "required" => ["page"],
            "additionalProperties" => false,
        ],
    ],
];

function respond(int $status, array $body): void
{
    http_response_code($status);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function toolResult(array $facts, string $name, array $arguments): array
{
    if ($name === "get_contact") {
        $text = json_encode([
            "name" => $facts["name"] ?? "Ramūnas Mališauskas",
            "email" => $facts["email"] ?? "",
            "mailto" => $facts["mailto"] ?? "",
            "sameAs" => $facts["sameAs"] ?? [],
            "location" => $facts["location"] ?? "Lithuania",
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    } elseif ($name === "list_work") {
        $text = json_encode($facts["projects"] ?? [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    } elseif ($name === "get_page") {
        $page = $arguments["page"] ?? "";
        $pages = $facts["pages"] ?? [];
        if (!is_string($page) || !isset($pages[$page])) {
            throw new InvalidArgumentException("page must be home, about, contact, or terms.");
        }
        $text = json_encode($pages[$page], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    } else {
        throw new InvalidArgumentException("Unknown tool.");
    }

    return ["content" => [["type" => "text", "text" => $text]]];
}

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    respond(200, [
        "name" => "malimunas",
        "version" => "1.0.0",
        "endpoint" => "https://malimunas.com/mcp/",
        "capabilities" => ["tools" => ["listChanged" => false]],
        "tools" => $tools,
    ]);
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, ["error" => "Use POST for JSON-RPC."]);
}

$raw = file_get_contents("php://input", false, null, 0, 1_000_000);
$payload = json_decode($raw === false ? "" : $raw, true);
if (!is_array($payload)) {
    respond(400, ["jsonrpc" => "2.0", "id" => null, "error" => ["code" => -32700, "message" => "Parse error"]]);
}

$id = $payload["id"] ?? null;
$method = $payload["method"] ?? "";
$params = is_array($payload["params"] ?? null) ? $payload["params"] : [];

if ($id === null) {
    http_response_code(202);
    exit;
}

if (!is_array($facts)) {
    respond(500, ["jsonrpc" => "2.0", "id" => $id, "error" => ["code" => -32603, "message" => "Portfolio facts are unavailable."]]);
}

if ($method === "initialize") {
    respond(200, [
        "jsonrpc" => "2.0",
        "id" => $id,
        "result" => [
            "protocolVersion" => "2025-06-18",
            "capabilities" => ["tools" => ["listChanged" => false]],
            "serverInfo" => ["name" => "malimunas", "version" => "1.0.0"],
        ],
    ]);
}

if ($method === "tools/list") {
    respond(200, ["jsonrpc" => "2.0", "id" => $id, "result" => ["tools" => $tools]]);
}

if ($method === "tools/call") {
    try {
        $name = is_string($params["name"] ?? null) ? $params["name"] : "";
        $arguments = is_array($params["arguments"] ?? null) ? $params["arguments"] : [];
        respond(200, [
            "jsonrpc" => "2.0",
            "id" => $id,
            "result" => toolResult($facts, $name, $arguments),
        ]);
    } catch (InvalidArgumentException $error) {
        respond(200, [
            "jsonrpc" => "2.0",
            "id" => $id,
            "error" => ["code" => -32602, "message" => $error->getMessage()],
        ]);
    }
}

respond(200, [
    "jsonrpc" => "2.0",
    "id" => $id,
    "error" => ["code" => -32601, "message" => "Method not found"],
]);
