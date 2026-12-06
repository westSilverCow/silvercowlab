"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, Send, CheckCircle2 } from "lucide-react";
import { submitContactMessage } from "@/lib/api";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("기능 제안 / 오류 제보");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const res = await submitContactMessage({
        name,
        email,
        subject,
        message,
      });
      setSuccessMsg(`${res.message} (접수번호 #${res.id})`);
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "문의 접수 중 오류가 발생했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white p-0.5 ring-2 ring-emerald-300 shadow-xs overflow-hidden shrink-0">
              <img
                src="/silvercow-visitor.jpg"
                alt="반갑게 인사하는 실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                문의하기 (Contact)
              </h1>
              <p className="text-xs text-slate-500">
                50개 차트 알고리즘 백테스팅 확률 판독기 운영팀 · 오류 제보 및 교육 콘텐츠 문의
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shrink-0 shadow-xs"
          >
            분석기로 돌아가기
          </Link>
        </div>

        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 leading-relaxed">
          ⚖️ <strong>문의 안내:</strong> 본 서비스는 교육 및 정량 데이터 참고용 플랫폼이므로 특정 종목의 매수·매도 여부, 목표가 등 개별 투자 자문 문의에는 답변하지 않습니다. 기능 제안, 데이터 오차 제보, 저작권/개인정보 문의를 남겨주시면 확인 후 답변드립니다.
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                이름 또는 닉네임
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                답변 받을 이메일
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              문의 유형
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-amber-500"
            >
              <option value="기능 제안 / 오류 제보">기능 제안 / 오류 제보</option>
              <option value="차트 백과사전 / 용어 보완 요청">
                차트 백과사전 / 용어 보완 요청
              </option>
              <option value="광고 · 개인정보 · 권리 침해 문의">
                광고 · 개인정보 · 권리 침해 문의
              </option>
              <option value="기타 운영 문의">기타 운영 문의</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              문의 내용
            </label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="자세한 내용을 적어주세요."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-amber-500 resize-y"
            />
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              직접 이메일: <span className="font-mono text-slate-700">hwanwkd@naver.com</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-60 transition shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? "접수 중..." : "문의 접수하기"}
            </button>
          </div>
        </form>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">입문 가이드</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관·면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
