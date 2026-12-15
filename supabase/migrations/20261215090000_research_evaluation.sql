-- Existing rows remain legacy observations, never labelled research data.
ALTER TABLE public.class_sessions
 ADD COLUMN research_enabled boolean NOT NULL DEFAULT false,
 ADD COLUMN feedback_condition text NOT NULL DEFAULT 'enabled' CHECK (feedback_condition IN ('enabled','shadow')),
 ADD COLUMN research_group text,
 ADD CONSTRAINT research_condition_requires_study CHECK (feedback_condition='enabled' OR research_enabled),
 ADD CONSTRAINT research_group_required CHECK (NOT research_enabled OR (research_group IS NOT NULL AND length(trim(research_group))>0));
ALTER TABLE public.engagement_metrics
 ADD COLUMN window_id uuid, ADD COLUMN window_started_at timestamptz, ADD COLUMN window_ended_at timestamptz,
 ADD COLUMN app_version text, ADD COLUMN signal_availability jsonb, ADD COLUMN sample_coverage jsonb,
 ADD COLUMN feedback_condition text, ADD COLUMN hypothetical_nudge boolean, ADD COLUMN hypothetical_alert boolean;
CREATE UNIQUE INDEX engagement_window_once ON public.engagement_metrics(session_id,student_id,window_id);
-- Legacy timestamp uniqueness is not an idempotency key (two inserts can share a timestamp).
ALTER TABLE public.engagement_metrics DROP CONSTRAINT IF EXISTS engagement_metrics_session_id_student_id_recorded_at_key;
CREATE TABLE public.research_participants (
 class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
 student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 participant_code uuid NOT NULL DEFAULT gen_random_uuid(),
 PRIMARY KEY(class_id,student_id), UNIQUE(participant_code)
);
ALTER TABLE public.research_participants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.research_participants FROM anon,authenticated;
CREATE FUNCTION public.freeze_research_condition() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF OLD.status<>'scheduled' AND ROW(NEW.research_enabled,NEW.feedback_condition,NEW.research_group,NEW.engagement_mode)
 IS DISTINCT FROM ROW(OLD.research_enabled,OLD.feedback_condition,OLD.research_group,OLD.engagement_mode) THEN
 RAISE EXCEPTION 'Research condition and scoring mode are frozen once a session starts'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER freeze_research_condition BEFORE UPDATE ON public.class_sessions FOR EACH ROW EXECUTE FUNCTION public.freeze_research_condition();

-- Caller JWT determines identity. Advisory lock makes sample/event writes atomic and idempotent.
CREATE OR REPLACE FUNCTION public.record_engagement_window(_payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
 s public.class_sessions; previous record; existing public.engagement_metrics;
 a numeric; f numeric; v numeric; overall numeric;
 wid uuid:=(_payload->>'window_id')::uuid;
 start_at timestamptz:=(_payload->>'window_started_at')::timestamptz;
 end_at timestamptz:=(_payload->>'window_ended_at')::timestamptz;
 low_count int:=0; absent_count int:=0; low_open boolean; absent_open boolean;
 hn boolean; ha boolean; issue_n boolean:=false; issue_a boolean:=false;
 av jsonb:=_payload->'signal_availability'; cov jsonb:=_payload->'sample_coverage'; last_start timestamptz;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO s FROM public.class_sessions WHERE id=(_payload->>'session_id')::uuid FOR SHARE;
 IF NOT FOUND OR s.status<>'active' THEN RAISE EXCEPTION 'Session is not active'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.class_enrollments WHERE class_id=s.class_id AND student_id=auth.uid() AND status='active') THEN RAISE EXCEPTION 'Active enrollment required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.session_attendance WHERE session_id=s.id AND student_id=auth.uid() AND left_at IS NULL) THEN RAISE EXCEPTION 'Join the classroom before sending samples'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(s.id::text||auth.uid()::text,0));
 SELECT * INTO existing FROM public.engagement_metrics WHERE session_id=s.id AND student_id=auth.uid() AND window_id=wid;
 IF FOUND THEN RETURN jsonb_build_object('duplicate',true,'nudge',false,'metrics',jsonb_build_object('overall',existing.overall_engagement_score,'attention',existing.attention_score,'screenFocus',existing.screen_focus_score,'voice',existing.voice_activity_score)); END IF;
 IF wid IS NULL OR start_at IS NULL OR end_at IS NULL OR end_at-start_at<interval '25 seconds' OR end_at-start_at>interval '45 seconds'
 OR end_at>now()+interval '10 seconds' OR start_at<now()-interval '2 minutes' OR start_at<COALESCE(s.started_at,s.created_at)-interval '10 seconds'
 THEN RAISE EXCEPTION 'Invalid or stale observation window'; END IF;
 SELECT max(window_ended_at) INTO last_start FROM public.engagement_metrics WHERE session_id=s.id AND student_id=auth.uid();
 IF start_at<last_start THEN RAISE EXCEPTION 'Overlapping observation window'; END IF;
 IF jsonb_typeof(av) IS DISTINCT FROM 'object' OR jsonb_typeof(cov) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Signal availability and coverage required'; END IF;
 IF COALESCE(length(trim(_payload->>'app_version')),0)=0 THEN RAISE EXCEPTION 'Application version required'; END IF;
 IF (av->>'face'='true' AND COALESCE((cov->>'face_samples')::numeric,0)<10)
 OR (av->>'focus'='true' AND COALESCE((cov->>'focus_samples')::numeric,0)<24)
 OR (av->>'audio'='true' AND COALESCE((cov->>'audio_seconds')::numeric,0)<24)
 OR (av->>'transcription'='true' AND (av->>'audio' IS DISTINCT FROM 'true' OR COALESCE((cov->>'transcription_seconds')::numeric,0)<24))
 THEN RAISE EXCEPTION 'Insufficient sample coverage'; END IF;
 a:=CASE WHEN av->>'face'='true' THEN (_payload->>'attention_score')::numeric END;
 f:=CASE WHEN av->>'focus'='true' THEN (_payload->>'screen_focus_score')::numeric END;
 v:=CASE WHEN av->>'audio'='true' THEN (_payload->>'voice_activity_score')::numeric END;
 IF a NOT BETWEEN 0 AND 100 OR f NOT BETWEEN 0 AND 100 OR v NOT BETWEEN 0 AND 100
 OR COALESCE((_payload->>'speaking_seconds')::numeric,0) NOT BETWEEN 0 AND 45
 OR COALESCE((_payload->>'speaking_turns')::int,0) NOT BETWEEN 0 AND 1000
 OR COALESCE((_payload->>'word_count')::int,0) NOT BETWEEN 0 AND 10000 THEN RAISE EXCEPTION 'Invalid signal range'; END IF;
 overall:=CASE WHEN s.engagement_mode='lecture' THEN round(a*0.6+f*0.4) ELSE round(a*0.4+f*0.25+v*0.35) END;
 low_count:=CASE WHEN overall<50 THEN 1 ELSE 0 END;
 absent_count:=CASE WHEN av->>'face'='true' AND _payload->>'face_present'='false' THEN 1 ELSE 0 END;
 low_open:=low_count=1; absent_open:=absent_count=1; last_start:=start_at;
 FOR previous IN SELECT * FROM public.engagement_metrics WHERE session_id=s.id AND student_id=auth.uid() ORDER BY window_ended_at DESC NULLS LAST LIMIT 3 LOOP
 EXIT WHEN previous.window_ended_at IS NULL OR abs(extract(epoch FROM(last_start-previous.window_ended_at)))>5;
 IF low_open AND previous.overall_engagement_score<50 THEN low_count:=low_count+1; ELSE low_open:=false; END IF;
 IF absent_open AND previous.signal_availability->>'face'='true' AND previous.face_present=false THEN absent_count:=absent_count+1; ELSE absent_open:=false; END IF;
 last_start:=previous.window_started_at;
 END LOOP;
 hn:=low_count>=2; ha:=low_count>=4 OR absent_count>=3;
 IF s.feedback_condition='enabled' THEN
 issue_n:=hn AND NOT EXISTS(SELECT 1 FROM public.intervention_events WHERE session_id=s.id AND student_id=auth.uid() AND event_type='student_nudge' AND created_at>now()-interval '5 minutes');
 issue_a:=ha AND NOT EXISTS(SELECT 1 FROM public.intervention_events WHERE session_id=s.id AND student_id=auth.uid() AND event_type='teacher_alert' AND created_at>now()-interval '5 minutes'); END IF;
 INSERT INTO public.engagement_metrics(session_id,student_id,window_id,window_started_at,window_ended_at,attention_score,screen_focus_score,voice_activity_score,overall_engagement_score,face_present,camera_enabled,speaking_seconds,speaking_turns,word_count,signal_confidence,interval_seconds,nudge_triggered,signal_availability,sample_coverage,feedback_condition,hypothetical_nudge,hypothetical_alert,app_version)
 VALUES(s.id,auth.uid(),wid,start_at,end_at,a,f,v,overall,CASE WHEN av->>'face'='true' THEN (_payload->>'face_present')::boolean END,(_payload->>'camera_enabled')::boolean,COALESCE((_payload->>'speaking_seconds')::int,0),COALESCE((_payload->>'speaking_turns')::int,0),COALESCE((_payload->>'word_count')::int,0),NULL,30,issue_n,av,cov,s.feedback_condition,hn,ha,left(_payload->>'app_version',100));
 IF issue_n THEN INSERT INTO public.intervention_events(session_id,student_id,event_type,reason,score) VALUES(s.id,auth.uid(),'student_nudge','Low measured participation across two consecutive windows',overall); END IF;
 IF issue_a THEN INSERT INTO public.intervention_events(session_id,student_id,event_type,reason,score) VALUES(s.id,auth.uid(),'teacher_alert',CASE WHEN absent_count>=3 THEN 'Face absent across three windows' ELSE 'Low measured participation across four windows' END,overall); END IF;
 IF s.research_enabled THEN INSERT INTO public.research_participants(class_id,student_id) VALUES(s.class_id,auth.uid()) ON CONFLICT DO NOTHING; END IF;
 RETURN jsonb_build_object('duplicate',false,'nudge',issue_n,'metrics',jsonb_build_object('overall',overall,'attention',a,'screenFocus',f,'voice',v));
END $$;
REVOKE ALL ON FUNCTION public.record_engagement_window(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_engagement_window(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.export_research_session(_session_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.class_sessions; windows jsonb;
BEGIN
 SELECT cs.* INTO s FROM public.class_sessions cs JOIN public.classes c ON c.id=cs.class_id WHERE cs.id=_session_id AND c.teacher_id=auth.uid();
 IF NOT FOUND OR NOT s.research_enabled THEN RAISE EXCEPTION 'Research session owner access required'; END IF;
 INSERT INTO public.research_participants(class_id,student_id)
 SELECT s.class_id,a.student_id FROM public.session_attendance a WHERE a.session_id=s.id ON CONFLICT DO NOTHING;
 SELECT COALESCE(jsonb_agg(jsonb_build_object(
 'participant_id',r.participant_code,'session_id',e.session_id,'window_id',e.window_id,'group_id',s.research_group,'mode',s.engagement_mode,'condition',e.feedback_condition,
 'window_started_at',e.window_started_at,'window_ended_at',e.window_ended_at,'received_at',e.recorded_at,
 'attention',e.attention_score,'focus',e.screen_focus_score,'voice',e.voice_activity_score,'overall',e.overall_engagement_score,
 'speaking_seconds',CASE WHEN e.signal_availability->>'audio'='true' THEN e.speaking_seconds END,
 'speaking_turns',CASE WHEN e.signal_availability->>'audio'='true' THEN e.speaking_turns END,
 'word_count',CASE WHEN e.signal_availability->>'transcription'='true' THEN e.word_count END,
 'availability',e.signal_availability,'coverage',e.sample_coverage,'app_version',e.app_version,
 'nudge_issued',e.nudge_triggered,'hypothetical_nudge',e.hypothetical_nudge,'hypothetical_alert',e.hypothetical_alert,
 'teacher_alert_issued',EXISTS(SELECT 1 FROM public.intervention_events i WHERE i.session_id=e.session_id AND i.student_id=e.student_id AND i.event_type='teacher_alert' AND i.created_at=e.recorded_at)
 ) ORDER BY e.recorded_at),'[]') INTO windows FROM public.engagement_metrics e JOIN public.research_participants r ON r.class_id=s.class_id AND r.student_id=e.student_id WHERE e.session_id=s.id AND e.window_id IS NOT NULL;
 RETURN jsonb_build_object('schema_version',1,'protocol','fulafia-pilot-1','exported_at',now(),'session_id',s.id,'started_at',s.started_at,'ended_at',s.ended_at,'group_id',s.research_group,'mode',s.engagement_mode,'condition',s.feedback_condition,'retention_days',30,'windows',windows,
 'attendance',(SELECT COALESCE(jsonb_agg(jsonb_build_object('participant_id',r.participant_code,'joined_at',a.joined_at,'left_at',a.left_at,'duration_seconds',a.duration_seconds)),'[]') FROM public.session_attendance a JOIN public.research_participants r ON r.class_id=s.class_id AND r.student_id=a.student_id WHERE a.session_id=s.id),
 'events',(SELECT COALESCE(jsonb_agg(jsonb_build_object('participant_id',r.participant_code,'type',i.event_type,'issued_at',i.created_at,'acknowledged_at',i.acknowledged_at)),'[]') FROM public.intervention_events i JOIN public.research_participants r ON r.class_id=s.class_id AND r.student_id=i.student_id WHERE i.session_id=s.id),
 'overrides',(SELECT COALESCE(jsonb_agg(jsonb_build_object('participant_id',r.participant_code,'created_at',o.created_at,'expires_at',o.expires_at)),'[]') FROM public.session_access_overrides o JOIN public.research_participants r ON r.class_id=s.class_id AND r.student_id=o.student_id WHERE o.session_id=s.id));
END $$;
REVOKE ALL ON FUNCTION public.export_research_session(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.export_research_session(uuid) TO authenticated;

-- End and summary generation share a transaction; regeneration never ends a room.
ALTER TABLE public.student_session_reports ADD COLUMN measurement_coverage jsonb;
CREATE FUNCTION public.complete_session_report(_session_id uuid,_end_session boolean DEFAULT false) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.class_sessions; generated integer;
BEGIN
 SELECT cs.* INTO s FROM public.class_sessions cs JOIN public.classes c ON c.id=cs.class_id WHERE cs.id=_session_id AND c.teacher_id=auth.uid() FOR UPDATE OF cs;
 IF NOT FOUND THEN RAISE EXCEPTION 'Access denied'; END IF;
 IF s.status='active' AND _end_session THEN
  UPDATE public.class_sessions SET status='completed',ended_at=now() WHERE id=s.id;
 ELSIF s.status<>'completed' THEN RAISE EXCEPTION 'End the classroom before generating its final report'; END IF;
 IF s.ended_at<now()-interval '30 days' THEN RAISE EXCEPTION 'Raw observations may have expired; retain the existing summary'; END IF;
 generated:=public.finalize_session_reports(s.id);
 UPDATE public.student_session_reports p SET measurement_coverage=(
  SELECT jsonb_build_object('windows',count(*),'audio_windows',count(*) FILTER(WHERE e.signal_availability->>'audio'='true'),'transcription_windows',count(*) FILTER(WHERE e.signal_availability->>'transcription'='true'))
  FROM public.engagement_metrics e WHERE e.session_id=p.session_id AND e.student_id=p.student_id
 ) WHERE p.session_id=s.id;
 RETURN generated;
END $$;
REVOKE ALL ON FUNCTION public.complete_session_report(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.complete_session_report(uuid,boolean) TO authenticated;
-- Original finalizer is an internal primitive, not a separate client lifecycle path.
REVOKE ALL ON FUNCTION public.finalize_session_reports(uuid) FROM PUBLIC,anon,authenticated;
