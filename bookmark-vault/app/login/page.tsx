"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string>("");

  useEffect(() => {
    // 이미 로그인돼 있으면 홈으로
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/");
    });
  }, [router]);

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setMsg(error.message);
      return;
    }
    setMsg("가입 완료! 이제 로그인해줘.");
    setMode("signin");
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setMsg(error.message);
      return;
    }
    router.replace("/");
  }

  return (
    <main className="min-h-screen bg-neutral-50 text-neutral-900">
      <div className="mx-auto max-w-md p-6">
        <h1 className="mt-10 text-3xl font-bold">링크창고</h1>
        <p className="mt-2 text-sm text-neutral-600">
          로그인해서 내 링크를 안전하게 보관하세요.
        </p>

        <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm border border-neutral-200">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 rounded-xl px-3 py-2 text-sm border ${
                mode === "signin"
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "bg-white border-neutral-200 hover:bg-neutral-50"
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-xl px-3 py-2 text-sm border ${
                mode === "signup"
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "bg-white border-neutral-200 hover:bg-neutral-50"
              }`}
            >
              회원가입
            </button>
          </div>

          <form
            onSubmit={mode === "signin" ? signIn : signUp}
            className="mt-4 space-y-3"
          >
            <div>
              <label className="text-sm text-neutral-700">이메일</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label className="text-sm text-neutral-700">비밀번호</label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                className="mt-1 w-full rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:ring-2 focus:ring-neutral-200"
                placeholder="8자 이상"
                required
                minLength={8}
              />
              <p className="mt-1 text-xs text-neutral-500">
                보안상 8자 이상을 권장해.
              </p>
            </div>

            {msg && (
              <p className="rounded-xl bg-neutral-50 px-3 py-2 text-sm text-neutral-700 border border-neutral-200">
                {msg}
              </p>
            )}

            <button
              disabled={loading}
              className="w-full rounded-xl bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {loading
                ? "처리 중..."
                : mode === "signin"
                ? "로그인"
                : "회원가입"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-xs text-neutral-500">
          지금은 MVP라 비밀번호 재설정 UI는 다음 단계에서 붙일게.
        </p>
      </div>
    </main>
  );
}