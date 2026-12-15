import unittest
from analyze import analyze, classification, agreement, word_error_rate

class AnalysisTests(unittest.TestCase):
    def test_known_confusion_matrix(self):
        result=classification([(1,1),(0,0),(0,1),(1,0)])
        for key in ("accuracy","precision","recall","f1","balanced_accuracy"): self.assertEqual(result[key],.5)
    def test_empty_does_not_invent_accuracy(self):
        self.assertIsNone(classification([])["accuracy"])
        self.assertEqual(analyze([],[])["status"],"no_data")
    def test_no_predicted_positives(self):self.assertIsNone(classification([(0,0)])["precision"])
    def test_observer_agreement(self):self.assertEqual(agreement([("on-task","on-task"),("off-task","off-task")])["kappa"],1)
    def test_wer(self):self.assertEqual(word_error_rate("a b c","a x c")["wer"],1/3)
    def test_zero_reference_wer(self):self.assertIsNone(word_error_rate("","one")["wer"])
    def test_unlabelled_not_scored(self):
        w={"participant_id":"p","session_id":"s","window_id":"w","mode":"lecture","condition":"enabled","group_id":"g","attention":90,"focus":90,"overall":90}
        self.assertEqual(analyze([w],[])["coverage"]["common_comparison_windows"],0)
    def test_duplicate_rejected(self):
        w={"participant_id":"p","session_id":"s","window_id":"w"}
        with self.assertRaises(ValueError):analyze([w,w],[])
    def test_common_windows_are_identical_for_all_baselines(self):
        w={"participant_id":"p","session_id":"s","window_id":"w","mode":"lecture","condition":"enabled","group_id":"g","attention":20,"focus":90,"overall":48,"app_version":"fixture"}
        missing=w|{"window_id":"missing","focus":None,"overall":None}
        labels=[{"participant_id":"p","session_id":"s","window_id":wid,"observer":o,"label":"off-task"} for wid in ('w','missing') for o in ('A','B')]
        result=analyze([w,missing],labels)
        self.assertEqual(result['coverage']['common_comparison_windows'],1)
        rows=[r for r in result['comparisons'] if r['mode']=='lecture']
        self.assertEqual([r['n'] for r in rows],[1,1,1])
        self.assertEqual([r['tp'] for r in rows],[1,1,0])
    def test_uncertain_is_covered_but_not_classified(self):
        w={"participant_id":"p","session_id":"s","window_id":"w","mode":"lecture","condition":"enabled","group_id":"g","attention":20,"focus":20,"overall":20}
        labels=[{"participant_id":"p","session_id":"s","window_id":"w","observer":o,"label":"uncertain"} for o in ('A','B')]
        result=analyze([w],labels)
        self.assertEqual(result['observer_agreement']['n'],1)
        self.assertEqual(result['coverage']['resolved_windows'],0)
    def test_consensus_without_original_labels_is_not_ground_truth(self):
        w={"participant_id":"p","session_id":"s","window_id":"w","mode":"lecture","condition":"enabled","group_id":"g","attention":20,"focus":20,"overall":20}
        labels=[{"participant_id":"p","session_id":"s","window_id":"w","observer":"consensus","label":"off-task"}]
        self.assertEqual(analyze([w],labels)['coverage']['common_comparison_windows'],0)
    def test_mixed_versions_are_separated(self):
        w={"participant_id":"p","session_id":"s","window_id":"w","mode":"lecture","condition":"enabled","group_id":"g","app_version":"one"}
        with self.assertRaisesRegex(ValueError,'Mixed app versions'):analyze([w,w|{'window_id':'two','app_version':'two'}],[])

if __name__=="__main__":unittest.main()
