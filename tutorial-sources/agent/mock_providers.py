"""Test real SDK request serialisation and response parsing with no network."""
import json
import os
from pathlib import Path
import sys
from unittest.mock import patch

import anthropic
import openai

try:
    import httpx2 as http
except ImportError:
    import httpx as http


def offline(request):
    data = json.loads(request.content)
    assert data["model"] == "catalogue-test"
    if request.url.path == "/v1/responses":
        assert data["input"] == first_call.QUESTION
        assert data["instructions"] == rules
        assert data["max_output_tokens"] == 256 and data["store"] is False
        return http.Response(200, json={
            "object": "response", "id": "resp_demo", "status": "completed",
            "model": "catalogue-test", "created_at": 0,
            "output": [{"type": "message", "id": "msg_demo", "role": "assistant",
                        "status": "completed", "content": [
                            {"type": "output_text", "text": "LOOKUP", "annotations": []}]}],
        })
    assert request.url.path == "/v1/messages"
    assert data["messages"] == [{"role": "user", "content": first_call.QUESTION}]
    assert data["system"] == rules and data["max_tokens"] == 256
    return http.Response(200, json={
        "type": "message", "id": "msg_demo", "role": "assistant",
        "model": "catalogue-test", "stop_reason": "end_turn", "stop_sequence": None,
        "usage": {"input_tokens": 1, "output_tokens": 1},
        "content": [{"type": "text", "text": "LOOKUP"}],
    })


def exercise(package, client_name, run):
    client = getattr(package, client_name)
    transport = http.MockTransport(offline)
    with http.Client(transport=transport) as fake:
        def build(**kwargs):
            return client(http_client=fake, **kwargs)
        with patch.object(package, client_name, build):
            assert run() == "LOOKUP"
    print(package.__name__, package.__version__, "mock request and reply passed")


if __name__ == "__main__":
    sys.path.insert(0, str(Path.cwd()))
    import first_call
    from routing import RULES as rules

    for prefix in ("OPENAI", "ANTHROPIC"):
        os.environ[prefix + "_API_KEY"] = "offline-test"
        os.environ[prefix + "_MODEL"] = "catalogue-test"
    exercise(openai, "OpenAI", first_call.ask_openai)
    exercise(anthropic, "Anthropic", first_call.ask_anthropic)
