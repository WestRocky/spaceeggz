import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from memory import run_memory

CONVERSATION = [
    {"text": "I live in Denver", "fact": {"key": "city", "value": "Denver"}},
    {"text": "I moved to Boulder", "fact": {"key": "city", "value": "Boulder", "stale": False}},
    {"text": "old city is stale", "fact": {"key": "old_city", "value": "Denver", "stale": True}},
    {"text": "ticket T1 is open", "fact": {"key": "ticket", "value": "open"}},
]


def test_mem_01_keeps_short_term_limit():
    result = run_memory(CONVERSATION, {"shortTermLimit": 2, "tokenBudget": 80, "requiredKeys": ["city"]})
    assert len(result["shortTerm"]) == 2


def test_mem_02_compacts_under_budget():
    tokenBudget = 8
    result = run_memory(CONVERSATION, {"shortTermLimit": 4, "tokenBudget": tokenBudget, "requiredKeys": ["city"]})
    assert result["tokens"] <= tokenBudget
    assert len(result["shortTerm"]) == 1


def test_mem_03_retrieves_required_fact():
    result = run_memory(CONVERSATION, {"shortTermLimit": 3, "tokenBudget": 80, "requiredKeys": ["city"]})
    assert result["retrieved"] == ["Boulder"]


def test_mem_04_forgets_stale_fact():
    result = run_memory(CONVERSATION, {"shortTermLimit": 3, "tokenBudget": 80, "requiredKeys": ["city"]})
    assert "old_city" in result["forgotten"]
    assert "old_city" not in result["memory"]


def test_mem_05_required_facts_survive_compaction():
    result = run_memory(CONVERSATION, {"shortTermLimit": 4, "tokenBudget": 8, "requiredKeys": ["ticket"]})
    assert result["memory"]["ticket"] == "open"


def test_mem_06_token_count_stays_in_budget():
    result = run_memory(CONVERSATION, {"shortTermLimit": 2, "tokenBudget": 80, "requiredKeys": ["city"]})
    assert result["tokens"] <= 80


def test_mem_07_missing_fact_is_not_invented():
    result = run_memory(CONVERSATION, {"shortTermLimit": 2, "tokenBudget": 80, "requiredKeys": ["missing"]})
    assert result["retrieved"] == []


def test_mem_08_repeat_is_deterministic():
    options = {"shortTermLimit": 2, "tokenBudget": 80, "requiredKeys": ["city"]}
    assert run_memory(CONVERSATION, options) == run_memory(CONVERSATION, options)
