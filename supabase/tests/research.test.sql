BEGIN;
SELECT no_plan();
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
 ('10000000-0000-0000-0000-000000000001','teacher@example.invalid','{"full_name":"Fixture Teacher"}'),
 ('10000000-0000-0000-0000-000000000002','active@example.invalid','{"full_name":"Fixture Active"}'),
 ('10000000-0000-0000-0000-000000000003','pending@example.invalid','{"full_name":"Fixture Pending"}'),
 ('10000000-0000-0000-0000-000000000004','unrelated@example.invalid','{"full_name":"Fixture Unrelated"}');
UPDATE public.user_roles SET role='teacher' WHERE user_id='10000000-0000-0000-0000-000000000001';
INSERT INTO public.classes(id,name,teacher_id,access_mode) VALUES ('20000000-0000-0000-0000-000000000001','Synthetic research fixture','10000000-0000-0000-0000-000000000001','approval');
INSERT INTO public.class_enrollments(class_id,student_id,status) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','active'),
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','pending');
INSERT INTO public.class_sessions(id,class_id,title,scheduled_at,status,started_at,research_enabled,research_group,feedback_condition) VALUES
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Synthetic shadow fixture',now(),'active',now()-interval '3 minutes',true,'G-test','shadow');
INSERT INTO public.session_attendance(session_id,student_id,joined_at) VALUES ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002',now()-interval '3 minutes');
CREATE FUNCTION pg_temp.sample(_offset integer,_id uuid) RETURNS jsonb LANGUAGE sql AS $$
 SELECT jsonb_build_object('session_id','30000000-0000-0000-0000-000000000001','window_id',_id,
 'window_started_at',now()+make_interval(secs=>_offset),'window_ended_at',now()+make_interval(secs=>_offset+30),
 'attention_score',0,'screen_focus_score',0,'voice_activity_score',0,'face_present',false,'camera_enabled',true,
 'app_version','synthetic-test-only','signal_availability','{"face":true,"focus":true,"audio":true}'::jsonb,
 'sample_coverage','{"face_samples":15,"focus_samples":30,"audio_seconds":30}'::jsonb)
$$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);
SELECT is((SELECT count(*)::int FROM public.class_sessions),0,'Pending enrollment cannot read sessions');
SELECT throws_ok($$SELECT public.record_engagement_window(pg_temp.sample(-120,'40000000-0000-0000-0000-000000000001'))$$,'P0001','Active enrollment required','Pending student cannot ingest');
SELECT throws_ok($$SELECT public.export_research_session('30000000-0000-0000-0000-000000000001')$$,'P0001','Research session owner access required','Pending student cannot export');
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',true);
SELECT is((SELECT count(*)::int FROM public.class_sessions),0,'Unrelated student cannot read sessions');
SELECT is((SELECT count(*)::int FROM public.session_attendance),0,'Unrelated student cannot read attendance');
SELECT is((SELECT count(*)::int FROM public.student_session_reports),0,'Unrelated student cannot read reports');
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
SELECT is((SELECT count(*)::int FROM public.class_sessions),1,'Active student can read session');
SELECT is((SELECT count(*)::int FROM public.session_attendance),1,'Active student can read own attendance');
SELECT is((public.record_engagement_window(pg_temp.sample(-120,'40000000-0000-0000-0000-000000000001'))->>'nudge')::boolean,false,'First low window does not nudge');
SELECT is((public.record_engagement_window(pg_temp.sample(-90,'40000000-0000-0000-0000-000000000002'))->>'nudge')::boolean,false,'Shadow mode suppresses nudge');
SELECT is((public.record_engagement_window(pg_temp.sample(-60,'40000000-0000-0000-0000-000000000003'))->>'nudge')::boolean,false,'Shadow mode suppresses continued nudge');
SELECT is((SELECT count(*)::int FROM public.intervention_events),0,'Shadow triggers do not create delivered events');
SELECT is((SELECT count(*)::int FROM public.engagement_metrics WHERE hypothetical_nudge),2,'Hypothetical nudges retained separately');
SELECT is((SELECT count(*)::int FROM public.engagement_metrics WHERE hypothetical_alert),1,'Three absent windows create hypothetical alert');
SELECT is((public.record_engagement_window(pg_temp.sample(-60,'40000000-0000-0000-0000-000000000003'))->>'duplicate')::boolean,true,'Duplicate retry is idempotent');
SELECT is((SELECT count(*)::int FROM public.engagement_metrics),3,'Duplicate retry does not add a row');
SELECT throws_ok($$SELECT public.record_engagement_window(pg_temp.sample(-70,'40000000-0000-0000-0000-000000000004'))$$,'P0001','Overlapping observation window','Overlapping window rejected');
SELECT throws_ok($$SELECT public.record_engagement_window(pg_temp.sample(-30,'40000000-0000-0000-0000-000000000004') || '{"sample_coverage":{}}')$$,'P0001','Insufficient sample coverage','Availability requires coverage');
SELECT throws_ok($$SELECT public.export_research_session('30000000-0000-0000-0000-000000000001')$$,'P0001','Research session owner access required','Active student cannot export research dataset');
SELECT lives_ok($$SELECT public.record_engagement_window(pg_temp.sample(-30,'40000000-0000-0000-0000-000000000004') || '{"signal_availability":{"face":false,"focus":false,"audio":false}}')$$,'Unavailable signals accepted');
SELECT is((SELECT overall_engagement_score FROM public.engagement_metrics WHERE window_id='40000000-0000-0000-0000-000000000004'),NULL::integer,'Missing observations remain null, not zero');
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
SELECT is((SELECT count(*)::int FROM public.engagement_metrics),4,'Teacher can read class metrics');
SELECT throws_ok($$UPDATE public.class_sessions SET feedback_condition='enabled' WHERE id='30000000-0000-0000-0000-000000000001'$$,'P0001','Research condition and scoring mode are frozen once a session starts','Active research condition frozen');
SELECT is(jsonb_array_length(public.export_research_session('30000000-0000-0000-0000-000000000001')->'windows'),4,'Owner exports all four synthetic windows');
SELECT ok(public.export_research_session('30000000-0000-0000-0000-000000000001')::text NOT LIKE '%example.invalid%','Export omits fixture email');
SELECT ok(public.export_research_session('30000000-0000-0000-0000-000000000001')::text NOT LIKE '%10000000-0000-0000-0000-000000000002%','Export omits account identifier');
SELECT throws_ok($$SELECT public.complete_session_report('30000000-0000-0000-0000-000000000001',false)$$,'P0001','End the classroom before generating its final report','Regeneration cannot end an active classroom');
SELECT lives_ok($$SELECT public.complete_session_report('30000000-0000-0000-0000-000000000001',true)$$,'Teacher ends and finalizes atomically');
SELECT is((SELECT status::text FROM public.class_sessions WHERE id='30000000-0000-0000-0000-000000000001'),'completed','Session completed');
SELECT is((SELECT nudges_count FROM public.student_session_reports WHERE session_id='30000000-0000-0000-0000-000000000001'),0,'Report excludes hypothetical nudges');
SELECT is((SELECT alerts_count FROM public.student_session_reports WHERE session_id='30000000-0000-0000-0000-000000000001'),0,'Report excludes hypothetical alerts');
SELECT is((SELECT measurement_coverage->>'audio_windows' FROM public.student_session_reports WHERE session_id='30000000-0000-0000-0000-000000000001'),'3','Summary exposes audio coverage');
SELECT is((SELECT measurement_coverage->>'transcription_windows' FROM public.student_session_reports WHERE session_id='30000000-0000-0000-0000-000000000001'),'0','Summary distinguishes absent ASR from observed zero words');
RESET ROLE;
INSERT INTO public.class_sessions(id,class_id,title,scheduled_at,status,started_at,research_enabled,research_group,feedback_condition) VALUES
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','Synthetic enabled fixture',now(),'active',now()-interval '3 minutes',true,'G-test','enabled');
INSERT INTO public.session_attendance(session_id,student_id,joined_at) VALUES ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002',now()-interval '3 minutes');
CREATE FUNCTION pg_temp.enabled_sample(_offset integer,_id uuid) RETURNS jsonb LANGUAGE sql AS $$
 SELECT pg_temp.sample(_offset,_id)||'{"session_id":"30000000-0000-0000-0000-000000000002","face_present":true}'::jsonb
$$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
SELECT is((public.record_engagement_window(pg_temp.enabled_sample(-120,'50000000-0000-0000-0000-000000000001'))->>'nudge')::boolean,false,'Enabled first low window does not nudge');
SELECT is((public.record_engagement_window(pg_temp.enabled_sample(-90,'50000000-0000-0000-0000-000000000002'))->>'nudge')::boolean,true,'Enabled second low window issues nudge');
SELECT is((public.record_engagement_window(pg_temp.enabled_sample(-60,'50000000-0000-0000-0000-000000000003'))->>'nudge')::boolean,false,'Enabled cooldown suppresses repeated nudge');
SELECT is((public.record_engagement_window(pg_temp.enabled_sample(-30,'50000000-0000-0000-0000-000000000004'))->>'nudge')::boolean,false,'Enabled cooldown continues');
SELECT is((SELECT count(*)::int FROM public.intervention_events WHERE session_id='30000000-0000-0000-0000-000000000002' AND event_type='teacher_alert'),1,'Fourth low window issues one teacher alert');
SELECT is((SELECT count(*)::int FROM public.intervention_events WHERE session_id='30000000-0000-0000-0000-000000000002' AND event_type='student_nudge'),1,'Only one nudge issued during cooldown');
SELECT is((public.record_engagement_window(pg_temp.enabled_sample(-30,'50000000-0000-0000-0000-000000000004'))->>'duplicate')::boolean,true,'Enabled retry is idempotent');
SELECT is((SELECT count(*)::int FROM public.intervention_events WHERE session_id='30000000-0000-0000-0000-000000000002'),2,'Enabled retry cannot duplicate interventions');
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
SELECT is((SELECT count(*)::int FROM public.class_sessions),0,'Anonymous user cannot read sessions');
SELECT throws_ok($$SELECT public.export_research_session('30000000-0000-0000-0000-000000000001')$$,'42501',NULL,'Anonymous export denied');
RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
