-- Local throwaway database only; run right after 0009_result.test.sql (c disliked d in one match).
select case when my_online_stats()->>'likes' = '0' and my_online_stats()->>'dislikes' = '0' then 'PASS own votes not counted' else 'FAIL' end
  from (select set_config('test.uid', '00000000-0000-0000-0000-00000000000c', false)) x;
select set_config('test.uid', '00000000-0000-0000-0000-00000000000d', false);
select case when my_online_stats()->>'likes' = '0' and my_online_stats()->>'dislikes' = '1' then 'PASS dislike received' else 'FAIL' end;
