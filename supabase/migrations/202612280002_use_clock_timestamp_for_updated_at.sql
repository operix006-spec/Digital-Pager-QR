-- Ensure updated_at advances even within multi-statement transactions
create or replace function public.set_orders_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', clock_timestamp());
  return new;
end;
$$;
