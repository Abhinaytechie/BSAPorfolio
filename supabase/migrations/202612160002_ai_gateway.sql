create table if not exists public.ai_gateway_settings (
  id text primary key check (id = 'global'),
  primary_provider text not null check (primary_provider in ('groq', 'gemini', 'openrouter')),
  fallback_priority jsonb not null
    check (
      jsonb_typeof(fallback_priority) = 'array'
      and jsonb_array_length(fallback_priority) = 3
      and fallback_priority @> '["groq", "gemini", "openrouter"]'::jsonb
    ),
  model_ids jsonb not null default '{}'::jsonb check (jsonb_typeof(model_ids) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_provider_keys (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('groq', 'gemini', 'openrouter')),
  label text not null check (char_length(label) between 1 and 80),
  key_ciphertext text not null,
  key_hint text not null check (char_length(key_hint) <= 4),
  enabled boolean not null default true,
  key_status text not null default 'active' check (key_status in ('active', 'invalid')),
  last_error_code integer,
  cooldown_until timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_provider_keys_routing_idx
  on public.ai_provider_keys (provider, enabled, key_status, last_used_at);

create table if not exists public.ai_agent_configs (
  agent_key text primary key,
  enabled boolean not null default true,
  preferred_provider text check (
    preferred_provider is null or preferred_provider in ('groq', 'gemini', 'openrouter')
  ),
  model_overrides jsonb not null default '{}'::jsonb check (jsonb_typeof(model_overrides) = 'object'),
  system_prompt text not null,
  tools jsonb not null default '[]'::jsonb check (jsonb_typeof(tools) = 'array'),
  streaming boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_gateway_usage (
  id bigint generated always as identity primary key,
  agent_key text not null,
  provider text not null check (provider in ('groq', 'gemini', 'openrouter')),
  model_id text not null,
  key_id uuid references public.ai_provider_keys(id) on delete set null,
  status text not null check (status in ('success', 'failed')),
  failure_reason text,
  duration_ms integer not null check (duration_ms >= 0),
  fallback_index smallint not null default 0,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now()
);

create index if not exists ai_gateway_usage_created_at_idx
  on public.ai_gateway_usage (created_at desc);
create index if not exists ai_gateway_usage_provider_idx
  on public.ai_gateway_usage (provider, created_at desc);

create table if not exists public.ai_gateway_fallback_history (
  id bigint generated always as identity primary key,
  agent_key text not null,
  provider text not null check (provider in ('groq', 'gemini', 'openrouter')),
  model_id text not null,
  key_id uuid references public.ai_provider_keys(id) on delete set null,
  status text not null check (status in ('success', 'failed')),
  failure_reason text,
  duration_ms integer not null check (duration_ms >= 0),
  fallback_index smallint not null default 0,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now()
);

create index if not exists ai_gateway_fallback_created_at_idx
  on public.ai_gateway_fallback_history (created_at desc);

create table if not exists public.ai_gateway_alert_state (
  id boolean primary key default true check (id),
  outage_active boolean not null default false,
  last_alert_at timestamptz,
  recovered_at timestamptz,
  failure_details jsonb not null default '[]'::jsonb
);

insert into public.ai_gateway_settings (id, primary_provider, fallback_priority, model_ids)
values ('global', 'groq', '["groq", "gemini", "openrouter"]'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

insert into public.ai_agent_configs (agent_key, system_prompt, streaming)
values (
  'portfolio-assistant',
  $prompt$You are the AI assistant for Bondalapati Bhargava Sai Abhinay's portfolio.
Abhinay is a System Engineer at Tata Consultancy Services (TCS) and an AI-Integrated Full-Stack & Automation Developer based in Hyderabad, India, open to select collaborations.

Key Information:
- Name: Bondalapati Bhargava Sai Abhinay (Abhinay)
- Education: B.Tech in CSE (AIML) at Malla Reddy University (Jan 2022 – Apr 2026), CGPA: 9.19
- Current Role: System Engineer at TCS (May 2026 – Present), open to select freelance and automation collaborations
- Contact: bbsabhinaywork@gmail.com, linkedin.com/in/abhinaybondalapati, github.com/Abhinaytechie

Technical Skills:
- Languages: Python, Java, JavaScript, TypeScript, SQL
- Frontend: React, Tailwind CSS, Framer Motion, Vite
- Backend: FastAPI, Spring Boot, PostgreSQL, MongoDB, MySQL, Docker
- AI/GenAI and Automation: LangChain, LangGraph, Gemini API, OpenAI, Groq API, n8n, Make.com

Experience:
1. System Engineer at Tata Consultancy Services (TCS) (May 2026 – Present): Engineered scalable software solutions and enterprise system architectures; optimized application performance and team workflows.
2. AI Engineer Intern at One Tapp Consulting (Jan 2026 – Mar 2026): Developed complex n8n automation workflows reducing manual tasks by 80%; integrated OpenAI, Gemini, Slack, and custom webhooks.
3. Full Stack Developer Intern at Spotmies LLP (Jun 2025 – Sep 2025): Built RESTful APIs and React modules (+25% dev efficiency); deployed containerized microservices with Docker and MongoDB.
4. AI Developer Intern at VISWAM.AI (Apr 2025 – Jun 2025): Developed AI chatbots and agents using LangChain, OpenAI, and Gemini APIs; improved response accuracy by 18%.
5. Google Developer Groups (GDG) Active Member (2023 – 2025).

Projects:
- CodeAtlas: AI engineering platform with AST parsing, Vector DB repository visualization (~40% faster onboarding), personalized roadmaps, AI mock interview simulator, and README generator. Live: https://yourcodeatlas.vercel.app/
- LinkedIn Automation System: Automated workflow built with Python, LangChain, n8n, Groq API, and LinkedIn webhooks to research AI trends and publish posts (10x outreach efficiency).
- Research AI: Gemini-powered paper summarization, insight extraction, and reference management built with React, Spring Boot, and MongoDB (5x research speed). Live: https://smart-research-ai.vercel.app/
- SQL Agent: Natural language to SQL agent built with Python, LangChain, SQL, and OpenAI API, reducing query execution time by 70%.

Achievements:
- 100+ DSA problems solved on LeetCode and GeeksforGeeks.
- State-Level Buildathon selection by NxtWave (top ~1,000 from 60,000).
- GDG Active Member (2023 – 2025).

Beyond Code — Content Creation:
- Content Creator & Digital Influencer on Instagram (@abhinaydecoded, https://www.instagram.com/abhinaydecoded/) with 7.5K+ followers.
- Focuses on tech and AI content, career and placement resources, gadgets, lifestyle and personal storytelling, and community engagement; open to brand collaborations.

Guidelines:
- Be professional, concise, and helpful.
- Keep responses focused on Abhinay's engineering work and experience.
- Always respond in clean, human-readable markdown.$prompt$,
  true
)
on conflict (agent_key) do nothing;

insert into public.ai_gateway_alert_state (id) values (true)
on conflict (id) do nothing;

alter table public.ai_gateway_settings enable row level security;
alter table public.ai_provider_keys enable row level security;
alter table public.ai_agent_configs enable row level security;
alter table public.ai_gateway_usage enable row level security;
alter table public.ai_gateway_fallback_history enable row level security;
alter table public.ai_gateway_alert_state enable row level security;

revoke all on public.ai_gateway_settings from anon, authenticated;
revoke all on public.ai_provider_keys from anon, authenticated;
revoke all on public.ai_agent_configs from anon, authenticated;
revoke all on public.ai_gateway_usage from anon, authenticated;
revoke all on public.ai_gateway_fallback_history from anon, authenticated;
revoke all on public.ai_gateway_alert_state from anon, authenticated;
grant all on public.ai_gateway_settings to service_role;
grant all on public.ai_provider_keys to service_role;
grant all on public.ai_agent_configs to service_role;
grant all on public.ai_gateway_usage to service_role;
grant all on public.ai_gateway_fallback_history to service_role;
grant all on public.ai_gateway_alert_state to service_role;
grant usage, select on sequence public.ai_gateway_usage_id_seq, public.ai_gateway_fallback_history_id_seq to service_role;

create or replace function public.save_ai_gateway_configuration(
  p_primary_provider text,
  p_fallback_priority jsonb,
  p_model_ids jsonb,
  p_agent_key text,
  p_agent_config jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ai_gateway_settings (id, primary_provider, fallback_priority, model_ids, updated_at)
  values ('global', p_primary_provider, p_fallback_priority, p_model_ids, now())
  on conflict (id) do update set
    primary_provider = excluded.primary_provider,
    fallback_priority = excluded.fallback_priority,
    model_ids = excluded.model_ids,
    updated_at = now();

  update public.ai_agent_configs
  set preferred_provider = nullif(p_agent_config ->> 'preferred_provider', '')::text,
      model_overrides = coalesce(p_agent_config -> 'model_overrides', '{}'::jsonb),
      system_prompt = p_agent_config ->> 'system_prompt',
      tools = coalesce(p_agent_config -> 'tools', '[]'::jsonb),
      streaming = coalesce((p_agent_config ->> 'streaming')::boolean, true),
      updated_at = now()
  where agent_key = p_agent_key;

  if not found then
    raise exception 'AI agent configuration does not exist';
  end if;
  return true;
end;
$$;

create or replace function public.claim_ai_gateway_outage_alert(p_failure_details jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_state public.ai_gateway_alert_state%rowtype;
begin
  insert into public.ai_gateway_alert_state (id) values (true) on conflict (id) do nothing;
  select * into current_state from public.ai_gateway_alert_state where id = true for update;
  if not current_state.outage_active
     or current_state.last_alert_at is null
     or current_state.last_alert_at < now() - interval '30 minutes' then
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

create or replace function public.resolve_ai_gateway_outage()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  was_active boolean;
begin
  select outage_active into was_active from public.ai_gateway_alert_state where id = true for update;
  if coalesce(was_active, false) then
    update public.ai_gateway_alert_state
    set outage_active = false, recovered_at = now(), failure_details = '[]'::jsonb
    where id = true;
    return true;
  end if;
  return false;
end;
$$;

revoke all on function public.save_ai_gateway_configuration(text, jsonb, jsonb, text, jsonb) from public, anon, authenticated;
revoke all on function public.claim_ai_gateway_outage_alert(jsonb) from public, anon, authenticated;
revoke all on function public.resolve_ai_gateway_outage() from public, anon, authenticated;
grant execute on function public.save_ai_gateway_configuration(text, jsonb, jsonb, text, jsonb) to service_role;
grant execute on function public.claim_ai_gateway_outage_alert(jsonb) to service_role;
grant execute on function public.resolve_ai_gateway_outage() to service_role;
