"""JSON parsing helpers for the pipeline."""

import json
import re


def parse_json_response(text: str) -> dict:
    """
    Robustly parse JSON from Claude responses.
    Handles cases where Claude wraps JSON in markdown fences despite instructions.
    """
    text = text.strip()

    # Strip markdown code fences if present
    fence_pattern = r"```(?:json)?\s*([\s\S]*?)```"
    match = re.search(fence_pattern, text)
    if match:
        text = match.group(1).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        # Last resort: find the first { or [ and try from there
        for start_char, end_char in [('{', '}'), ('[', ']')]:
            start = text.find(start_char)
            end = text.rfind(end_char)
            if start != -1 and end != -1:
                try:
                    return json.loads(text[start:end + 1])
                except json.JSONDecodeError:
                    continue
        raise ValueError(f"Could not parse JSON from response: {text[:200]}") from e
