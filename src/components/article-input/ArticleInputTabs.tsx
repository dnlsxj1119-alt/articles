"use client";

import { useState } from "react";
import ArticleSourceBanner from "./ArticleSourceBanner";
import NewsSearchForm from "./NewsSearchForm";
import TextInputForm from "./TextInputForm";
import UrlInputForm from "./UrlInputForm";
import type { ArticleSourceMetadata, ExtractArticleResponse } from "@/types/url-extract";

type TabKey = "url" | "text" | "news";

const TABS: { key: TabKey; label: string; enabled: boolean }[] = [
  { key: "url", label: "기사 URL 입력", enabled: true },
  { key: "text", label: "기사 본문 직접 입력", enabled: true },
  { key: "news", label: "뉴스 검색", enabled: true },
];

interface ArticleInputTabsProps {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onExtracted: (result: ExtractArticleResponse) => void;
  sourceMetadata: ArticleSourceMetadata | null;
  onSubmit: () => void;
  isLoading: boolean;
}

export default function ArticleInputTabs({
  title,
  content,
  onTitleChange,
  onContentChange,
  onExtracted,
  sourceMetadata,
  onSubmit,
  isLoading,
}: ArticleInputTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("text");

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex border-b border-slate-200">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            disabled={!tab.enabled}
            onClick={() => tab.enabled && setActiveTab(tab.key)}
            className={`flex-1 px-4 py-3 text-sm font-medium transition ${
              activeTab === tab.key
                ? "border-b-2 border-slate-900 text-slate-900"
                : tab.enabled
                  ? "text-slate-500 hover:text-slate-800"
                  : "cursor-not-allowed text-slate-300"
            }`}
          >
            {tab.label}
            {!tab.enabled && (
              <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-normal text-slate-400">
                준비 중
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="p-5">
        {activeTab === "url" && (
          <UrlInputForm onExtracted={onExtracted} onSwitchToTextTab={() => setActiveTab("text")} />
        )}
        {activeTab === "news" && (
          <NewsSearchForm onExtracted={onExtracted} onSwitchToTextTab={() => setActiveTab("text")} />
        )}
        {activeTab === "text" && (
          <>
            {sourceMetadata && <ArticleSourceBanner metadata={sourceMetadata} />}
            <TextInputForm
              title={title}
              content={content}
              onTitleChange={onTitleChange}
              onContentChange={onContentChange}
              onSubmit={onSubmit}
              isLoading={isLoading}
            />
          </>
        )}
      </div>
    </div>
  );
}
