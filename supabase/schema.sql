-- 산업 뉴스 분석 서비스 - articles 테이블 (MVP, 단일 테이블)
-- Supabase SQL Editor에 그대로 붙여넣어 실행하세요.

create extension if not exists pgcrypto;

create table if not exists public.articles (
  id                          uuid primary key default gen_random_uuid(),

  -- 원문 / 분석 결과
  title                       text not null,
  original_content            text not null,
  summary                     text not null,
  five_line_summary           jsonb not null,
  importance                  jsonb not null,
  keywords                    jsonb not null,
  companies                   jsonb not null,
  technologies                jsonb not null,
  article_counter_perspective jsonb not null,
  personal_impact             jsonb,

  -- 사용자 의견 관련 (3단계 기능, 아직 없을 수 있으므로 nullable)
  user_opinion                text,
  expansion_questions         jsonb,
  opinion_counter_result      jsonb,

  -- 기사 출처 메타데이터 (URL 입력 기사에서만 채워짐, 직접 입력 기사는 전부 null)
  source_url                  text,
  final_url                   text,
  source_name                 text,
  published_at                timestamptz,
  author                      text,
  input_type                  text not null default 'text',
  extraction_method           text,

  -- 중복 저장 방지용 해시 (원문 기사 본문 기준 sha256 hex)
  content_hash                text not null,

  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),

  constraint articles_content_hash_unique unique (content_hash),
  constraint articles_input_type_check check (input_type in ('text', 'url'))
);

comment on table public.articles is
  '분석된 기사 + 사용자 의견을 저장하는 MVP 단일 테이블. 서버(API Route)에서 service role 키로만 접근한다.';
comment on column public.articles.content_hash is
  '원문 기사 본문(original_content, trim 후 sha256 hex)의 해시. 동일 기사 중복 저장을 막는 unique 제약의 기준이 된다.';
comment on column public.articles.input_type is '기사 입력 방식: text(직접 입력) 또는 url(URL 추출)';
comment on column public.articles.extraction_method is 'URL 기사의 본문 추출 방식: jsonld 또는 readability';
comment on column public.articles.personal_impact is
  '이 기사가 나에게 갖는 의미 (2단계 분석). 이 필드가 생기기 전에 저장된 기사는 null.';

-- updated_at 자동 갱신 트리거
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at
  before update on public.articles
  for each row
  execute function public.set_updated_at();

-- 인덱스
create index if not exists idx_articles_created_at on public.articles (created_at desc);

-- 보안: 로그인/인증은 구현하지 않지만 테이블을 무제한 공개하지 않는다.
-- RLS를 켜고 정책은 하나도 만들지 않는다 -> anon/authenticated 키로는 어떤 행도 조회/수정/삭제할 수 없고,
-- 오직 service role 키(서버 API Route 전용, RLS를 우회함)로만 접근 가능하다.
alter table public.articles enable row level security;
