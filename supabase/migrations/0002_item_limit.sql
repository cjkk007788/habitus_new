-- 카테고리당 아이템 최대 12개 (API 직접 호출로 우회하는 것까지 막기 위해 DB에서 강제)
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run

create or replace function public.enforce_item_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    select count(*) from public.items
    where user_id = new.user_id
      and category = new.category
      and id <> new.id
  ) >= 12 then
    raise exception 'item limit reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger items_limit
  before insert or update of category, user_id on public.items
  for each row execute function public.enforce_item_limit();
