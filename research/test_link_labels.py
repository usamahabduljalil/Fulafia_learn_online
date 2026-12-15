import unittest
from link_labels import link

class LinkTests(unittest.TestCase):
    def test_unique_interval(self):
        w={'participant_id':'P1','session_id':'S1','window_id':'W1','window_started_at':'2026-12-15T10:00:00Z','window_ended_at':'2026-12-15T10:00:30Z'}
        o={'participant_id':'P1','session_id':'S1','observed_start_utc':'2026-12-15T10:00:00Z','observed_end_utc':'2026-12-15T10:00:30Z','observer':'A','label':'on-task'}
        rows,missing=link([w],[o]);self.assertEqual(rows[0]['window_id'],'W1');self.assertFalse(missing)
        self.assertEqual(set(rows[0]),{'participant_id','session_id','window_id','observer','label'})
    def test_ambiguous_interval_not_forced(self):
        w={'participant_id':'P1','session_id':'S1','window_id':'W1','window_started_at':'2026-12-15T10:00:00Z','window_ended_at':'2026-12-15T10:00:30Z'}
        o={'participant_id':'P1','session_id':'S1','observed_start_utc':'2026-12-15T10:00:00Z','observed_end_utc':'2026-12-15T10:01:00Z','observer':'A','label':'on-task'}
        rows,missing=link([w,w|{'window_id':'W2'}],[o]);self.assertFalse(rows);self.assertEqual(len(missing),1)

if __name__=='__main__':unittest.main()
