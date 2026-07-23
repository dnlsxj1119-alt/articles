-- articles 테이블에 personal_impact(2단계 분석: 이 기사가 나에게 갖는 의미) 컬럼을 추가하는 migration.
-- 기존 프로젝트에서 한 번만 실행하세요 (Supabase SQL Editor에 그대로 붙여넣기).
-- 새 프로젝트라면 이 migration 대신 supabase/schema.sql만 실행하면 된다 (이미 반영되어 있음).

alter table public.articles
  add column if not exists personal_impact jsonb;

comment on column public.articles.personal_impact is
  '이 기사가 나에게 갖는 의미 (2단계 분석). 이 필드가 생기기 전에 저장된 기사는 null.';
