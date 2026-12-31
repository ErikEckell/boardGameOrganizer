from decimal import Decimal

import pytest

from app.core.enums import MatchMode
from app.integrations.bgg.parser import (
    BggMechanic,
    BggResponseError,
    parse_games,
    parse_search_results,
)

SEARCH_ANSWER = b"""<?xml version="1.0" encoding="utf-8"?>
<items total="4" termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
  <item type="boardgame" id="230802">
    <name type="primary" value="Azul"/><yearpublished value="2017"/>
  </item>
  <item type="boardgame" id="287954">
    <name type="alternate" value="Azul: Jardines de la Reina"/>
  </item>
  <item type="boardgameexpansion" id="230802"><name type="primary" value="Azul"/></item>
  <item type="boardgame" id="5"><name type="primary" value="  "/></item>
</items>"""

GAME_ANSWER = b"""<?xml version="1.0" encoding="utf-8"?>
<items termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
  <item type="boardgame" id="30549">
    <thumbnail>https://cf.geekdo-images.com/thumb.png</thumbnail>
    <image>https://cf.geekdo-images.com/cover.png</image>
    <name type="primary" sortindex="1" value="Pandemic"/>
    <name type="alternate" sortindex="1" value="Pandemia"/>
    <name type="alternate" sortindex="1" value="Pandemia"/>
    <description>Four diseases&amp;#10;break out &amp;ndash; act!</description>
    <yearpublished value="2008"/>
    <minplayers value="4"/><maxplayers value="2"/>
    <playingtime value="45"/><minplaytime value="0"/><maxplaytime value="60000"/>
    <minage value="8"/>
    <link type="boardgamecategory" id="1084" value="Environmental"/>
    <link type="boardgamemechanic" id="2023" value="Cooperative Game"/>
    <link type="boardgameexpansion" id="40849" value="Pandemic: On the Brink"/>
    <statistics page="1"><ratings>
      <average value="7.52345"/><averageweight value="2.3987"/>
    </ratings></statistics>
  </item>
</items>"""


def test_search_results_appear_once_and_need_a_name() -> None:
    results = parse_search_results(SEARCH_ANSWER)

    assert [(result.bgg_id, result.name, result.year_published) for result in results] == [
        (230802, "Azul", None),
        (287954, "Azul: Jardines de la Reina", None),
    ]
    assert [result.is_expansion for result in results] == [True, False]


def test_game_is_read_and_corrected() -> None:
    [game] = parse_games(GAME_ANSWER)

    assert (game.bgg_id, game.name, game.alternative_names) == (30549, "Pandemic", ("Pandemia",))
    assert game.description == "Four diseases\nbreak out – act!"  # noqa: RUF001
    assert (game.minimum_players, game.maximum_players) == (2, 4)
    assert (game.minimum_playing_minutes, game.maximum_playing_minutes) == (None, 32767)
    assert (game.average_rating, game.complexity_weight) == (Decimal("7.52"), Decimal("2.40"))
    assert game.mechanics == (BggMechanic(2023, "Cooperative Game"),)
    assert game.match_mode is MatchMode.COOPERATIVE
    assert (game.base_game_bgg_ids, game.expansion_bgg_ids) == ((), (40849,))


def test_game_with_almost_nothing() -> None:
    [game] = parse_games(
        b"""<items><item type="boardgameexpansion" id="1">
        <image>http://not-secure.example/cover.png</image>
        <name type="primary" value="Azul Extra"/><yearpublished value="0"/>
        <link type="boardgameexpansion" id="2" value="Azul" inbound="true"/>
        <statistics><ratings><average value="0"/><averageweight value="nan"/></ratings></statistics>
        </item></items>"""
    )

    assert game.is_expansion
    assert game.base_game_bgg_ids == (2,)
    assert game.match_mode is MatchMode.COMPETITIVE
    for value in (
        game.year_published,
        game.minimum_players,
        game.description,
        game.cover_image_url,
        game.average_rating,
        game.complexity_weight,
    ):
        assert value is None


def test_answers_without_games() -> None:
    assert parse_search_results(b'<items total="0"></items>') == []
    assert parse_games(b"<items></items>") == []


@pytest.mark.parametrize("content", [b"", b"<html>", b"Too many requests", b"\xff\xfe"])
def test_an_answer_that_is_not_xml_is_an_error(content: bytes) -> None:
    with pytest.raises(BggResponseError):
        parse_search_results(content)
