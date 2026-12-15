import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "문의하기",
  description:
    "실버카우연구소(50개 차트 알고리즘 백테스팅 확률 판독기) 운영팀 문의 및 오류 제보",
  alternates: { canonical: "/contact" },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
