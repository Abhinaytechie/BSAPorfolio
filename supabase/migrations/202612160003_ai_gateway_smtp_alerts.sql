drop function if exists public.claim_ai_gateway_outage_alert(jsonb);

create or replace function public.claim_ai_gateway_outage_alert(
  p_failure_details jsonb,
  p_cooldown_seconds integer default 1800
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_state public.ai_gateway_alert_state%rowtype;
  cooldown_seconds integer := least(86400, greatest(0, coalesce(p_cooldown_seconds, 1800)));
begin
  insert into public.ai_gateway_alert_state (id) values (true) on conflict (id) do nothing;
  select * into current_state from public.ai_gateway_alert_state where id = true for update;
  if not current_state.outage_active
     or current_state.last_alert_at is null
     or current_state.last_alert_at < now() - cooldown_seconds * interval '1 second' then
    update public.ai_gateway_alert_state
    set outage_active = true, last_alert_at = now(), failure_details = p_failure_details
    where id = true;
    return true;
  end if;
  update public.ai_gateway_alert_state
  set failure_details = p_failure_details
  where id = true;
  return false;
end;
$$;

revoke all on function public.claim_ai_gateway_outage_alert(jsonb, integer) from public, anon, authenticated;
grant execute on function public.claim_ai_gateway_outage_alert(jsonb, integer) to service_role;
