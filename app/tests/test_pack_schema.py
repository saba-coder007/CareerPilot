import copy
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = json.loads((ROOT / "packs" / "pack.schema.json").read_text(encoding="utf-8"))
VALID = json.loads((Path(__file__).parent / "fixtures" / "valid_pack.json").read_text(encoding="utf-8"))
validator = Draft202012Validator(SCHEMA)


def test_schema_itself_is_valid():
    Draft202012Validator.check_schema(SCHEMA)


def test_valid_pack_passes():
    assert list(validator.iter_errors(VALID)) == []


def broken(change):
    pack = copy.deepcopy(VALID)
    change(pack)
    return pack


@pytest.mark.parametrize(
    "change",
    [
        lambda p: p.update(extra="x"),
        lambda p: p.update(id="Bad ID!"),
        lambda p: p.update(reviewed=True),
        lambda p: p["rounds"][0]["answers"].pop(),
        lambda p: p["rounds"][0]["answers"][0].update(tier="everest"),
        lambda p: p["rounds"][0]["answers"][0].pop("note"),
        lambda p: p.update(rounds=[]),
    ],
    ids=[
        "unknown-field",
        "bad-id",
        "reviewed-without-reviewer",
        "too-few-answers",
        "unknown-tier",
        "missing-note",
        "no-rounds",
    ],
)
def test_invalid_pack_fails(change):
    assert list(validator.iter_errors(broken(change))) != []
