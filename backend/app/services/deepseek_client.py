"""DeepSeek API 客户端：httpx 异步流式调用。

思考模式通过 thinking 参数控制，思考增量在 delta.reasoning_content，
正文增量在 delta.content，流结束标志为 data: [DONE]。
"""
import json
from collections.abc import AsyncIterator

import httpx

from app.config import settings


class DeepSeekError(Exception):
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message
        super().__init__(message)


_ERROR_MESSAGES = {
    400: "请求参数错误（模型名或消息格式不正确）",
    401: "DeepSeek API 密钥无效",
    402: "DeepSeek 账户余额不足，请充值",
    422: "请求参数不合法",
    429: "请求过于频繁，已被限流，请稍后重试",
    500: "DeepSeek 服务异常，请稍后重试",
    503: "DeepSeek 服务繁忙，请稍后重试",
}


async def stream_chat(
    messages: list[dict],
    model: str,
    enable_thinking: bool,
) -> AsyncIterator[tuple[str, str]]:
    """流式对话，产出 (kind, text)：kind 为 thinking / token / usage。"""
    payload: dict = {
        "model": model,
        "messages": messages,
        "stream": True,
        "stream_options": {"include_usage": True},
        "thinking": {"type": "enabled" if enable_thinking else "disabled"},
        "max_tokens": 8192 if enable_thinking else 4096,
    }
    if enable_thinking:
        payload["reasoning_effort"] = "high"

    url = settings.DEEPSEEK_BASE_URL.rstrip("/") + "/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.DEEPSEEK_API_KEY}",
        "Content-Type": "application/json",
    }
    timeout = httpx.Timeout(settings.CHAT_TIMEOUT_SECONDS, connect=15)
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream("POST", url, headers=headers, json=payload) as resp:
                if resp.status_code != 200:
                    body = (await resp.aread()).decode("utf-8", errors="replace")[:300]
                    msg = _ERROR_MESSAGES.get(resp.status_code, f"DeepSeek API 错误（{resp.status_code}）")
                    raise DeepSeekError(resp.status_code, f"{msg}：{body}")
                async for line in resp.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if data == "[DONE]":
                        break
                    try:
                        chunk = json.loads(data)
                    except json.JSONDecodeError:
                        continue
                    usage = chunk.get("usage")
                    if usage:
                        yield "usage", json.dumps(usage, ensure_ascii=False)
                    for choice in chunk.get("choices", []):
                        delta = choice.get("delta") or {}
                        reasoning = delta.get("reasoning_content")
                        if reasoning:
                            yield "thinking", reasoning
                        content = delta.get("content")
                        if content:
                            yield "token", content
    except httpx.TimeoutException:
        raise DeepSeekError(504, "DeepSeek 响应超时，请重试")
    except httpx.HTTPError as exc:
        raise DeepSeekError(502, f"无法连接 DeepSeek API：{type(exc).__name__}")