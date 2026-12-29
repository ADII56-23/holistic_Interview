import asyncio
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, HTTPException, Query

from app.core.config import settings

router = APIRouter()

# Lightweight in-memory TTL cache to protect upstream quotas and speed up repeated queries
_CACHE_TTL_SECONDS = 3600
_CACHE_MAX_ENTRIES = 250
_cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}


def _https_url(url: Optional[str]) -> Optional[str]:
    if not url:
        return None
    if url.startswith("http://"):
        return "https://" + url[len("http://"):]
    return url


def _fetch_json(url: str, timeout: float = 8.0) -> Dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "FirstInterview-Library/1.0 (+https://firstinterview.ai)",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw)


def _search_google_books(query: str, limit: int) -> List[Dict[str, Any]]:
    params = {"q": query, "maxResults": str(limit), "printType": "books"}
    if settings.GOOGLE_BOOKS_API_KEY:
        params["key"] = settings.GOOGLE_BOOKS_API_KEY

    url = "https://www.googleapis.com/books/v1/volumes?" + urllib.parse.urlencode(params)
    data = _fetch_json(url, timeout=8.0)
    items = data.get("items") or []
    results: List[Dict[str, Any]] = []

    for item in items:
        info = item.get("volumeInfo") or {}
        title = (info.get("title") or "").strip()
        if not title:
            continue
        image_links = info.get("imageLinks") or {}
        thumbnail = _https_url(image_links.get("thumbnail") or image_links.get("smallThumbnail"))
        published = str(info.get("publishedDate") or "").strip()
        published_year = published[:4] if len(published) >= 4 and published[:4].isdigit() else None
        preview_link = _https_url(info.get("previewLink") or info.get("infoLink"))
        categories = info.get("categories") or []

        results.append({
            "id": str(item.get("id") or title),
            "source": "google",
            "title": title,
            "authors": info.get("authors") or ["Unknown Author"],
            "thumbnail": thumbnail,
            "description": (info.get("description") or "").strip() or "No description available.",
            "previewLink": preview_link,
            "averageRating": info.get("averageRating"),
            "publishedYear": published_year,
            "pageCount": info.get("pageCount"),
            "categories": categories[:3],
        })

    return results


def _search_open_library(query: str, limit: int) -> List[Dict[str, Any]]:
    params = {
        "q": query,
        "limit": str(limit),
        "fields": "key,title,author_name,first_publish_year,cover_i,subject,ratings_average,number_of_pages_median,edition_key",
    }
    url = "https://openlibrary.org/search.json?" + urllib.parse.urlencode(params)
    data = _fetch_json(url, timeout=9.0)
    docs = data.get("docs") or []
    results: List[Dict[str, Any]] = []

    for doc in docs:
        title = (doc.get("title") or "").strip()
        if not title:
            continue
        key = str(doc.get("key") or "")
        cover_i = doc.get("cover_i")
        thumbnail = f"https://covers.openlibrary.org/b/id/{cover_i}-M.jpg" if cover_i else None
        rating = doc.get("ratings_average")
        avg_rating = round(float(rating), 1) if isinstance(rating, (int, float)) and rating > 0 else None
        subjects = doc.get("subject") or []

        results.append({
            "id": key.lstrip("/").replace("/", "-") or title,
            "source": "openlibrary",
            "title": title,
            "authors": (doc.get("author_name") or ["Unknown Author"])[:3],
            "thumbnail": thumbnail,
            "description": (
                f"Topics: {', '.join(subjects[:4])}."
                if subjects
                else "Explore this title and available editions on Open Library."
            ),
            "previewLink": f"https://openlibrary.org{key}" if key else f"https://openlibrary.org/search?q={urllib.parse.quote(title)}",
            "averageRating": avg_rating,
            "publishedYear": str(doc["first_publish_year"]) if doc.get("first_publish_year") else None,
            "pageCount": doc.get("number_of_pages_median"),
            "categories": subjects[:3],
        })

    return results


def _prune_cache(now: float) -> None:
    expired = [k for k, (ts, _) in _cache.items() if now - ts > _CACHE_TTL_SECONDS]
    for k in expired:
        _cache.pop(k, None)
    if len(_cache) > _CACHE_MAX_ENTRIES:
        oldest = sorted(_cache.items(), key=lambda kv: kv[1][0])[: len(_cache) - _CACHE_MAX_ENTRIES]
        for k, _ in oldest:
            _cache.pop(k, None)


def _run_search(query: str, limit: int) -> Dict[str, Any]:
    books: List[Dict[str, Any]] = []
    source = "google"

    try:
        books = _search_google_books(query, limit)
    except Exception as google_err:
        print(f"Google Books search failed ({google_err}); falling back to Open Library.")
        books = []

    if not books:
        try:
            books = _search_open_library(query, limit)
            source = "openlibrary"
        except Exception as ol_err:
            print(f"Open Library search failed ({ol_err}).")
            raise RuntimeError("Book search services are temporarily unavailable.") from ol_err

    return {
        "query": query,
        "source": source,
        "total": len(books),
        "books": books,
    }


@router.get("/search")
async def search_books(
    q: str = Query(..., min_length=1, max_length=200, description="Book title, author, or topic"),
    limit: int = Query(12, ge=1, le=24),
):
    query = q.strip()
    if len(query) < 2:
        raise HTTPException(status_code=400, detail="Please enter at least 2 characters to search.")

    cache_key = f"{query.lower()}::{limit}"
    now = time.time()
    cached = _cache.get(cache_key)
    if cached and now - cached[0] < _CACHE_TTL_SECONDS:
        return cached[1]

    try:
        payload = await asyncio.to_thread(_run_search, query, limit)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    _prune_cache(now)
    if payload["books"]:
        _cache[cache_key] = (now, payload)
    return payload
