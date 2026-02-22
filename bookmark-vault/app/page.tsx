"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

type Bookmark = {
  id: string;
  title: string;
  url: string;
  tags: string[];
  user_id: string | null;
  created_at: string;
};

function normalizeUrl(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function parseTags(input: string) {
  return input
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export default function Home() {
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [items, setItems] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [tagsText, setTagsText] = useState("");

  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("");

  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const it of items) it.tags?.forEach((t) => s.add(t));
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      const matchesQuery =
        !q ||
        it.title.toLowerCase().includes(q) ||
        it.url.toLowerCase().includes(q);
      const matchesTag = !tagFilter || it.tags?.includes(tagFilter);
      return matchesQuery && matchesTag;
    });
  }, [items, query, tagFilter]);

  async function requireAuthAndLoad() {
    setLoading(true);

    const { data } = await supabase.auth.getSession();
    const session = data.session;

    if (!session?.user) {
      router.replace("/login");
      return;
    }

    setUserId(session.user.id);
    setUserEmail(session.user.email ?? null);

    // RLS 덕분에 "내 것만" 내려옴
    const { data: rows, error } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && rows) setItems(rows as Bookmark[]);
    setLoading(false);
  }

  useEffect(() => {
    requireAuthAndLoad();

    // 세션 변경 감지 (다른 탭에서 로그아웃 등)
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      requireAuthAndLoad();
    });

    return () => {
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addBookmark(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    const finalTitle = title.trim();
    const finalUrl = normalizeUrl(url);
    const tags = parseTags(tagsText);

    if (!finalTitle || !finalUrl) {
      alert("제목과 URL을 입력해줘!");
      return;
    }

    const { error } = await supabase.from("bookmarks").insert({
      title: finalTitle,
      url: finalUrl,
      tags,
      user_id: userId, // ✅ 핵심: RLS 통과용
    });

    if (error) {
      alert(error.message);
      return;
    }

    setTitle("");
    setUrl("");
    setTagsText("");
    await requireAuthAndLoad();
  }

  async function removeBookmark(id: string) {
    const ok = confirm("삭제할까?");
    if (!ok) return;
    const { error } = await supabase.from("bookmarks").delete().eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="min-h-screen bg-neutral-50 text-neutral-900">
      <div className="mx-auto max-w-3xl p-6">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">링크창고</h1>
            <p className="mt-1 text-sm text-neutral-600">
              {userEmail ? `${userEmail}로 로그인됨` : "내 링크를 저장하고 검색하세요."}
            </p>
          </div>
          <button
            onClick={signOut}
            className="h-10 rounded-xl border border-neutral-200 px-4 text-sm hover:bg-neutral-50"
          >
            로그아웃
          </button>
        </header>

        <section className="rounded-2xl bg-white p-5 shadow-sm border border-neutral-200">
          <h2 className="text-lg font-semibold">링크 추가</h2>

          <form onSubmit={addBookmark} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-neutral-700">제목</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                  placeholder="예: Supabase 문서"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-700">URL</label>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                  placeholder="예: supabase.com/docs"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-neutral-700">태그 (콤마로 구분)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                placeholder="예: 개발, 디자인, 레퍼런스"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-xl bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-800"
              >
                저장
              </button>
              <button
                type="button"
                onClick={requireAuthAndLoad}
                className="rounded-xl border border-neutral-200 px-4 py-2 hover:bg-neutral-50"
              >
                새로고침
              </button>
            </div>
          </form>
        </section>

        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm border border-neutral-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">내 링크</h2>
              <p className="text-sm text-neutral-600">
                {loading ? "불러오는 중..." : `${filtered.length}개 표시`}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm text-neutral-700">검색</label>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                  placeholder="제목/URL"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-700">태그 필터</label>
                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                >
                  <option value="">전체</option>
                  {allTags.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 divide-y divide-neutral-100">
            {filtered.map((it) => (
              <div key={it.id} className="py-4 flex gap-3">
                <div className="min-w-0 flex-1">
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold hover:underline break-words"
                  >
                    {it.title}
                  </a>
                  <div className="mt-1 text-sm text-neutral-600 break-words">
                    {it.url}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {it.tags?.map((t) => (
                      <span
                        key={`${it.id}-${t}`}
                        className="rounded-full bg-neutral-100 px-2 py-1 text-xs text-neutral-700"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => removeBookmark(it.id)}
                  className="h-9 rounded-xl border border-neutral-200 px-3 text-sm hover:bg-neutral-50"
                >
                  삭제
                </button>
              </div>
            ))}

            {!loading && filtered.length === 0 && (
              <p className="py-8 text-center text-neutral-600">
                아직 저장된 링크가 없어요. 위에서 추가해봐!
              </p>
            )}
          </div>
        </section>

        <footer className="mt-8 text-xs text-neutral-500">
          2단계 완료: 로그인 + RLS + 개인별 보관함
        </footer>
      </div>
    </main>
  );
}