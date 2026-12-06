-- One-step Supabase registration for Nearby Exoplanet Atlas (exoplanet-atlas).
insert into desk.projects (
  slug, owner_user_id, repo_owner, repo_name, default_branch, state, licence, title, summary, site_url,
  item_one, item_many, built_one, built_many, whole_name, site_label,
  capability_rung, ladder_enabled, max_bundle_bytes, max_bundle_files
) values (
  'exoplanet-atlas', 'e53c0b64-5abe-4c63-acd7-8ec269f86ac7'::uuid, 'loopfunder', 'exoplanet-atlas', 'main', 'open', 'CC0-1.0',
  'Nearby Exoplanet Atlas', 'Build one verified record at a time for Nearby Exoplanet Atlas.',
  'https://loopfunder.github.io/exoplanet-atlas/',
  'record', 'records', 'record', 'records', 'data atlas', 'Explore the data atlas',
  0, true, 65536, 1
) on conflict (slug) do nothing;

insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd001', 'Nearby Exoplanet Atlas Record D001', 'Extract one canonical byte-deterministic data.json record for slot d001 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d001/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d001 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd002', 'Nearby Exoplanet Atlas Record D002', 'Extract one canonical byte-deterministic data.json record for slot d002 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d002/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d002 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd003', 'Nearby Exoplanet Atlas Record D003', 'Extract one canonical byte-deterministic data.json record for slot d003 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d003/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d003 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd004', 'Nearby Exoplanet Atlas Record D004', 'Extract one canonical byte-deterministic data.json record for slot d004 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d004/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d004 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd005', 'Nearby Exoplanet Atlas Record D005', 'Extract one canonical byte-deterministic data.json record for slot d005 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d005/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d005 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd006', 'Nearby Exoplanet Atlas Record D006', 'Extract one canonical byte-deterministic data.json record for slot d006 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d006/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d006 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd007', 'Nearby Exoplanet Atlas Record D007', 'Extract one canonical byte-deterministic data.json record for slot d007 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d007/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d007 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd008', 'Nearby Exoplanet Atlas Record D008', 'Extract one canonical byte-deterministic data.json record for slot d008 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d008/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d008 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd009', 'Nearby Exoplanet Atlas Record D009', 'Extract one canonical byte-deterministic data.json record for slot d009 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d009/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d009 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd010', 'Nearby Exoplanet Atlas Record D010', 'Extract one canonical byte-deterministic data.json record for slot d010 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d010/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d010 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd011', 'Nearby Exoplanet Atlas Record D011', 'Extract one canonical byte-deterministic data.json record for slot d011 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d011/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d011 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd012', 'Nearby Exoplanet Atlas Record D012', 'Extract one canonical byte-deterministic data.json record for slot d012 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d012/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d012 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd013', 'Nearby Exoplanet Atlas Record D013', 'Extract one canonical byte-deterministic data.json record for slot d013 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d013/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d013 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd014', 'Nearby Exoplanet Atlas Record D014', 'Extract one canonical byte-deterministic data.json record for slot d014 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d014/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d014 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd015', 'Nearby Exoplanet Atlas Record D015', 'Extract one canonical byte-deterministic data.json record for slot d015 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d015/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d015 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd016', 'Nearby Exoplanet Atlas Record D016', 'Extract one canonical byte-deterministic data.json record for slot d016 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d016/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d016 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd017', 'Nearby Exoplanet Atlas Record D017', 'Extract one canonical byte-deterministic data.json record for slot d017 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d017/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d017 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd018', 'Nearby Exoplanet Atlas Record D018', 'Extract one canonical byte-deterministic data.json record for slot d018 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d018/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d018 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd019', 'Nearby Exoplanet Atlas Record D019', 'Extract one canonical byte-deterministic data.json record for slot d019 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d019/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d019 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd020', 'Nearby Exoplanet Atlas Record D020', 'Extract one canonical byte-deterministic data.json record for slot d020 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d020/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d020 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd021', 'Nearby Exoplanet Atlas Record D021', 'Extract one canonical byte-deterministic data.json record for slot d021 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d021/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d021 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd022', 'Nearby Exoplanet Atlas Record D022', 'Extract one canonical byte-deterministic data.json record for slot d022 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d022/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d022 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd023', 'Nearby Exoplanet Atlas Record D023', 'Extract one canonical byte-deterministic data.json record for slot d023 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d023/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d023 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd024', 'Nearby Exoplanet Atlas Record D024', 'Extract one canonical byte-deterministic data.json record for slot d024 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d024/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d024 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd025', 'Nearby Exoplanet Atlas Record D025', 'Extract one canonical byte-deterministic data.json record for slot d025 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d025/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d025 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd026', 'Nearby Exoplanet Atlas Record D026', 'Extract one canonical byte-deterministic data.json record for slot d026 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d026/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d026 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd027', 'Nearby Exoplanet Atlas Record D027', 'Extract one canonical byte-deterministic data.json record for slot d027 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d027/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d027 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd028', 'Nearby Exoplanet Atlas Record D028', 'Extract one canonical byte-deterministic data.json record for slot d028 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d028/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d028 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd029', 'Nearby Exoplanet Atlas Record D029', 'Extract one canonical byte-deterministic data.json record for slot d029 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d029/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d029 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'd030', 'Nearby Exoplanet Atlas Record D030', 'Extract one canonical byte-deterministic data.json record for slot d030 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/d030/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot d030 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'exoplanet-atlas' on conflict (project_id, item_id) do nothing;
