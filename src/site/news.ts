import { useEffect, useState } from 'react'
import DOMPurify from 'dompurify'
import { OFFICIAL } from '../data/info'

/** Noticias en vivo desde la API pública del sitio del club. */
export interface NewsItem {
  id: number
  title: string
  date: string
  link: string
  img: string
  cat: string
}
export interface Article extends NewsItem {
  html: string
}

const API = `${OFFICIAL}/wp-json/wp/v2`
const FIELDS = '_fields=id,date,link,title,_links,_embedded&_embed=wp:featuredmedia,wp:term'
const decode = (s: string) => {
  const t = document.createElement('textarea')
  t.innerHTML = s
  return t.value
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function toItem(p: any): NewsItem {
  const media = p._embedded?.['wp:featuredmedia']?.[0]
  const sizes = media?.media_details?.sizes ?? {}
  return {
    id: p.id,
    title: decode(p.title?.rendered ?? ''),
    date: p.date,
    link: p.link,
    img: (sizes.large ?? sizes.medium_large ?? sizes.medium)?.source_url ?? media?.source_url ?? '',
    cat: decode(p._embedded?.['wp:term']?.[0]?.[0]?.name ?? ''),
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const cache = new Map<string, unknown>()
async function getJson<T>(url: string, map: (d: never, pages: number) => T, signal: AbortSignal): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error(String(r.status))
  const v = map((await r.json()) as never, Number(r.headers.get('X-WP-TotalPages') ?? 1))
  cache.set(url, v)
  return v
}

export type Remote<T> = { state: 'loading' } | { state: 'error' } | { state: 'ok'; data: T }

function useRemote<T>(url: string, map: (d: never, pages: number) => T): Remote<T> {
  const [v, set] = useState<Remote<T>>({ state: 'loading' })
  useEffect(() => {
    const c = new AbortController()
    set({ state: 'loading' })
    getJson(url, map, c.signal)
      .then((data) => set({ state: 'ok', data }))
      .catch(() => !c.signal.aborted && set({ state: 'error' }))
    return () => c.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])
  return v
}

export const useNews = (perPage: number, page = 1, search = '', cat = 0) =>
  useRemote(
    `${API}/posts?per_page=${perPage}&page=${page}&${FIELDS}${search ? `&search=${encodeURIComponent(search)}` : ''}${cat ? `&categories=${cat}` : ''}`,
    (d: never, pages) => ({ items: (d as unknown[]).map(toItem), pages }),
  )

export const useCategories = () =>
  useRemote(`${API}/categories?per_page=100&orderby=count&order=desc&_fields=id,name,count`, (d: never) =>
    (d as { id: number; name: string; count: number }[]).filter((c) => c.count >= 8 && !/sin categor/i.test(c.name)).slice(0, 10).map((c) => ({ id: c.id, name: decode(c.name) })),
  )

export const useArticle = (id: string) =>
  useRemote(`${API}/posts/${encodeURIComponent(id)}?_embed=wp:featuredmedia,wp:term`, (d: never) => {
    const p = d as { content: { rendered: string } }
    return { ...toItem(p), html: cleanHtml(p.content.rendered) } as Article
  })

/** El contenido viene de otro sitio: se limpia antes de insertarlo y los videos solo pueden ser de YouTube. */
function cleanHtml(raw: string) {
  const frag = DOMPurify.sanitize(raw, {
    RETURN_DOM_FRAGMENT: true,
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allowfullscreen'],
    FORBID_TAGS: ['style', 'form', 'input', 'button'],
    FORBID_ATTR: ['style', 'class', 'id', 'srcset', 'sizes', 'width', 'height'],
  })
  frag.querySelectorAll('iframe').forEach((f) => {
    if (!/^https:\/\/(www\.)?(youtube(-nocookie)?\.com|youtu\.be)\//.test(f.src)) f.remove()
  })
  frag.querySelectorAll('a').forEach((a) => {
    a.target = '_blank'
    a.rel = 'noreferrer'
  })
  frag.querySelectorAll('img').forEach((i) => (i.loading = 'lazy'))
  const div = document.createElement('div')
  div.append(frag)
  return div.innerHTML
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
