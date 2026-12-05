DO $migration$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.records'::regclass AND conname='target_receipt_parts_check') THEN
  ALTER TABLE public.records ADD CONSTRAINT target_receipt_parts_check CHECK (
   kind <> 'target_payment' OR NOT (data ? 'fineAmount') OR
   (jsonb_typeof(data->'amount')='number' AND jsonb_typeof(data->'fineAmount')='number' AND data ? 'amount'
    AND (data->>'amount')::numeric > 0 AND (data->>'fineAmount')::numeric BETWEEN 0 AND (data->>'amount')::numeric
    AND round((data->>'fineAmount')::numeric,2)=(data->>'fineAmount')::numeric
    AND round((data->>'amount')::numeric,2)=(data->>'amount')::numeric));
 END IF;
END
$migration$;

CREATE OR REPLACE FUNCTION public.qiyam_targets()
 RETURNS TABLE(volunteer uuid, name text, paid numeric, fines integer, waived integer, target numeric, fine numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with s as (
    select coalesce((select (data->>'amount')::numeric from public.records where kind='setting' and data->>'key'='target' limit 1), 500) as amount,
           coalesce((select (data->>'fine')::numeric from public.records where kind='setting' and data->>'key'='target' limit 1), 50) as fine
  )
  select v.id, v.data->>'name',
    coalesce((select sum((p.data->>'amount')::numeric - coalesce((p.data->>'fineAmount')::numeric,0)) from public.records p
              where p.kind='target_payment' and p.data->>'volunteer'=v.id::text), 0),
    (select count(*)::integer from public.records a where a.kind='attendance' and a.data->>'volunteer'=v.id::text
       and a.data->>'status'='absent' and a.data->>'waived' is distinct from 'true'),
    (select count(*)::integer from public.records a where a.kind='attendance' and a.data->>'volunteer'=v.id::text
       and a.data->>'status'='absent' and a.data->>'waived'='true'),
    coalesce(nullif(v.data->>'pledgeTarget','')::numeric, s.amount), s.fine
  from public.records v cross join s
  where v.kind='volunteer' and athar_private.capability('member')
  order by v.data->>'name';
$function$
