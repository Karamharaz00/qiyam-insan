-- Proposed database changes (2026-12-23). NOT applied to the live project.
-- Apply only after the app update on this branch is published, then check chat, avatars and the team list.
-- None of these statements changes or deletes families, stock, money or attendance records.

-- 1) Volunteers see names only: stop keeping the sender's email on new chat messages
--    (realtime sends whole rows to every member, so the email must not be stored at all).
create or replace function athar_private.chat_stamp()
 returns trigger language plpgsql security definer set search_path to '' as $function$
declare em text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if tg_op = 'INSERT' then
    if jsonb_typeof(new.mentions)<>'array' or jsonb_array_length(new.mentions)>12 then raise exception 'invalid mentions';end if;
    if jsonb_array_length(new.mentions)>0 then
      select coalesce(jsonb_agg(jsonb_build_object('id',p->>'id','name',p->>'name')), '[]') into new.mentions
      from jsonb_array_elements(athar_private.call_action('{"op":"roster"}')) p
      where new.mentions?(p->>'id') and strpos(new.body,'@'||(p->>'name'))>0;
    end if;
    new.sender := auth.uid();
    new.created_at := now();
    new.deleted_at := null;
    new.sender_email := null;
    new.sender_name := coalesce(
      (select r.data->>'name' from public.records r where r.kind='volunteer' and lower(r.data->>'email')=em limit 1),
      split_part(em,'@',1));
    new.sender_avatar := (select p.avatar from public.profiles p where p.user_id = auth.uid());
    if new.media is not null and split_part(new.media,'/',1) <> auth.uid()::text then
      raise exception 'media must be in your folder';
    end if;
  else
    if new.deleted_at is null then raise exception 'messages cannot be edited'; end if;
    new := old; new.deleted_at := now(); new.body := null; new.mentions:='[]'; new.media := null;
  end if;
  return new;
end $function$;

-- 2) Profiles (avatars) are readable by every member: stop storing the email there too,
--    and match avatars to volunteers through the account id instead.
create or replace function athar_private.profile_stamp()
 returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  new.user_id := auth.uid();
  new.email := '';
  new.updated_at := now();
  if new.avatar is not null and split_part(new.avatar,'/',1) <> auth.uid()::text then
    raise exception 'avatar path must be in your folder';
  end if;
  return new;
end $function$;

create or replace function public.qiyam_team()
 returns table(id uuid, name text, linked boolean, avatar text)
 language sql stable security definer set search_path to '' as $function$
  select v.id, v.data->>'name', nullif(v.data->>'email','') is not null, p.avatar
  from public.records v
  left join auth.users u on lower(u.email) = lower(nullif(v.data->>'email',''))
  left join public.profiles p on p.user_id = u.id
  where v.kind='volunteer' and athar_private.capability('member')
  order by v.data->>'name';
$function$;

-- Optional, separate step (asks for your OK because it edits existing rows):
-- clears the emails already saved on old chat messages and profiles.
-- update public.chat_messages set sender_email = null where sender_email is not null;
-- update public.profiles set email = '' where email <> '';

-- 3) Speed: evaluate the signed-in user once per query instead of once per row (Supabase advisor).
alter policy members_read on public.members using (
  (select athar_private.capability('admin')) or
  ((email = lower(((select auth.jwt()) ->> 'email'))) and (select athar_private.capability('member'))));
alter policy members_edit on public.members
  using ((select athar_private.capability('admin')) and (email <> lower(((select auth.jwt()) ->> 'email'))))
  with check ((select athar_private.capability('admin')) and (email <> lower(((select auth.jwt()) ->> 'email'))));
alter policy members_remove on public.members using (
  (select athar_private.capability('admin')) and (email <> lower(((select auth.jwt()) ->> 'email'))));

-- 4) Indexes the advisor flagged (chat replies and reactions).
create index if not exists chat_messages_reply_to_idx on public.chat_messages (reply_to);
create index if not exists chat_reactions_user_id_idx on public.chat_reactions (user_id);

-- 5) Settings to change in the Supabase dashboard (Authentication), free:
--    - turn on leaked password protection
--    - set the email OTP expiry to 1 hour or less
