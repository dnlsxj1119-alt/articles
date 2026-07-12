-- articles 테이블에 기사 출처 메타데이터 컬럼을 추가하는 migration.
-- 기존 프로젝트에서 한 번만 실행하세요 (Supabase SQL Editor에 그대로 붙여넣기).
-- 새 프로젝트라면 이 migration 대신 supabase/schema.sql만 실행하면 된다 (이미 반영되어 있음).

alter table public.articles
  add column if not exists source_url text,
  add column if not exists final_url text,
  add column if not exists source_name text,
  add column if not exists published_at timestamptz,
  add column if not exists author text,
  add column if not exists input_type text not null default 'text',
  add column if not exists extraction_method text;

comment on column public.articles.source_url is '사용자가 입력한 원본 URL (URL 입력 기사에만 존재)';
comment on column public.articles.final_url is '리다이렉트 후 최종 URL';
comment on column public.articles.source_name is '언론사/사이트명';
comment on column public.articles.published_at is '원문 발행일';
comment on column public.articles.author is '작성자';
comment on column public.articles.input_type is '기사 입력 방식: text(직접 입력) 또는 url(URL 추출)';
comment on column public.articles.extraction_method is 'URL 기사의 본문 추출 방식: jsonld 또는 readability';

-- input_type은 text 또는 url만 허용한다.
alter table public.articles
  add constraint articles_input_type_check check (input_type in ('text', 'url'));
