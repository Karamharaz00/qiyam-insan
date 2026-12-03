-- قيم إنسان v9: صور البروفايل + شات الفريق
create table if not exists public.profiles(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  email text not null,
  avatar text check (avatar is null or avatar ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(webp|jpg)$'),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create unique index if not exists profiles_email on public.profiles(lower(email));

create or replace function athar_private.profile_stamp() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.user_id := auth.uid();
  new.email := lower(coalesce(auth.jwt()->>'email',''));
  new.updated_at := now();
  if new.avatar is not null and split_part(new.avatar,'/',1) <> auth.uid()::text then
    raise exception 'avatar path must be in your folder';
  end if;
  return new;
end $$;
drop trigger if exists profile_stamp on public.profiles;
create trigger profile_stamp before insert or update on public.profiles
  for each row execute function athar_private.profile_stamp();

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using ((select athar_private.capability('member')));
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check ((select athar_private.capability('member')) and user_id = (select auth.uid()));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update on public.profiles to authenticated;

drop function if exists public.qiyam_team();
create function public.qiyam_team()
 returns table(id uuid, name text, linked boolean, avatar text)
 language sql stable security definer set search_path='' as $$
  select v.id, v.data->>'name', nullif(v.data->>'email','') is not null, p.avatar
  from public.records v
  left join public.profiles p on lower(p.email) = lower(nullif(v.data->>'email',''))
  where v.kind='volunteer' and athar_private.capability('member')
  order by v.data->>'name';
$$;
revoke all on function public.qiyam_team() from public, anon;
grant execute on function public.qiyam_team() to authenticated;

create table if not exists public.chat_messages(
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid(),
  sender_email text,
  sender_name text,
  sender_avatar text,
  kind text not null check (kind in ('text','sticker','voice','image')),
  body text check (char_length(body) <= 4000),
  media text check (media is null or media ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(webm|ogg|m4a|mp4|jpg|webp)$'),
  duration real check (duration is null or (duration >= 0 and duration <= 300)),
  reply_to uuid references public.chat_messages(id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (kind <> 'text' or deleted_at is not null or char_length(trim(body)) > 0),
  check (kind not in ('voice','image') or deleted_at is not null or media is not null)
);
create index if not exists chat_messages_created on public.chat_messages(created_at desc);
alter table public.chat_messages enable row level security;

create or replace function athar_private.chat_stamp() returns trigger
language plpgsql security definer set search_path='' as $$
declare em text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if tg_op = 'INSERT' then
    new.sender := auth.uid();
    new.created_at := now();
    new.deleted_at := null;
    new.sender_email := em;
    new.sender_name := coalesce(
      (select r.data->>'name' from public.records r where r.kind='volunteer' and lower(r.data->>'email')=em limit 1),
      split_part(em,'@',1));
    new.sender_avatar := (select p.avatar from public.profiles p where p.user_id = auth.uid());
    if new.media is not null and split_part(new.media,'/',1) <> auth.uid()::text then
      raise exception 'media must be in your folder';
    end if;
  else
    -- only "delete" (hide) is allowed after sending
    if new.deleted_at is null then raise exception 'messages cannot be edited'; end if;
    new := old; new.deleted_at := now(); new.body := null; new.media := null;
  end if;
  return new;
end $$;
drop trigger if exists chat_stamp on public.chat_messages;
create trigger chat_stamp before insert or update on public.chat_messages
  for each row execute function athar_private.chat_stamp();

drop policy if exists chat_read on public.chat_messages;
create policy chat_read on public.chat_messages for select to authenticated
  using ((select athar_private.capability('member')));
drop policy if exists chat_insert on public.chat_messages;
create policy chat_insert on public.chat_messages for insert to authenticated
  with check ((select athar_private.capability('member')) and sender = (select auth.uid()));
drop policy if exists chat_hide on public.chat_messages;
create policy chat_hide on public.chat_messages for update to authenticated
  using (sender = (select auth.uid()) or (select athar_private.capability('admin')))
  with check ((select athar_private.capability('member')));
grant select, insert, update on public.chat_messages to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; end $$;

-- storage
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,524288,array['image/webp','image/jpeg'])
on conflict (id) do update set public=true,file_size_limit=524288,allowed_mime_types=array['image/webp','image/jpeg'];
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('chat','chat',false,8388608,array['audio/webm','audio/ogg','audio/mp4','audio/x-m4a','video/mp4','image/jpeg','image/webp'])
on conflict (id) do update set public=false,file_size_limit=8388608,allowed_mime_types=array['audio/webm','audio/ogg','audio/mp4','audio/x-m4a','video/mp4','image/jpeg','image/webp'];

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id='avatars' and (select athar_private.capability('member'))
    and name ~ ('^' || (select auth.uid())::text || '/[a-f0-9-]{36}\.(webp|jpg)$'));
drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id='avatars' and split_part(name,'/',1) = (select auth.uid())::text);

drop policy if exists chat_files_insert on storage.objects;
create policy chat_files_insert on storage.objects for insert to authenticated
  with check (bucket_id='chat' and (select athar_private.capability('member'))
    and name ~ ('^' || (select auth.uid())::text || '/[a-f0-9-]{36}\.(webm|ogg|m4a|mp4|jpg|webp)$'));
drop policy if exists chat_files_read on storage.objects;
create policy chat_files_read on storage.objects for select to authenticated
  using (bucket_id='chat' and (select athar_private.capability('member')));
