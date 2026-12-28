begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000007a1', 'v7a@example.com'),
  ('00000000-0000-0000-0000-0000000007b1', 'v7b@example.com');

select is((select version from public.onboarding_flows where active), 9, 'flow v9 (v7 with updated copy) is the active flow');
select ok((select definition->'steps' @> '[{"id":"training_environment"},{"id":"commitments"},{"id":"nutrition"}]'
  from public.onboarding_flows where version = 7), 'v7 asks where you train and shows commitments and Nutrition');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000007a1"}', true);
select public.save_onboarding_progress(7, 'watch', '{"display_name":"A","training_environment":"outdoors"}');
select is((select onboarding_step from public.profile_private), 'watch', 'progress is kept on the account for resuming');

select lives_ok($$select public.complete_onboarding(7, '{"training_environment":"outdoors"}', 'A', 5419384, 'America/Denver', 3)$$,
  'onboarding completes with a training environment');
select is((select training_environment from public.profile_private), 'outdoors', 'the training environment answer is kept');

select public.complete_onboarding(7, '{"training_environment":"moon"}', 'A', 5419384, 'America/Denver', 3);
select is((select training_environment from public.profile_private), 'outdoors', 'an unknown value is ignored, not saved');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000007b1"}', true);
select lives_ok($$select public.complete_onboarding(7, '{}', 'B', 5419384, 'America/Denver', 3)$$,
  'onboarding still completes without the question answered (older flows)');

select * from finish();
rollback;
