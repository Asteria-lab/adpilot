import json
import unittest
from run_eval import build, score, ROOT


class Lab(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = build()

    def test_snapshot_is_reproducible(self):
        file = (ROOT/"web/evidence.js").read_text("utf8")
        self.assertEqual(json.loads(file.split(" = ",1)[1].strip()[:-1]), self.report)

    def test_contract_checks(self):
        self.assertEqual(len(self.report["checks"]),16)
        for row in self.report["checks"]:
            with self.subTest(name=row["label"]):
                self.assertTrue(row["passed"],row)

    def test_no_unknown_candidate_credit(self):
        self.assertFalse(any(x["hit"] or x["valid"] for x in score(["unknown"]*12)))

    def test_partial_invalid(self):
        with self.assertRaises(ValueError):
            score(["pay"]*11)

    def test_regressions_are_visible(self):
        cases=self.report["cases"]
        self.assertEqual([x["id"] for x in cases if x["hit"] and not x["revisedHit"]],["01","11"])
        self.assertEqual([x["id"] for x in cases if not x["hit"] and x["revisedHit"]],["08"])
