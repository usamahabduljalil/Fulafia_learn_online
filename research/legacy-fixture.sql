-- Synthetic upgrade data inserted after the eight 2025 migrations, never production.
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES
 ('90000000-0000-0000-0000-000000000001','legacy-teacher@example.invalid','{"full_name":"Legacy fixture","role":"teacher"}'),
 ('90000000-0000-0000-0000-000000000002','legacy-student@example.invalid','{"full_name":"Legacy student fixture","role":"student"}');
INSERT INTO public.classes(id,name,teacher_id) VALUES ('91000000-0000-0000-0000-000000000001','Synthetic legacy class','90000000-0000-0000-0000-000000000001');
INSERT INTO public.class_enrollments(class_id,student_id) VALUES ('91000000-0000-0000-0000-000000000001','90000000-0000-0000-0000-000000000002');
INSERT INTO public.class_sessions(id,class_id,title,scheduled_at,status) VALUES ('92000000-0000-0000-0000-000000000001','91000000-0000-0000-0000-000000000001','Legacy active fixture',now(),'active');
INSERT INTO public.class_resources(class_id,title,file_url,uploaded_by) VALUES ('91000000-0000-0000-0000-000000000001','Legacy PDF','https://example.invalid/storage/v1/object/public/class-resources/legacy/file.pdf','90000000-0000-0000-0000-000000000001');
INSERT INTO public.assignments(id,class_id,title,created_by) VALUES ('93000000-0000-0000-0000-000000000001','91000000-0000-0000-0000-000000000001','Legacy assignment','90000000-0000-0000-0000-000000000001');
INSERT INTO public.assignment_submissions(assignment_id,student_id,submission_text,file_url,grade) VALUES ('93000000-0000-0000-0000-000000000001','90000000-0000-0000-0000-000000000002','Synthetic preserved text','https://example.invalid/storage/v1/object/public/assignment-submissions/legacy/work.pdf',75);
