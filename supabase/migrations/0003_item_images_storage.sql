-- 아이템 이미지 업로드용 Storage 버킷 + 정책
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run
-- 파일 경로 규칙: item-images/{user_id}/{uuid}.jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,                                   -- 공개 URL로 누구나 이미지 열람
  5242880,                                -- 5MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- 본인 폴더({user_id}/...)에만 올리기·조회·삭제 가능 (공개 URL 열람은 public 버킷이라 별도 정책 불필요)
create policy "users upload own item images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users read own item images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "users delete own item images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
