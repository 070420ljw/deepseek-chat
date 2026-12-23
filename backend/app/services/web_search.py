"""联网搜索：Tavily API（DeepSeek API 本身不提供联网搜索能力）。"""
import httpx

from app.config import settings


async def tavily_search(query: str, max_results: int | None = None) -> list[dict]:
    """返回 [{title, url, text}]，失败时抛异常由上层转为 SSE error 提示。"""
    if not settings.TAVILY_API_KEY:
        raise RuntimeError("未配置 TAVILY_API_KEY，无法联网搜索")
    payload = {
        "api_key": settings.TAVILY_API_KEY,
        "query": query,
        "max_results": max_results or settings.WEB_MAX_RESULTS,
        "search_depth": "basic",
        "include_answer": False,
    }
    async with httpx.AsyncClient(timeout=25) as client:
        resp = await client.post("https://api.tavily.com/search", json=payload)
        resp.raise_for_status()
        data = resp.json()
    results = []
    for item in data.get("results", []):
        text = (item.get("content") or "").strip()
        if not text:
            continue
        results.append({
            "title": item.get("title") or item.get("url", ""),
            "url": item.get("url", ""),
            "text": text[:600],
        })
    return results